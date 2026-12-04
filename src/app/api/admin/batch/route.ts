import { db } from '@/lib/db';
import { NextResponse } from 'next/server';
import { getServerSession } from 'next-auth';
import { authOptions } from '@/lib/auth';

// POST /api/admin/batch - Batch operations on users
export async function POST(request: Request) {
  try {
    const session = await getServerSession(authOptions);
    if (!session) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }

    const role = (session.user as { role?: string }).role;
    if (role !== 'superadmin') {
      return NextResponse.json({ error: '权限不足' }, { status: 403 });
    }

    const body = await request.json();
    const { action, userIds, data } = body as {
      action: 'changeGroup' | 'changeRole' | 'delete';
      userIds: string[];
      data?: { groupId?: string; role?: string };
    };

    if (!action || !userIds || !Array.isArray(userIds) || userIds.length === 0) {
      return NextResponse.json({ error: '参数无效' }, { status: 400 });
    }

    // Cannot batch delete self
    const currentAdminId = (session.user as { adminId?: string }).adminId;

    const results = { succeeded: 0, failed: 0, errors: [] as string[] };

    if (action === 'changeGroup') {
      if (!data?.groupId && data?.groupId !== 'none') {
        return NextResponse.json({ error: '缺少用户组ID' }, { status: 400 });
      }
      const groupId = data.groupId === 'none' ? null : data.groupId;
      for (const userId of userIds) {
        try {
          await db.admin.update({
            where: { id: userId },
            data: { groupId },
          });
          results.succeeded++;
        } catch {
          results.failed++;
          results.errors.push(`用户 ${userId} 更新失败`);
        }
      }
    } else if (action === 'changeRole') {
      if (!data?.role) {
        return NextResponse.json({ error: '缺少角色' }, { status: 400 });
      }
      const validRoles = ['superadmin', 'admin', 'editor', 'author', 'contributor', 'reader'];
      if (!validRoles.includes(data.role)) {
        return NextResponse.json({ error: '无效的角色' }, { status: 400 });
      }
      // Check if trying to demote the last superadmin
      if (data.role !== 'superadmin') {
        const superadminIds = (await db.admin.findMany({
          where: { role: 'superadmin' },
          select: { id: true },
        })).map(a => a.id);
        const remainingSuperadmins = superadminIds.filter(id => !userIds.includes(id));
        if (remainingSuperadmins.length === 0) {
          return NextResponse.json({ error: '不能移除最后一个超级管理员的角色' }, { status: 400 });
        }
      }
      for (const userId of userIds) {
        try {
          await db.admin.update({
            where: { id: userId },
            data: { role: data.role },
          });
          results.succeeded++;
        } catch {
          results.failed++;
          results.errors.push(`用户 ${userId} 更新失败`);
        }
      }
    } else if (action === 'delete') {
      for (const userId of userIds) {
        if (userId === currentAdminId) {
          results.failed++;
          results.errors.push('不能删除自己');
          continue;
        }
        try {
          // Check if deleting last superadmin
          const target = await db.admin.findUnique({ where: { id: userId } });
          if (target?.role === 'superadmin') {
            const superadminCount = await db.admin.count({ where: { role: 'superadmin' } });
            if (superadminCount <= 1) {
              results.failed++;
              results.errors.push('不能删除最后一个超级管理员');
              continue;
            }
          }
          await db.admin.delete({ where: { id: userId } });
          results.succeeded++;
        } catch {
          results.failed++;
          results.errors.push(`用户 ${userId} 删除失败`);
        }
      }
    } else {
      return NextResponse.json({ error: '不支持的操作' }, { status: 400 });
    }

    return NextResponse.json(results);
  } catch (error) {
    console.error('Batch operation failed:', error);
    return NextResponse.json({ error: '批量操作失败' }, { status: 500 });
  }
}
