import { db } from '@/lib/db';

/**
 * Demo mode cleanup service.
 *
 * `cleanupDemoData()` deletes demo content older than 24 hours and resets the
 * demo admin profile. It is invoked by:
 *   - the internal scheduler below (every 6 hours while the server runs)
 *   - POST /api/demo/cleanup (superadmin session or CRON_SECRET bearer token)
 */

const CLEANUP_INTERVAL_MS = 6 * 60 * 60 * 1000; // 6 hours
const INITIAL_RUN_DELAY_MS = 60 * 1000; // run once shortly after server start

export interface DemoCleanupResult {
  message: string;
  deletedCount: number;
  resetProfile: boolean;
  skipped?: boolean;
}

/**
 * Delete demo admin data older than 24 hours and reset the demo profile.
 * Safe to call concurrently-guarded (single process) and idempotent.
 */
export async function cleanupDemoData(): Promise<DemoCleanupResult> {
  const demoAdminIdConfig = await db.siteConfig.findUnique({ where: { key: 'demo_admin_id' } });
  const demoAdminId = demoAdminIdConfig?.value;

  if (!demoAdminId) {
    return { message: '演示模式未启用，无需清理', deletedCount: 0, resetProfile: false, skipped: true };
  }

  const demoAdmin = await db.admin.findUnique({ where: { id: demoAdminId } });
  if (!demoAdmin || !demoAdmin.isDemo) {
    return { message: '演示账号不存在', deletedCount: 0, resetProfile: false, skipped: true };
  }

  const twentyFourHoursAgo = new Date(Date.now() - 24 * 60 * 60 * 1000);
  let deletedCount = 0;

  // 1. Delete articles older than 24 hours by demo admin (and dependents)
  const oldArticles = await db.article.findMany({
    where: {
      authorId: demoAdminId,
      createdAt: { lt: twentyFourHoursAgo },
    },
    select: { id: true },
  });

  if (oldArticles.length > 0) {
    const oldArticleIds = oldArticles.map((a) => a.id);
    await db.bookmark.deleteMany({ where: { articleId: { in: oldArticleIds } } });
    await db.customField.deleteMany({ where: { articleId: { in: oldArticleIds } } });
    await db.articleVersion.deleteMany({ where: { articleId: { in: oldArticleIds } } });
    await db.articleBlock.deleteMany({ where: { articleId: { in: oldArticleIds } } });
    await db.comment.deleteMany({ where: { articleId: { in: oldArticleIds } } });
    const deletedArticles = await db.article.deleteMany({
      where: { id: { in: oldArticleIds } },
    });
    deletedCount += deletedArticles.count;
  }

  // 2. Delete old comments by demo admin
  const deletedComments = await db.comment.deleteMany({
    where: {
      adminId: demoAdminId,
      createdAt: { lt: twentyFourHoursAgo },
    },
  });
  deletedCount += deletedComments.count;

  // 3. Delete old media by demo admin
  const deletedMedia = await db.media.deleteMany({
    where: {
      uploaderId: demoAdminId,
      createdAt: { lt: twentyFourHoursAgo },
    },
  });
  deletedCount += deletedMedia.count;

  // 4. Delete old moments by demo admin
  const deletedMoments = await db.moment.deleteMany({
    where: {
      authorId: demoAdminId,
      createdAt: { lt: twentyFourHoursAgo },
    },
  });
  deletedCount += deletedMoments.count;

  // 5. Reset demo admin profile to defaults
  await db.admin.update({
    where: { id: demoAdminId },
    data: {
      name: '演示管理员',
      email: null,
      phone: null,
      avatar: null,
      bio: null,
      website: null,
      socialGithub: null,
      socialTwitter: null,
      socialWechat: null,
      socialWeibo: null,
    },
  });

  return { message: '演示数据清理完成', deletedCount, resetProfile: true };
}

async function runCleanup(source: string): Promise<void> {
  try {
    const result = await cleanupDemoData();
    if (!result.skipped) {
      console.log(`[demo-cleanup] ${source}: ${result.message}, 删除 ${result.deletedCount} 条数据`);
    }
  } catch (error) {
    console.error(`[demo-cleanup] ${source} failed:`, error);
  }
}

// Store the timer on globalThis so dev-mode HMR / multiple `register()` calls
// never start duplicate intervals.
const globalStore = globalThis as typeof globalThis & {
  __demoCleanupStarted?: boolean;
};

/**
 * Start the in-process scheduler: one run shortly after boot, then every 6
 * hours. No-op in test environments and when already started.
 */
export function startDemoCleanupScheduler(): void {
  if (process.env.NODE_ENV === 'test') return;
  if (globalStore.__demoCleanupStarted) return;
  globalStore.__demoCleanupStarted = true;

  const initialTimer = setTimeout(() => void runCleanup('startup'), INITIAL_RUN_DELAY_MS);
  initialTimer.unref?.();

  const interval = setInterval(() => void runCleanup('scheduled'), CLEANUP_INTERVAL_MS);
  interval.unref?.();

  console.log('[demo-cleanup] scheduler started (runs every 6 hours)');
}
