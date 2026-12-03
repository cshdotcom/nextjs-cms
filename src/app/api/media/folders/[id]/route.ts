import { db } from '@/lib/db';
import { NextResponse } from 'next/server';
import { getServerSession } from 'next-auth';
import { authOptions } from '@/lib/auth';

// PUT /api/media/folders/[id] - Rename folder
export async function PUT(
  request: Request,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const session = await getServerSession(authOptions);
    if (!session?.user) {
      return NextResponse.json({ error: '未授权，请先登录' }, { status: 401 });
    }

    const { id } = await params;
    const body = await request.json();
    const { name } = body;

    if (!name || typeof name !== 'string' || name.trim().length === 0) {
      return NextResponse.json({ error: '文件夹名称不能为空' }, { status: 400 });
    }

    if (name.trim().length > 50) {
      return NextResponse.json({ error: '文件夹名称不能超过50个字符' }, { status: 400 });
    }

    const existing = await db.mediaFolder.findUnique({ where: { id } });
    if (!existing) {
      return NextResponse.json({ error: '文件夹不存在' }, { status: 404 });
    }

    // Check for duplicate name in same parent
    const duplicate = await db.mediaFolder.findFirst({
      where: {
        name: name.trim(),
        parentId: existing.parentId,
        id: { not: id },
      },
    });

    if (duplicate) {
      return NextResponse.json({ error: '同级目录下已存在同名文件夹' }, { status: 409 });
    }

    const folder = await db.mediaFolder.update({
      where: { id },
      data: { name: name.trim() },
    });

    return NextResponse.json(folder);
  } catch (error) {
    console.error('Failed to rename folder:', error);
    return NextResponse.json({ error: '重命名文件夹失败' }, { status: 500 });
  }
}

// DELETE /api/media/folders/[id] - Delete empty folder
export async function DELETE(
  _request: Request,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const session = await getServerSession(authOptions);
    if (!session?.user) {
      return NextResponse.json({ error: '未授权，请先登录' }, { status: 401 });
    }

    const { id } = await params;

    const existing = await db.mediaFolder.findUnique({
      where: { id },
      include: {
        _count: { select: { media: true, children: true } },
      },
    });

    if (!existing) {
      return NextResponse.json({ error: '文件夹不存在' }, { status: 404 });
    }

    if (existing._count.media > 0) {
      return NextResponse.json({ error: '文件夹内还有文件，无法删除' }, { status: 400 });
    }

    if (existing._count.children > 0) {
      return NextResponse.json({ error: '文件夹内还有子文件夹，无法删除' }, { status: 400 });
    }

    await db.mediaFolder.delete({ where: { id } });

    return NextResponse.json({ message: '文件夹已删除' });
  } catch (error) {
    console.error('Failed to delete folder:', error);
    return NextResponse.json({ error: '删除文件夹失败' }, { status: 500 });
  }
}
