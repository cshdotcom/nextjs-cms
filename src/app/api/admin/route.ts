import { db } from '@/lib/db';
import { NextResponse } from 'next/server';
import { getServerSession } from 'next-auth';
import { authOptions } from '@/lib/auth';
import bcrypt from 'bcryptjs';

export async function GET() {
  try {
    const session = await getServerSession(authOptions);
    if (!session) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }

    const admins = await db.admin.findMany({
      select: { id: true, username: true, name: true, email: true, phone: true, avatar: true, bio: true, website: true, socialGithub: true, socialTwitter: true, socialWechat: true, socialWeibo: true, role: true, groupId: true, group: { select: { id: true, name: true, displayName: true, color: true } }, createdAt: true },
      orderBy: { createdAt: 'asc' },
    });
    return NextResponse.json(admins);
  } catch (error) {
    console.error('Failed to fetch admins:', error);
    return NextResponse.json({ error: 'Failed' }, { status: 500 });
  }
}

export async function POST(request: Request) {
  try {
    const session = await getServerSession(authOptions);
    if (!session) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }

    // Only superadmin can create new admins
    const role = (session.user as { role?: string }).role;
    if (role !== 'superadmin') {
      return NextResponse.json({ error: '权限不足，仅超级管理员可创建新管理员' }, { status: 403 });
    }

    const body = await request.json();

    if (!body.username || !body.password) {
      return NextResponse.json({ error: '用户名和密码不能为空' }, { status: 400 });
    }

    if (body.password.length < 6) {
      return NextResponse.json({ error: '密码长度至少6位' }, { status: 400 });
    }

    // Validate role - must be one of the allowed roles
    const validRoles = ['superadmin', 'admin', 'editor', 'author', 'contributor', 'reader'];
    const assignedRole = body.role && validRoles.includes(body.role) ? body.role : 'author';

    // Check if username already exists
    const existing = await db.admin.findUnique({ where: { username: body.username } });
    if (existing) {
      return NextResponse.json({ error: '用户名已存在' }, { status: 400 });
    }

    const hashedPassword = await bcrypt.hash(body.password, 10);

    const admin = await db.admin.create({
      data: {
        username: body.username,
        password: hashedPassword,
        name: body.name || null,
        email: body.email || null,
        role: assignedRole,
        groupId: body.groupId || null,
      },
    });

    return NextResponse.json({
      id: admin.id,
      username: admin.username,
      name: admin.name,
      email: admin.email,
      role: admin.role,
      groupId: admin.groupId,
    }, { status: 201 });
  } catch (error) {
    console.error('Failed to create admin:', error);
    return NextResponse.json({ error: 'Failed' }, { status: 500 });
  }
}
