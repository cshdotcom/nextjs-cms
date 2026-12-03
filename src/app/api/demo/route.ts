import { db } from '@/lib/db';
import { NextResponse } from 'next/server';
import { getServerSession } from 'next-auth';
import { authOptions } from '@/lib/auth';
import bcrypt from 'bcryptjs';

// GET /api/demo - Check demo mode status
export async function GET() {
  try {
    const demoModeConfig = await db.siteConfig.findUnique({ where: { key: 'demo_mode' } });
    const demoAdminIdConfig = await db.siteConfig.findUnique({ where: { key: 'demo_admin_id' } });

    const enabled = demoModeConfig?.value === 'true';
    const demoAdminId = demoAdminIdConfig?.value || null;

    let demoAdmin = null;
    if (demoAdminId) {
      demoAdmin = await db.admin.findUnique({
        where: { id: demoAdminId },
        select: { id: true, username: true, name: true, role: true, isDemo: true, createdAt: true },
      });
    }

    return NextResponse.json({
      enabled,
      demoAdminId,
      demoAdmin,
    });
  } catch (error) {
    console.error('Failed to check demo mode:', error);
    return NextResponse.json({ error: '检查演示模式状态失败' }, { status: 500 });
  }
}

// POST /api/demo - Enable demo mode
export async function POST() {
  try {
    const session = await getServerSession(authOptions);
    if (!session?.user) {
      return NextResponse.json({ error: '未授权，请先登录' }, { status: 401 });
    }

    const role = (session.user as { role?: string }).role;
    if (role !== 'superadmin') {
      return NextResponse.json({ error: '仅超级管理员可启用演示模式' }, { status: 403 });
    }

    // Check if demo mode is already enabled
    const existingDemoConfig = await db.siteConfig.findUnique({ where: { key: 'demo_mode' } });
    if (existingDemoConfig?.value === 'true') {
      return NextResponse.json({ error: '演示模式已启用' }, { status: 400 });
    }

    // Check if demo admin already exists
    const existingDemoAdmin = await db.admin.findFirst({ where: { isDemo: true } });
    if (existingDemoAdmin) {
      // Reuse existing demo admin
      await db.siteConfig.upsert({
        where: { key: 'demo_mode' },
        update: { value: 'true' },
        create: { key: 'demo_mode', value: 'true' },
      });
      await db.siteConfig.upsert({
        where: { key: 'demo_admin_id' },
        update: { value: existingDemoAdmin.id },
        create: { key: 'demo_admin_id', value: existingDemoAdmin.id },
      });

      return NextResponse.json({
        message: '演示模式已启用（使用现有演示账号）',
        demoAdmin: {
          id: existingDemoAdmin.id,
          username: existingDemoAdmin.username,
          name: existingDemoAdmin.name,
          role: existingDemoAdmin.role,
        },
      });
    }

    // Create demo admin account
    const hashedPassword = await bcrypt.hash('demo123456', 10);
    const demoAdmin = await db.admin.create({
      data: {
        username: 'demo',
        password: hashedPassword,
        name: '演示管理员',
        role: 'author',
        isDemo: true,
      },
    });

    // Save demo mode config
    await db.siteConfig.upsert({
      where: { key: 'demo_mode' },
      update: { value: 'true' },
      create: { key: 'demo_mode', value: 'true' },
    });
    await db.siteConfig.upsert({
      where: { key: 'demo_admin_id' },
      update: { value: demoAdmin.id },
      create: { key: 'demo_admin_id', value: demoAdmin.id },
    });

    return NextResponse.json({
      message: '演示模式已启用',
      demoAdmin: {
        id: demoAdmin.id,
        username: demoAdmin.username,
        name: demoAdmin.name,
        role: demoAdmin.role,
      },
    }, { status: 201 });
  } catch (error) {
    console.error('Failed to enable demo mode:', error);
    return NextResponse.json({ error: '启用演示模式失败' }, { status: 500 });
  }
}

// DELETE /api/demo - Disable demo mode and delete demo admin + all their data
export async function DELETE() {
  try {
    const session = await getServerSession(authOptions);
    if (!session?.user) {
      return NextResponse.json({ error: '未授权，请先登录' }, { status: 401 });
    }

    const role = (session.user as { role?: string }).role;
    if (role !== 'superadmin') {
      return NextResponse.json({ error: '仅超级管理员可关闭演示模式' }, { status: 403 });
    }

    // Get demo admin ID
    const demoAdminIdConfig = await db.siteConfig.findUnique({ where: { key: 'demo_admin_id' } });
    const demoAdminId = demoAdminIdConfig?.value;

    if (demoAdminId) {
      // Delete all content created by the demo admin
      // Delete in order respecting foreign key constraints

      // 1. Delete article-related data (articles, article blocks, custom fields, versions, bookmarks)
      const demoArticles = await db.article.findMany({
        where: { authorId: demoAdminId },
        select: { id: true },
      });
      const articleIds = demoArticles.map((a) => a.id);

      if (articleIds.length > 0) {
        await db.bookmark.deleteMany({ where: { articleId: { in: articleIds } } });
        await db.customField.deleteMany({ where: { articleId: { in: articleIds } } });
        await db.articleVersion.deleteMany({ where: { articleId: { in: articleIds } } });
        await db.articleBlock.deleteMany({ where: { articleId: { in: articleIds } } });
        await db.comment.deleteMany({ where: { articleId: { in: articleIds } } });
        await db.article.deleteMany({ where: { authorId: demoAdminId } });
      }

      // 2. Delete comments by demo admin
      await db.comment.deleteMany({ where: { adminId: demoAdminId } });

      // 3. Delete media uploaded by demo admin
      await db.media.deleteMany({ where: { uploaderId: demoAdminId } });

      // 4. Delete moments by demo admin
      await db.moment.deleteMany({ where: { authorId: demoAdminId } });

      // 5. Delete AI conversations by demo admin
      await db.aIConversation.deleteMany({ where: { userId: demoAdminId } });

      // 6. Delete bookmarks by demo admin
      await db.bookmark.deleteMany({ where: { userId: demoAdminId } });

      // 7. Delete API keys by demo admin
      await db.apiKey.deleteMany({ where: { userId: demoAdminId } });

      // 8. Delete notifications for demo admin
      await db.notification.deleteMany({ where: { adminId: demoAdminId } });

      // 9. Delete the demo admin
      await db.admin.delete({ where: { id: demoAdminId } });
    }

    // Also clean up any isDemo admins that may be orphaned
    const orphanDemoAdmins = await db.admin.findMany({ where: { isDemo: true } });
    for (const orphan of orphanDemoAdmins) {
      const orphanArticles = await db.article.findMany({
        where: { authorId: orphan.id },
        select: { id: true },
      });
      const orphanArticleIds = orphanArticles.map((a) => a.id);
      if (orphanArticleIds.length > 0) {
        await db.bookmark.deleteMany({ where: { articleId: { in: orphanArticleIds } } });
        await db.customField.deleteMany({ where: { articleId: { in: orphanArticleIds } } });
        await db.articleVersion.deleteMany({ where: { articleId: { in: orphanArticleIds } } });
        await db.articleBlock.deleteMany({ where: { articleId: { in: orphanArticleIds } } });
        await db.comment.deleteMany({ where: { articleId: { in: orphanArticleIds } } });
      }
      await db.article.deleteMany({ where: { authorId: orphan.id } });
      await db.comment.deleteMany({ where: { adminId: orphan.id } });
      await db.media.deleteMany({ where: { uploaderId: orphan.id } });
      await db.moment.deleteMany({ where: { authorId: orphan.id } });
      await db.aIConversation.deleteMany({ where: { userId: orphan.id } });
      await db.bookmark.deleteMany({ where: { userId: orphan.id } });
      await db.apiKey.deleteMany({ where: { userId: orphan.id } });
      await db.notification.deleteMany({ where: { adminId: orphan.id } });
      await db.admin.delete({ where: { id: orphan.id } });
    }

    // Update config
    await db.siteConfig.upsert({
      where: { key: 'demo_mode' },
      update: { value: 'false' },
      create: { key: 'demo_mode', value: 'false' },
    });
    await db.siteConfig.upsert({
      where: { key: 'demo_admin_id' },
      update: { value: '' },
      create: { key: 'demo_admin_id', value: '' },
    });

    return NextResponse.json({ message: '演示模式已关闭，演示账号及数据已清除' });
  } catch (error) {
    console.error('Failed to disable demo mode:', error);
    return NextResponse.json({ error: '关闭演示模式失败' }, { status: 500 });
  }
}
