import { NextResponse } from 'next/server';
import { db } from '@/lib/db';
import { randomBytes } from 'crypto';
import { sendVerificationEmail } from '@/lib/email';

// POST: Request email verification token
export async function POST(request: Request) {
  try {
    const body = await request.json();
    const { userId } = body;

    if (!userId) {
      return NextResponse.json({ error: '用户ID不能为空' }, { status: 400 });
    }

    const user = await db.admin.findUnique({ where: { id: userId } });
    if (!user) {
      return NextResponse.json({ error: '用户不存在' }, { status: 404 });
    }

    if (user.emailVerified) {
      return NextResponse.json({ error: '邮箱已验证' }, { status: 400 });
    }

    if (!user.email) {
      return NextResponse.json({ error: '用户未设置邮箱' }, { status: 400 });
    }

    // Generate verification token
    const token = randomBytes(32).toString('hex');

    await db.admin.update({
      where: { id: userId },
      data: { emailVerifyToken: token },
    });

    // Try to send verification email
    const sent = await sendVerificationEmail(user.email, token, user.name || user.username);

    if (sent) {
      await db.systemLog.create({
        data: {
          level: 'info',
          module: 'email',
          action: 'verify_request',
          message: `验证邮件已发送至 ${user.email}`,
          userId: user.id,
          metadata: JSON.stringify({ token }),
        },
      });

      return NextResponse.json({
        message: '验证邮件已发送，请检查邮箱',
      });
    } else {
      // SMTP not configured - log the token for manual verification
      const baseUrl = process.env.NEXTAUTH_URL || 'http://localhost:3000';
      const verifyUrl = `${baseUrl}/api/auth/verify-email?token=${token}`;

      await db.systemLog.create({
        data: {
          level: 'info',
          module: 'email',
          action: 'verify_request_no_smtp',
          message: `Email verification requested for ${user.email} (no SMTP configured)`,
          userId: user.id,
          metadata: JSON.stringify({ verifyUrl, token }),
        },
      });

      return NextResponse.json({
        message: '验证请求已提交（SMTP未配置，请查看系统日志获取验证链接）',
        // In development, return the token for testing
        ...(process.env.NODE_ENV === 'development' && { verifyUrl, token }),
      });
    }
  } catch (error) {
    console.error('Email verify request error:', error);
    return NextResponse.json({ error: '请求验证失败' }, { status: 500 });
  }
}
