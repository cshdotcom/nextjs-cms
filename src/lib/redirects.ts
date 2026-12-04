import { cache } from 'react';
import { db } from '@/lib/db';
import { redirect } from 'next/navigation';

export interface ActiveRedirect {
  fromPath: string;
  toPath: string;
  statusCode: number;
}

/**
 * Load all enabled redirects. Wrapped in React cache so the DB is hit at most
 * once per request even when several layouts/components check redirects.
 */
export const getActiveRedirects = cache(async (): Promise<ActiveRedirect[]> => {
  try {
    const rows = await db.redirect.findMany({
      where: { enabled: true },
      select: { fromPath: true, toPath: true, statusCode: true },
    });
    return rows;
  } catch {
    return [];
  }
});

/** Normalize a path for matching: ensure leading slash, strip trailing slash. */
function normalize(p: string): string {
  let path = p.trim();
  if (!path) return '/';
  if (!path.startsWith('/')) path = `/${path}`;
  if (path.length > 1 && path.endsWith('/')) path = path.slice(0, -1);
  return path;
}

/**
 * Find the redirect matching a request path. Exact matches win; otherwise the
 * longest enabled prefix match is used (prefix matches must align on a path
 * segment boundary, so /foo does not match /foobar).
 */
export function matchRedirect(redirects: ActiveRedirect[], pathname: string): ActiveRedirect | null {
  const path = normalize(pathname);
  let best: ActiveRedirect | null = null;

  for (const r of redirects) {
    const from = normalize(r.fromPath);
    if (from === path) return r; // exact match always wins
    if (path.startsWith(`${from}/`)) {
      if (!best || from.length > normalize(best.fromPath).length) best = r;
    }
  }
  return best;
}

/**
 * Enforce DB redirects for a given pathname. Call from a Server Component
 * layout/page. Issues a server-side redirect (307/308) when a rule matches.
 */
export async function enforceRedirects(pathname: string): Promise<void> {
  const redirects = await getActiveRedirects();
  if (redirects.length === 0) return;

  const match = matchRedirect(redirects, pathname);
  if (!match) return;

  const from = normalize(match.fromPath);
  const path = normalize(pathname);
  // Prefix match: keep the remainder of the path
  const rest = path.startsWith(`${from}/`) ? path.slice(from.length) : '';
  const target = `${normalize(match.toPath)}${rest}` || '/';

  redirect(target);
}
