import { db } from '@/lib/db';
import { NextResponse } from 'next/server';
import { getServerSession } from 'next-auth';
import { authOptions } from '@/lib/auth';

export async function GET(request: Request) {
  try {
    const { searchParams } = new URL(request.url);
    const search = searchParams.get('search');

    const where: Record<string, unknown> = {};
    if (search) {
      where.OR = [
        { name: { contains: search } },
        { slug: { contains: search } },
      ];
    }

    const tags = await db.tag.findMany({
      where,
      include: {
        _count: { select: { articles: { where: { deletedAt: null } } } },
      },
      orderBy: { createdAt: 'desc' },
    });

    return NextResponse.json(tags);
  } catch (error) {
    console.error('Failed to fetch tags:', error);
    return NextResponse.json({ error: '获取标签列表失败' }, { status: 500 });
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
      const existing = await db.tag.findUnique({ where: { slug: body.slug } });
      if (existing) {
        return NextResponse.json({ error: 'Slug已存在' }, { status: 400 });
      }
    }

    // Check name uniqueness
    if (body.name) {
      const existingName = await db.tag.findUnique({ where: { name: body.name } });
      if (existingName) {
        return NextResponse.json({ error: '标签名称已存在' }, { status: 400 });
      }
    }

    const slug = body.slug || body.name?.toLowerCase()
      .replace(/[^\w\u4e00-\u9fa5]+/g, '-')
      .replace(/^-+|-+$/g, '') || `tag-${Date.now()}`;

    const tag = await db.tag.create({
      data: {
        name: body.name || '未命名标签',
        slug,
        color: body.color || null,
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
        action: 'create',
        message: `创建标签: ${tag.name}`,
        userId: adminId,
      },
    });

    return NextResponse.json(tag, { status: 201 });
  } catch (error) {
    console.error('Failed to create tag:', error);
    return NextResponse.json({ error: '创建标签失败' }, { status: 500 });
  }
}
