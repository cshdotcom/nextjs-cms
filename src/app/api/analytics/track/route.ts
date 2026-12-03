import { NextResponse } from 'next/server';
import { db } from '@/lib/db';
import { detectCrawler } from '@/lib/crawler-detect';
import type { NextRequest } from 'next/server';

export async function POST(request: NextRequest) {
  try {
    const body = await request.json();
    const { path, referer, sessionId, userId } = body;

    // Get IP from headers (may be proxied)
    const ip = request.headers.get('x-forwarded-for')?.split(',')[0]?.trim()
      || request.headers.get('x-real-ip')
      || 'unknown';
    const userAgent = request.headers.get('user-agent') || '';

    // Detect crawler
    const { isCrawler, crawlerName } = detectCrawler(userAgent);

    // Create visit record
    const record = await db.visitRecord.create({
      data: {
        ip,
        userAgent,
        path: path || '/',
        referer: referer || null,
        isCrawler,
        crawlerName,
        sessionId: sessionId || null,
        userId: userId || null,
      },
    });

    return NextResponse.json({ id: record.id, isCrawler, crawlerName });
  } catch (error) {
    console.error('Track visit error:', error);
    return NextResponse.json({ error: '记录访问失败' }, { status: 500 });
  }
}
