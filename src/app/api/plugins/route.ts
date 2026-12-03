import { db } from '@/lib/db';
import { NextResponse } from 'next/server';
import { getServerSession } from 'next-auth';
import { authOptions } from '@/lib/auth';

export async function GET(request: Request) {
  try {
    const { searchParams } = new URL(request.url);
    const filter = searchParams.get('filter') || 'all'; // all, enabled, disabled
    const search = searchParams.get('search') || '';

    const where: Record<string, unknown> = {};

    if (filter === 'enabled') {
      where.enabled = true;
    } else if (filter === 'disabled') {
      where.enabled = false;
    }

    if (search) {
      where.OR = [
        { name: { contains: search } },
        { displayName: { contains: search } },
        { description: { contains: search } },
        { author: { contains: search } },
      ];
    }

    const plugins = await db.plugin.findMany({
      where,
      orderBy: { sortOrder: 'asc' },
    });

    return NextResponse.json(plugins);
  } catch (error) {
    console.error('Failed to fetch plugins:', error);
    return NextResponse.json({ error: '获取插件列表失败' }, { status: 500 });
  }
}

export async function POST(request: Request) {
  try {
    const session = await getServerSession(authOptions);
    if (!session?.user) {
      return NextResponse.json({ error: '未授权，请先登录' }, { status: 401 });
    }

    const body = await request.json();

    // Validate required fields
    if (!body.name || !body.displayName) {
      return NextResponse.json({ error: '插件名称和显示名称为必填项' }, { status: 400 });
    }

    // Check uniqueness
    const existing = await db.plugin.findUnique({ where: { name: body.name } });
    if (existing) {
      return NextResponse.json({ error: '插件名称已存在' }, { status: 400 });
    }

    // Get max sortOrder
    const maxSortPlugin = await db.plugin.findFirst({
      orderBy: { sortOrder: 'desc' },
      select: { sortOrder: true },
    });
    const nextSort = (maxSortPlugin?.sortOrder ?? -1) + 1;

    const plugin = await db.plugin.create({
      data: {
        name: body.name,
        displayName: body.displayName,
        description: body.description || null,
        version: body.version || '1.0.0',
        author: body.author || null,
        homepage: body.homepage || null,
        icon: body.icon || null,
        enabled: body.enabled ?? false,
        sortOrder: body.sortOrder ?? nextSort,
        config: body.config ? JSON.stringify(body.config) : null,
        settings: body.settings ? JSON.stringify(body.settings) : null,
      },
    });

    // Log action
    const adminId = (session.user as { adminId?: string }).adminId;
    await db.systemLog.create({
      data: {
        level: 'info',
        module: 'plugin',
        action: 'install',
        message: `安装插件: ${plugin.displayName}`,
        userId: adminId,
      },
    });

    return NextResponse.json(plugin, { status: 201 });
  } catch (error) {
    console.error('Failed to install plugin:', error);
    return NextResponse.json({ error: '安装插件失败' }, { status: 500 });
  }
}
