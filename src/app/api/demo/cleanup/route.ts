import { db } from '@/lib/db';
import { NextResponse } from 'next/server';

// POST /api/demo/cleanup - Clean up demo admin data older than 24 hours and reset profile
export async function POST() {
  try {
    // Get demo admin
    const demoAdminIdConfig = await db.siteConfig.findUnique({ where: { key: 'demo_admin_id' } });
    const demoAdminId = demoAdminIdConfig?.value;

    if (!demoAdminId) {
      return NextResponse.json({ message: '演示模式未启用，无需清理' });
    }

    const demoAdmin = await db.admin.findUnique({ where: { id: demoAdminId } });
    if (!demoAdmin || !demoAdmin.isDemo) {
      return NextResponse.json({ message: '演示账号不存在' });
    }

    const twentyFourHoursAgo = new Date(Date.now() - 24 * 60 * 60 * 1000);
    let deletedCount = 0;

    // 1. Delete articles older than 24 hours by demo admin
    const oldArticles = await db.article.findMany({
      where: {
        authorId: demoAdminId,
        createdAt: { lt: twentyFourHoursAgo },
      },
      select: { id: true },
    });

    if (oldArticles.length > 0) {
      const oldArticleIds = oldArticles.map((a) => a.id);
      await db.bookmark.deleteMany({ where: { articleId: { in: oldArticleIds } } });
      await db.customField.deleteMany({ where: { articleId: { in: oldArticleIds } } });
      await db.articleVersion.deleteMany({ where: { articleId: { in: oldArticleIds } } });
      await db.articleBlock.deleteMany({ where: { articleId: { in: oldArticleIds } } });
      await db.comment.deleteMany({ where: { articleId: { in: oldArticleIds } } });
      const deletedArticles = await db.article.deleteMany({
        where: { id: { in: oldArticleIds } },
      });
      deletedCount += deletedArticles.count;
    }

    // 2. Delete old comments by demo admin
    const deletedComments = await db.comment.deleteMany({
      where: {
        adminId: demoAdminId,
        createdAt: { lt: twentyFourHoursAgo },
      },
    });
    deletedCount += deletedComments.count;

    // 3. Delete old media by demo admin
    const deletedMedia = await db.media.deleteMany({
      where: {
        uploaderId: demoAdminId,
        createdAt: { lt: twentyFourHoursAgo },
      },
    });
    deletedCount += deletedMedia.count;

    // 4. Delete old moments by demo admin
    const deletedMoments = await db.moment.deleteMany({
      where: {
        authorId: demoAdminId,
        createdAt: { lt: twentyFourHoursAgo },
      },
    });
    deletedCount += deletedMoments.count;

    // 5. Reset demo admin profile to defaults
    await db.admin.update({
      where: { id: demoAdminId },
      data: {
        name: '演示管理员',
        email: null,
        phone: null,
        avatar: null,
        bio: null,
        website: null,
        socialGithub: null,
        socialTwitter: null,
        socialWechat: null,
        socialWeibo: null,
      },
    });

    return NextResponse.json({
      message: '演示数据清理完成',
      deletedCount,
      resetProfile: true,
    });
  } catch (error) {
    console.error('Failed to cleanup demo data:', error);
    return NextResponse.json({ error: '清理演示数据失败' }, { status: 500 });
  }
}

// GET /api/demo/cleanup - Get cleanup status (how much demo data exists)
export async function GET() {
  try {
    const demoAdminIdConfig = await db.siteConfig.findUnique({ where: { key: 'demo_admin_id' } });
    const demoAdminId = demoAdminIdConfig?.value;

    if (!demoAdminId) {
      return NextResponse.json({ active: false, stats: null });
    }

    const twentyFourHoursAgo = new Date(Date.now() - 24 * 60 * 60 * 1000);

    const [articleCount, commentCount, mediaCount, momentCount, oldArticleCount] = await Promise.all([
      db.article.count({ where: { authorId: demoAdminId } }),
      db.comment.count({ where: { adminId: demoAdminId } }),
      db.media.count({ where: { uploaderId: demoAdminId } }),
      db.moment.count({ where: { authorId: demoAdminId } }),
      db.article.count({ where: { authorId: demoAdminId, createdAt: { lt: twentyFourHoursAgo } } }),
    ]);

    return NextResponse.json({
      active: true,
      stats: {
        articleCount,
        commentCount,
        mediaCount,
        momentCount,
        oldArticleCount,
      },
    });
  } catch (error) {
    console.error('Failed to get demo cleanup status:', error);
    return NextResponse.json({ error: '获取清理状态失败' }, { status: 500 });
  }
}
