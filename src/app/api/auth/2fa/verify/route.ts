import { NextResponse } from 'next/server';
import { getServerSession } from 'next-auth';
import { authOptions } from '@/lib/auth';
import { db } from '@/lib/db';
import { authenticator } from 'otplib';

export async function POST(request: Request) {
  try {
    const session = await getServerSession(authOptions);
    if (!session?.user) {
      return NextResponse.json({ error: '未授权' }, { status: 401 });
    }

    const adminId = (session.user as { adminId?: string }).adminId;
    if (!adminId) {
      return NextResponse.json({ error: '无法识别用户' }, { status: 400 });
    }

    const body = await request.json();
    const { code } = body;

    if (!code || !/^\d{6}$/.test(code)) {
      return NextResponse.json({ error: '请输入6位数字验证码' }, { status: 400 });
    }

    // Get the stored 2FA secret
    const secretConfig = await db.siteConfig.findUnique({
      where: { key: `2fa_secret_${adminId}` },
    });

    if (!secretConfig?.value) {
      return NextResponse.json({ error: '请先生成2FA密钥' }, { status: 400 });
    }

    const secret = secretConfig.value;

    // Verify the TOTP code
    const isValid = authenticator.verify({ token: code, secret });

    if (!isValid) {
      return NextResponse.json({ error: '验证码不正确，请重试' }, { status: 400 });
    }

    // Mark 2FA as verified for this admin
    await db.siteConfig.upsert({
      where: { key: `2fa_verified_${adminId}` },
      create: { key: `2fa_verified_${adminId}`, value: 'true' },
      update: { value: 'true' },
    });

    return NextResponse.json({ success: true, verified: true });
  } catch (error) {
    console.error('2FA verify error:', error);
    return NextResponse.json({ error: '验证失败' }, { status: 500 });
  }
}
