import { db } from '@/lib/db';
import { NextResponse } from 'next/server';

export async function GET(
  request: Request,
  { params }: { params: Promise<{ username: string }> }
) {
  try {
    const { username } = await params;

    const author = await db.admin.findUnique({
      where: { username },
      select: {
        id: true,
        username: true,
        name: true,
        avatar: true,
        bio: true,
        website: true,
        socialGithub: true,
        socialTwitter: true,
        socialWechat: true,
        socialWeibo: true,
        email: true,
        role: true,
        createdAt: true,
      },
    });

    if (!author) {
      return NextResponse.json({ error: '作者不存在' }, { status: 404 });
    }

    const { searchParams } = new URL(request.url);
    const page = parseInt(searchParams.get('page') || '1');
    const pageSize = parseInt(searchParams.get('pageSize') || '12');

    // Get author's published articles with pagination
    const [articles, articleCount] = await Promise.all([
      db.article.findMany({
        where: {
          authorId: author.id,
          published: true,
          deletedAt: null,
        },
        select: {
          id: true,
          slug: true,
          title: true,
          subtitle: true,
          excerpt: true,
          coverImage: true,
          views: true,
          likes: true,
          publishedAt: true,
          createdAt: true,
          category: { select: { id: true, name: true, slug: true } },
          tags: { select: { id: true, name: true, slug: true, color: true } },
          _count: { select: { comments: true } },
        },
        orderBy: { publishedAt: 'desc' },
        skip: (page - 1) * pageSize,
        take: pageSize,
      }),
      db.article.count({
        where: {
          authorId: author.id,
          published: true,
          deletedAt: null,
        },
      }),
    ]);

    // Total views
    const totalViewsAgg = await db.article.aggregate({
      where: {
        authorId: author.id,
        published: true,
        deletedAt: null,
      },
      _sum: { views: true },
    });

    // Get user's public bookmarks count
    const bookmarkCount = await db.bookmark.count({
      where: { userId: author.id },
    });

    return NextResponse.json({
      author,
      articles,
      stats: {
        articleCount,
        totalViews: totalViewsAgg._sum.views || 0,
        bookmarkCount,
      },
      pagination: {
        page,
        pageSize,
        total: articleCount,
        totalPages: Math.ceil(articleCount / pageSize),
      },
    });
  } catch (error) {
    console.error('Failed to fetch author:', error);
    return NextResponse.json({ error: '获取作者信息失败' }, { status: 500 });
  }
}
