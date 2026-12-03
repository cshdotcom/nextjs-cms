import { NextResponse } from 'next/server';
import { db } from '@/lib/db';
import { randomBytes } from 'crypto';
import { sendPasswordResetEmail } from '@/lib/email';

// POST: Request password reset email
export async function POST(request: Request) {
  try {
    const body = await request.json();
    const { email } = body;

    if (!email) {
      return NextResponse.json({ error: '邮箱地址不能为空' }, { status: 400 });
    }

    // Find user by email
    const user = await db.admin.findFirst({
      where: { email },
    });

    // Always return success to prevent email enumeration
    if (!user) {
      return NextResponse.json({
        message: '如果该邮箱已注册，重置密码邮件将发送至您的邮箱',
      });
    }

    // Generate reset token
    const token = randomBytes(32).toString('hex');
    const expiresAt = new Date(Date.now() + 60 * 60 * 1000); // 1 hour

    // Store token in user's emailVerifyToken field (reusing for reset)
    // We could add a separate field, but to avoid schema changes we use the same field
    // In a real app, you'd want a dedicated PasswordResetToken model
    await db.admin.update({
      where: { id: user.id },
      data: {
        emailVerifyToken: `reset:${token}:${expiresAt.toISOString()}`,
      },
    });

    // Send reset email
    const sent = await sendPasswordResetEmail(
      email,
      token,
      user.name || user.username
    );

    await db.systemLog.create({
      data: {
        level: 'info',
        module: 'auth',
        action: 'forgot_password',
        message: `Password reset requested for ${email}${sent ? ' (email sent)' : ' (SMTP not configured)'}`,
        metadata: JSON.stringify({ sent }),
      },
    });

    return NextResponse.json({
      message: '如果该邮箱已注册，重置密码邮件将发送至您的邮箱',
      // In development, return the token for testing
      ...(process.env.NODE_ENV === 'development' && { token, sent }),
    });
  } catch (error) {
    console.error('Forgot password error:', error);
    return NextResponse.json({ error: '请求失败，请稍后重试' }, { status: 500 });
  }
}
