import { db } from '@/lib/db';
import { NextResponse } from 'next/server';
import { getServerSession } from 'next-auth';
import { authOptions } from '@/lib/auth';
import fs from 'fs';
import path from 'path';

export async function GET() {
  try {
    const session = await getServerSession(authOptions);
    if (!session?.user) {
      return NextResponse.json({ error: '未授权，请先登录' }, { status: 401 });
    }

    // Total counts
    const [totalArticles, totalPages, totalComments, totalMedia, publishedArticles, draftArticles] =
      await Promise.all([
        db.article.count({ where: { deletedAt: null } }),
        db.page.count(),
        db.comment.count(),
        db.media.count(),
        db.article.count({ where: { published: true, deletedAt: null } }),
        db.article.count({ where: { published: false, deletedAt: null } }),
      ]);

    // Recent articles
    const recentArticles = await db.article.findMany({
      where: { deletedAt: null },
      take: 5,
      orderBy: { createdAt: 'desc' },
      include: {
        author: { select: { id: true, name: true, username: true } },
        category: { select: { id: true, name: true, slug: true } },
      },
    });

    // Recent comments
    const recentComments = await db.comment.findMany({
      take: 5,
      orderBy: { createdAt: 'desc' },
      include: {
        article: { select: { id: true, title: true, slug: true } },
      },
    });

    // Comment status counts
    const [pendingComments, approvedComments, spamComments] = await Promise.all([
      db.comment.count({ where: { status: 'pending' } }),
      db.comment.count({ where: { status: 'approved' } }),
      db.comment.count({ where: { status: 'spam' } }),
    ]);

    // System info
    let dbSize = 0;
    try {
      const dbPath = path.join(process.cwd(), 'db', 'dev.db');
      if (fs.existsSync(dbPath)) {
        const stats = fs.statSync(dbPath);
        dbSize = stats.size;
      }
    } catch {
      // Ignore error
    }

    const systemInfo = {
      nodeVersion: process.version,
      platform: process.platform,
      dbSize,
      uptime: process.uptime(),
      memoryUsage: process.memoryUsage(),
      env: process.env.NODE_ENV || 'development',
    };

    return NextResponse.json({
      stats: {
        totalArticles,
        totalPages,
        totalComments,
        totalMedia,
        publishedArticles,
        draftArticles,
        pendingComments,
        approvedComments,
        spamComments,
      },
      recentArticles,
      recentComments,
      systemInfo,
    });
  } catch (error) {
    console.error('Failed to fetch dashboard stats:', error);
    return NextResponse.json({ error: '获取仪表盘数据失败' }, { status: 500 });
  }
}
