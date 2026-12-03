import { db } from '@/lib/db';
import { NextResponse } from 'next/server';
import { getServerSession } from 'next-auth';
import { authOptions } from '@/lib/auth';

export async function GET() {
  try {
    const session = await getServerSession(authOptions);
    if (!session?.user) {
      return NextResponse.json({ error: '未授权，请先登录' }, { status: 401 });
    }

    const adminId = (session.user as { adminId?: string }).adminId;
    if (!adminId) {
      return NextResponse.json({ error: '用户信息无效' }, { status: 401 });
    }

    const admin = await db.admin.findUnique({
      where: { id: adminId },
      select: {
        id: true,
        username: true,
        name: true,
        email: true,
        role: true,
        avatar: true,
        bio: true,
        website: true,
        socialGithub: true,
        socialTwitter: true,
        socialWechat: true,
        socialWeibo: true,
        createdAt: true,
      },
    });

    if (!admin) {
      return NextResponse.json({ error: '用户不存在' }, { status: 404 });
    }

    return NextResponse.json(admin);
  } catch (error) {
    console.error('Failed to fetch profile:', error);
    return NextResponse.json({ error: '获取资料失败' }, { status: 500 });
  }
}

export async function PUT(request: Request) {
  try {
    const session = await getServerSession(authOptions);
    if (!session?.user) {
      return NextResponse.json({ error: '未授权，请先登录' }, { status: 401 });
    }

    const body = await request.json();
    const adminId = (session.user as { adminId?: string }).adminId;
    if (!adminId) {
      return NextResponse.json({ error: '用户信息无效' }, { status: 401 });
    }

    // Check username uniqueness if changing
    if (body.username) {
      const existing = await db.admin.findFirst({
        where: { username: body.username, NOT: { id: adminId } },
      });
      if (existing) {
        return NextResponse.json({ error: '用户名已存在' }, { status: 400 });
      }
    }

    // Build update data - only allow certain fields
    const updateData: Record<string, unknown> = {};
    if (body.name !== undefined) updateData.name = body.name;
    if (body.username !== undefined) updateData.username = body.username;
    if (body.bio !== undefined) updateData.bio = body.bio;
    if (body.website !== undefined) updateData.website = body.website;
    if (body.avatar !== undefined) updateData.avatar = body.avatar;
    if (body.socialGithub !== undefined) updateData.socialGithub = body.socialGithub;
    if (body.socialTwitter !== undefined) updateData.socialTwitter = body.socialTwitter;
    if (body.socialWechat !== undefined) updateData.socialWechat = body.socialWechat;
    if (body.socialWeibo !== undefined) updateData.socialWeibo = body.socialWeibo;

    const admin = await db.admin.update({
      where: { id: adminId },
      data: updateData,
      select: {
        id: true,
        username: true,
        name: true,
        email: true,
        role: true,
        avatar: true,
        bio: true,
        website: true,
        socialGithub: true,
        socialTwitter: true,
        socialWechat: true,
        socialWeibo: true,
        createdAt: true,
      },
    });

    return NextResponse.json(admin);
  } catch (error) {
    console.error('Failed to update profile:', error);
    return NextResponse.json({ error: '更新资料失败' }, { status: 500 });
  }
}
