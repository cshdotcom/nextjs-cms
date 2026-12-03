import { db } from '@/lib/db';
import { NextResponse } from 'next/server';

export async function POST(
  request: Request,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const { id } = await params;
    const body = await request.json().catch(() => ({}));
    const action = body.action || 'like'; // 'like' or 'unlike'

    const article = await db.article.findUnique({ where: { id } });
    if (!article) {
      return NextResponse.json({ error: '文章不存在' }, { status: 404 });
    }

    const currentLikes = article.likes || 0;
    const newLikes = action === 'unlike' ? Math.max(0, currentLikes - 1) : currentLikes + 1;

    await db.article.update({
      where: { id },
      data: { likes: newLikes },
    });

    return NextResponse.json({ likes: newLikes, action: action === 'unlike' ? 'unliked' : 'liked' });
  } catch (error) {
    console.error('Failed to update likes:', error);
    return NextResponse.json({ error: '更新点赞失败' }, { status: 500 });
  }
}
