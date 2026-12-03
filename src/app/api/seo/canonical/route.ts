import { NextResponse } from 'next/server';
import { db } from '@/lib/db';
import { getToken } from 'next-auth/jwt';
import type { NextRequest } from 'next/server';

export async function GET(req: NextRequest) {
  try {
    const token = await getToken({ req, secret: process.env.NEXTAUTH_SECRET });
    if (!token) {
      return NextResponse.json({ error: '未授权' }, { status: 401 });
    }

    // Get all articles with canonical URLs set
    const articles = await db.article.findMany({
      where: {
        deletedAt: null,
        canonicalUrl: { not: null },
      },
      select: {
        id: true,
        title: true,
        slug: true,
        canonicalUrl: true,
        published: true,
      },
      orderBy: { updatedAt: 'desc' },
    });

    // Also get articles without canonical URL for the full list
    const allArticles = await db.article.findMany({
      where: { deletedAt: null },
      select: {
        id: true,
        title: true,
        slug: true,
        canonicalUrl: true,
        published: true,
      },
      orderBy: { updatedAt: 'desc' },
    });

    return NextResponse.json({
      withCanonical: articles,
      all: allArticles,
    });
  } catch (error) {
    console.error('SEO canonical GET error:', error);
    return NextResponse.json({ error: '获取规范链接失败' }, { status: 500 });
  }
}

export async function PUT(req: NextRequest) {
  try {
    const token = await getToken({ req, secret: process.env.NEXTAUTH_SECRET });
    if (!token) {
      return NextResponse.json({ error: '未授权' }, { status: 401 });
    }

    const { articleId, canonicalUrl } = await req.json();

    if (!articleId) {
      return NextResponse.json({ error: '文章ID不能为空' }, { status: 400 });
    }

    await db.article.update({
      where: { id: articleId },
      data: { canonicalUrl: canonicalUrl || null },
    });

    return NextResponse.json({ success: true });
  } catch (error) {
    console.error('SEO canonical PUT error:', error);
    return NextResponse.json({ error: '保存规范链接失败' }, { status: 500 });
  }
}
