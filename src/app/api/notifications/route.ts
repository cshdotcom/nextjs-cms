import { db } from '@/lib/db';
import { NextResponse } from 'next/server';
import { getServerSession } from 'next-auth';
import { authOptions } from '@/lib/auth';

// GET /api/notifications - List notifications for current user (with unread count)
export async function GET(request: Request) {
  try {
    const session = await getServerSession(authOptions);
    if (!session?.user) {
      return NextResponse.json({ error: '未授权，请先登录' }, { status: 401 });
    }

    const adminId = (session.user as { adminId?: string }).adminId;
    if (!adminId) {
      return NextResponse.json({ error: '用户信息无效' }, { status: 401 });
    }

    const { searchParams } = new URL(request.url);
    const page = parseInt(searchParams.get('page') || '1');
    const pageSize = parseInt(searchParams.get('pageSize') || '10');
    const type = searchParams.get('type');
    const unreadOnly = searchParams.get('unreadOnly') === 'true';

    const skip = (page - 1) * pageSize;

    // Build where: notifications for this user OR broadcast (adminId = null)
    const where: Record<string, unknown> = {
      OR: [
        { adminId },
        { adminId: null },
      ],
    };

    if (type) {
      where.type = type;
    }

    if (unreadOnly) {
      where.read = false;
    }

    const [notifications, total, unreadCount] = await Promise.all([
      db.notification.findMany({
        where,
        skip,
        take: pageSize,
        orderBy: { createdAt: 'desc' },
        include: {
          admin: { select: { id: true, name: true, username: true } },
        },
      }),
      db.notification.count({ where }),
      db.notification.count({
        where: {
          OR: [
            { adminId },
            { adminId: null },
          ],
          read: false,
        },
      }),
    ]);

    return NextResponse.json({
      data: notifications,
      unreadCount,
      pagination: {
        page,
        pageSize,
        total,
        totalPages: Math.ceil(total / pageSize),
      },
    });
  } catch (error) {
    console.error('Failed to fetch notifications:', error);
    return NextResponse.json({ error: '获取通知列表失败' }, { status: 500 });
  }
}

// POST /api/notifications - Create notification (admin only)
export async function POST(request: Request) {
  try {
    const session = await getServerSession(authOptions);
    if (!session?.user) {
      return NextResponse.json({ error: '未授权，请先登录' }, { status: 401 });
    }

    const role = (session.user as { role?: string }).role;
    if (role !== 'superadmin' && role !== 'admin') {
      return NextResponse.json({ error: '无权创建通知' }, { status: 403 });
    }

    const body = await request.json();
    const { type, title, message, link, adminId } = body;

    if (!type || !title || !message) {
      return NextResponse.json({ error: 'type, title, message 为必填项' }, { status: 400 });
    }

    const validTypes = ['comment', 'article', 'system', 'security', 'seo'];
    if (!validTypes.includes(type)) {
      return NextResponse.json({ error: `type 必须为: ${validTypes.join(', ')}` }, { status: 400 });
    }

    // If adminId is specified, verify the admin exists
    if (adminId) {
      const admin = await db.admin.findUnique({ where: { id: adminId } });
      if (!admin) {
        return NextResponse.json({ error: '目标用户不存在' }, { status: 404 });
      }
    }

    const notification = await db.notification.create({
      data: {
        type,
        title,
        message,
        link: link || null,
        adminId: adminId || null, // null = broadcast
      },
      include: {
        admin: { select: { id: true, name: true, username: true } },
      },
    });

    return NextResponse.json(notification, { status: 201 });
  } catch (error) {
    console.error('Failed to create notification:', error);
    return NextResponse.json({ error: '创建通知失败' }, { status: 500 });
  }
}

// PUT /api/notifications - Mark as read
export async function PUT(request: Request) {
  try {
    const session = await getServerSession(authOptions);
    if (!session?.user) {
      return NextResponse.json({ error: '未授权，请先登录' }, { status: 401 });
    }

    const adminId = (session.user as { adminId?: string }).adminId;
    if (!adminId) {
      return NextResponse.json({ error: '用户信息无效' }, { status: 401 });
    }

    const body = await request.json();
    const { notificationId, markAllRead } = body;

    if (markAllRead) {
      // Mark all notifications as read for this user (personal + broadcast)
      const result = await db.notification.updateMany({
        where: {
          OR: [
            { adminId },
            { adminId: null },
          ],
          read: false,
        },
        data: { read: true },
      });

      return NextResponse.json({
        message: '已将所有通知标记为已读',
        updatedCount: result.count,
      });
    }

    if (!notificationId) {
      return NextResponse.json({ error: 'notificationId 或 markAllRead 为必填项' }, { status: 400 });
    }

    // Verify the notification belongs to this user or is a broadcast
    const notification = await db.notification.findUnique({
      where: { id: notificationId },
    });

    if (!notification) {
      return NextResponse.json({ error: '通知不存在' }, { status: 404 });
    }

    if (notification.adminId && notification.adminId !== adminId) {
      return NextResponse.json({ error: '无权操作此通知' }, { status: 403 });
    }

    await db.notification.update({
      where: { id: notificationId },
      data: { read: true },
    });

    return NextResponse.json({ message: '已标记为已读' });
  } catch (error) {
    console.error('Failed to update notification:', error);
    return NextResponse.json({ error: '更新通知失败' }, { status: 500 });
  }
}
