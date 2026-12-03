import { db } from '@/lib/db';
import { NextResponse } from 'next/server';
import { getServerSession } from 'next-auth';
import { authOptions } from '@/lib/auth';

// Export all content as JSON
export async function GET() {
  try {
    const session = await getServerSession(authOptions);
    if (!session?.user) {
      return NextResponse.json({ error: '未授权' }, { status: 401 });
    }

    const [articles, categories, tags, pages, moments, comments, media, menus, friendLinks, siteConfig] = await Promise.all([
      db.article.findMany({
        where: { deletedAt: null },
        include: {
          author: { select: { username: true, name: true } },
          category: true,
          tags: true,
          customFields: true,
          blocks: { orderBy: { order: 'asc' } },
        },
      }),
      db.category.findMany({ include: { parent: { select: { slug: true } } } }),
      db.tag.findMany(),
      db.page.findMany({ include: { blocks: { orderBy: { order: 'asc' } } } }),
      db.moment.findMany(),
      db.comment.findMany(),
      db.media.findMany({ include: { folder: { select: { name: true } } } }),
      db.menu.findMany({ include: { items: { include: { parent: { select: { id: true } } } } } }),
      db.friendLink.findMany(),
      db.siteConfig.findMany(),
    ]);

    const exportData = {
      version: '1.0.0',
      exportedAt: new Date().toISOString(),
      platform: 'nextjs-cms',
      data: {
        articles,
        categories,
        tags,
        pages,
        moments,
        comments,
        media,
        menus,
        friendLinks,
        siteConfig,
      },
    };

    return new NextResponse(JSON.stringify(exportData, null, 2), {
      headers: {
        'Content-Type': 'application/json',
        'Content-Disposition': `attachment; filename="cms-export-${new Date().toISOString().slice(0, 10)}.json"`,
      },
    });
  } catch (error) {
    console.error('Failed to export:', error);
    return NextResponse.json({ error: '导出失败' }, { status: 500 });
  }
}
