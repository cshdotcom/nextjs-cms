import { db } from '@/lib/db';
import { NextResponse } from 'next/server';
import { submitToSearchEngines } from '@/lib/indexnow';

export async function GET(request: Request) {
  try {
    const { searchParams } = new URL(request.url);
    const search = searchParams.get('search') || '';
    const status = searchParams.get('status') || 'all';
    const sort = searchParams.get('sort') || 'newest';

    const where: Record<string, unknown> = {};

    if (search) {
      where.OR = [
        { title: { contains: search } },
        { slug: { contains: search } },
      ];
    }

    if (status === 'published') {
      where.published = true;
    } else if (status === 'draft') {
      where.published = false;
    }

    const orderBy: Record<string, string> = sort === 'newest'
      ? { createdAt: 'desc' }
      : sort === 'oldest'
        ? { createdAt: 'asc' }
        : sort === 'updated'
          ? { updatedAt: 'desc' }
          : { title: 'asc' };

    const pages = await db.page.findMany({
      where,
      include: {
        blocks: { orderBy: { order: 'asc' } },
        children: { orderBy: { sortOrder: 'asc' } },
        parent: { select: { id: true, title: true, slug: true } },
      },
      orderBy,
    });
    return NextResponse.json(pages);
  } catch (error) {
    console.error('Failed to fetch pages:', error);
    return NextResponse.json({ error: 'Failed to fetch pages' }, { status: 500 });
  }
}

export async function POST(request: Request) {
  try {
    const body = await request.json();

    // Check slug uniqueness
    const existing = await db.page.findUnique({ where: { slug: body.slug } });
    if (existing) {
      return NextResponse.json({ error: 'Slug已存在' }, { status: 400 });
    }

    const page = await db.page.create({
      data: {
        slug: body.slug || 'untitled',
        title: body.title || '新页面',
        description: body.description,
        keywords: body.keywords,
        ogImage: body.ogImage,
        published: body.published ?? false,
        parentId: body.parentId || null,
        sortOrder: body.sortOrder ?? 0,
        template: body.template || 'default',
        metaTitle: body.metaTitle,
        metaDescription: body.metaDescription,
        scheduledAt: body.scheduledAt ? new Date(body.scheduledAt) : null,
      },
      include: { blocks: { orderBy: { order: 'asc' } }, children: true },
    });

    // IndexNow / Bing submission for create-as-published (fire-and-forget,
    // gated on the same config flags as the publish transition)
    if (page.published) {
      submitToSearchEngines(`/${page.slug}`, '(新页面)').catch(() => { /* ignore */ });
    }

    return NextResponse.json(page, { status: 201 });
  } catch (error) {
    console.error('Failed to create page:', error);
    return NextResponse.json({ error: 'Failed to create page' }, { status: 500 });
  }
}
