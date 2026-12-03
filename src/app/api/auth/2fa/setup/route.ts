import { NextResponse } from 'next/server';
import { getServerSession } from 'next-auth';
import { authOptions } from '@/lib/auth';
import { db } from '@/lib/db';
import crypto from 'crypto';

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

    // Generate random base32 secret
    const secret = crypto.randomBytes(20).toString('base64url').toUpperCase().slice(0, 32);

    // Get site name for the issuer
    const siteNameConfig = await db.siteConfig.findUnique({ where: { key: 'site_name' } });
    const siteName = siteNameConfig?.value || 'ZCMS';

    // Build otpauth URI
    const label = encodeURIComponent(`${siteName}:${session.user.email || adminId}`);
    const issuer = encodeURIComponent(siteName);
    const otpauthUri = `otpauth://totp/${label}?secret=${secret}&issuer=${issuer}&algorithm=SHA1&digits=6&period=30`;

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
