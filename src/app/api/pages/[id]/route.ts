import { db } from '@/lib/db';
import { NextResponse } from 'next/server';

export async function GET(
  _request: Request,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const { id } = await params;
    const page = await db.page.findUnique({
      where: { id },
      include: {
        blocks: { orderBy: { order: 'asc' } },
        children: { orderBy: { sortOrder: 'asc' } },
        parent: { select: { id: true, title: true, slug: true } },
      },
    });
    if (!page) return NextResponse.json({ error: 'Page not found' }, { status: 404 });
    return NextResponse.json(page);
  } catch (error) {
    console.error('Failed to fetch page:', error);
    return NextResponse.json({ error: 'Failed to fetch page' }, { status: 500 });
  }
}

export async function PUT(
  request: Request,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const { id } = await params;
    const body = await request.json();

    // Get existing page data
    const existing = await db.page.findUnique({ where: { id } });
    if (!existing) {
      return NextResponse.json({ error: 'Page not found' }, { status: 404 });
    }

    // Check slug uniqueness if changing
    if (body.slug && body.slug !== existing.slug) {
      const slugExists = await db.page.findUnique({ where: { slug: body.slug } });
      if (slugExists) {
        return NextResponse.json({ error: 'Slug已存在' }, { status: 400 });
      }
    }

    await db.block.deleteMany({ where: { pageId: id } });

    // Determine published state and scheduling
    const published = body.published !== undefined ? body.published : existing.published;
    const scheduledAt = body.scheduledAt !== undefined
      ? (body.scheduledAt ? new Date(body.scheduledAt) : null)
      : existing.scheduledAt;

    const page = await db.page.update({
      where: { id },
      data: {
        title: body.title !== undefined ? body.title : existing.title,
        description: body.description !== undefined ? body.description : existing.description,
        keywords: body.keywords !== undefined ? body.keywords : existing.keywords,
        ogImage: body.ogImage !== undefined ? body.ogImage : existing.ogImage,
        published,
        noIndex: body.noIndex !== undefined ? body.noIndex : existing.noIndex,
        noFollow: body.noFollow !== undefined ? body.noFollow : existing.noFollow,
        slug: body.slug !== undefined ? body.slug : existing.slug,
        parentId: body.parentId !== undefined ? body.parentId : existing.parentId,
        sortOrder: body.sortOrder !== undefined ? body.sortOrder : existing.sortOrder,
        template: body.template !== undefined ? body.template : existing.template,
        metaTitle: body.metaTitle !== undefined ? body.metaTitle : existing.metaTitle,
        metaDescription: body.metaDescription !== undefined ? body.metaDescription : existing.metaDescription,
        scheduledAt,
        blocks: {
          create: (body.blocks || []).map((block: { type: string; content: string; order: number }) => ({
            type: block.type,
            content: block.content,
            order: block.order,
          })),
        },
      },
      include: { blocks: { orderBy: { order: 'asc' } }, children: { orderBy: { sortOrder: 'asc' } }, parent: { select: { id: true, title: true, slug: true } } },
    });

    // Auto-submit to IndexNow if page was just published and auto-submit is enabled
    if (page.published) {
      try {
        const [keyConfig, autoSubmitConfig, siteUrlConfig, bingKeyConfig] = await Promise.all([
          db.siteConfig.findUnique({ where: { key: 'indexnow_api_key' } }),
          db.siteConfig.findUnique({ where: { key: 'indexnow_auto_submit' } }),
          db.siteConfig.findUnique({ where: { key: 'site_url' } }),
          db.siteConfig.findUnique({ where: { key: 'seo_bing_api_key' } }),
        ]);

        const siteUrl = siteUrlConfig?.value?.replace(/\/$/, '') || process.env.NEXTAUTH_URL?.replace(/\/$/, '') || 'https://zhiling.tech';
        const pageUrl = `${siteUrl}/${page.slug}`;

        // IndexNow auto-submit
        if (keyConfig?.value && autoSubmitConfig?.value === 'true') {
          const INDEXNOW_ENDPOINTS = [
            'https://api.indexnow.org/indexnow',
            'https://www.bing.com/indexnow',
            'https://searchengines.yandex.ru/indexnow',
            'https://api.search.yahoo.com/indexnow',
          ];

          const host = siteUrl.replace(/^https?:\/\//, '').replace(/\/$/, '');
          const payload = {
            host,
            key: keyConfig.value,
            keyLocation: `${siteUrl}/${keyConfig.value}.txt`,
            urlList: [pageUrl],
          };

          // Fire and forget
          Promise.allSettled(
            INDEXNOW_ENDPOINTS.map(endpoint =>
              fetch(endpoint, {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify(payload),
              }).catch(() => {})
            )
          ).then(() => {
            db.systemLog.create({
              data: {
                level: 'info',
                module: 'seo',
                action: 'indexnow_auto_submit',
                message: `IndexNow自动提交(页面): ${pageUrl}`,
                metadata: JSON.stringify({ url: pageUrl }),
              },
            }).catch(() => {});
          });
        }

        // Bing auto-submit
        if (bingKeyConfig?.value) {
          const bingApiUrl = `https://ssl.bing.com/webmaster/api.svc/json/SubmitUrl?url=${encodeURIComponent(pageUrl)}&apikey=${encodeURIComponent(bingKeyConfig.value)}`;
          fetch(bingApiUrl, { method: 'GET' })
            .then(() => {
              db.systemLog.create({
                data: {
                  level: 'info',
                  module: 'seo',
                  action: 'bing_auto_submit',
                  message: `Bing自动提交(页面): ${pageUrl}`,
                  metadata: JSON.stringify({ url: pageUrl }),
                },
              }).catch(() => {});
            })
            .catch(() => {});
        }
      } catch {
        // Silently fail - auto-submit is not critical
      }
    }

    return NextResponse.json(page);
  } catch (error) {
    console.error('Failed to update page:', error);
    return NextResponse.json({ error: 'Failed to update page' }, { status: 500 });
  }
}

export async function DELETE(
  _request: Request,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const { id } = await params;
    await db.page.delete({ where: { id } });
    return NextResponse.json({ success: true });
  } catch (error) {
    console.error('Failed to delete page:', error);
    return NextResponse.json({ error: 'Failed to delete page' }, { status: 500 });
  }
}
