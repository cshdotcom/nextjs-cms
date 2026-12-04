import { NextResponse } from 'next/server';
import { getServerSession } from 'next-auth';
import { timingSafeEqual } from 'crypto';
import { authOptions } from '@/lib/auth';
import { db } from '@/lib/db';
import { cleanupDemoData } from '@/lib/demo-cleanup-scheduler';

/**
 * Timing-safe string comparison that never throws on length mismatch.
 */
function safeTokenCompare(provided: string, expected: string): boolean {
  const a = Buffer.from(provided);
  const b = Buffer.from(expected);
  if (a.length !== b.length) return false;
  return timingSafeEqual(a, b);
}

/**
 * Authorization: either a superadmin session or a shared secret passed as
 * `Authorization: Bearer <CRON_SECRET>` (for external cron callers).
 */
async function isAuthorized(request: Request): Promise<boolean> {
  const authHeader = request.headers.get('authorization');
  if (authHeader?.startsWith('Bearer ')) {
    const token = authHeader.slice('Bearer '.length).trim();
    const secret = process.env.CRON_SECRET;
    if (secret && token && safeTokenCompare(token, secret)) {
      return true;
    }
  }

  const session = await getServerSession(authOptions);
  const role = (session?.user as { role?: string } | undefined)?.role;
  return role === 'superadmin';
}

function unauthorized() {
  return NextResponse.json({ error: '未授权：需要超级管理员会话或有效的 CRON_SECRET' }, { status: 401 });
}

// POST /api/demo/cleanup - Clean up demo admin data older than 24 hours and reset profile
export async function POST(request: Request) {
  try {
    if (!(await isAuthorized(request))) {
      return unauthorized();
    }

    const result = await cleanupDemoData();
    return NextResponse.json(result);
  } catch (error) {
    console.error('Failed to cleanup demo data:', error);
    return NextResponse.json({ error: '清理演示数据失败' }, { status: 500 });
  }
}

// GET /api/demo/cleanup - Get cleanup status (how much demo data exists)
export async function GET(request: Request) {
  try {
    if (!(await isAuthorized(request))) {
      return unauthorized();
    }

    const demoAdminIdConfig = await db.siteConfig.findUnique({ where: { key: 'demo_admin_id' } });
    const demoAdminId = demoAdminIdConfig?.value;

    if (!demoAdminId) {
      return NextResponse.json({ active: false, stats: null });
    }

    const twentyFourHoursAgo = new Date(Date.now() - 24 * 60 * 60 * 1000);

    const [articleCount, commentCount, mediaCount, momentCount, oldArticleCount] = await Promise.all([
      db.article.count({ where: { authorId: demoAdminId } }),
      db.comment.count({ where: { adminId: demoAdminId } }),
      db.media.count({ where: { uploaderId: demoAdminId } }),
      db.moment.count({ where: { authorId: demoAdminId } }),
      db.article.count({ where: { authorId: demoAdminId, createdAt: { lt: twentyFourHoursAgo } } }),
    ]);

    return NextResponse.json({
      active: true,
      stats: {
        articleCount,
        commentCount,
        mediaCount,
        momentCount,
        oldArticleCount,
      },
    });
  } catch (error) {
    console.error('Failed to get demo cleanup status:', error);
    return NextResponse.json({ error: '获取清理状态失败' }, { status: 500 });
  }
}
