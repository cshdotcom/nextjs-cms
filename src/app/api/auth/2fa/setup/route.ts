import { NextResponse } from 'next/server';
import { getServerSession } from 'next-auth';
import { authOptions } from '@/lib/auth';
import { db } from '@/lib/db';
import { generateSecret, generateURI } from 'otplib';

export async function POST() {
  try {
    const session = await getServerSession(authOptions);
    if (!session?.user) {
      return NextResponse.json({ error: '未授权' }, { status: 401 });
    }

    const adminId = (session.user as { adminId?: string }).adminId;
    if (!adminId) {
      return NextResponse.json({ error: '无法识别用户' }, { status: 400 });
    }

    // Generate a RFC 4648 base32 secret (20 random bytes -> 32 chars),
    // the standard encoding expected by Google Authenticator etc.
    const secret = generateSecret();

    // Get site name for the issuer
    const siteNameConfig = await db.siteConfig.findUnique({ where: { key: 'site_name' } });
    const siteName = siteNameConfig?.value || 'ZCMS';

    // Build standard otpauth:// URI (SHA1 / 6 digits / 30s period)
    const otpauthUri = generateURI({
      strategy: 'totp',
      issuer: siteName,
      label: session.user.email || adminId,
      secret,
      algorithm: 'sha1',
      digits: 6,
      period: 30,
    });

    // Store secret in SiteConfig (pending verification)
    await db.siteConfig.upsert({
      where: { key: `2fa_secret_${adminId}` },
      create: { key: `2fa_secret_${adminId}`, value: secret },
      update: { value: secret },
    });

    return NextResponse.json({ secret, otpauthUri });
  } catch (error) {
    console.error('2FA setup error:', error);
    return NextResponse.json({ error: '生成2FA密钥失败' }, { status: 500 });
  }
}
