import { db } from '@/lib/db';
import { NextResponse } from 'next/server';
import { getServerSession } from 'next-auth';
import { authOptions } from '@/lib/auth';

export async function GET(
  request: Request,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const { id } = await params;
    const plugin = await db.plugin.findUnique({ where: { id } });

    if (!plugin) {
      return NextResponse.json({ error: '插件不存在' }, { status: 404 });
    }

    return NextResponse.json(plugin);
  } catch (error) {
    console.error('Failed to fetch plugin:', error);
    return NextResponse.json({ error: '获取插件详情失败' }, { status: 500 });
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

    const { id } = await params;
    const body = await request.json();

    const existing = await db.plugin.findUnique({ where: { id } });
    if (!existing) {
      return NextResponse.json({ error: '插件不存在' }, { status: 404 });
    }

    // Build update data
    const updateData: Record<string, unknown> = {};
    if (body.displayName !== undefined) updateData.displayName = body.displayName;
    if (body.description !== undefined) updateData.description = body.description;
    if (body.version !== undefined) updateData.version = body.version;
    if (body.author !== undefined) updateData.author = body.author;
    if (body.homepage !== undefined) updateData.homepage = body.homepage;
    if (body.icon !== undefined) updateData.icon = body.icon;
    if (body.enabled !== undefined) updateData.enabled = body.enabled;
    if (body.sortOrder !== undefined) updateData.sortOrder = body.sortOrder;
    if (body.config !== undefined) updateData.config = JSON.stringify(body.config);
    if (body.settings !== undefined) updateData.settings = JSON.stringify(body.settings);

    const plugin = await db.plugin.update({
      where: { id },
      data: updateData,
    });

    // Log action
    const adminId = (session.user as { adminId?: string }).adminId;
    const action = body.enabled !== undefined ? (body.enabled ? 'enable' : 'disable') : 'update';
    await db.systemLog.create({
      data: {
        level: 'info',
        module: 'plugin',
        action,
        message: `${action === 'enable' ? '启用' : action === 'disable' ? '禁用' : '更新'}插件: ${plugin.displayName}`,
        userId: adminId,
      },
    });

    return NextResponse.json(plugin);
  } catch (error) {
    console.error('Failed to update plugin:', error);
    return NextResponse.json({ error: '更新插件失败' }, { status: 500 });
  }
}

export async function DELETE(
  request: Request,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const session = await getServerSession(authOptions);
    if (!session?.user) {
      return NextResponse.json({ error: '未授权，请先登录' }, { status: 401 });
    }

    const { id } = await params;
    const existing = await db.plugin.findUnique({ where: { id } });
    if (!existing) {
      return NextResponse.json({ error: '插件不存在' }, { status: 404 });
    }

    await db.plugin.delete({ where: { id } });

    // Log action
    const adminId = (session.user as { adminId?: string }).adminId;
    await db.systemLog.create({
      data: {
        level: 'warn',
        module: 'plugin',
        action: 'uninstall',
        message: `卸载插件: ${existing.displayName}`,
        userId: adminId,
      },
    });

    return NextResponse.json({ success: true });
  } catch (error) {
    console.error('Failed to delete plugin:', error);
    return NextResponse.json({ error: '卸载插件失败' }, { status: 500 });
  }
}
