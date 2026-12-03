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
    const category = await db.category.findUnique({
      where: { id },
      include: {
        _count: { select: { articles: { where: { deletedAt: null } } } },
        parent: { select: { id: true, name: true, slug: true } },
        children: { orderBy: { sortOrder: 'asc' } },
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

    if (!category) {
      return NextResponse.json({ error: '分类不存在' }, { status: 404 });
    }

    return NextResponse.json(category);
  } catch (error) {
    console.error('Failed to fetch category:', error);
    return NextResponse.json({ error: '获取分类失败' }, { status: 500 });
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

    const existing = await db.category.findUnique({ where: { id } });
    if (!existing) {
      return NextResponse.json({ error: '分类不存在' }, { status: 404 });
    }

    const body = await request.json();

    // Check slug uniqueness if changing
    if (body.slug && body.slug !== existing.slug) {
      const slugExists = await db.category.findUnique({ where: { slug: body.slug } });
      if (slugExists) {
        return NextResponse.json({ error: 'Slug已存在' }, { status: 400 });
      }
    }

    // Check name uniqueness if changing
    if (body.name && body.name !== existing.name) {
      const nameExists = await db.category.findUnique({ where: { name: body.name } });
      if (nameExists) {
        return NextResponse.json({ error: '分类名称已存在' }, { status: 400 });
      }
    }

    // Prevent setting parent to self
    if (body.parentId === id) {
      return NextResponse.json({ error: '不能将自身设为父分类' }, { status: 400 });
    }

    const category = await db.category.update({
      where: { id },
      data: {
        name: body.name !== undefined ? body.name : existing.name,
        slug: body.slug !== undefined ? body.slug : existing.slug,
        description: body.description !== undefined ? body.description : existing.description,
        coverImage: body.coverImage !== undefined ? body.coverImage : existing.coverImage,
        parentId: body.parentId !== undefined ? body.parentId : existing.parentId,
        sortOrder: body.sortOrder !== undefined ? body.sortOrder : existing.sortOrder,
      },
      include: {
        parent: { select: { id: true, name: true, slug: true } },
        children: true,
        _count: { select: { articles: true } },
      },
    });

    // Log action
    await db.systemLog.create({
      data: {
        level: 'info',
        module: 'category',
        action: 'update',
        message: `更新分类: ${category.name}`,
        userId: adminId,
      },
    });

    return NextResponse.json(category);
  } catch (error) {
    console.error('Failed to update category:', error);
    return NextResponse.json({ error: '更新分类失败' }, { status: 500 });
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

    const existing = await db.category.findUnique({
      where: { id },
      include: { _count: { select: { articles: true, children: true } } },
    });

    if (!existing) {
      return NextResponse.json({ error: '分类不存在' }, { status: 404 });
    }

    if (existing._count.articles > 0) {
      return NextResponse.json(
        { error: '该分类下还有文章，无法删除' },
        { status: 400 }
      );
    }

    if (existing._count.children > 0) {
      return NextResponse.json(
        { error: '该分类下还有子分类，无法删除' },
        { status: 400 }
      );
    }

    await db.category.delete({ where: { id } });

    // Log action
    await db.systemLog.create({
      data: {
        level: 'info',
        module: 'category',
        action: 'delete',
        message: `删除分类: ${existing.name}`,
        userId: adminId,
      },
    });

    return NextResponse.json({ message: '分类已删除' });
  } catch (error) {
    console.error('Failed to delete category:', error);
    return NextResponse.json({ error: '删除分类失败' }, { status: 500 });
  }
}
