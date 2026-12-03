import { db } from '@/lib/db';
import { NextResponse } from 'next/server';
import { getServerSession } from 'next-auth';
import { authOptions } from '@/lib/auth';

// GET - List trashed articles
export async function GET() {
  try {
    const session = await getServerSession(authOptions);
    if (!session?.user) {
      return NextResponse.json({ error: '未授权' }, { status: 401 });
    }

    const articles = await db.article.findMany({
      where: { deletedAt: { not: null } },
      include: {
        author: { select: { id: true, name: true, username: true, avatar: true } },
        category: { select: { id: true, name: true, slug: true } },
        tags: { select: { id: true, name: true, slug: true, color: true } },
      },
      orderBy: { deletedAt: 'desc' },
    });

    return NextResponse.json(articles);
  } catch (error) {
    console.error('Failed to fetch trashed articles:', error);
    return NextResponse.json({ error: '获取回收站失败' }, { status: 500 });
  }
}
