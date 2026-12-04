import { db } from '@/lib/db';
import { NextResponse } from 'next/server';
import { getServerSession } from 'next-auth';
import { authOptions } from '@/lib/auth';

export async function GET(
  _request: Request,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const { id } = await params;
    const article = await db.article.findUnique({
      where: { id },
      include: {
        author: { select: { id: true, name: true, username: true, avatar: true, bio: true } },
        category: true,
        tags: true,
        blocks: { orderBy: { order: 'asc' } },
        customFields: true,
        versions: { orderBy: { version: 'desc' }, take: 10 },
        comments: {
          where: { status: 'approved', parentId: null },
          include: {
            replies: {
              where: { status: 'approved' },
              orderBy: { createdAt: 'asc' },
            },
          },
          orderBy: { createdAt: 'desc' },
        },
      },
    });

    if (!article) {
      return NextResponse.json({ error: '文章不存在' }, { status: 404 });
    }

    return NextResponse.json(article);
  } catch (error) {
    console.error('Failed to fetch article:', error);
    return NextResponse.json({ error: '获取文章失败' }, { status: 500 });
  }
}

export async function PUT(
  request: Request,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const session = await getServerSession(authOptions);
    if (!session?.user) {
      return NextResponse.json({ error: '未授权，请先登录' }, { status: 401 });
    }

    const adminId = (session.user as { adminId?: string }).adminId;
    const { id } = await params;

    const body = await request.json();

    // Handle restore from trash
    if (body.restore) {
      const existing = await db.article.findUnique({ where: { id } });
      if (!existing) {
        return NextResponse.json({ error: '文章不存在' }, { status: 404 });
      }
      const article = await db.article.update({
        where: { id },
        data: { deletedAt: null },
      });
      await db.systemLog.create({
        data: { level: 'info', module: 'article', action: 'restore', message: `恢复文章: ${existing.title}`, userId: adminId },
      });
      return NextResponse.json(article);
    }

    // Check article exists (exclude soft-deleted)
    const existing = await db.article.findUnique({ where: { id, deletedAt: null } });
    if (!existing) {
      return NextResponse.json({ error: '文章不存在' }, { status: 404 });
    }

    // Auto-save version before updating (if content changed)
    if (body.saveVersion !== false && (body.content !== undefined && body.content !== existing.content)) {
      const latestVersion = await db.articleVersion.findFirst({
        where: { articleId: id },
        orderBy: { version: 'desc' },
      });
      const nextVersion = (latestVersion?.version || 0) + 1;

      await db.articleVersion.create({
        data: {
          articleId: id,
          version: nextVersion,
          title: existing.title,
          content: existing.content,
          excerpt: existing.excerpt,
          changeNote: body.changeNote || `自动保存 v${nextVersion}`,
          authorId: adminId!,
        },
      });

      // Keep only last 20 versions
      const allVersions = await db.articleVersion.findMany({
        where: { articleId: id },
        orderBy: { version: 'desc' },
      });
      if (allVersions.length > 20) {
        const toDelete = allVersions.slice(20).map(v => v.id);
        await db.articleVersion.deleteMany({ where: { id: { in: toDelete } } });
      }
    }

    // Check slug uniqueness if changing
    if (body.slug && body.slug !== existing.slug) {
      const slugExists = await db.article.findUnique({ where: { slug: body.slug } });
      if (slugExists) {
        return NextResponse.json({ error: 'Slug已存在' }, { status: 400 });
      }
    }

    // Handle publishedAt
    let publishedAt = existing.publishedAt;
    if (body.published && !existing.published) {
      publishedAt = body.publishedAt ? new Date(body.publishedAt) : new Date();
    } else if (body.published === false) {
      publishedAt = null;
    }

    // Determine scheduledAt value
    const scheduledAt = body.scheduledAt !== undefined
      ? (body.scheduledAt ? new Date(body.scheduledAt) : null)
      : existing.scheduledAt;

    // Determine published value
    const published = body.published !== undefined ? body.published : existing.published;

    // Compute status based on published + scheduledAt
    let computedStatus: string;
    if (body.status !== undefined) {
      computedStatus = body.status;
    } else if (published) {
      if (scheduledAt && new Date(scheduledAt) > new Date()) {
        computedStatus = 'scheduled';
      } else {
        computedStatus = 'published';
      }
    } else {
      computedStatus = 'draft';
    }

    // Update article with basic fields
    const updateData: Parameters<typeof db.article.update>[0]['data'] = {
      title: body.title !== undefined ? body.title : existing.title,
      slug: body.slug !== undefined ? body.slug : existing.slug,
      subtitle: body.subtitle !== undefined ? body.subtitle : existing.subtitle,
      content: body.content !== undefined ? body.content : existing.content,
      excerpt: body.excerpt !== undefined ? body.excerpt : existing.excerpt,
      coverImage: body.coverImage !== undefined ? body.coverImage : existing.coverImage,
      published,
      featured: body.featured !== undefined ? body.featured : existing.featured,
      allowComment: body.allowComment !== undefined ? body.allowComment : existing.allowComment,
      password: body.password !== undefined ? body.password : existing.password,
      template: body.template !== undefined ? body.template : existing.template,
      categoryId: body.categoryId !== undefined ? body.categoryId : existing.categoryId,
      publishedAt,
      views: body.views !== undefined ? body.views : existing.views,
      status: computedStatus,
      scheduledAt,
      metaTitle: body.metaTitle !== undefined ? body.metaTitle : existing.metaTitle,
      metaDescription: body.metaDescription !== undefined ? body.metaDescription : existing.metaDescription,
      metaKeywords: body.metaKeywords !== undefined ? body.metaKeywords : existing.metaKeywords,
      canonicalUrl: body.canonicalUrl !== undefined ? body.canonicalUrl : existing.canonicalUrl,
      noIndex: body.noIndex !== undefined ? body.noIndex : existing.noIndex,
      noFollow: body.noFollow !== undefined ? body.noFollow : existing.noFollow,
      accessLevel: body.accessLevel !== undefined ? body.accessLevel : existing.accessLevel,
      allowedGroupIds: body.allowedGroupIds !== undefined ? body.allowedGroupIds : existing.allowedGroupIds,
    };

    // Handle tags
    if (body.tagIds !== undefined) {
      updateData.tags = {
        set: body.tagIds.map((tagId: string) => ({ id: tagId })),
      };
    }

    // Handle blocks - delete existing and recreate
    if (body.blocks !== undefined) {
      await db.articleBlock.deleteMany({ where: { articleId: id } });
      if (body.blocks.length > 0) {
        updateData.blocks = {
          create: body.blocks.map((block: { type: string; content: string; order: number }, index: number) => ({
            type: block.type,
            content: block.content,
            order: block.order ?? index,
          })),
        };
      }
    }

    // Handle custom fields - delete existing and recreate
    if (body.customFields !== undefined) {
      await db.customField.deleteMany({ where: { articleId: id } });
      if (body.customFields.length > 0) {
        updateData.customFields = {
          create: body.customFields.map((field: { key: string; value: string }) => ({
            key: field.key,
            value: field.value,
          })),
        };
      }
    }

    const article = await db.article.update({
      where: { id },
      data: updateData,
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
        action: 'update',
        message: `更新文章: ${article.title}`,
        userId: adminId,
      },
    });

    // Auto-submit to IndexNow if article was just published and auto-submit is enabled
    if (article.published && !existing.published) {
      try {
        const [keyConfig, autoSubmitConfig, siteUrlConfig, bingKeyConfig] = await Promise.all([
          db.siteConfig.findUnique({ where: { key: 'indexnow_api_key' } }),
          db.siteConfig.findUnique({ where: { key: 'indexnow_auto_submit' } }),
          db.siteConfig.findUnique({ where: { key: 'site_url' } }),
          db.siteConfig.findUnique({ where: { key: 'seo_bing_api_key' } }),
        ]);

        const siteUrl = siteUrlConfig?.value?.replace(/\/$/, '') || process.env.NEXTAUTH_URL?.replace(/\/$/, '') || 'https://zhiling.tech';
        const articleUrl = `${siteUrl}/blog/${article.slug}`;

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
            urlList: [articleUrl],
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
                message: `IndexNow自动提交: ${articleUrl}`,
                metadata: JSON.stringify({ url: articleUrl }),
              },
            }).catch(() => {});
          });
        }

        // Bing auto-submit
        if (bingKeyConfig?.value) {
          const bingApiUrl = `https://ssl.bing.com/webmaster/api.svc/json/SubmitUrl?url=${encodeURIComponent(articleUrl)}&apikey=${encodeURIComponent(bingKeyConfig.value)}`;
          fetch(bingApiUrl, { method: 'GET' })
            .then(() => {
              db.systemLog.create({
                data: {
                  level: 'info',
                  module: 'seo',
                  action: 'bing_auto_submit',
                  message: `Bing自动提交: ${articleUrl}`,
                  metadata: JSON.stringify({ url: articleUrl }),
                },
              }).catch(() => {});
            })
            .catch(() => {});
        }
      } catch {
        // Silently fail - auto-submit is not critical
      }
    }

    return NextResponse.json(article);
  } catch (error) {
    console.error('Failed to update article:', error);
    return NextResponse.json({ error: '更新文章失败' }, { status: 500 });
  }
}

export async function DELETE(
  request: Request,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const session = await getServerSession(authOptions);
    if (!session?.user) {
      return NextResponse.json({ error: '未授权，请先登录' }, { status: 401 });
    }

    const adminId = (session.user as { adminId?: string }).adminId;
    const { id } = await params;
    const { searchParams } = new URL(request.url);
    const permanent = searchParams.get('permanent') === 'true';

    if (permanent) {
      // Permanent delete
      const existing = await db.article.findUnique({ where: { id } });
      if (!existing) {
        return NextResponse.json({ error: '文章不存在' }, { status: 404 });
      }
      await db.article.delete({ where: { id } });
      await db.systemLog.create({
        data: { level: 'warn', module: 'article', action: 'permanent_delete', message: `永久删除文章: ${existing.title}`, userId: adminId },
      });
      return NextResponse.json({ message: '文章已永久删除' });
    }

    // Soft delete (move to trash)
    const existing = await db.article.findUnique({ where: { id, deletedAt: null } });
    if (!existing) {
      return NextResponse.json({ error: '文章不存在' }, { status: 404 });
    }

    const article = await db.article.update({
      where: { id },
      data: { deletedAt: new Date() },
    });

    await db.systemLog.create({
      data: { level: 'info', module: 'article', action: 'delete', message: `删除文章(移入回收站): ${existing.title}`, userId: adminId },
    });

    return NextResponse.json({ message: '文章已移入回收站', article });
  } catch (error) {
    console.error('Failed to delete article:', error);
    return NextResponse.json({ error: '删除文章失败' }, { status: 500 });
  }
}
