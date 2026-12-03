import { db } from '@/lib/db';
import { NextResponse } from 'next/server';
import { getServerSession } from 'next-auth';
import { authOptions } from '@/lib/auth';
import bcrypt from 'bcryptjs';

export async function POST(request: Request) {
  try {
    const session = await getServerSession(authOptions);
    if (!session) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }

    const body = await request.json();
    const { currentPassword, newPassword, targetAdminId } = body;

    if (!newPassword || newPassword.length < 6) {
      return NextResponse.json({ error: '新密码长度至少6位' }, { status: 400 });
    }

    const adminId = targetAdminId || (session.user as { adminId?: string }).adminId;
    const isSelfChange = !targetAdminId || targetAdminId === (session.user as { adminId?: string }).adminId;
    const role = (session.user as { role?: string }).role;

    // If changing someone else's password, must be superadmin
    if (!isSelfChange && role !== 'superadmin') {
      return NextResponse.json({ error: '权限不足，仅超级管理员可修改他人密码' }, { status: 403 });
    }

    const admin = await db.admin.findUnique({ where: { id: adminId } });
    if (!admin) {
      return NextResponse.json({ error: '管理员不存在' }, { status: 404 });
    }

    // If changing own password, verify current password
    if (isSelfChange) {
      if (!currentPassword) {
        return NextResponse.json({ error: '请输入当前密码' }, { status: 400 });
      }

      let passwordMatch = false;
      if (admin.password.startsWith('$2a$') || admin.password.startsWith('$2b$')) {
        passwordMatch = await bcrypt.compare(currentPassword, admin.password);
      } else {
        passwordMatch = admin.password === currentPassword;
      }

      if (!passwordMatch) {
        return NextResponse.json({ error: '当前密码不正确' }, { status: 400 });
      }
    }

    const hashedPassword = await bcrypt.hash(newPassword, 10);
    await db.admin.update({
      where: { id: adminId },
      data: { password: hashedPassword },
    });

    return NextResponse.json({ success: true, message: '密码修改成功' });
  } catch (error) {
    console.error('Failed to change password:', error);
    return NextResponse.json({ error: 'Failed' }, { status: 500 });
  }
}
