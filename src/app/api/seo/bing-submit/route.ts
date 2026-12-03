import { NextResponse } from 'next/server';
import { db } from '@/lib/db';
import { getToken } from 'next-auth/jwt';
import type { NextRequest } from 'next/server';
import { getSiteUrl } from '@/lib/site-url';

/**
 * POST /api/seo/bing-submit
 * 
 * Submit URLs to Bing Webmaster API for indexing.
 * Uses the Bing Webmaster Submit URL API endpoint:
 * https://ssl.bing.com/webmaster/api.svc/json/SubmitUrl?url={url}&apikey={apikey}
 * 
 * Also supports auto-submit when articles are published.
 */
export async function POST(req: NextRequest) {
  try {
    const token = await getToken({ req, secret: process.env.NEXTAUTH_SECRET });
    if (!token) {
      return NextResponse.json({ error: '未授权' }, { status: 401 });
    }

    const body = await req.json();
    const { urls, submitAll } = body as { urls?: string[]; submitAll?: boolean };

    // Get Bing API key
    const bingKeyConfig = await db.siteConfig.findUnique({
      where: { key: 'seo_bing_api_key' },
    });
    const bingApiKey = bingKeyConfig?.value;

    if (!bingApiKey) {
      return NextResponse.json(
        { error: '请先在站点设置中配置 Bing API Key (seo_bing_api_key)' },
        { status: 400 }
      );
    }

    const siteUrl = await getSiteUrl();

    let submitUrls: string[] = [];

    if (submitAll) {
      // Submit all published, indexable URLs
      const [articles, pages] = await Promise.all([
        db.article.findMany({
          where: { published: true, deletedAt: null, noIndex: false },
          select: { slug: true },
        }),
        db.page.findMany({
          where: { published: true, noIndex: false },
          select: { slug: true },
        }),
      ]);

      submitUrls = [
        siteUrl,
        `${siteUrl}/blog`,
        ...articles.map((a) => `${siteUrl}/blog/${a.slug}`),
        ...pages
          .filter((p) => p.slug !== 'home')
          .map((p) => `${siteUrl}/${p.slug}`),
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

    // Bing API has a daily limit. Submit URLs one by one with the Bing API.
    // Endpoint: https://ssl.bing.com/webmaster/api.svc/json/SubmitUrl?url={url}&apikey={apikey}
    const results: { url: string; success: boolean; status?: number; error?: string }[] = [];

    for (const url of submitUrls) {
      try {
        const bingApiUrl = `https://ssl.bing.com/webmaster/api.svc/json/SubmitUrl?url=${encodeURIComponent(url)}&apikey=${encodeURIComponent(bingApiKey)}`;
        const res = await fetch(bingApiUrl, {
          method: 'GET',
          headers: {
            'Content-Type': 'application/json; charset=utf-8',
          },
        });

        results.push({
          url,
          success: res.ok || res.status === 200,
          status: res.status,
        });
      } catch (err: unknown) {
        const message = err instanceof Error ? err.message : 'Network error';
        results.push({
          url,
          success: false,
          error: message,
        });
      }
    }

    // Log the submission
    await db.systemLog.create({
      data: {
        level: 'info',
        module: 'seo',
        action: 'bing_submit',
        message: `Bing提交: ${submitUrls.length}个URL`,
        metadata: JSON.stringify({
          urlCount: submitUrls.length,
          successCount: results.filter((r) => r.success).length,
          failCount: results.filter((r) => !r.success).length,
        }),
      },
    });

    const successCount = results.filter((r) => r.success).length;
    const failCount = results.filter((r) => !r.success).length;

    return NextResponse.json({
      success: successCount > 0,
      submitted: submitUrls.length,
      successCount,
      failCount,
      results,
      message: `Bing 提交完成: ${successCount} 成功, ${failCount} 失败, 共 ${submitUrls.length} 个URL`,
    });
  } catch (error) {
    console.error('Bing submit error:', error);
    return NextResponse.json(
      { error: 'Bing提交失败' },
      { status: 500 }
    );
  }
}
