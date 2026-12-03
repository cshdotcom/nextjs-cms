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
    const menu = await db.menu.findUnique({
      where: { id },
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

    if (!menu) {
      return NextResponse.json({ error: '菜单不存在' }, { status: 404 });
    }

    return NextResponse.json(menu);
  } catch (error) {
    console.error('Failed to fetch menu:', error);
    return NextResponse.json({ error: '获取菜单失败' }, { status: 500 });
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

    const existing = await db.menu.findUnique({ where: { id } });
    if (!existing) {
      return NextResponse.json({ error: '菜单不存在' }, { status: 404 });
    }

    const body = await request.json();

    // Check slug uniqueness if changing
    if (body.slug && body.slug !== existing.slug) {
      const slugExists = await db.menu.findUnique({ where: { slug: body.slug } });
      if (slugExists) {
        return NextResponse.json({ error: 'Slug已存在' }, { status: 400 });
      }
    }

    // Update basic fields
    const updateData: Parameters<typeof db.menu.update>[0]['data'] = {
      name: body.name !== undefined ? body.name : existing.name,
      slug: body.slug !== undefined ? body.slug : existing.slug,
    };

    // Handle items: delete all existing and recreate
    if (body.items !== undefined) {
      // Delete ALL items for this menu (cascade handles children)
      await db.menuItem.deleteMany({ where: { menuId: id } });

      if (body.items.length > 0) {
        // Create items with nested children
        for (let index = 0; index < body.items.length; index++) {
          const item = body.items[index];
          const parentItem = await db.menuItem.create({
            data: {
              menuId: id,
              label: item.label,
              url: item.url,
              target: item.target || '_self',
              icon: item.icon || null,
              sortOrder: item.sortOrder ?? index,
              parentId: null,
            },
          });

          // Create children if any
          if (item.children && item.children.length > 0) {
            for (let childIndex = 0; childIndex < item.children.length; childIndex++) {
              const child = item.children[childIndex];
              const childItem = await db.menuItem.create({
                data: {
                  menuId: id,
                  label: child.label,
                  url: child.url,
                  target: child.target || '_self',
                  icon: child.icon || null,
                  sortOrder: child.sortOrder ?? childIndex,
                  parentId: parentItem.id,
                },
              });

              // Create grand-children if any
              if (child.children && child.children.length > 0) {
                for (let gcIndex = 0; gcIndex < child.children.length; gcIndex++) {
                  const gc = child.children[gcIndex];
                  await db.menuItem.create({
                    data: {
                      menuId: id,
                      label: gc.label,
                      url: gc.url,
                      target: gc.target || '_self',
                      icon: gc.icon || null,
                      sortOrder: gc.sortOrder ?? gcIndex,
                      parentId: childItem.id,
                    },
                  });
                }
              }
            }
          }
        }
      }
    }

    const menu = await db.menu.update({
      where: { id },
      data: updateData,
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
        action: 'update',
        message: `更新菜单: ${menu.name}`,
        userId: adminId,
      },
    });

    return NextResponse.json(menu);
  } catch (error) {
    console.error('Failed to update menu:', error);
    return NextResponse.json({ error: '更新菜单失败' }, { status: 500 });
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

    const existing = await db.menu.findUnique({ where: { id } });
    if (!existing) {
      return NextResponse.json({ error: '菜单不存在' }, { status: 404 });
    }

    // Delete menu (cascade will handle items)
    await db.menu.delete({ where: { id } });

    // Log action
    await db.systemLog.create({
      data: {
        level: 'info',
        module: 'menu',
        action: 'delete',
        message: `删除菜单: ${existing.name}`,
        userId: adminId,
      },
    });

    return NextResponse.json({ message: '菜单已删除' });
  } catch (error) {
    console.error('Failed to delete menu:', error);
    return NextResponse.json({ error: '删除菜单失败' }, { status: 500 });
  }
}
