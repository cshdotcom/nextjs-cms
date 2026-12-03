import { db } from '@/lib/db';

/**
 * Get the configured site URL from database.
 * Falls back to NEXTAUTH_URL env var, then to a default.
 * This is a server-side only function.
 */
export async function getSiteUrl(): Promise<string> {
  try {
    const config = await db.siteConfig.findUnique({
      where: { key: 'site_url' },
    });
    if (config?.value) {
      return config.value.replace(/\/$/, '');
    }
  } catch {
    // DB not available
  }
  return (
    process.env.NEXTAUTH_URL?.replace(/\/$/, '') ||
    'https://zhiling.tech'
  );
}
