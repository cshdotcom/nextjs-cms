import { NextResponse } from 'next/server';
import { db } from '@/lib/db';
import { getToken } from 'next-auth/jwt';
import type { NextRequest } from 'next/server';

export async function GET(req: NextRequest) {
  try {
    const token = await getToken({ req, secret: process.env.NEXTAUTH_SECRET });
    if (!token) {
      return NextResponse.json({ error: '未授权' }, { status: 401 });
    }

    // Check various SEO settings
    const configs = await db.siteConfig.findMany({
      where: {
        key: {
          in: [
            'site_description', 'site_keywords', 'seo_allow_crawling',
            'seo_google_verify', 'seo_bing_verify', 'seo_baidu_verify',
          ],
        },
      },
    });

    const configMap = Object.fromEntries(configs.map((c) => [c.key, c.value]));

    // Count published content
    const [publishedArticles, publishedPages] = await Promise.all([
      db.article.count({ where: { published: true, deletedAt: null } }),
      db.page.count({ where: { published: true } }),
    ]);

    // Determine HTTPS - check x-forwarded-proto header or assume true in production
    const forwardedProto = req.headers.get('x-forwarded-proto');
    const isHttps = forwardedProto === 'https' || process.env.NODE_ENV === 'production';

    const overview = {
      https: {
        enabled: isHttps,
        label: isHttps ? '已启用 HTTPS' : '未启用 HTTPS',
        status: isHttps ? 'ok' : 'warning',
      },
      siteDescription: {
        set: !!configMap.site_description && configMap.site_description.length > 0,
        value: configMap.site_description || '',
        label: configMap.site_description ? '已设置网站描述' : '未设置网站描述',
        status: configMap.site_description ? 'ok' : 'warning',
        tip: configMap.site_description ? '' : '网站描述会影响网站的 SEO',
      },
      sitemap: {
        status: 'ok',
        label: '正常',
        url: '/sitemap.xml',
      },
      robots: {
        status: 'ok',
        label: '正常',
        url: '/robots.txt',
      },
      crawling: {
        allowed: configMap.seo_allow_crawling !== 'false',
        label: configMap.seo_allow_crawling !== 'false' ? '可被搜索引擎抓取' : '不可被搜索引擎抓取',
        status: configMap.seo_allow_crawling !== 'false' ? 'ok' : 'warning',
        tip: configMap.seo_allow_crawling === 'false' ? '请在设置中检查是否允许搜索引擎抓取' : '',
      },
      searchEngineVerification: {
        google: !!configMap.seo_google_verify,
        bing: !!configMap.seo_bing_verify,
        baidu: !!configMap.seo_baidu_verify,
      },
      contentStats: {
        publishedArticles,
        publishedPages,
        total: publishedArticles + publishedPages,
      },
    };

    return NextResponse.json(overview);
  } catch (error) {
    console.error('SEO overview error:', error);
    return NextResponse.json({ error: '获取SEO概览失败' }, { status: 500 });
  }
}
