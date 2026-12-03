import { NextResponse } from 'next/server';
import { db } from '@/lib/db';
import { getToken } from 'next-auth/jwt';
import type { NextRequest } from 'next/server';

// Known search engine bots
const SEARCH_BOTS: Record<string, string> = {
  'Googlebot': 'Google',
  'Bingbot': 'Bing',
  'Baiduspider': 'Baidu',
  'YandexBot': 'Yandex',
  'Sogou': 'Sogou',
  '360Spider': '360',
  'DuckDuckBot': 'DuckDuckGo',
  'Slurp': 'Yahoo',
};

function identifyBot(userAgent: string): string {
  for (const [bot, name] of Object.entries(SEARCH_BOTS)) {
    if (userAgent.includes(bot)) return name;
  }
  return 'Other';
}

export async function GET(req: NextRequest) {
  try {
    const token = await getToken({ req, secret: process.env.NEXTAUTH_SECRET });
    if (!token) {
      return NextResponse.json({ error: '未授权' }, { status: 401 });
    }

    const url = new URL(req.url);
    const searchEngine = url.searchParams.get('engine') || 'all';
    const page = parseInt(url.searchParams.get('page') || '1');
    const pageSize = parseInt(url.searchParams.get('pageSize') || '20');

    // Get crawler logs from SystemLog
    const where: any = { module: 'crawler' };
    if (searchEngine !== 'all') {
      where.message = { contains: searchEngine };
    }

    const [records, total] = await Promise.all([
      db.systemLog.findMany({
        where,
        orderBy: { createdAt: 'desc' },
        skip: (page - 1) * pageSize,
        take: pageSize,
      }),
      db.systemLog.count({ where }),
    ]);

    // Get stats by search engine
    const allCrawlerLogs = await db.systemLog.findMany({
      where: { module: 'crawler' },
      select: { message: true, createdAt: true },
    });

    const engineStats: Record<string, number> = {};
    allCrawlerLogs.forEach((log) => {
      const engine = log.message.split(' - ')[0] || 'Other';
      engineStats[engine] = (engineStats[engine] || 0) + 1;
    });

    return NextResponse.json({
      records: records.map((r) => {
        const parts = r.message.split(' - ');
        return {
          id: r.id,
          engine: parts[0] || 'Unknown',
          url: parts[1] || '',
          userAgent: r.metadata ? JSON.parse(r.metadata).userAgent || '' : '',
          ip: r.ip || '',
          timestamp: r.createdAt.toISOString(),
        };
      }),
      total,
      page,
      pageSize,
      engineStats,
    });
  } catch (error) {
    console.error('Crawler records error:', error);
    return NextResponse.json({ error: '获取爬虫记录失败' }, { status: 500 });
  }
}

export async function POST(req: NextRequest) {
  try {
    const body = await req.json();
    const { userAgent, url: visitUrl, ip } = body;

    if (!userAgent) {
      return NextResponse.json({ error: 'User Agent is required' }, { status: 400 });
    }

    const engine = identifyBot(userAgent);

    // Only log known search engine bots
    if (engine === 'Other') {
      return NextResponse.json({ logged: false, reason: 'Not a known bot' });
    }

    await db.systemLog.create({
      data: {
        level: 'info',
        module: 'crawler',
        action: 'visit',
        message: `${engine} - ${visitUrl || '/'}`,
        ip: ip || null,
        metadata: JSON.stringify({ userAgent }),
      },
    });

    return NextResponse.json({ logged: true, engine });
  } catch (error) {
    console.error('Log crawler visit error:', error);
    return NextResponse.json({ error: '记录爬虫访问失败' }, { status: 500 });
  }
}
