import { db } from '@/lib/db';
import { NextResponse } from 'next/server';
import { getServerSession } from 'next-auth';
import { authOptions } from '@/lib/auth';

export async function PUT(
  request: Request,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const session = await getServerSession(authOptions);
    if (!session?.user) {
      return NextResponse.json({ error: '未授权，请先登录' }, { status: 401 });
    }

    const adminId = (session.user as { adminId?: string }).adminId;
    const { id } = await params;

    const existing = await db.moment.findUnique({ where: { id } });
    if (!existing) {
      return NextResponse.json({ error: '动态不存在' }, { status: 404 });
    }

    const body = await request.json();

    const moment = await db.moment.update({
      where: { id },
      data: {
        content: body.content !== undefined ? body.content : existing.content,
        media: body.media !== undefined ? body.media : existing.media,
        status: body.status !== undefined ? body.status : existing.status,
        visibility: body.visibility !== undefined ? body.visibility : existing.visibility,
      },
    });

    // Log action
    await db.systemLog.create({
      data: {
        level: 'info',
        module: 'moment',
        action: 'update',
        message: `更新动态: ${id}`,
        userId: adminId,
      },
    });

    return NextResponse.json(moment);
  } catch (error) {
    console.error('Failed to update moment:', error);
    return NextResponse.json({ error: '更新动态失败' }, { status: 500 });
  }
}

export async function DELETE(
  _request: Request,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const session = await getServerSession(authOptions);
    if (!session?.user) {
      return NextResponse.json({ error: '未授权，请先登录' }, { status: 401 });
    }

    const adminId = (session.user as { adminId?: string }).adminId;
    const { id } = await params;

    const existing = await db.moment.findUnique({ where: { id } });
    if (!existing) {
      return NextResponse.json({ error: '动态不存在' }, { status: 404 });
    }

    await db.moment.delete({ where: { id } });

    // Log action
    await db.systemLog.create({
      data: {
        level: 'info',
        module: 'moment',
        action: 'delete',
        message: `删除动态: ${id}`,
        userId: adminId,
      },
    });

    return NextResponse.json({ message: '动态已删除' });
  } catch (error) {
    console.error('Failed to delete moment:', error);
    return NextResponse.json({ error: '删除动态失败' }, { status: 500 });
  }
}
