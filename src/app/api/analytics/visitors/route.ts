import { NextResponse } from 'next/server';
import { db } from '@/lib/db';
import { getServerSession } from 'next-auth';
import { authOptions } from '@/lib/auth';
import type { NextRequest } from 'next/server';

/**
 * Mask an IP address for privacy before exposing it in API responses.
 * IPv4: keeps first two octets (e.g. 203.0.*.*)
 * IPv6: keeps the first two hextets (e.g. 2001:db8:*)
 */
function maskIp(ip: string): string {
  if (!ip) return '';
  if (ip.includes(':')) {
    const parts = ip.split(':');
    return `${parts[0]}:${parts[1] || ''}:*`;
  }
  const parts = ip.split('.');
  if (parts.length === 4) {
    return `${parts[0]}.${parts[1]}.*.*`;
  }
  return '*';
}

// GET /api/analytics/visitors - Recent visitors (admin only)
// Used by the admin dashboard "最近访客" widget.
export async function GET(request: NextRequest) {
  try {
    const session = await getServerSession(authOptions);
    if (!session?.user) {
      return NextResponse.json({ error: '未授权' }, { status: 401 });
    }

    const url = new URL(request.url);
    const limitParam = parseInt(url.searchParams.get('limit') || '10', 10);
    // Clamp limit to a sane range
    const limit = Number.isFinite(limitParam) ? Math.min(Math.max(limitParam, 1), 100) : 10;

    // Real visitors only - crawlers are tracked separately
    const where = { isCrawler: false };

    const [records, total] = await Promise.all([
      db.visitRecord.findMany({
        where,
        orderBy: { createdAt: 'desc' },
        take: limit,
        select: {
          id: true,
          ip: true,
          path: true,
          referer: true,
          country: true,
          city: true,
          userAgent: true,
          createdAt: true,
        },
      }),
      db.visitRecord.count({ where }),
    ]);

    const visitors = records.map((r) => ({
      id: r.id,
      path: r.path,
      referrer: r.referer || null,
      ip: maskIp(r.ip),
      country: r.country || null,
      city: r.city || null,
      userAgent: r.userAgent || null,
      visitedAt: r.createdAt.toISOString(),
    }));

    return NextResponse.json({
      // `data` is kept as an alias of `visitors` for backwards compatibility
      // with the dashboard widget, which reads `response.data`.
      visitors,
      data: visitors,
      total,
    });
  } catch (error) {
    console.error('Analytics visitors error:', error);
    return NextResponse.json({ error: '获取访客记录失败' }, { status: 500 });
  }
}
