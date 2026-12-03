import { db } from '@/lib/db';
import { NextResponse } from 'next/server';
import { getServerSession } from 'next-auth';
import { authOptions } from '@/lib/auth';

export async function GET() {
  try {
    const session = await getServerSession(authOptions);
    if (!session?.user) {
      return NextResponse.json({ error: '未授权' }, { status: 401 });
    }

    // Get visit records for the last 7 days
    const sevenDaysAgo = new Date();
    sevenDaysAgo.setDate(sevenDaysAgo.getDate() - 7);
    sevenDaysAgo.setHours(0, 0, 0, 0);

    const todayStart = new Date();
    todayStart.setHours(0, 0, 0, 0);

    const oneMonthAgo = new Date();
    oneMonthAgo.setMonth(oneMonthAgo.getMonth() - 1);

    // Visit trends - last 7 days
    const visitRecords = await db.visitRecord.findMany({
      where: {
        createdAt: { gte: sevenDaysAgo },
        isCrawler: false,
      },
      select: { createdAt: true },
    });

    // Group visits by day
    const visitTrends: { date: string; visits: number }[] = [];
    for (let i = 6; i >= 0; i--) {
      const day = new Date();
      day.setDate(day.getDate() - i);
      const dayStr = day.toISOString().split('T')[0];
      const dayStart = new Date(dayStr + 'T00:00:00.000Z');
      const dayEnd = new Date(dayStr + 'T23:59:59.999Z');
      const count = visitRecords.filter(
        (r) => r.createdAt >= dayStart && r.createdAt <= dayEnd
      ).length;
      visitTrends.push({
        date: day.toLocaleDateString('zh-CN', { month: 'short', day: 'numeric' }),
        visits: count,
      });
    }

    // Total visits
    const totalVisits = await db.visitRecord.count({ where: { isCrawler: false } });
    const todayVisits = await db.visitRecord.count({
      where: { isCrawler: false, createdAt: { gte: todayStart } },
    });

    // Category distribution (articles by category)
    const categories = await db.category.findMany({
      include: {
        _count: { select: { articles: { where: { deletedAt: null } } } },
      },
      orderBy: { articles: { _count: 'desc' } },
    });

    const categoryDistribution = categories.map((cat) => ({
      name: cat.name,
      count: cat._count.articles,
    }));

    // Add uncategorized articles
    const uncategorizedCount = await db.article.count({
      where: { categoryId: null, deletedAt: null },
    });
    if (uncategorizedCount > 0) {
      categoryDistribution.push({ name: '未分类', count: uncategorizedCount });
    }

    // Articles this month
    const articlesThisMonth = await db.article.count({
      where: { deletedAt: null, createdAt: { gte: oneMonthAgo } },
    });

    // Pages this month
    const pagesThisMonth = await db.page.count({
      where: { createdAt: { gte: oneMonthAgo } },
    });

    // Comments this month
    const commentsThisMonth = await db.comment.count({
      where: { createdAt: { gte: oneMonthAgo } },
    });

    // Pending comments
    const pendingComments = await db.comment.count({ where: { status: 'pending' } });

    return NextResponse.json({
      visitTrends,
      totalVisits,
      todayVisits,
      categoryDistribution,
      articlesThisMonth,
      pagesThisMonth,
      commentsThisMonth,
      pendingComments,
    });
  } catch (error) {
    console.error('Failed to fetch dashboard stats:', error);
    return NextResponse.json({ error: '获取统计数据失败' }, { status: 500 });
  }
}
