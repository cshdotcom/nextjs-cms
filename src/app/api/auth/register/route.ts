import { NextRequest, NextResponse } from 'next/server';
import { db } from '@/lib/db';
import bcrypt from 'bcryptjs';
import { sendNotification } from '@/lib/notify';

// Email validation regex
const EMAIL_REGEX = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

// Password strength: at least 8 chars, contains letter and number
function validatePasswordStrength(password: string): { valid: boolean; message?: string } {
  if (password.length < 8) {
    return { valid: false, message: '密码长度至少8位' };
  }
  if (!/[a-zA-Z]/.test(password)) {
    return { valid: false, message: '密码必须包含至少一个字母' };
  }
  if (!/[0-9]/.test(password)) {
    return { valid: false, message: '密码必须包含至少一个数字' };
  }
  return { valid: true };
}

export async function POST(request: NextRequest) {
  try {
    const body = await request.json();
    const { username, password, email, name } = body;

    // Validate required fields
    if (!username || !password || !email) {
      return NextResponse.json(
        { error: '用户名、密码和邮箱为必填项' },
        { status: 400 }
      );
    }

    // Validate username
    if (typeof username !== 'string' || username.trim().length < 3) {
      return NextResponse.json(
        { error: '用户名至少3个字符' },
        { status: 400 }
      );
    }

    if (!/^[a-zA-Z0-9_\u4e00-\u9fa5]+$/.test(username)) {
      return NextResponse.json(
        { error: '用户名只能包含字母、数字、下划线和中文' },
        { status: 400 }
      );
    }

    // Validate email format
    if (typeof email !== 'string' || !EMAIL_REGEX.test(email)) {
      return NextResponse.json(
        { error: '邮箱格式不正确' },
        { status: 400 }
      );
    }

    // Validate password strength
    const passwordCheck = validatePasswordStrength(password);
    if (!passwordCheck.valid) {
      return NextResponse.json(
        { error: passwordCheck.message },
        { status: 400 }
      );
    }

    // Check if username already exists
    const existingUser = await db.admin.findUnique({
      where: { username: username.trim() },
    });

    if (existingUser) {
      return NextResponse.json(
        { error: '该用户名已被注册' },
        { status: 409 }
      );
    }

    // Check if email already exists
    const existingEmail = await db.admin.findFirst({
      where: { email: email.trim() },
    });

    if (existingEmail) {
      return NextResponse.json(
        { error: '该邮箱已被注册' },
        { status: 409 }
      );
    }

    // Hash password
    const hashedPassword = await bcrypt.hash(password, 10);

    // Determine default registration role from site config
    let defaultRole = 'reader';
    try {
      const roleConfig = await db.siteConfig.findUnique({
        where: { key: 'default_registration_role' },
      });
      const allowedRoles = ['reader', 'contributor', 'author'];
      if (roleConfig?.value && allowedRoles.includes(roleConfig.value)) {
        defaultRole = roleConfig.value;
      }
    } catch {
      // Use default role 'reader' if DB is not available
    }

    // Determine default registration group from site config
    let defaultGroupId: string | null = null;
    try {
      const groupConfig = await db.siteConfig.findUnique({
        where: { key: 'default_registration_group' },
      });
      if (groupConfig?.value) {
        // Look up the group by name
        const group = await db.userGroup.findUnique({
          where: { name: groupConfig.value },
        });
        if (group) {
          defaultGroupId = group.id;
        }
      }
    } catch {
      // No default group if DB is not available
    }

    // Create admin record with default registration role and group
    const admin = await db.admin.create({
      data: {
        username: username.trim(),
        password: hashedPassword,
        email: email.trim(),
        name: name?.trim() || username.trim(),
        role: defaultRole,
        groupId: defaultGroupId,
        emailVerified: false,
      },
      select: {
        id: true,
        username: true,
        email: true,
        name: true,
        role: true,
        groupId: true,
        createdAt: true,
      },
    });

    // TODO: If email verification is configured, send verification email
    // This would check site config for SMTP settings and send a verification link

    // Notify admins about new user registration (fire-and-forget)
    sendNotification({
      type: 'system',
      title: '新用户注册',
      message: `${admin.name || admin.username} 已注册账号`,
      link: '/admin/users',
    }).catch(() => { /* ignore notification errors */ });

    return NextResponse.json(
      {
        message: '注册成功！请登录您的账号',
        user: admin,
      },
      { status: 201 }
    );
  } catch (error) {
    console.error('Registration error:', error);
    return NextResponse.json(
      { error: '注册失败，请稍后重试' },
      { status: 500 }
    );
  }
}
