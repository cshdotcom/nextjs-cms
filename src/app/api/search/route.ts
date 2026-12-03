import { NextRequest, NextResponse } from 'next/server';
import { db } from '@/lib/db';

function highlightText(text: string, query: string): string {
  if (!query.trim()) return text;
  const escaped = query.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
  const regex = new RegExp(`(${escaped})`, 'gi');
  return text.replace(regex, '<mark>$1</mark>');
}

function truncateWithHighlight(text: string, query: string, maxLen = 200): string {
  if (!text) return '';
  const lowerText = text.toLowerCase();
  const lowerQuery = query.toLowerCase();
  const idx = lowerText.indexOf(lowerQuery);

  let start = 0;
  if (idx > maxLen / 2) {
    start = idx - Math.floor(maxLen / 3);
  }

  let snippet = text.slice(start, start + maxLen);
  if (start > 0) snippet = '...' + snippet;
  if (start + maxLen < text.length) snippet = snippet + '...';

  return highlightText(snippet, query);
}

export async function GET(request: NextRequest) {
  const startTime = Date.now();

  try {
    const { searchParams } = new URL(request.url);
    const q = searchParams.get('q') || '';
    const page = Math.max(1, parseInt(searchParams.get('page') || '1', 10));
    const pageSize = Math.min(50, Math.max(1, parseInt(searchParams.get('pageSize') || '10', 10)));
    const categoryId = searchParams.get('categoryId') || undefined;
    const tagId = searchParams.get('tagId') || undefined;

    if (!q.trim()) {
      return NextResponse.json({
        results: [],
        pagination: { page, pageSize, total: 0, totalPages: 0 },
        searchTime: 0,
        query: q,
      });
    }

    const where: Record<string, unknown> = {
      published: true,
      deletedAt: null,
    };

    // Search across title, content, and excerpt
    // Note: SQLite doesn't support mode: 'insensitive', use case-insensitive search manually
    const searchCondition = {
      contains: q,
    };

    where.OR = [
      { title: searchCondition },
      { content: searchCondition },
      { excerpt: searchCondition },
    ];

    // Category filter
    if (categoryId) {
      where.categoryId = categoryId;
    }

    // Tag filter
    if (tagId) {
      where.tags = { some: { id: tagId } };
    }

    const [articles, total] = await Promise.all([
      db.article.findMany({
        where,
        select: {
          id: true,
          slug: true,
          title: true,
          subtitle: true,
          excerpt: true,
          content: true,
          coverImage: true,
          publishedAt: true,
          createdAt: true,
          views: true,
          likes: true,
          author: {
            select: {
              id: true,
              name: true,
              username: true,
              avatar: true,
            },
          },
          category: {
            select: {
              id: true,
              name: true,
              slug: true,
            },
          },
          tags: {
            select: {
              id: true,
              name: true,
              slug: true,
              color: true,
            },
          },
        },
        orderBy: [
          { publishedAt: 'desc' },
        ],
        skip: (page - 1) * pageSize,
        take: pageSize,
      }),
      db.article.count({ where }),
    ]);

    const searchTime = Date.now() - startTime;

    // Build highlighted results
    const results = articles.map((article) => {
      const titleHighlighted = highlightText(article.title, q);
      const excerptSource = article.excerpt || article.content || '';
      const excerptHighlighted = truncateWithHighlight(excerptSource, q, 200);

      return {
        id: article.id,
        slug: article.slug,
        title: article.title,
        titleHighlighted,
        subtitle: article.subtitle,
        excerptHighlighted,
        coverImage: article.coverImage,
        publishedAt: article.publishedAt,
        createdAt: article.createdAt,
        views: article.views,
        likes: article.likes,
        author: article.author,
        category: article.category,
        tags: article.tags,
      };
    });

    return NextResponse.json({
      results,
      pagination: {
        page,
        pageSize,
        total,
        totalPages: Math.ceil(total / pageSize),
      },
      searchTime,
      query: q,
    });
  } catch (error) {
    console.error('Search error:', error);
    return NextResponse.json(
      { error: '搜索失败，请稍后重试' },
      { status: 500 }
    );
  }
}
