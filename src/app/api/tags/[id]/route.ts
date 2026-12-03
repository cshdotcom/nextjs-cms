import { db } from '@/lib/db';
import { NextResponse } from 'next/server';
import { getServerSession } from 'next-auth';
import { authOptions } from '@/lib/auth';

export async function GET(
  _request: Request,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const { id } = await params;
    const tag = await db.tag.findUnique({
      where: { id },
      include: {
        _count: { select: { articles: { where: { deletedAt: null } } } },
        articles: {
          where: { deletedAt: null },
          take: 20,
          orderBy: { createdAt: 'desc' },
          select: {
            id: true,
            title: true,
            slug: true,
            published: true,
            createdAt: true,
          },
        },
      },
    });

    if (!tag) {
      return NextResponse.json({ error: '标签不存在' }, { status: 404 });
    }

    return NextResponse.json(tag);
  } catch (error) {
    console.error('Failed to fetch tag:', error);
    return NextResponse.json({ error: '获取标签失败' }, { status: 500 });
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

    const adminId = (session.user as { adminId?: string }).adminId;
    const { id } = await params;

    const existing = await db.tag.findUnique({ where: { id } });
    if (!existing) {
      return NextResponse.json({ error: '标签不存在' }, { status: 404 });
    }

    const body = await request.json();

    // Check slug uniqueness if changing
    if (body.slug && body.slug !== existing.slug) {
      const slugExists = await db.tag.findUnique({ where: { slug: body.slug } });
      if (slugExists) {
        return NextResponse.json({ error: 'Slug已存在' }, { status: 400 });
      }
    }

    // Check name uniqueness if changing
    if (body.name && body.name !== existing.name) {
      const nameExists = await db.tag.findUnique({ where: { name: body.name } });
      if (nameExists) {
        return NextResponse.json({ error: '标签名称已存在' }, { status: 400 });
      }
    }

    const tag = await db.tag.update({
      where: { id },
      data: {
        name: body.name !== undefined ? body.name : existing.name,
        slug: body.slug !== undefined ? body.slug : existing.slug,
        color: body.color !== undefined ? body.color : existing.color,
      },
      include: {
        _count: { select: { articles: true } },
      },
    });

    // Log action
    await db.systemLog.create({
      data: {
        level: 'info',
        module: 'tag',
        action: 'update',
        message: `更新标签: ${tag.name}`,
        userId: adminId,
      },
    });

    return NextResponse.json(tag);
  } catch (error) {
    console.error('Failed to update tag:', error);
    return NextResponse.json({ error: '更新标签失败' }, { status: 500 });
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

    const existing = await db.tag.findUnique({
      where: { id },
      include: { _count: { select: { articles: true } } },
    });

    if (!existing) {
      return NextResponse.json({ error: '标签不存在' }, { status: 404 });
    }

    await db.tag.delete({ where: { id } });

    // Log action
    await db.systemLog.create({
      data: {
        level: 'info',
        module: 'tag',
        action: 'delete',
        message: `删除标签: ${existing.name}`,
        userId: adminId,
      },
    });

    return NextResponse.json({ message: '标签已删除' });
  } catch (error) {
    console.error('Failed to delete tag:', error);
    return NextResponse.json({ error: '删除标签失败' }, { status: 500 });
  }
}
