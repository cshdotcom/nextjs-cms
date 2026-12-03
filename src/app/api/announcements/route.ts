import { db } from '@/lib/db';
import { NextResponse } from 'next/server';
import { getServerSession } from 'next-auth';
import { authOptions } from '@/lib/auth';

// GET /api/announcements - List announcements
export async function GET() {
  try {
    const now = new Date();
    const announcements = await db.announcement.findMany({
      where: {
        active: true,
        OR: [
          { expiresAt: null },
          { expiresAt: { gt: now } },
        ],
      },
      include: {
        createdBy: { select: { id: true, name: true, username: true } },
      },
      orderBy: { createdAt: 'desc' },
    });

    return NextResponse.json({ data: announcements });
  } catch (error) {
    console.error('Failed to fetch announcements:', error);
    return NextResponse.json({ error: '获取公告列表失败' }, { status: 500 });
  }
}

// POST /api/announcements - Create announcement (superadmin only)
export async function POST(request: Request) {
  try {
    const session = await getServerSession(authOptions);
    if (!session?.user) {
      return NextResponse.json({ error: '未授权，请先登录' }, { status: 401 });
    }

    const role = (session.user as { role?: string }).role;
    if (role !== 'superadmin') {
      return NextResponse.json({ error: '仅超级管理员可创建公告' }, { status: 403 });
    }

    const adminId = (session.user as { adminId?: string }).adminId;
    if (!adminId) {
      return NextResponse.json({ error: '用户信息无效' }, { status: 401 });
    }

    const body = await request.json();
    const { title, content, type, active, expiresAt } = body;

    if (!title || !content) {
      return NextResponse.json({ error: '标题和内容为必填项' }, { status: 400 });
    }

    const validTypes = ['info', 'warning', 'urgent'];
    if (type && !validTypes.includes(type)) {
      return NextResponse.json({ error: `type 必须为: ${validTypes.join(', ')}` }, { status: 400 });
    }

    const announcement = await db.announcement.create({
      data: {
        title,
        content,
        type: type || 'info',
        active: active !== false,
        createdById: adminId,
        expiresAt: expiresAt ? new Date(expiresAt) : null,
      },
      include: {
        createdBy: { select: { id: true, name: true, username: true } },
      },
    });

    // Also create a notification for all admins (broadcast)
    const typeLabel = type === 'urgent' ? '紧急公告' : type === 'warning' ? '警告公告' : '公告';
    await db.notification.create({
      data: {
        type: 'system',
        title: `${typeLabel}: ${title}`,
        message: content,
        link: '/admin/settings',
        adminId: null, // broadcast to all
      },
    });

    return NextResponse.json(announcement, { status: 201 });
  } catch (error) {
    console.error('Failed to create announcement:', error);
    return NextResponse.json({ error: '创建公告失败' }, { status: 500 });
  }
}

// PUT /api/announcements - Update announcement
export async function PUT(request: Request) {
  try {
    const session = await getServerSession(authOptions);
    if (!session?.user) {
      return NextResponse.json({ error: '未授权，请先登录' }, { status: 401 });
    }

    const role = (session.user as { role?: string }).role;
    if (role !== 'superadmin') {
      return NextResponse.json({ error: '仅超级管理员可修改公告' }, { status: 403 });
    }

    const body = await request.json();
    const { id, title, content, type, active, expiresAt } = body;

    if (!id) {
      return NextResponse.json({ error: '公告ID为必填项' }, { status: 400 });
    }

    const existing = await db.announcement.findUnique({ where: { id } });
    if (!existing) {
      return NextResponse.json({ error: '公告不存在' }, { status: 404 });
    }

    const updateData: Record<string, unknown> = {};
    if (title !== undefined) updateData.title = title;
    if (content !== undefined) updateData.content = content;
    if (type !== undefined) updateData.type = type;
    if (active !== undefined) updateData.active = active;
    if (expiresAt !== undefined) updateData.expiresAt = expiresAt ? new Date(expiresAt) : null;

    const announcement = await db.announcement.update({
      where: { id },
      data: updateData,
      include: {
        createdBy: { select: { id: true, name: true, username: true } },
      },
    });

    return NextResponse.json(announcement);
  } catch (error) {
    console.error('Failed to update announcement:', error);
    return NextResponse.json({ error: '更新公告失败' }, { status: 500 });
  }
}

// DELETE /api/announcements - Delete announcement
export async function DELETE(request: Request) {
  try {
    const session = await getServerSession(authOptions);
    if (!session?.user) {
      return NextResponse.json({ error: '未授权，请先登录' }, { status: 401 });
    }

    const role = (session.user as { role?: string }).role;
    if (role !== 'superadmin') {
      return NextResponse.json({ error: '仅超级管理员可删除公告' }, { status: 403 });
    }

    const { searchParams } = new URL(request.url);
    const id = searchParams.get('id');

    if (!id) {
      return NextResponse.json({ error: '公告ID为必填项' }, { status: 400 });
    }

    const existing = await db.announcement.findUnique({ where: { id } });
    if (!existing) {
      return NextResponse.json({ error: '公告不存在' }, { status: 404 });
    }

    await db.announcement.delete({ where: { id } });

    return NextResponse.json({ message: '公告已删除' });
  } catch (error) {
    console.error('Failed to delete announcement:', error);
    return NextResponse.json({ error: '删除公告失败' }, { status: 500 });
  }
}
