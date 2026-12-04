import { db } from '@/lib/db';
import { NextResponse } from 'next/server';
import { getServerSession } from 'next-auth';
import { authOptions } from '@/lib/auth';
import { ROLE_DEFAULTS, RESOURCES, ACTIONS, type PermissionMap } from '@/lib/permissions';

// GET /api/user-groups - List all user groups (admin roles only)
export async function GET() {
  try {
    const session = await getServerSession(authOptions);
    if (!session) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }

    // Group definitions expose the permission model - restrict to admins
    const role = (session.user as { role?: string } | undefined)?.role;
    if (role !== 'superadmin' && role !== 'admin') {
      return NextResponse.json({ error: '权限不足，仅管理员可查看用户组' }, { status: 403 });
    }

    const groups = await db.userGroup.findMany({
      include: {
        _count: {
          select: { members: true },
        },
      },
      orderBy: { createdAt: 'asc' },
    });

    // Parse permissions JSON for each group
    const result = groups.map((g) => ({
      ...g,
      memberCount: g._count.members,
      permissions: JSON.parse(g.permissions),
      _count: undefined,
    }));

    return NextResponse.json(result);
  } catch (error) {
    console.error('Failed to fetch user groups:', error);
    return NextResponse.json({ error: 'Failed' }, { status: 500 });
  }
}

// POST /api/user-groups - Create a new user group
export async function POST(request: Request) {
  try {
    const session = await getServerSession(authOptions);
    if (!session) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }

    const role = (session.user as { role?: string }).role;
    if (role !== 'superadmin') {
      return NextResponse.json({ error: '权限不足，仅超级管理员可创建用户组' }, { status: 403 });
    }

    const body = await request.json();
    const { name, displayName, description, permissions, color } = body as {
      name: string;
      displayName: string;
      description?: string;
      permissions?: Partial<PermissionMap>;
      color?: string;
    };

    if (!name || !displayName) {
      return NextResponse.json({ error: '组名和显示名称不能为空' }, { status: 400 });
    }

    // Check if name already exists
    const existing = await db.userGroup.findUnique({ where: { name } });
    if (existing) {
      return NextResponse.json({ error: '组名已存在' }, { status: 400 });
    }

    // Validate permissions format
    const permsJson = permissions ? JSON.stringify(permissions) : '{}';

    const group = await db.userGroup.create({
      data: {
        name,
        displayName,
        description: description || null,
        permissions: permsJson,
        color: color || null,
      },
    });

    return NextResponse.json({
      ...group,
      permissions: JSON.parse(group.permissions),
      memberCount: 0,
    }, { status: 201 });
  } catch (error) {
    console.error('Failed to create user group:', error);
    return NextResponse.json({ error: 'Failed' }, { status: 500 });
  }
}

// PUT /api/user-groups - Update a user group
export async function PUT(request: Request) {
  try {
    const session = await getServerSession(authOptions);
    if (!session) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }

    const role = (session.user as { role?: string }).role;
    if (role !== 'superadmin') {
      return NextResponse.json({ error: '权限不足，仅超级管理员可修改用户组' }, { status: 403 });
    }

    const body = await request.json();
    const { id, name, displayName, description, permissions, color } = body as {
      id: string;
      name?: string;
      displayName?: string;
      description?: string;
      permissions?: Partial<PermissionMap>;
      color?: string;
    };

    if (!id) {
      return NextResponse.json({ error: '缺少组ID' }, { status: 400 });
    }

    const updateData: { name?: string; displayName?: string; description?: string | null; permissions?: string; color?: string | null } = {};
    if (name !== undefined) updateData.name = name;
    if (displayName !== undefined) updateData.displayName = displayName;
    if (description !== undefined) updateData.description = description || null;
    if (permissions !== undefined) updateData.permissions = JSON.stringify(permissions);
    if (color !== undefined) updateData.color = color || null;

    // Check name uniqueness if changing
    if (name) {
      const existing = await db.userGroup.findFirst({
        where: { name, NOT: { id } },
      });
      if (existing) {
        return NextResponse.json({ error: '组名已存在' }, { status: 400 });
      }
    }

    const group = await db.userGroup.update({
      where: { id },
      data: updateData,
      include: { _count: { select: { members: true } } },
    });

    return NextResponse.json({
      ...group,
      permissions: JSON.parse(group.permissions),
      memberCount: group._count.members,
      _count: undefined,
    });
  } catch (error) {
    console.error('Failed to update user group:', error);
    return NextResponse.json({ error: 'Failed' }, { status: 500 });
  }
}

// DELETE /api/user-groups - Delete a user group
export async function DELETE(request: Request) {
  try {
    const session = await getServerSession(authOptions);
    if (!session) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }

    const role = (session.user as { role?: string }).role;
    if (role !== 'superadmin') {
      return NextResponse.json({ error: '权限不足，仅超级管理员可删除用户组' }, { status: 403 });
    }

    const body = await request.json();
    const { id } = body as { id: string };

    if (!id) {
      return NextResponse.json({ error: '缺少组ID' }, { status: 400 });
    }

    // Remove group from all members first
    await db.admin.updateMany({
      where: { groupId: id },
      data: { groupId: null },
    });

    await db.userGroup.delete({ where: { id } });

    return NextResponse.json({ success: true });
  } catch (error) {
    console.error('Failed to delete user group:', error);
    return NextResponse.json({ error: 'Failed' }, { status: 500 });
  }
}

// PATCH /api/user-groups - Seed default groups
export async function PATCH() {
  try {
    const session = await getServerSession(authOptions);
    if (!session) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }

    const role = (session.user as { role?: string }).role;
    if (role !== 'superadmin') {
      return NextResponse.json({ error: '权限不足' }, { status: 403 });
    }

    const defaultGroups = [
      {
        name: 'admins',
        displayName: '管理员组',
        description: '系统管理员，拥有大部分管理权限',
        color: '#10b981',
        permissions: JSON.stringify(ROLE_DEFAULTS.admin),
      },
      {
        name: 'editors',
        displayName: '编辑组',
        description: '内容编辑，可管理文章、页面和媒体',
        color: '#3b82f6',
        permissions: JSON.stringify(ROLE_DEFAULTS.editor),
      },
      {
        name: 'authors',
        displayName: '作者组',
        description: '内容作者，可创建和发布自己的文章',
        color: '#a855f7',
        permissions: JSON.stringify(ROLE_DEFAULTS.author),
      },
      {
        name: 'contributors',
        displayName: '贡献者组',
        description: '内容贡献者，可创建文章草稿',
        color: '#f97316',
        permissions: JSON.stringify(ROLE_DEFAULTS.contributor),
      },
    ];

    const results: Array<{ name: string; id: string; [key: string]: unknown }> = [];
    for (const group of defaultGroups) {
      const result = await db.userGroup.upsert({
        where: { name: group.name },
        update: {
          displayName: group.displayName,
          description: group.description,
          color: group.color,
          permissions: group.permissions,
        },
        create: group,
      });
      results.push(result);
    }

    return NextResponse.json({ seeded: results.length, groups: results });
  } catch (error) {
    console.error('Failed to seed user groups:', error);
    return NextResponse.json({ error: 'Failed' }, { status: 500 });
  }
}
