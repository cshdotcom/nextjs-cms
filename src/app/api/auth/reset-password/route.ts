import { NextResponse } from 'next/server';
import { db } from '@/lib/db';
import bcrypt from 'bcryptjs';

// POST: Reset password with token
export async function POST(request: Request) {
  try {
    const body = await request.json();
    const { token, newPassword } = body;

    if (!token || !newPassword) {
      return NextResponse.json({ error: '令牌和新密码不能为空' }, { status: 400 });
    }

    if (newPassword.length < 8) {
      return NextResponse.json({ error: '密码长度至少8位' }, { status: 400 });
    }

    if (!/[a-zA-Z]/.test(newPassword) || !/[0-9]/.test(newPassword)) {
      return NextResponse.json({ error: '密码必须包含字母和数字' }, { status: 400 });
    }

    // Find user with matching reset token
    // Token format: reset:<token>:<expiresAt>
    const users = await db.admin.findMany({
      where: {
        emailVerifyToken: { startsWith: 'reset:' },
      },
    });

    let matchedUser: typeof users[0] | null = null;

    for (const user of users) {
      const tokenData = user.emailVerifyToken;
      if (!tokenData) continue;

      const parts = tokenData.split(':');
      if (parts.length !== 3) continue;

      const [, storedToken, expiresAtStr] = parts;
      if (storedToken !== token) continue;

      const expiresAt = new Date(expiresAtStr);
      if (expiresAt < new Date()) {
        // Token expired
        continue;
      }

      matchedUser = user;
      break;
    }

    if (!matchedUser) {
      return NextResponse.json({ error: '无效或已过期的重置令牌' }, { status: 400 });
    }

    // Hash new password and update
    const hashedPassword = await bcrypt.hash(newPassword, 12);

    await db.admin.update({
      where: { id: matchedUser.id },
      data: {
        password: hashedPassword,
        emailVerifyToken: null, // Clear the reset token
      },
    });

    await db.systemLog.create({
      data: {
        level: 'info',
        module: 'auth',
        action: 'reset_password',
        message: `Password reset successful for ${matchedUser.email || matchedUser.username}`,
        userId: matchedUser.id,
      },
    });

    return NextResponse.json({ message: '密码重置成功' });
  } catch (error) {
    console.error('Reset password error:', error);
    return NextResponse.json({ error: '重置密码失败，请稍后重试' }, { status: 500 });
  }
}
