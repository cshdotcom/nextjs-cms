import { NextResponse } from 'next/server';
import { db } from '@/lib/db';
import bcrypt from 'bcryptjs';
import {
  isRateLimited,
  getRemainingLockoutTime,
  getFailedAttemptCount,
  recordFailedAttempt,
  MAX_LOGIN_ATTEMPTS,
} from '@/lib/auth';

/**
 * POST /api/auth/check-credentials
 * Body: { username, password }
 *
 * Pre-login credential check used by the login pages so that meaningful
 * Chinese error messages (wrong password, remaining attempts, lockout) can be
 * shown to the user. NextAuth v4 collapses all credentials-provider errors
 * into a generic "CredentialsSignin" on the client, so the login flow calls
 * this endpoint first and only invokes signIn() when it returns { ok: true }.
 *
 * Shares the same in-memory lockout limiter as authorize() in lib/auth.ts.
 */
export async function POST(request: Request) {
  try {
    const body = await request.json();
    const { username, password } = body ?? {};

    if (!username || !password) {
      return NextResponse.json(
        { ok: false, error: '请输入用户名和密码' },
        { status: 400 }
      );
    }

    const identifier = String(username);

    // Rate limiting / lockout check (shared limiter with authorize())
    if (isRateLimited(identifier)) {
      const remainingMs = getRemainingLockoutTime(identifier);
      const remainingMin = Math.max(1, Math.ceil(remainingMs / 60000));
      return NextResponse.json({
        ok: false,
        locked: true,
        attemptsLeft: 0,
        error: `登录尝试次数过多，请${remainingMin}分钟后重试`,
      });
    }

    // Username first, email fallback (mirrors authorize())
    let admin = await db.admin.findUnique({
      where: { username: identifier },
    });
    if (!admin && identifier.includes('@')) {
      admin = await db.admin.findFirst({
        where: { email: identifier },
      });
    }

    const failedResult = () => {
      recordFailedAttempt(identifier);
      const attempts = getFailedAttemptCount(identifier);
      const remaining = MAX_LOGIN_ATTEMPTS - attempts;
      if (remaining <= 0) {
        return {
          ok: false,
          locked: true,
          attemptsLeft: 0,
          error: '登录尝试次数过多，请15分钟后重试',
        };
      }
      return {
        ok: false,
        locked: false,
        attemptsLeft: remaining,
        error:
          remaining <= 2
            ? `用户名或密码错误，还剩${remaining}次尝试机会`
            : '用户名或密码错误',
      };
    };

    if (!admin) {
      return NextResponse.json(failedResult());
    }

    // Support both bcrypt hashed and legacy plain text passwords.
    // Note: no hash auto-upgrade here; the real login (authorize) does that.
    let passwordMatch = false;
    if (admin.password.startsWith('$2a$') || admin.password.startsWith('$2b$')) {
      passwordMatch = await bcrypt.compare(String(password), admin.password);
    } else {
      passwordMatch = admin.password === password;
    }

    if (!passwordMatch) {
      return NextResponse.json(failedResult());
    }

    return NextResponse.json({ ok: true });
  } catch (error) {
    console.error('check-credentials error:', error);
    return NextResponse.json(
      { ok: false, error: '校验失败，请稍后重试' },
      { status: 500 }
    );
  }
}
