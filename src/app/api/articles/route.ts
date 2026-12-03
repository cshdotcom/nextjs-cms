import { db } from '@/lib/db';
import { NextResponse } from 'next/server';
import { getServerSession } from 'next-auth';
import { authOptions } from '@/lib/auth';
import { sendNotification } from '@/lib/notify';

export async function GET(request: Request) {
  try {
    const { searchParams } = new URL(request.url);
    const page = parseInt(searchParams.get('page') || '1');
    const pageSize = parseInt(searchParams.get('pageSize') || '10');
    const status = searchParams.get('status');
    const categoryId = searchParams.get('categoryId');
    const tagId = searchParams.get('tagId');
    const search = searchParams.get('search');
    const sort = searchParams.get('sort') || 'createdAt';
    const order = searchParams.get('order') || 'desc';
    const featured = searchParams.get('featured');

    const skip = (page - 1) * pageSize;

    // Build where clause
    const where: Record<string, unknown> = {
      deletedAt: null,
    };

    if (status === 'published') {
      where.published = true;
    } else if (status === 'draft') {
      where.published = false;
    }

    if (categoryId) {
      where.categoryId = categoryId;
    }

    if (tagId) {
      where.tags = { some: { id: tagId } };
    }

    if (featured === 'true') {
      where.featured = true;
    }

    if (search) {
      where.OR = [
        { title: { contains: search } },
        { excerpt: { contains: search } },
        { content: { contains: search } },
        { slug: { contains: search } },
      ];
    }

    // Build orderBy
    const orderBy: Record<string, unknown> = {};
    if (sort === 'title' || sort === 'createdAt' || sort === 'updatedAt' || sort === 'views' || sort === 'publishedAt') {
      orderBy[sort] = order === 'asc' ? 'asc' : 'desc';
    } else {
      orderBy.createdAt = 'desc';
    }

    const [articles, total] = await Promise.all([
      db.article.findMany({
        where,
        skip,
        take: pageSize,
        orderBy,
        include: {
          author: { select: { id: true, name: true, username: true, avatar: true } },
          category: { select: { id: true, name: true, slug: true } },
          tags: { select: { id: true, name: true, slug: true, color: true } },
          _count: { select: { comments: true } },
        },
      }),
      db.article.count({ where }),
    ]);

    // Compute correct status from published/scheduledAt fields
    const articlesWithStatus = articles.map(article => {
      let computedStatus: string;
      if (article.published) {
        // If scheduled for future, it's scheduled; otherwise published
        if (article.scheduledAt && new Date(article.scheduledAt) > new Date()) {
          computedStatus = 'scheduled';
        } else {
          computedStatus = 'published';
        }
      } else {
        computedStatus = 'draft';
      }
      return { ...article, status: computedStatus };
    });

    return NextResponse.json({
      data: articlesWithStatus,
      pagination: {
        page,
        pageSize,
        total,
        totalPages: Math.ceil(total / pageSize),
      },
    });
  } catch (error) {
    console.error('Failed to fetch articles:', error);
    return NextResponse.json({ error: '获取文章列表失败' }, { status: 500 });
  }
}

export async function POST(request: Request) {
  try {
    const session = await getServerSession(authOptions);
    if (!session?.user) {
      return NextResponse.json({ error: '未授权，请先登录' }, { status: 401 });
    }

    const adminId = (session.user as { adminId?: string }).adminId;
    if (!adminId) {
      return NextResponse.json({ error: '无法获取用户信息' }, { status: 401 });
    }

    const body = await request.json();

    // Check slug uniqueness
    if (body.slug) {
      const existing = await db.article.findUnique({ where: { slug: body.slug } });
      if (existing) {
        return NextResponse.json({ error: 'Slug已存在' }, { status: 400 });
      }
    }

    // Generate slug from title if not provided
    const slug = body.slug || body.title?.toLowerCase()
      .replace(/[^\w\u4e00-\u9fa5]+/g, '-')
      .replace(/^-+|-+$/g, '') || `article-${Date.now()}`;

    // Build article data
    const articleData = {
      title: body.title || '未命名文章',
      slug,
      subtitle: body.subtitle || null,
      content: body.content || '',
      excerpt: body.excerpt || null,
      coverImage: body.coverImage || null,
      published: body.published ?? false,
      featured: body.featured ?? false,
      allowComment: body.allowComment ?? true,
      password: body.password || null,
      template: body.template || null,
      authorId: adminId,
      categoryId: body.categoryId || null,
      publishedAt: body.published ? (body.publishedAt || new Date()) : null,
      tags: body.tagIds?.length
        ? { connect: body.tagIds.map((id: string) => ({ id })) }
        : undefined,
      blocks: body.blocks?.length
        ? {
            create: body.blocks.map((block: { type: string; content: string; order: number }, index: number) => ({
              type: block.type,
              content: block.content,
              order: block.order ?? index,
            })),
          }
        : undefined,
      customFields: body.customFields?.length
        ? {
            create: body.customFields.map((field: { key: string; value: string }) => ({
              key: field.key,
              value: field.value,
            })),
          }
        : undefined,
      metaTitle: body.metaTitle || null,
      metaDescription: body.metaDescription || null,
      metaKeywords: body.metaKeywords || null,
      canonicalUrl: body.canonicalUrl || null,
    };

    const article = await db.article.create({
      data: articleData,
      include: {
        author: { select: { id: true, name: true, username: true, avatar: true } },
        category: true,
        tags: true,
        blocks: { orderBy: { order: 'asc' } },
        customFields: true,
      },
    });

    // Log action
    await db.systemLog.create({
      data: {
        level: 'info',
        module: 'article',
        action: 'create',
        message: `创建文章: ${article.title}`,
        userId: adminId,
      },
    });

    // Notify if article is published
    if (article.published) {
      sendNotification({
        type: 'article',
        title: '新文章发布',
        message: `${article.author?.name || '未知作者'} 发布了: ${article.title}`,
        link: `/admin/articles`,
      }).catch(() => { /* ignore notification errors */ });
    }

    return NextResponse.json(article, { status: 201 });
  } catch (error) {
    console.error('Failed to create article:', error);
    return NextResponse.json({ error: '创建文章失败' }, { status: 500 });
  }
}
