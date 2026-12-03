import { NextResponse } from 'next/server';
import { db } from '@/lib/db';
import { getToken } from 'next-auth/jwt';
import type { NextRequest } from 'next/server';

// GET - Preview sitemap entries for admin
export async function GET(req: NextRequest) {
  try {
    const token = await getToken({ req, secret: process.env.NEXTAUTH_SECRET });
    if (!token) {
      return NextResponse.json({ error: '未授权' }, { status: 401 });
    }

    const siteUrl =
      (await db.siteConfig.findUnique({ where: { key: 'site_url' } }))?.value?.replace(/\/$/, '') ||
      process.env.NEXTAUTH_URL?.replace(/\/$/, '') ||
      'https://zhiling.tech';

    const [
      articles,
      pages,
      categories,
      tags,
      admins,
    ] = await Promise.all([
      db.article.findMany({
        where: { deletedAt: null },
        select: { slug: true, title: true, published: true, noIndex: true, updatedAt: true },
        orderBy: { updatedAt: 'desc' },
      }),
      db.page.findMany({
        select: { slug: true, title: true, published: true, noIndex: true, updatedAt: true },
        orderBy: { updatedAt: 'desc' },
      }),
      db.category.findMany({
        select: { slug: true, name: true, updatedAt: true },
      }),
      db.tag.findMany({
        select: { slug: true, name: true, updatedAt: true },
      }),
      db.admin.findMany({
        where: { username: { not: '' } },
        select: { username: true, name: true, updatedAt: true },
      }),
    ]);

    const entries = [
      // Static pages
      { url: siteUrl, type: 'static', title: '首页', included: true, lastModified: new Date().toISOString() },
      { url: `${siteUrl}/blog`, type: 'static', title: '博客', included: true, lastModified: new Date().toISOString() },
      { url: `${siteUrl}/archive`, type: 'static', title: '归档', included: true, lastModified: new Date().toISOString() },

      // Pages
      ...pages.map((p) => ({
        url: `${siteUrl}/${p.slug}`,
        type: 'page' as const,
        title: p.title,
        included: p.published && !p.noIndex,
        published: p.published,
        noIndex: p.noIndex,
        lastModified: p.updatedAt.toISOString(),
      })),

      // Articles
      ...articles.map((a) => ({
        url: `${siteUrl}/blog/${a.slug}`,
        type: 'article' as const,
        title: a.title,
        included: a.published && !a.noIndex,
        published: a.published,
        noIndex: a.noIndex,
        lastModified: a.updatedAt.toISOString(),
      })),

      // Categories
      ...categories.map((c) => ({
        url: `${siteUrl}/category/${c.slug}`,
        type: 'category' as const,
        title: c.name,
        included: true,
        lastModified: c.updatedAt.toISOString(),
      })),

      // Tags
      ...tags.map((t) => ({
        url: `${siteUrl}/tag/${t.slug}`,
        type: 'tag' as const,
        title: t.name,
        included: true,
        lastModified: t.updatedAt.toISOString(),
      })),

      // Authors
      ...admins.map((a) => ({
        url: `${siteUrl}/author/${a.username}`,
        type: 'author' as const,
        title: a.name || a.username,
        included: true,
        lastModified: a.updatedAt.toISOString(),
      })),
    ];

    const totalIncluded = entries.filter((e) => e.included).length;
    const totalExcluded = entries.filter((e) => !e.included).length;

    return NextResponse.json({
      entries,
      stats: {
        total: entries.length,
        included: totalIncluded,
        excluded: totalExcluded,
        byType: {
          static: entries.filter((e) => e.type === 'static').length,
          page: entries.filter((e) => e.type === 'page').length,
          article: entries.filter((e) => e.type === 'article').length,
          category: entries.filter((e) => e.type === 'category').length,
          tag: entries.filter((e) => e.type === 'tag').length,
          author: entries.filter((e) => e.type === 'author').length,
        },
      },
    });
  } catch (error) {
    console.error('Sitemap preview error:', error);
    return NextResponse.json({ error: '获取站点地图预览失败' }, { status: 500 });
  }
}
