/**
 * Next.js instrumentation hook - runs once when the server starts.
 * Used to boot in-process background jobs.
 */
export async function register() {
  // Only run in the Node.js runtime (skip edge runtime compilations).
  if (process.env.nextRuntime === 'nodejs') {
    const { startDemoCleanupScheduler } = await import('./lib/demo-cleanup-scheduler');
    startDemoCleanupScheduler();
  }
}
