import { db } from '@/lib/db';
import { NextResponse } from 'next/server';
import { getServerSession } from 'next-auth';
import { authOptions } from '@/lib/auth';

export async function GET() {
  try {
    const categories = await db.category.findMany({
      include: {
        _count: { select: { articles: { where: { deletedAt: null } } } },
        parent: { select: { id: true, name: true, slug: true } },
        children: { select: { id: true, name: true, slug: true, sortOrder: true }, orderBy: { sortOrder: 'asc' } },
      },
      orderBy: { sortOrder: 'asc' },
    });

    return NextResponse.json(categories);
  } catch (error) {
    console.error('Failed to fetch categories:', error);
    return NextResponse.json({ error: '获取分类列表失败' }, { status: 500 });
  }
}

export async function POST(request: Request) {
  try {
    const session = await getServerSession(authOptions);
    if (!session?.user) {
      return NextResponse.json({ error: '未授权，请先登录' }, { status: 401 });
    }

    const adminId = (session.user as { adminId?: string }).adminId;
    const body = await request.json();

    // Check slug uniqueness
    if (body.slug) {
      const existing = await db.category.findUnique({ where: { slug: body.slug } });
      if (existing) {
        return NextResponse.json({ error: 'Slug已存在' }, { status: 400 });
      }
    }

    // Check name uniqueness
    if (body.name) {
      const existingName = await db.category.findUnique({ where: { name: body.name } });
      if (existingName) {
        return NextResponse.json({ error: '分类名称已存在' }, { status: 400 });
      }
    }

    const slug = body.slug || body.name?.toLowerCase()
      .replace(/[^\w\u4e00-\u9fa5]+/g, '-')
      .replace(/^-+|-+$/g, '') || `category-${Date.now()}`;

    const category = await db.category.create({
      data: {
        name: body.name || '未命名分类',
        slug,
        description: body.description || null,
        coverImage: body.coverImage || null,
        parentId: body.parentId || null,
        sortOrder: body.sortOrder ?? 0,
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
        action: 'create',
        message: `创建分类: ${category.name}`,
        userId: adminId,
      },
    });

    return NextResponse.json(category, { status: 201 });
  } catch (error) {
    console.error('Failed to create category:', error);
    return NextResponse.json({ error: '创建分类失败' }, { status: 500 });
  }
}
