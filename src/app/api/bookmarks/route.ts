import { db } from '@/lib/db';
import { NextResponse } from 'next/server';
import { getServerSession } from 'next-auth';
import { authOptions } from '@/lib/auth';

export async function GET(request: Request) {
  try {
    const session = await getServerSession(authOptions);
    if (!session?.user) {
      return NextResponse.json({ error: '未授权，请先登录' }, { status: 401 });
    }

    const userId = (session.user as { adminId?: string }).adminId;
    if (!userId) {
      return NextResponse.json({ error: '用户信息无效' }, { status: 401 });
    }

    const { searchParams } = new URL(request.url);
    const type = searchParams.get('type'); // 'article' or 'page' or null for all

    const where: Record<string, unknown> = { userId };
    if (type === 'article') {
      where.articleId = { not: null };
    } else if (type === 'page') {
      where.pageId = { not: null };
    }

    const bookmarks = await db.bookmark.findMany({
      where,
      include: {
        article: {
          select: {
            id: true,
            slug: true,
            title: true,
            coverImage: true,
            excerpt: true,
            publishedAt: true,
            createdAt: true,
            author: { select: { id: true, name: true, username: true } },
            category: { select: { id: true, name: true, slug: true } },
          },
        },
        page: {
          select: {
            id: true,
            slug: true,
            title: true,
          },
        },
      },
      orderBy: { createdAt: 'desc' },
    });

    return NextResponse.json({ data: bookmarks });
  } catch (error) {
    console.error('Failed to fetch bookmarks:', error);
    return NextResponse.json({ error: '获取书签列表失败' }, { status: 500 });
  }
}

export async function POST(request: Request) {
  try {
    const session = await getServerSession(authOptions);
    if (!session?.user) {
      return NextResponse.json({ error: '未授权，请先登录' }, { status: 401 });
    }

    const userId = (session.user as { adminId?: string }).adminId;
    if (!userId) {
      return NextResponse.json({ error: '用户信息无效' }, { status: 401 });
    }

    const body = await request.json();
    const { articleId, pageId, note } = body;

    if (!articleId && !pageId) {
      return NextResponse.json({ error: '必须指定文章或页面' }, { status: 400 });
    }

    // Verify article/page exists
    if (articleId) {
      const article = await db.article.findUnique({ where: { id: articleId } });
      if (!article) {
        return NextResponse.json({ error: '文章不存在' }, { status: 404 });
      }
    }
    if (pageId) {
      const page = await db.page.findUnique({ where: { id: pageId } });
      if (!page) {
        return NextResponse.json({ error: '页面不存在' }, { status: 404 });
      }
    }

    // Check if already bookmarked
    const existing = await db.bookmark.findFirst({
      where: {
        userId,
        ...(articleId ? { articleId } : { pageId }),
      },
    });

    if (existing) {
      return NextResponse.json({ error: '已经收藏过了', bookmark: existing }, { status: 409 });
    }

    const bookmark = await db.bookmark.create({
      data: {
        userId,
        articleId: articleId || null,
        pageId: pageId || null,
        note: note || null,
      },
      include: {
        article: {
          select: {
            id: true,
            slug: true,
            title: true,
            coverImage: true,
          },
        },
        page: {
          select: {
            id: true,
            slug: true,
            title: true,
          },
        },
      },
    });

    return NextResponse.json(bookmark, { status: 201 });
  } catch (error) {
    console.error('Failed to create bookmark:', error);
    return NextResponse.json({ error: '添加书签失败' }, { status: 500 });
  }
}
