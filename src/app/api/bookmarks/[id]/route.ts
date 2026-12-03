import { db } from '@/lib/db';
import { NextResponse } from 'next/server';
import { getServerSession } from 'next-auth';
import { authOptions } from '@/lib/auth';

export async function DELETE(
  _request: Request,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const session = await getServerSession(authOptions);
    if (!session?.user) {
      return NextResponse.json({ error: '未授权，请先登录' }, { status: 401 });
    }

    const userId = (session.user as { adminId?: string }).adminId;
    const { id } = await params;

    const bookmark = await db.bookmark.findUnique({ where: { id } });
    if (!bookmark) {
      return NextResponse.json({ error: '书签不存在' }, { status: 404 });
    }

    // Only allow deleting own bookmarks
    if (bookmark.userId !== userId) {
      return NextResponse.json({ error: '无权删除此书签' }, { status: 403 });
    }

    await db.bookmark.delete({ where: { id } });

    return NextResponse.json({ message: '书签已删除' });
  } catch (error) {
    console.error('Failed to delete bookmark:', error);
    return NextResponse.json({ error: '删除书签失败' }, { status: 500 });
  }
}

export async function PUT(
  request: Request,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const session = await getServerSession(authOptions);
    if (!session?.user) {
      return NextResponse.json({ error: '未授权，请先登录' }, { status: 401 });
    }

    const userId = (session.user as { adminId?: string }).adminId;
    const { id } = await params;

    const bookmark = await db.bookmark.findUnique({ where: { id } });
    if (!bookmark) {
      return NextResponse.json({ error: '书签不存在' }, { status: 404 });
    }

    if (bookmark.userId !== userId) {
      return NextResponse.json({ error: '无权修改此书签' }, { status: 403 });
    }

    const body = await request.json();
    const updated = await db.bookmark.update({
      where: { id },
      data: { note: body.note !== undefined ? body.note : bookmark.note },
    });

    return NextResponse.json(updated);
  } catch (error) {
    console.error('Failed to update bookmark:', error);
    return NextResponse.json({ error: '更新书签失败' }, { status: 500 });
  }
}
