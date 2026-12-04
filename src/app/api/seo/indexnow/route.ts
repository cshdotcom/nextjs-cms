import { NextResponse } from 'next/server';
import { db } from '@/lib/db';
import { getToken } from 'next-auth/jwt';
import type { NextRequest } from 'next/server';
import { getSiteUrl } from '@/lib/site-url';

const INDEXNOW_ENDPOINTS = [
  'https://api.indexnow.org/indexnow',
  'https://www.bing.com/indexnow',
  'https://searchengines.yandex.ru/indexnow',
  'https://api.search.yahoo.com/indexnow',
];

interface IndexNowPayload {
  host: string;
  key: string;
  keyLocation: string;
  urlList: string[];
}

async function submitToIndexNow(
  key: string,
  siteUrl: string,
  urls: string[]
): Promise<{ endpoint: string; success: boolean; status?: number; error?: string }[]> {
  const host = siteUrl.replace(/^https?:\/\//, '').replace(/\/$/, '');
  // IndexNow protocol: the key file must be hosted at the site root,
  // i.e. {siteUrl}/{key}.txt (served via a middleware rewrite to
  // /api/indexnow/key.txt).
  const keyLocation = `${siteUrl.replace(/\/$/, '')}/${key}.txt`;

  const payload: IndexNowPayload = {
    host,
    key,
    keyLocation,
    urlList: urls,
  };

  const results = await Promise.allSettled(
    INDEXNOW_ENDPOINTS.map(async (endpoint) => {
      try {
        const res = await fetch(endpoint, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify(payload),
        });
        return {
          endpoint,
          success: res.ok || res.status === 202 || res.status === 200,
          status: res.status,
        };
      } catch (err: any) {
        return {
          endpoint,
          success: false,
          error: err.message || 'Network error',
        };
      }
    })
  );

  return results.map((r) => {
    if (r.status === 'fulfilled') return r.value;
    return { endpoint: 'unknown', success: false, error: 'Promise rejected' };
  });
}

// GET - Get IndexNow configuration and status
export async function GET(req: NextRequest) {
  try {
    const token = await getToken({ req, secret: process.env.NEXTAUTH_SECRET });
    if (!token) {
      return NextResponse.json({ error: '未授权' }, { status: 401 });
    }

    const configs = await db.siteConfig.findMany({
      where: {
        key: {
          in: [
            'indexnow_api_key',
            'indexnow_auto_submit',
            'site_url',
            'sitemap_changefreq',
            'sitemap_priority_articles',
            'sitemap_priority_pages',
            'sitemap_priority_categories',
            'sitemap_priority_tags',
            'robots_allow_crawling',
            'robots_custom_disallow',
            'robots_custom_text',
            'seo_google_verify',
            'seo_bing_verify',
            'seo_baidu_verify',
          ],
        },
      },
    });

    const configMap: Record<string, string> = {};
    configs.forEach((c) => {
      configMap[c.key] = c.value;
    });

    // Generate a default key if not set
    if (!configMap.indexnow_api_key) {
      configMap.indexnow_api_key = '';
    }

    // Get count of indexable URLs
    const [publishedArticles, publishedPages] = await Promise.all([
      db.article.count({ where: { published: true, deletedAt: null, noIndex: false } }),
      db.page.count({ where: { published: true, noIndex: false } }),
    ]);

    const [totalArticles, totalPages] = await Promise.all([
      db.article.count({ where: { published: true, deletedAt: null } }),
      db.page.count({ where: { published: true } }),
    ]);

    const categories = await db.category.count();
    const tags = await db.tag.count();

    return NextResponse.json({
      config: configMap,
      stats: {
        indexableArticles: publishedArticles,
        indexablePages: publishedPages,
        totalArticles,
        totalPages,
        categories,
        tags,
        totalIndexable: publishedArticles + publishedPages + categories + tags + 3, // +3 for static pages
      },
      endpoints: INDEXNOW_ENDPOINTS,
    });
  } catch (error) {
    console.error('IndexNow GET error:', error);
    return NextResponse.json({ error: '获取IndexNow配置失败' }, { status: 500 });
  }
}

// POST - Submit URLs to IndexNow
export async function POST(req: NextRequest) {
  try {
    const token = await getToken({ req, secret: process.env.NEXTAUTH_SECRET });
    if (!token) {
      return NextResponse.json({ error: '未授权' }, { status: 401 });
    }

    const body = await req.json();
    const { urls, submitAll } = body as { urls?: string[]; submitAll?: boolean };

    // Get API key
    const keyConfig = await db.siteConfig.findUnique({
      where: { key: 'indexnow_api_key' },
    });
    const apiKey = keyConfig?.value;

    if (!apiKey) {
      return NextResponse.json(
        { error: '请先设置 IndexNow API Key' },
        { status: 400 }
      );
    }

    // Get site URL
    const siteUrl = await getSiteUrl();

    let submitUrls: string[] = [];

    if (submitAll) {
      // Submit all published, indexable URLs
      const [articles, pages, categories, tags] = await Promise.all([
        db.article.findMany({
          where: { published: true, deletedAt: null, noIndex: false },
          select: { slug: true },
        }),
        db.page.findMany({
          where: { published: true, noIndex: false },
          select: { slug: true },
        }),
        db.category.findMany({ select: { slug: true } }),
        db.tag.findMany({ select: { slug: true } }),
      ]);

      submitUrls = [
        siteUrl,
        `${siteUrl}/blog`,
        `${siteUrl}/archive`,
        ...articles.map((a) => `${siteUrl}/blog/${a.slug}`),
        ...pages
          .filter((p) => p.slug !== 'home')
          .map((p) => `${siteUrl}/${p.slug}`),
        ...categories.map((c) => `${siteUrl}/category/${c.slug}`),
        ...tags.map((t) => `${siteUrl}/tag/${t.slug}`),
      ];
    } else if (urls && Array.isArray(urls)) {
      submitUrls = urls.map((url) => {
        // If relative URL, prepend site URL
        if (url.startsWith('/')) return `${siteUrl}${url}`;
        return url;
      });
    } else {
      return NextResponse.json(
        { error: '请提供要提交的URL列表' },
        { status: 400 }
      );
    }

    if (submitUrls.length === 0) {
      return NextResponse.json(
        { error: '没有可提交的URL' },
        { status: 400 }
      );
    }

    // IndexNow has a limit of 10,000 URLs per request
    if (submitUrls.length > 10000) {
      submitUrls = submitUrls.slice(0, 10000);
    }

    const results = await submitToIndexNow(apiKey, siteUrl, submitUrls);

    // Log the submission
    await db.systemLog.create({
      data: {
        level: 'info',
        module: 'seo',
        action: 'indexnow_submit',
        message: `IndexNow提交: ${submitUrls.length}个URL`,
        metadata: JSON.stringify({
          urlCount: submitUrls.length,
          results: results.map((r) => ({
            endpoint: r.endpoint,
            success: r.success,
          })),
        }),
      },
    });

    const successCount = results.filter((r) => r.success).length;

    return NextResponse.json({
      success: successCount > 0,
      submitted: submitUrls.length,
      results,
      message: `成功向 ${successCount}/${results.length} 个搜索引擎提交了 ${submitUrls.length} 个URL`,
    });
  } catch (error) {
    console.error('IndexNow POST error:', error);
    return NextResponse.json(
      { error: '提交IndexNow失败' },
      { status: 500 }
    );
  }
}

// PUT - Save IndexNow configuration
export async function PUT(req: NextRequest) {
  try {
    const token = await getToken({ req, secret: process.env.NEXTAUTH_SECRET });
    if (!token) {
      return NextResponse.json({ error: '未授权' }, { status: 401 });
    }

    const body = await req.json();
    const {
      indexnow_api_key,
      indexnow_auto_submit,
      sitemap_changefreq,
      sitemap_priority_articles,
      sitemap_priority_pages,
      sitemap_priority_categories,
      sitemap_priority_tags,
      robots_allow_crawling,
      robots_custom_disallow,
      robots_custom_text,
    } = body;

    const configsToUpsert: Record<string, string> = {};

    if (indexnow_api_key !== undefined)
      configsToUpsert['indexnow_api_key'] = indexnow_api_key;
    if (indexnow_auto_submit !== undefined)
      configsToUpsert['indexnow_auto_submit'] = String(indexnow_auto_submit);
    if (sitemap_changefreq !== undefined)
      configsToUpsert['sitemap_changefreq'] = sitemap_changefreq;
    if (sitemap_priority_articles !== undefined)
      configsToUpsert['sitemap_priority_articles'] = sitemap_priority_articles;
    if (sitemap_priority_pages !== undefined)
      configsToUpsert['sitemap_priority_pages'] = sitemap_priority_pages;
    if (sitemap_priority_categories !== undefined)
      configsToUpsert['sitemap_priority_categories'] =
        sitemap_priority_categories;
    if (sitemap_priority_tags !== undefined)
      configsToUpsert['sitemap_priority_tags'] = sitemap_priority_tags;
    if (robots_allow_crawling !== undefined)
      configsToUpsert['robots_allow_crawling'] = String(robots_allow_crawling);
    if (robots_custom_disallow !== undefined)
      configsToUpsert['robots_custom_disallow'] = robots_custom_disallow;
    if (robots_custom_text !== undefined)
      configsToUpsert['robots_custom_text'] = robots_custom_text;

    for (const [key, value] of Object.entries(configsToUpsert)) {
      await db.siteConfig.upsert({
        where: { key },
        update: { value },
        create: { key, value },
      });
    }

    return NextResponse.json({ success: true });
  } catch (error) {
    console.error('IndexNow PUT error:', error);
    return NextResponse.json(
      { error: '保存IndexNow配置失败' },
      { status: 500 }
    );
  }
}

// Generate a random IndexNow key
export async function PATCH(req: NextRequest) {
  try {
    const token = await getToken({ req, secret: process.env.NEXTAUTH_SECRET });
    if (!token) {
      return NextResponse.json({ error: '未授权' }, { status: 401 });
    }

    // Generate a random key
    const chars = 'abcdefghijklmnopqrstuvwxyz0123456789';
    let key = '';
    for (let i = 0; i < 32; i++) {
      key += chars.charAt(Math.floor(Math.random() * chars.length));
    }

    await db.siteConfig.upsert({
      where: { key: 'indexnow_api_key' },
      update: { value: key },
      create: { key: 'indexnow_api_key', value: key },
    });

    return NextResponse.json({ key });
  } catch (error) {
    console.error('IndexNow PATCH error:', error);
    return NextResponse.json(
      { error: '生成IndexNow Key失败' },
      { status: 500 }
    );
  }
}
