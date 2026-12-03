import { db } from '@/lib/db';
import { NextResponse } from 'next/server';
import { getServerSession } from 'next-auth';
import { authOptions } from '@/lib/auth';

export async function GET(
  request: Request,
  { params }: { params: Promise<{ slug: string }> }
) {
  try {
    const { slug } = await params;
    const article = await db.article.findUnique({
      where: { slug, deletedAt: null },
      include: {
        author: { select: { id: true, name: true, username: true, avatar: true, bio: true } },
        category: true,
        tags: true,
        blocks: { orderBy: { order: 'asc' } },
        customFields: true,
        comments: {
          where: { status: 'approved', parentId: null },
          include: {
            admin: { select: { id: true, name: true, username: true, avatar: true } },
            replies: {
              where: { status: 'approved' },
              include: {
                admin: { select: { id: true, name: true, username: true, avatar: true } },
                replies: {
                  where: { status: 'approved' },
                  include: {
                    admin: { select: { id: true, name: true, username: true, avatar: true } },
                  },
                  orderBy: { createdAt: 'asc' },
                },
              },
              orderBy: { createdAt: 'asc' },
            },
          },
          orderBy: { createdAt: 'desc' },
        },
      },
    });

    if (!article) {
      return NextResponse.json({ error: '文章不存在' }, { status: 404 });
    }

    // If not published, return 404
    if (!article.published) {
      return NextResponse.json({ error: '文章不存在' }, { status: 404 });
    }

    // Handle access control
    const accessLevel = article.accessLevel || 'public';

    if (accessLevel === 'public') {
      // No restriction - but still check legacy password field
      if (article.password) {
        return NextResponse.json({
          ...article,
          content: '',
          blocks: [],
          customFields: [],
          comments: [],
          passwordProtected: true,
        });
      }
    } else if (accessLevel === 'login_required') {
      // Need to be logged in
      try {
        const session = await getServerSession(authOptions);
        if (!session?.user) {
          return NextResponse.json({
            ...article,
            content: '',
            blocks: [],
            customFields: [],
            comments: [],
            accessRestricted: true,
            accessLevel: 'login_required',
          });
        }
      } catch {
        return NextResponse.json({
          ...article,
          content: '',
          blocks: [],
          customFields: [],
          comments: [],
          accessRestricted: true,
          accessLevel: 'login_required',
        });
      }
    } else if (accessLevel === 'password') {
      // Password-protected article
      return NextResponse.json({
        ...article,
        content: '',
        blocks: [],
        customFields: [],
        comments: [],
        passwordProtected: true,
        accessLevel: 'password',
      });
    } else if (accessLevel === 'user_group') {
      // Check if user is in allowed group
      try {
        const session = await getServerSession(authOptions);
        if (!session?.user) {
          return NextResponse.json({
            ...article,
            content: '',
            blocks: [],
            customFields: [],
            comments: [],
            accessRestricted: true,
            accessLevel: 'user_group',
          });
        }

        const adminId = (session.user as { adminId?: string }).adminId;
        if (!adminId) {
          return NextResponse.json({
            ...article,
            content: '',
            blocks: [],
            customFields: [],
            comments: [],
            accessRestricted: true,
            accessLevel: 'user_group',
          });
        }

        // Check user's group
        const admin = await db.admin.findUnique({
          where: { id: adminId },
          select: { groupId: true },
        });

        const allowedGroupIds: string[] = article.allowedGroupIds
          ? JSON.parse(article.allowedGroupIds)
          : [];

        if (!admin?.groupId || !allowedGroupIds.includes(admin.groupId)) {
          return NextResponse.json({
            ...article,
            content: '',
            blocks: [],
            customFields: [],
            comments: [],
            accessRestricted: true,
            accessLevel: 'user_group',
          });
        }
      } catch {
        return NextResponse.json({
          ...article,
          content: '',
          blocks: [],
          customFields: [],
          comments: [],
          accessRestricted: true,
          accessLevel: 'user_group',
        });
      }
    }

    // Increment views
    await db.article.update({
      where: { id: article.id },
      data: { views: { increment: 1 } },
    });

    return NextResponse.json(article);
  } catch (error) {
    console.error('Failed to fetch article by slug:', error);
    return NextResponse.json({ error: '获取文章失败' }, { status: 500 });
  }
}
