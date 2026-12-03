import { NextResponse } from 'next/server';
import { getServerSession } from 'next-auth';
import { authOptions } from '@/lib/auth';
import { db } from '@/lib/db';

interface SubmissionResult {
  service: string;
  url: string;
  status: 'success' | 'failed' | 'skipped';
  message: string;
  statusCode?: number;
}

// Known RSS aggregation service endpoints
const RSS_SERVICES = [
  {
    name: 'Google Feedburner',
    url: 'https://feedburner.google.com/fb/a/pingSubmit',
    method: 'GET',
    buildUrl: (feedUrl: string) => `https://feedburner.google.com/fb/a/pingSubmit?bloglink=${encodeURIComponent(feedUrl)}`,
  },
  {
    name: 'Ping-o-Matic',
    url: 'http://rpc.pingomatic.com/',
    method: 'POST',
    buildXmlRpc: (feedUrl: string, siteName: string, siteUrl: string) =>
      `<?xml version="1.0" encoding="UTF-8"?>
<methodCall>
  <methodName>weblogUpdates.ping</methodName>
  <params>
    <param><value>${siteName}</value></param>
    <param><value>${siteUrl}</value></param>
    <param><value>${feedUrl}</value></param>
  </params>
</methodCall>`,
  },
  {
    name: 'Blogsearch.google.com',
    url: 'http://blogsearch.google.com/ping/RPC2',
    method: 'POST',
    buildXmlRpc: (feedUrl: string, siteName: string, siteUrl: string) =>
      `<?xml version="1.0" encoding="UTF-8"?>
<methodCall>
  <methodName>weblogUpdates.extendedPing</methodName>
  <params>
    <param><value>${siteName}</value></param>
    <param><value>${siteUrl}</value></param>
    <param><value>${feedUrl}</value></param>
  </params>
</methodCall>`,
  },
  {
    name: 'Baidu Ping',
    url: 'http://ping.baidu.com/ping/RPC2',
    method: 'POST',
    buildXmlRpc: (feedUrl: string, siteName: string, siteUrl: string) =>
      `<?xml version="1.0" encoding="UTF-8"?>
<methodCall>
  <methodName>weblogUpdates.extendedPing</methodName>
  <params>
    <param><value>${siteName}</value></param>
    <param><value>${siteUrl}</value></param>
    <param><value>${siteUrl}</value></param>
    <param><value>${feedUrl}</value></param>
  </params>
</methodCall>`,
  },
  {
    name: 'Feedly',
    url: 'https://cloud.feedly.com/v3/feeds/',
    method: 'GET',
    buildUrl: (feedUrl: string) => `https://cloud.feedly.com/v3/feeds/feed%2F${encodeURIComponent(feedUrl)}`,
  },
  {
    name: 'RSS Hub',
    url: 'https://rsshub.app/',
    method: 'GET',
    buildUrl: (feedUrl: string) => `https://rsshub.app/submit?url=${encodeURIComponent(feedUrl)}`,
  },
];

// POST /api/seo/rss-submit - Submit RSS feed to directories
export async function POST(request: Request) {
  try {
    const session = await getServerSession(authOptions);
    if (!session?.user) {
      return NextResponse.json({ error: '未授权，请先登录' }, { status: 401 });
    }

    const role = (session.user as { role?: string }).role;
    if (role !== 'superadmin' && role !== 'admin') {
      return NextResponse.json({ error: '无权执行此操作' }, { status: 403 });
    }

    const body = await request.json();
    let { feedUrl } = body;

    // If no feedUrl provided, construct from site config
    if (!feedUrl) {
      const configRes = await db.siteConfig.findMany();
      const config: Record<string, string> = {};
      for (const c of configRes) config[c.key] = c.value;

      const siteUrl = config.site_url || 'https://example.com';
      feedUrl = `${siteUrl}/api/rss`;
    }

    // Validate feedUrl format
    if (!feedUrl.startsWith('http://') && !feedUrl.startsWith('https://')) {
      return NextResponse.json({ error: 'RSS订阅地址格式不正确' }, { status: 400 });
    }

    // Get site config for site name and URL
    const configRes = await db.siteConfig.findMany();
    const config: Record<string, string> = {};
    for (const c of configRes) config[c.key] = c.value;

    const siteName = config.site_name || 'My CMS';
    const siteUrl = config.site_url || 'https://example.com';

    // Submit to all services
    const results: SubmissionResult[] = [];

    for (const service of RSS_SERVICES) {
      try {
        let response: Response;

        if (service.method === 'GET' && 'buildUrl' in service) {
          const targetUrl = service.buildUrl(feedUrl);
          response = await fetch(targetUrl, {
            method: 'GET',
            headers: { 'User-Agent': 'CMS-RSS-Submitter/1.0' },
            signal: AbortSignal.timeout(10000), // 10s timeout
          });
        } else if (service.method === 'POST' && 'buildXmlRpc' in service) {
          const xmlPayload = service.buildXmlRpc(feedUrl, siteName, siteUrl);
          response = await fetch(service.url, {
            method: 'POST',
            headers: {
              'Content-Type': 'text/xml; charset=utf-8',
              'User-Agent': 'CMS-RSS-Submitter/1.0',
            },
            body: xmlPayload,
            signal: AbortSignal.timeout(10000),
          });
        } else {
          results.push({
            service: service.name,
            url: service.url,
            status: 'skipped',
            message: '不支持的服务类型',
          });
          continue;
        }

        if (response.ok) {
          results.push({
            service: service.name,
            url: service.url,
            status: 'success',
            message: '提交成功',
            statusCode: response.status,
          });
        } else {
          results.push({
            service: service.name,
            url: service.url,
            status: 'failed',
            message: `服务返回 ${response.status}`,
            statusCode: response.status,
          });
        }
      } catch (err) {
        const errorMessage = err instanceof Error ? err.message : '未知错误';
        results.push({
          service: service.name,
          url: service.url,
          status: 'failed',
          message: `请求失败: ${errorMessage}`,
        });
      }
    }

    // Log the submission
    try {
      await db.systemLog.create({
        data: {
          level: 'info',
          module: 'seo',
          action: 'rss_submit',
          message: `RSS提交: ${feedUrl} - 成功: ${results.filter(r => r.status === 'success').length}/${results.length}`,
          userId: (session.user as { adminId?: string }).adminId,
        },
      });
    } catch {
      // Ignore logging errors
    }

    const successCount = results.filter(r => r.status === 'success').length;
    const failedCount = results.filter(r => r.status === 'failed').length;

    return NextResponse.json({
      feedUrl,
      results,
      summary: {
        total: results.length,
        success: successCount,
        failed: failedCount,
        skipped: results.filter(r => r.status === 'skipped').length,
      },
    });
  } catch (error) {
    console.error('Failed to submit RSS:', error);
    return NextResponse.json({ error: 'RSS提交失败' }, { status: 500 });
  }
}
