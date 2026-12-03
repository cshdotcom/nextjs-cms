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

    // Daily comment trend (last 7 days)
    const now = new Date();
    const sevenDaysAgo = new Date(now);
    sevenDaysAgo.setDate(sevenDaysAgo.getDate() - 6);
    sevenDaysAgo.setHours(0, 0, 0, 0);

    const comments = await db.comment.findMany({
      where: {
        createdAt: { gte: sevenDaysAgo },
      },
      select: {
        createdAt: true,
        status: true,
        spamScore: true,
        adminId: true,
      },
    });

    // Build daily trend
    const dailyTrend: { date: string; total: number; spam: number; approved: number }[] = [];
    for (let i = 6; i >= 0; i--) {
      const day = new Date(now);
      day.setDate(day.getDate() - i);
      day.setHours(0, 0, 0, 0);
      const nextDay = new Date(day);
      nextDay.setDate(nextDay.getDate() + 1);

      const dayComments = comments.filter(c => {
        const d = new Date(c.createdAt);
        return d >= day && d < nextDay;
      });

      dailyTrend.push({
        date: day.toISOString().split('T')[0],
        total: dayComments.length,
        spam: dayComments.filter(c => c.status === 'spam').length,
        approved: dayComments.filter(c => c.status === 'approved').length,
      });
    }

    // Spam detection rate
    const totalComments = await db.comment.count();
    const spamComments = await db.comment.count({ where: { status: 'spam' } });
    const spamDetectionRate = totalComments > 0 ? Math.round((spamComments / totalComments) * 100) : 0;

    // Average response time for admin replies
    // Find admin replies that are replies to non-admin comments and calculate time difference
    const adminReplies = await db.comment.findMany({
      where: {
        adminId: { not: null },
        parentId: { not: null },
      },
      select: {
        createdAt: true,
        parentId: true,
      },
      take: 100,
      orderBy: { createdAt: 'desc' },
    });

    let totalResponseTime = 0;
    let responseCount = 0;

    for (const reply of adminReplies) {
      if (!reply.parentId) continue;
      const parent = await db.comment.findUnique({
        where: { id: reply.parentId },
        select: { createdAt: true },
      });
      if (parent) {
        const diffMs = new Date(reply.createdAt).getTime() - new Date(parent.createdAt).getTime();
        if (diffMs >= 0) {
          totalResponseTime += diffMs;
          responseCount++;
        }
      }
    }

    const avgResponseTimeMs = responseCount > 0 ? Math.round(totalResponseTime / responseCount) : 0;
    const avgResponseHours = Math.round(avgResponseTimeMs / (1000 * 60 * 60) * 10) / 10;

    return NextResponse.json({
      dailyTrend,
      spamDetectionRate,
      totalComments,
      spamComments,
      avgResponseHours,
    });
  } catch (error) {
    console.error('Failed to fetch comment stats:', error);
    return NextResponse.json({ error: '获取评论统计失败' }, { status: 500 });
  }
}
