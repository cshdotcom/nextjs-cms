import { db } from '@/lib/db';
import { NextResponse } from 'next/server';
import { getServerSession } from 'next-auth';
import { authOptions } from '@/lib/auth';
import bcrypt from 'bcryptjs';

export async function PUT(
  request: Request,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const session = await getServerSession(authOptions);
    if (!session) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }

    const role = (session.user as { role?: string }).role;
    if (role !== 'superadmin') {
      return NextResponse.json({ error: '权限不足' }, { status: 403 });
    }

    const { id } = await params;
    const body = await request.json();

    // Validate role if provided
    const validRoles = ['superadmin', 'admin', 'editor', 'author', 'contributor', 'reader'];
    if (body.role !== undefined && !validRoles.includes(body.role)) {
      return NextResponse.json({ error: '无效的角色' }, { status: 400 });
    }

    const updateData: { name?: string; username?: string; role?: string; password?: string; email?: string; phone?: string; bio?: string; website?: string; avatar?: string; socialGithub?: string; socialTwitter?: string; socialWechat?: string; socialWeibo?: string; groupId?: string | null } = {};
    if (body.name !== undefined) updateData.name = body.name;
    if (body.role !== undefined) updateData.role = body.role;
    if (body.email !== undefined) updateData.email = body.email;
    if (body.phone !== undefined) updateData.phone = body.phone;
    if (body.bio !== undefined) updateData.bio = body.bio;
    if (body.website !== undefined) updateData.website = body.website;
    if (body.avatar !== undefined) updateData.avatar = body.avatar;
    if (body.socialGithub !== undefined) updateData.socialGithub = body.socialGithub;
    if (body.socialTwitter !== undefined) updateData.socialTwitter = body.socialTwitter;
    if (body.socialWechat !== undefined) updateData.socialWechat = body.socialWechat;
    if (body.socialWeibo !== undefined) updateData.socialWeibo = body.socialWeibo;
    if (body.groupId !== undefined) updateData.groupId = body.groupId || null;
    if (body.username !== undefined) {
      // Check uniqueness
      const existing = await db.admin.findFirst({
        where: { username: body.username, NOT: { id } },
      });
      if (existing) {
        return NextResponse.json({ error: '用户名已存在' }, { status: 400 });
      }
      updateData.username = body.username;
    }
    if (body.password) {
      if (body.password.length < 6) {
        return NextResponse.json({ error: '密码长度至少6位' }, { status: 400 });
      }
      updateData.password = await bcrypt.hash(body.password, 10);
    }

    const admin = await db.admin.update({
      where: { id },
      data: updateData,
      select: { id: true, username: true, name: true, email: true, phone: true, avatar: true, bio: true, website: true, socialGithub: true, socialTwitter: true, socialWechat: true, socialWeibo: true, role: true, groupId: true, group: { select: { id: true, name: true, displayName: true, color: true } }, createdAt: true },
    });

    return NextResponse.json(admin);
  } catch (error) {
    console.error('Failed to update admin:', error);
    return NextResponse.json({ error: 'Failed' }, { status: 500 });
  }
}

// PATCH /api/admin/[id] - Partial update (for profile editing)
export async function PATCH(
  request: Request,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const session = await getServerSession(authOptions);
    if (!session) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }

    const role = (session.user as { role?: string }).role;
    if (role !== 'superadmin') {
      return NextResponse.json({ error: '权限不足' }, { status: 403 });
    }

    const { id } = await params;
    const body = await request.json();

    // Validate role if provided
    const validRoles = ['superadmin', 'admin', 'editor', 'author', 'contributor', 'reader'];
    if (body.role !== undefined && !validRoles.includes(body.role)) {
      return NextResponse.json({ error: '无效的角色' }, { status: 400 });
    }

    const updateData: { name?: string; username?: string; role?: string; password?: string; email?: string; phone?: string; bio?: string; website?: string; avatar?: string; socialGithub?: string; socialTwitter?: string; socialWechat?: string; socialWeibo?: string; groupId?: string | null } = {};
    if (body.name !== undefined) updateData.name = body.name;
    if (body.role !== undefined) updateData.role = body.role;
    if (body.email !== undefined) updateData.email = body.email;
    if (body.phone !== undefined) updateData.phone = body.phone;
    if (body.bio !== undefined) updateData.bio = body.bio;
    if (body.website !== undefined) updateData.website = body.website;
    if (body.avatar !== undefined) updateData.avatar = body.avatar;
    if (body.socialGithub !== undefined) updateData.socialGithub = body.socialGithub;
    if (body.socialTwitter !== undefined) updateData.socialTwitter = body.socialTwitter;
    if (body.socialWechat !== undefined) updateData.socialWechat = body.socialWechat;
    if (body.socialWeibo !== undefined) updateData.socialWeibo = body.socialWeibo;
    if (body.groupId !== undefined) updateData.groupId = body.groupId || null;
    if (body.username !== undefined) {
      // Check uniqueness
      const existing = await db.admin.findFirst({
        where: { username: body.username, NOT: { id } },
      });
      if (existing) {
        return NextResponse.json({ error: '用户名已存在' }, { status: 400 });
      }
      updateData.username = body.username;
    }
    if (body.password) {
      if (body.password.length < 6) {
        return NextResponse.json({ error: '密码长度至少6位' }, { status: 400 });
      }
      updateData.password = await bcrypt.hash(body.password, 10);
    }

    const admin = await db.admin.update({
      where: { id },
      data: updateData,
      select: { id: true, username: true, name: true, email: true, phone: true, avatar: true, bio: true, website: true, socialGithub: true, socialTwitter: true, socialWechat: true, socialWeibo: true, role: true, groupId: true, group: { select: { id: true, name: true, displayName: true, color: true } }, createdAt: true },
    });

    return NextResponse.json(admin);
  } catch (error) {
    console.error('Failed to patch admin:', error);
    return NextResponse.json({ error: 'Failed' }, { status: 500 });
  }
}

export async function DELETE(
  request: Request,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const session = await getServerSession(authOptions);
    if (!session) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }

    const role = (session.user as { role?: string }).role;
    if (role !== 'superadmin') {
      return NextResponse.json({ error: '权限不足' }, { status: 403 });
    }

    const { id } = await params;
    const currentAdminId = (session.user as { adminId?: string }).adminId;

    // Cannot delete self
    if (id === currentAdminId) {
      return NextResponse.json({ error: '不能删除自己的账号' }, { status: 400 });
    }

    // Check if deleting last superadmin
    const targetAdmin = await db.admin.findUnique({ where: { id } });
    if (targetAdmin?.role === 'superadmin') {
      const superadminCount = await db.admin.count({ where: { role: 'superadmin' } });
      if (superadminCount <= 1) {
        return NextResponse.json({ error: '不能删除最后一个超级管理员' }, { status: 400 });
      }
    }

    await db.admin.delete({ where: { id } });
    return NextResponse.json({ success: true });
  } catch (error) {
    console.error('Failed to delete admin:', error);
    return NextResponse.json({ error: 'Failed' }, { status: 500 });
  }
}
