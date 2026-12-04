import { NextResponse } from 'next/server';
import type { NextRequest } from 'next/server';
import { getToken } from 'next-auth/jwt';

export async function middleware(request: NextRequest) {
  const { pathname } = request.nextUrl;

  // ========== [Task 1-f] IndexNow key at site root ==========
  // IndexNow requires the key file to be servable at https://site.com/<key>.txt.
  // Rewrite root-level hex-only .txt requests to the existing key route.
  // Must run BEFORE any other logic (the static-asset check below would
  // otherwise short-circuit paths containing a ".").
  if (/^\/[a-f0-9]{8,64}\.txt$/i.test(pathname)) {
    return NextResponse.rewrite(new URL('/api/indexnow/key.txt', request.url));
  }

  // ========== Fully public paths (no auth required) ==========
  if (
    pathname.startsWith('/api/auth') ||
    pathname.startsWith('/admin/login') ||
    pathname.startsWith('/admin/register') ||
    pathname === '/login' ||
    pathname === '/register' ||
    pathname.startsWith('/api/seed') ||
    pathname.startsWith('/api/site-config') ||
    pathname.startsWith('/api/rss') ||
    pathname.startsWith('/api/stats') ||
    pathname.startsWith('/api/search') ||
    pathname.startsWith('/api/themes/active') ||
    pathname.startsWith('/api/analytics/track') ||
    pathname.startsWith('/api/email/verify') ||
    pathname.startsWith('/api/friend-links') ||
    pathname.startsWith('/api/seo/indexnow-key') ||
    pathname.startsWith('/api/auth/status') ||
    pathname.startsWith('/api/auth/verify-email') ||
    pathname.startsWith('/api/auth/forgot-password') ||
    pathname.startsWith('/api/auth/reset-password') ||
    pathname.startsWith('/api/announcements')
  ) {
    return NextResponse.next();
  }

  // Static assets and Next.js internals
  if (
    pathname.startsWith('/_next') ||
    pathname.startsWith('/static') ||
    pathname.startsWith('/uploads') ||
    pathname.includes('.') // File extensions (images, etc.)
  ) {
    return NextResponse.next();
  }

  // Helper function for auth check
  async function requireAuth() {
    try {
      const token = await getToken({ req: request, secret: process.env.NEXTAUTH_SECRET });
      if (!token) {
        return NextResponse.json(
          { error: '未授权，请先登录', code: 'UNAUTHORIZED' },
          { status: 401 }
        );
      }
      return null; // Auth passed
    } catch {
      return NextResponse.json(
        { error: '认证验证失败', code: 'AUTH_ERROR' },
        { status: 401 }
      );
    }
  }

  // ========== Public GET routes (read-only for site rendering) ==========
  const publicGetRoutes = [
    '/api/articles',
    '/api/pages',
    '/api/categories',
    '/api/tags',
    '/api/authors',
  ];

  for (const route of publicGetRoutes) {
    if (pathname.startsWith(route)) {
      if (request.method === 'GET') {
        return NextResponse.next();
      }
      const authError = await requireAuth();
      if (authError) return authError;
      return NextResponse.next();
    }
  }

  // Comments: GET/POST are public
  if (pathname.startsWith('/api/comments')) {
    if (request.method === 'GET' || request.method === 'POST') {
      return NextResponse.next();
    }
    const authError = await requireAuth();
    if (authError) return authError;
    return NextResponse.next();
  }

  // Friend links: GET is public
  if (pathname.startsWith('/api/friend-links')) {
    if (request.method === 'GET') {
      return NextResponse.next();
    }
    const authError = await requireAuth();
    if (authError) return authError;
    return NextResponse.next();
  }

  // Moments: GET is public (for frontend display)
  if (pathname.startsWith('/api/moments')) {
    if (request.method === 'GET') {
      return NextResponse.next();
    }
    const authError = await requireAuth();
    if (authError) return authError;
    return NextResponse.next();
  }

  // Menus: GET is public (for frontend display)
  if (pathname.startsWith('/api/menus')) {
    if (request.method === 'GET') {
      return NextResponse.next();
    }
    const authError = await requireAuth();
    if (authError) return authError;
    return NextResponse.next();
  }

  // ========== Auth-required API routes ==========
  const authRequiredRoutes = [
    '/api/dashboard',
    '/api/media',
    '/api/analytics',
    '/api/waf',
    '/api/api-keys',
    '/api/permissions',
    '/api/user-groups',
    '/api/bookmarks',
    '/api/redirects',
    '/api/import',
    '/api/export',
    '/api/system-logs',
    '/api/seo',
  ];

  for (const route of authRequiredRoutes) {
    if (pathname.startsWith(route)) {
      const authError = await requireAuth();
      if (authError) return authError;
      return NextResponse.next();
    }
  }

  // Admin pages require auth
  if (pathname.startsWith('/admin')) {
    try {
      const token = await getToken({ req: request, secret: process.env.NEXTAUTH_SECRET });
      if (!token) {
        const loginUrl = new URL('/admin/login', request.url);
        loginUrl.searchParams.set('callbackUrl', pathname);
        return NextResponse.redirect(loginUrl);
      }
      return NextResponse.next();
    } catch {
      const loginUrl = new URL('/admin/login', request.url);
      return NextResponse.redirect(loginUrl);
    }
  }

  // Admin API routes require auth
  if (pathname.startsWith('/api/admin')) {
    try {
      const token = await getToken({ req: request, secret: process.env.NEXTAUTH_SECRET });
      if (!token) {
        return NextResponse.json(
          { error: '未授权，请先登录', code: 'UNAUTHORIZED' },
          { status: 401 }
        );
      }

      // Role-based access control for admin routes
      const role = token.role as string;
      if (
        (pathname.match(/\/api\/admin\/?$/) && request.method === 'POST') ||
        (pathname.match(/\/api\/admin\/[^/]+$/) && request.method === 'DELETE')
      ) {
        if (role !== 'superadmin') {
          return NextResponse.json(
            { error: '权限不足，需要超级管理员权限', code: 'FORBIDDEN' },
            { status: 403 }
          );
        }
      }

      return NextResponse.next();
    } catch {
      return NextResponse.json(
        { error: '认证验证失败', code: 'AUTH_ERROR' },
        { status: 401 }
      );
    }
  }

  return NextResponse.next();
}

export const config = {
  matcher: [
    '/admin/:path((?!login$).*)',
    '/api/:path*',
    // [Task 1-f] Root-level IndexNow key file (/<hex-key>.txt)
    '/:key([a-fA-F0-9]+).txt',
  ],
};
