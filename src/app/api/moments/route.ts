import { db } from '@/lib/db';
import { NextResponse } from 'next/server';
import { getServerSession } from 'next-auth';
import { authOptions } from '@/lib/auth';

export async function GET(request: Request) {
  try {
    const { searchParams } = new URL(request.url);
    const page = parseInt(searchParams.get('page') || '1');
    const pageSize = parseInt(searchParams.get('pageSize') || '10');
    const status = searchParams.get('status');
    const visibility = searchParams.get('visibility');

    const skip = (page - 1) * pageSize;

    const where: Record<string, unknown> = {};
    if (status) {
      where.status = status;
    }
    if (visibility) {
      where.visibility = visibility;
    }

    // Check if the request is from an authenticated user
    const session = await getServerSession(authOptions);
    if (!session?.user) {
      // Public access: only show published + public moments
      where.status = 'published';
      where.visibility = 'public';
    }

    const [moments, total] = await Promise.all([
      db.moment.findMany({
        where,
        skip,
        take: pageSize,
        orderBy: { createdAt: 'desc' },
      }),
      db.moment.count({ where }),
    ]);

    return NextResponse.json({
      data: moments,
      pagination: {
        page,
        pageSize,
        total,
        totalPages: Math.ceil(total / pageSize),
      },
    });
  } catch (error) {
    console.error('Failed to fetch moments:', error);
    return NextResponse.json({ error: '获取动态列表失败' }, { status: 500 });
  }
}

export async function POST(request: Request) {
  try {
    const session = await getServerSession(authOptions);
    if (!session?.user) {
      return NextResponse.json({ error: '未授权，请先登录' }, { status: 401 });
    }

    const adminId = (session.user as { adminId?: string }).adminId;
    if (!adminId) {
      return NextResponse.json({ error: '无法获取用户信息' }, { status: 401 });
    }

    const body = await request.json();

    if (!body.content) {
      return NextResponse.json({ error: '动态内容为必填项' }, { status: 400 });
    }

    const moment = await db.moment.create({
      data: {
        content: body.content,
        media: body.media || null,
        status: body.status || 'published',
        visibility: body.visibility || 'public',
        authorId: adminId,
      },
    });

    // Log action
    await db.systemLog.create({
      data: {
        level: 'info',
        module: 'moment',
        action: 'create',
        message: `创建动态: ${moment.id}`,
        userId: adminId,
      },
    });

    return NextResponse.json(moment, { status: 201 });
  } catch (error) {
    console.error('Failed to create moment:', error);
    return NextResponse.json({ error: '创建动态失败' }, { status: 500 });
  }
}
