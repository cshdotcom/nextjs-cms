import { type NextAuthOptions } from 'next-auth';
import CredentialsProvider from 'next-auth/providers/credentials';
import { db } from '@/lib/db';
import bcrypt from 'bcryptjs';

// Simple in-memory rate limiter for login attempts
const loginAttempts = new Map<string, { count: number; lastAttempt: number; lockedAt: number }>();
const MAX_LOGIN_ATTEMPTS = 5;
const LOCKOUT_DURATION = 15 * 60 * 1000; // 15 minutes

function isRateLimited(username: string): boolean {
  const attempts = loginAttempts.get(username);
  if (!attempts) return false;

  // Reset if lockout duration has passed
  if (Date.now() - attempts.lastAttempt > LOCKOUT_DURATION) {
    loginAttempts.delete(username);
    return false;
  }

  return attempts.count >= MAX_LOGIN_ATTEMPTS;
}

function getRemainingLockoutTime(username: string): number {
  const attempts = loginAttempts.get(username);
  if (!attempts || attempts.count < MAX_LOGIN_ATTEMPTS) return 0;
  const elapsed = Date.now() - attempts.lockedAt;
  const remaining = LOCKOUT_DURATION - elapsed;
  return remaining > 0 ? remaining : 0;
}

function getFailedAttemptCount(username: string): number {
  const attempts = loginAttempts.get(username);
  if (!attempts) return 0;
  if (Date.now() - attempts.lastAttempt > LOCKOUT_DURATION) return 0;
  return attempts.count;
}

function recordFailedAttempt(username: string) {
  const attempts = loginAttempts.get(username) || { count: 0, lastAttempt: 0, lockedAt: 0 };
  attempts.count += 1;
  attempts.lastAttempt = Date.now();
  if (attempts.count >= MAX_LOGIN_ATTEMPTS) {
    attempts.lockedAt = Date.now();
  }
  loginAttempts.set(username, attempts);
}

function resetAttempts(username: string) {
  loginAttempts.delete(username);
}

// Clean up old entries periodically (every hour)
setInterval(() => {
  const now = Date.now();
  for (const [key, value] of loginAttempts.entries()) {
    if (now - value.lastAttempt > LOCKOUT_DURATION) {
      loginAttempts.delete(key);
    }
  }
}, 60 * 60 * 1000);

export {
  loginAttempts,
  MAX_LOGIN_ATTEMPTS,
  LOCKOUT_DURATION,
  isRateLimited,
  getRemainingLockoutTime,
  getFailedAttemptCount,
  recordFailedAttempt,
  resetAttempts,
};

export function createAuthOptions(rememberMe = false): NextAuthOptions {
  return {
    providers: [
      CredentialsProvider({
        name: '管理员登录',
        credentials: {
          username: { label: '用户名', type: 'text' },
          password: { label: '密码', type: 'password' },
          rememberMe: { label: '记住我', type: 'text' },
        },
        async authorize(credentials) {
          if (!credentials?.username || !credentials?.password) {
            throw new Error('请输入用户名和密码');
          }

          // Rate limiting check
          if (isRateLimited(credentials.username)) {
            const remainingMs = getRemainingLockoutTime(credentials.username);
            const remainingMin = Math.ceil(remainingMs / 60000);
            throw new Error(`登录尝试次数过多，请${remainingMin}分钟后重试`);
          }

          // Look up by username first; if not found and the identifier looks
          // like an email address, fall back to an email lookup so users can
          // log in with either their username or their registered email.
          const identifier = credentials.username;
          let admin = await db.admin.findUnique({
            where: { username: identifier },
          });
          if (!admin && identifier.includes('@')) {
            admin = await db.admin.findFirst({
              where: { email: identifier },
            });
          }

          if (!admin) {
            recordFailedAttempt(credentials.username);
            const attempts = getFailedAttemptCount(credentials.username);
            const remaining = MAX_LOGIN_ATTEMPTS - attempts;
            if (remaining <= 2 && remaining > 0) {
              throw new Error(`用户名或密码错误，还剩${remaining}次尝试机会`);
            }
            throw new Error('用户名或密码错误');
          }

          // Support both bcrypt hashed and legacy plain text passwords
          let passwordMatch = false;
          if (admin.password.startsWith('$2a$') || admin.password.startsWith('$2b$')) {
            passwordMatch = await bcrypt.compare(credentials.password, admin.password);
          } else {
            // Legacy plain text fallback - auto-upgrade to bcrypt on successful login
            passwordMatch = admin.password === credentials.password;
            if (passwordMatch) {
              const hashedPassword = await bcrypt.hash(credentials.password, 10);
              await db.admin.update({
                where: { id: admin.id },
                data: { password: hashedPassword },
              });
            }
          }

          if (!passwordMatch) {
            recordFailedAttempt(credentials.username);
            const attempts = getFailedAttemptCount(credentials.username);
            const remaining = MAX_LOGIN_ATTEMPTS - attempts;
            if (remaining <= 2 && remaining > 0) {
              throw new Error(`用户名或密码错误，还剩${remaining}次尝试机会`);
            } else if (remaining <= 0) {
              throw new Error('登录尝试次数过多，请15分钟后重试');
            }
            throw new Error('用户名或密码错误');
          }

          // Reset attempts on successful login
          resetAttempts(credentials.username);

          return {
            id: admin.id,
            name: admin.name || admin.username,
            email: admin.username,
            role: admin.role,
            rememberMe: credentials.rememberMe === 'true',
          };
        },
      }),
    ],
    session: {
      strategy: 'jwt',
      // Extend session duration when "remember me" is checked
      maxAge: rememberMe ? 30 * 24 * 60 * 60 : 24 * 60 * 60, // 30 days vs 24 hours
      updateAge: rememberMe ? 7 * 24 * 60 * 60 : 4 * 60 * 60, // 7 days vs 4 hours
    },
    callbacks: {
      async jwt({ token, user }) {
        if (user) {
          token.role = (user as { role: string }).role;
          token.adminId = user.id;
          token.rememberMe = (user as { rememberMe?: boolean }).rememberMe || false;
        }
        return token;
      },
      async session({ session, token }) {
        if (session.user) {
          (session.user as { role?: string }).role = token.role as string;
          (session.user as { adminId?: string }).adminId = token.adminId as string;
          (session.user as { rememberMe?: boolean }).rememberMe = token.rememberMe as boolean;
        }
        return session;
      },
    },
    pages: {
      signIn: '/admin/login',
      error: '/admin/login',
    },
    secret: process.env.NEXTAUTH_SECRET,
    debug: process.env.NODE_ENV === 'development',
    // Trust the host header from the reverse proxy (Caddy)
    // This is crucial for the preview environment where the URL differs from localhost:3000
    trustHost: true,
  };
}

// Default authOptions for use with getServerSession() in other API routes.
// Note: session.maxAge here only affects session creation, not validation.
// For login (session creation), we use createAuthOptions(rememberMe) dynamically.
export const authOptions: NextAuthOptions = createAuthOptions(false);
