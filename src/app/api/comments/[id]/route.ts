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

    const existing = await db.comment.findUnique({ where: { id } });
    if (!existing) {
      return NextResponse.json({ error: '评论不存在' }, { status: 404 });
    }

    const body = await request.json();

    // Validate status
    const validStatuses = ['pending', 'approved', 'spam', 'trash'];
    if (body.status && !validStatuses.includes(body.status)) {
      return NextResponse.json({ error: '无效的评论状态' }, { status: 400 });
    }

    const updateData: Parameters<typeof db.comment.update>[0]['data'] = {};

    if (body.status !== undefined) {
      updateData.status = body.status;
    }

    if (body.content !== undefined) {
      updateData.content = body.content;
    }

    const comment = await db.comment.update({
      where: { id },
      data: updateData,
      include: {
        article: { select: { id: true, title: true, slug: true } },
        admin: { select: { id: true, name: true, username: true } },
        replies: true,
      },
    });

    // Log action
    await db.systemLog.create({
      data: {
        level: 'info',
        module: 'comment',
        action: 'update_status',
        message: `更新评论状态: ${existing.id} -> ${body.status || 'unchanged'}`,
        userId: adminId,
      },
    });

    return NextResponse.json(comment);
  } catch (error) {
    console.error('Failed to update comment:', error);
    return NextResponse.json({ error: '更新评论失败' }, { status: 500 });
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

    const existing = await db.comment.findUnique({
      where: { id },
      include: { _count: { select: { replies: true } } },
    });

    if (!existing) {
      return NextResponse.json({ error: '评论不存在' }, { status: 404 });
    }

    // Delete comment (cascade will handle replies)
    await db.comment.delete({ where: { id } });

    // Log action
    await db.systemLog.create({
      data: {
        level: 'info',
        module: 'comment',
        action: 'delete',
        message: `删除评论: ${existing.id}`,
        userId: adminId,
      },
    });

    return NextResponse.json({ message: '评论已删除' });
  } catch (error) {
    console.error('Failed to delete comment:', error);
    return NextResponse.json({ error: '删除评论失败' }, { status: 500 });
  }
}
