import { db } from '@/lib/db';
import { NextResponse } from 'next/server';
import { getServerSession } from 'next-auth';
import { authOptions } from '@/lib/auth';

// GET: List versions for an article
export async function GET(request: Request) {
  try {
    const session = await getServerSession(authOptions);
    if (!session?.user) {
      return NextResponse.json({ error: '未授权' }, { status: 401 });
    }

    const { searchParams } = new URL(request.url);
    const articleId = searchParams.get('articleId');

    if (!articleId) {
      return NextResponse.json({ error: '缺少articleId参数' }, { status: 400 });
    }

    const versions = await db.articleVersion.findMany({
      where: { articleId },
      orderBy: { version: 'desc' },
      select: {
        id: true,
        version: true,
        title: true,
        excerpt: true,
        changeNote: true,
        createdAt: true,
        authorId: true,
      },
    });

    return NextResponse.json(versions);
  } catch (error) {
    console.error('Failed to fetch versions:', error);
    return NextResponse.json({ error: '获取版本列表失败' }, { status: 500 });
  }
}
