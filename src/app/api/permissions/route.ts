import { db } from '@/lib/db';
import { NextResponse } from 'next/server';
import { getServerSession } from 'next-auth';
import { authOptions } from '@/lib/auth';
import {
  getUserPermissions,
  checkPermission,
  ROLE_DEFAULTS,
  RESOURCES,
  ACTIONS,
  type Resource,
  type Action,
  type PermissionMap,
} from '@/lib/permissions';

// GET /api/permissions - Get permissions for current user or all role defaults
export async function GET(request: Request) {
  try {
    const session = await getServerSession(authOptions);
    if (!session) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }

    const userId = (session.user as { adminId?: string }).adminId;
    const role = (session.user as { role?: string }).role;
    const url = new URL(request.url);

    // If requesting user's own permissions
    if (url.searchParams.get('me') === 'true' && userId) {
      const permissions = await getUserPermissions(userId);
      return NextResponse.json({ permissions, role });
    }

    // If requesting role defaults
    if (url.searchParams.get('defaults') === 'true') {
      // Only superadmin/admin can view role defaults
      if (role !== 'superadmin' && role !== 'admin') {
        return NextResponse.json({ error: '权限不足' }, { status: 403 });
      }
      return NextResponse.json({ roleDefaults: ROLE_DEFAULTS });
    }

    // If requesting a specific user's permissions (admin only)
    const targetUserId = url.searchParams.get('userId');
    if (targetUserId) {
      if (role !== 'superadmin' && role !== 'admin') {
        return NextResponse.json({ error: '权限不足' }, { status: 403 });
      }
      const permissions = await getUserPermissions(targetUserId);
      const targetUser = await db.admin.findUnique({
        where: { id: targetUserId },
        select: { id: true, username: true, name: true, role: true, groupId: true, group: { select: { id: true, name: true, displayName: true } } },
      });
      return NextResponse.json({ permissions, user: targetUser });
    }

    // Default: return current user's permissions
    if (userId) {
      const permissions = await getUserPermissions(userId);
      return NextResponse.json({ permissions, role });
    }

    return NextResponse.json({ error: 'Invalid request' }, { status: 400 });
  } catch (error) {
    console.error('Failed to fetch permissions:', error);
    return NextResponse.json({ error: 'Failed' }, { status: 500 });
  }
}

// PUT /api/permissions - Update individual permission override
export async function PUT(request: Request) {
  try {
    const session = await getServerSession(authOptions);
    if (!session) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }

    const role = (session.user as { role?: string }).role;
    if (role !== 'superadmin') {
      return NextResponse.json({ error: '权限不足，仅超级管理员可修改权限' }, { status: 403 });
    }

    const body = await request.json();
    const { userId, resource, action, allowed } = body as {
      userId: string;
      resource: Resource;
      action: Action;
      allowed: boolean;
    };

    if (!userId || !resource || !action || allowed === undefined) {
      return NextResponse.json({ error: '参数不完整' }, { status: 400 });
    }

    if (!RESOURCES.includes(resource)) {
      return NextResponse.json({ error: '无效的资源类型' }, { status: 400 });
    }

    if (!ACTIONS.includes(action)) {
      return NextResponse.json({ error: '无效的操作类型' }, { status: 400 });
    }

    // Use `user:{userId}` as the role for individual overrides
    const permRole = `user:${userId}`;

    const permission = await db.permission.upsert({
      where: {
        role_resource_action: {
          role: permRole,
          resource,
          action,
        },
      },
      update: { allowed },
      create: {
        role: permRole,
        resource,
        action,
        allowed,
      },
    });

    return NextResponse.json(permission);
  } catch (error) {
    console.error('Failed to update permission:', error);
    return NextResponse.json({ error: 'Failed' }, { status: 500 });
  }
}

// DELETE /api/permissions - Remove individual permission override (revert to role/group default)
export async function DELETE(request: Request) {
  try {
    const session = await getServerSession(authOptions);
    if (!session) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }

    const role = (session.user as { role?: string }).role;
    if (role !== 'superadmin') {
      return NextResponse.json({ error: '权限不足，仅超级管理员可删除权限覆盖' }, { status: 403 });
    }

    const body = await request.json();
    const { userId, resource, action } = body as {
      userId: string;
      resource: Resource;
      action: Action;
    };

    const permRole = `user:${userId}`;

    await db.permission.deleteMany({
      where: {
        role: permRole,
        resource,
        action,
      },
    });

    return NextResponse.json({ success: true });
  } catch (error) {
    console.error('Failed to delete permission override:', error);
    return NextResponse.json({ error: 'Failed' }, { status: 500 });
  }
}

// POST /api/permissions - Batch update permissions
export async function POST(request: Request) {
  try {
    const session = await getServerSession(authOptions);
    if (!session) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }

    const role = (session.user as { role?: string }).role;
    if (role !== 'superadmin') {
      return NextResponse.json({ error: '权限不足，仅超级管理员可修改权限' }, { status: 403 });
    }

    const body = await request.json();
    const { userId, permissions } = body as {
      userId: string;
      permissions: Partial<PermissionMap>;
    };

    if (!userId || !permissions) {
      return NextResponse.json({ error: '参数不完整' }, { status: 400 });
    }

    const permRole = `user:${userId}`;

    // Delete all existing overrides for this user
    await db.permission.deleteMany({
      where: { role: permRole },
    });

    // Create new overrides where permission differs from role default
    const user = await db.admin.findUnique({ where: { id: userId } });
    if (!user) {
      return NextResponse.json({ error: '用户不存在' }, { status: 404 });
    }

    const roleDefaults = ROLE_DEFAULTS[user.role];
    const creates = [];

    for (const resource of RESOURCES) {
      if (permissions[resource]) {
        for (const action of ACTIONS) {
          const permValue = permissions[resource]?.[action as Action];
          const defaultVal = roleDefaults?.[resource]?.[action as Action] ?? false;
          // Only create override if different from role default
          if (permValue !== undefined && permValue !== defaultVal) {
            creates.push(
              db.permission.create({
                data: {
                  role: permRole,
                  resource,
                  action,
                  allowed: permValue,
                },
              })
            );
          }
        }
      }
    }

    if (creates.length > 0) {
      await Promise.all(creates);
    }

    return NextResponse.json({ success: true, overridesCount: creates.length });
  } catch (error) {
    console.error('Failed to batch update permissions:', error);
    return NextResponse.json({ error: 'Failed' }, { status: 500 });
  }
}
