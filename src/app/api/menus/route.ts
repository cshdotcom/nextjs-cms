import { db } from '@/lib/db';
import { NextResponse } from 'next/server';
import { getServerSession } from 'next-auth';
import { authOptions } from '@/lib/auth';

export async function GET() {
  try {
    const menus = await db.menu.findMany({
      include: {
        items: {
          include: {
            children: {
              include: {
                children: true,
              },
              orderBy: { sortOrder: 'asc' },
            },
          },
          where: { parentId: null },
          orderBy: { sortOrder: 'asc' },
        },
      },
      orderBy: { createdAt: 'desc' },
    });

    return NextResponse.json(menus);
  } catch (error) {
    console.error('Failed to fetch menus:', error);
    return NextResponse.json({ error: '获取菜单列表失败' }, { status: 500 });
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

    if (!body.name) {
      return NextResponse.json({ error: '菜单名称为必填项' }, { status: 400 });
    }

    // Check slug uniqueness
    if (body.slug) {
      const existing = await db.menu.findUnique({ where: { slug: body.slug } });
      if (existing) {
        return NextResponse.json({ error: 'Slug已存在' }, { status: 400 });
      }
    }

    const slug = body.slug || body.name.toLowerCase()
      .replace(/[^\w\u4e00-\u9fa5]+/g, '-')
      .replace(/^-+|-+$/g, '') || `menu-${Date.now()}`;

    // Create menu with items
    const menuData: Parameters<typeof db.menu.create>[0]['data'] = {
      name: body.name,
      slug,
    };

    // Handle menu items if provided
    if (body.items && body.items.length > 0) {
      menuData.items = {
        create: body.items.map((item: { label: string; url: string; target?: string; icon?: string; sortOrder?: number; parentId?: string; children?: { label: string; url: string; target?: string; icon?: string; sortOrder?: number; parentId?: string }[] }, index: number) => ({
          label: item.label,
          url: item.url,
          target: item.target || '_self',
          icon: item.icon || null,
          sortOrder: item.sortOrder ?? index,
          children: item.children?.length
            ? {
                create: item.children.map((child: { label: string; url: string; target?: string; icon?: string; sortOrder?: number; parentId?: string }, childIndex: number) => ({
                  label: child.label,
                  url: child.url,
                  target: child.target || '_self',
                  icon: child.icon || null,
                  sortOrder: child.sortOrder ?? childIndex,
                })),
              }
            : undefined,
        })),
      };
    }

    const menu = await db.menu.create({
      data: menuData,
      include: {
        items: {
          include: {
            children: {
              include: {
                children: true,
              },
              orderBy: { sortOrder: 'asc' },
            },
          },
          where: { parentId: null },
          orderBy: { sortOrder: 'asc' },
        },
      },
    });

    // Log action
    await db.systemLog.create({
      data: {
        level: 'info',
        module: 'menu',
        action: 'create',
        message: `创建菜单: ${menu.name}`,
        userId: adminId,
      },
    });

    return NextResponse.json(menu, { status: 201 });
  } catch (error) {
    console.error('Failed to create menu:', error);
    return NextResponse.json({ error: '创建菜单失败' }, { status: 500 });
  }
}
