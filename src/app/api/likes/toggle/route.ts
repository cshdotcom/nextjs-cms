import { db } from '@/lib/db';
import { NextResponse } from 'next/server';
import { getServerSession } from 'next-auth';
import { authOptions } from '@/lib/auth';

const VALID_TYPES = ['article', 'page', 'moment'] as const;
type ContentType = (typeof VALID_TYPES)[number];

/**
 * POST /api/likes/toggle
 * Body: { contentType: 'article' | 'page' | 'moment', contentId: string }
 * Toggles the current user's like on the given content.
 * Returns { liked, likes } where `likes` is the content's total like count.
 */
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
    const { contentType, contentId } = body as { contentType?: string; contentId?: string };

    if (!contentType || !VALID_TYPES.includes(contentType as ContentType)) {
      return NextResponse.json({ error: '无效的内容类型' }, { status: 400 });
    }
    if (!contentId) {
      return NextResponse.json({ error: '必须指定内容' }, { status: 400 });
    }

    const type = contentType as ContentType;
    const idField = `${type}Id` as 'articleId' | 'pageId' | 'momentId';

    // Verify content exists (404 before mutating anything)
    if (type === 'article') {
      const article = await db.article.findUnique({ where: { id: contentId }, select: { id: true } });
      if (!article) {
        return NextResponse.json({ error: '文章不存在' }, { status: 404 });
      }
    } else if (type === 'page') {
      const page = await db.page.findUnique({ where: { id: contentId }, select: { id: true } });
      if (!page) {
        return NextResponse.json({ error: '页面不存在' }, { status: 404 });
      }
    } else {
      const moment = await db.moment.findUnique({ where: { id: contentId }, select: { id: true } });
      if (!moment) {
        return NextResponse.json({ error: '瞬间不存在' }, { status: 404 });
      }
    }

    const existing = await db.like.findFirst({
      where: { adminId: userId, [idField]: contentId },
      select: { id: true },
    });

    let liked = false;
    let likes = 0;

    if (type === 'article') {
      // Keep the denormalized Article.likes counter in sync atomically
      const article = await db.$transaction(async (tx) => {
        if (existing) {
          await tx.like.delete({ where: { id: existing.id } });
          liked = false;
          return tx.article.update({
            where: { id: contentId },
            data: { likes: { decrement: 1 } },
            select: { likes: true },
          });
        }
        await tx.like.create({ data: { adminId: userId, articleId: contentId } });
        liked = true;
        return tx.article.update({
          where: { id: contentId },
          data: { likes: { increment: 1 } },
          select: { likes: true },
        });
      });
      likes = Math.max(0, article.likes);
    } else {
      // Pages/moments have no counter column; count rows directly
      if (existing) {
        await db.like.delete({ where: { id: existing.id } });
        liked = false;
      } else {
        await db.like.create({ data: { adminId: userId, [idField]: contentId } });
        liked = true;
      }
      likes = await db.like.count({ where: { [idField]: contentId } });
    }

    return NextResponse.json({ liked, likes });
  } catch (error) {
    console.error('Failed to toggle like:', error);
    return NextResponse.json({ error: '操作点赞失败' }, { status: 500 });
  }
}
