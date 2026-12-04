import { db } from '@/lib/db';
import { NextResponse } from 'next/server';
import { getServerSession } from 'next-auth';
import { authOptions } from '@/lib/auth';

const VALID_TYPES = ['article', 'page', 'moment'] as const;
type ContentType = (typeof VALID_TYPES)[number];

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
    const type = searchParams.get('type') as ContentType | null;
    const contentId = searchParams.get('contentId');

    // Single content check: GET /api/likes?contentType=article&contentId=xxx
    // -> { liked: boolean, likes: number }
    if (contentId) {
      const contentType = (searchParams.get('contentType') || type || 'article') as ContentType;
      if (!VALID_TYPES.includes(contentType)) {
        return NextResponse.json({ error: '无效的内容类型' }, { status: 400 });
      }
      const idField = `${contentType}Id` as 'articleId' | 'pageId' | 'momentId';
      const existing = await db.like.findFirst({
        where: { adminId: userId, [idField]: contentId },
        select: { id: true },
      });
      let likes = 0;
      if (contentType === 'article') {
        const article = await db.article.findUnique({ where: { id: contentId }, select: { likes: true } });
        if (!article) {
          return NextResponse.json({ error: '文章不存在' }, { status: 404 });
        }
        likes = article.likes;
      } else {
        likes = await db.like.count({ where: { [idField]: contentId } });
      }
      return NextResponse.json({ liked: !!existing, likes });
    }

    // List user's likes, optionally filtered by type
    const where: Record<string, unknown> = { adminId: userId };
    if (type) {
      if (!VALID_TYPES.includes(type)) {
        return NextResponse.json({ error: '无效的内容类型' }, { status: 400 });
      }
      const idField = `${type}Id` as 'articleId' | 'pageId' | 'momentId';
      where[idField] = { not: null };
    }

    const likes = await db.like.findMany({
      where,
      include: {
        article: {
          select: {
            id: true,
            slug: true,
            title: true,
            coverImage: true,
            excerpt: true,
            views: true,
            likes: true,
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
        moment: {
          select: {
            id: true,
            content: true,
            media: true,
            createdAt: true,
          },
        },
      },
      orderBy: { createdAt: 'desc' },
    });

    return NextResponse.json({ data: likes });
  } catch (error) {
    console.error('Failed to fetch likes:', error);
    return NextResponse.json({ error: '获取点赞列表失败' }, { status: 500 });
  }
}
