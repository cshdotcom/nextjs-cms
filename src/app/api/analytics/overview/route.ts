import { NextResponse } from 'next/server';
import { db } from '@/lib/db';
import { getServerSession } from 'next-auth';
import { authOptions } from '@/lib/auth';

export async function GET() {
  try {
    const session = await getServerSession(authOptions);
    if (!session?.user) {
      return NextResponse.json({ error: '未授权' }, { status: 401 });
    }

    const now = new Date();
    const todayStart = new Date(now.getFullYear(), now.getMonth(), now.getDate());
    const weekStart = new Date(todayStart);
    weekStart.setDate(weekStart.getDate() - weekStart.getDay());
    const monthStart = new Date(now.getFullYear(), now.getMonth(), 1);

    // Counts for different time periods
    const [todayVisits, weekVisits, monthVisits, totalVisits] = await Promise.all([
      db.visitRecord.count({ where: { createdAt: { gte: todayStart } } }),
      db.visitRecord.count({ where: { createdAt: { gte: weekStart } } }),
      db.visitRecord.count({ where: { createdAt: { gte: monthStart } } }),
      db.visitRecord.count(),
    ]);

    // Today's unique visitors (by IP)
    const todayUniqueVisitors = await db.visitRecord.findMany({
      where: { createdAt: { gte: todayStart } },
      select: { ip: true },
      distinct: ['ip'],
    });

    // Top pages (today)
    const topPagesRaw = await db.visitRecord.groupBy({
      by: ['path'],
      _count: { path: true },
      where: { createdAt: { gte: todayStart } },
      orderBy: { _count: { path: 'desc' } },
      take: 10,
    });

    // Top pages (all time)
    const topPagesAllTime = await db.visitRecord.groupBy({
      by: ['path'],
      _count: { path: true },
      orderBy: { _count: { path: 'desc' } },
      take: 10,
    });

    // Top referrers
    const topReferrers = await db.visitRecord.groupBy({
      by: ['referer'],
      _count: { referer: true },
      where: { referer: { not: null, not: '' }, createdAt: { gte: monthStart } },
      orderBy: { _count: { referer: 'desc' } },
      take: 10,
    });

    // Crawler activity (this month)
    const crawlerVisits = await db.visitRecord.findMany({
      where: { isCrawler: true, createdAt: { gte: monthStart } },
      select: { crawlerName: true, createdAt: true },
    });

    const crawlerStats: Record<string, number> = {};
    crawlerVisits.forEach((v) => {
      const name = v.crawlerName || 'Unknown';
      crawlerStats[name] = (crawlerStats[name] || 0) + 1;
    });

    // Geographic distribution (this month)
    const geoRaw = await db.visitRecord.findMany({
      where: { country: { not: null }, createdAt: { gte: monthStart } },
      select: { country: true, city: true },
    });

    const countryStats: Record<string, number> = {};
    const cityStats: Record<string, number> = {};
    geoRaw.forEach((v) => {
      if (v.country) {
        countryStats[v.country] = (countryStats[v.country] || 0) + 1;
      }
      if (v.city) {
        cityStats[v.city] = (cityStats[v.city] || 0) + 1;
      }
    });

    // Visit trend (last 30 days)
    const thirtyDaysAgo = new Date(todayStart);
    thirtyDaysAgo.setDate(thirtyDaysAgo.getDate() - 29);

    const recentVisits = await db.visitRecord.findMany({
      where: { createdAt: { gte: thirtyDaysAgo } },
      select: { createdAt: true },
    });

    // Build daily trend data
    const trendData: Array<{ date: string; visits: number }> = [];
    for (let i = 29; i >= 0; i--) {
      const day = new Date(todayStart);
      day.setDate(day.getDate() - i);
      const dayEnd = new Date(day);
      dayEnd.setDate(dayEnd.getDate() + 1);

      const dayKey = day.toISOString().split('T')[0];
      const count = recentVisits.filter(
        (v) => v.createdAt >= day && v.createdAt < dayEnd
      ).length;

      trendData.push({ date: dayKey, visits: count });
    }

    // Today's crawler count
    const todayCrawlerCount = await db.visitRecord.count({
      where: { isCrawler: true, createdAt: { gte: todayStart } },
    });

    // Blocked IPs count
    const blockedIpCount = await db.ipBlacklist.count();

    return NextResponse.json({
      todayVisits,
      weekVisits,
      monthVisits,
      totalVisits,
      todayUniqueVisitors: todayUniqueVisitors.length,
      todayCrawlerCount,
      topPages: topPagesRaw.map((p) => ({ path: p.path, count: p._count.path })),
      topPagesAllTime: topPagesAllTime.map((p) => ({ path: p.path, count: p._count.path })),
      topReferrers: topReferrers.map((r) => ({ referer: r.referer || '', count: r._count.referer })),
      crawlerStats,
      countryStats,
      cityStats,
      trendData,
      blockedIpCount,
    });
  } catch (error) {
    console.error('Analytics overview error:', error);
    return NextResponse.json({ error: '获取统计数据失败' }, { status: 500 });
  }
}
