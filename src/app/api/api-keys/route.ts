import { NextResponse } from 'next/server';
import { db } from '@/lib/db';
import { getServerSession } from 'next-auth';
import { authOptions } from '@/lib/auth';
import { randomBytes } from 'crypto';
import type { NextRequest } from 'next/server';

function generateApiKey(): string {
  const prefix = 'zk';
  const key = randomBytes(32).toString('hex');
  return `${prefix}_${key}`;
}

// GET: List user's API keys
export async function GET() {
  try {
    const session = await getServerSession(authOptions);
    if (!session?.user) {
      return NextResponse.json({ error: '未授权' }, { status: 401 });
    }

    const userId = (session.user as { adminId?: string }).adminId;
    if (!userId) {
      return NextResponse.json({ error: '用户ID缺失' }, { status: 400 });
    }

    const keys = await db.apiKey.findMany({
      where: { userId },
      orderBy: { createdAt: 'desc' },
      include: {
        user: {
          select: { id: true, name: true, username: true },
        },
      },
    });

    // Mask the key for security - only show first 8 and last 4 chars
    const masked = keys.map((k) => ({
      ...k,
      key: k.key.substring(0, 8) + '...' + k.key.substring(k.key.length - 4),
    }));

    return NextResponse.json(masked);
  } catch (error) {
    console.error('API keys GET error:', error);
    return NextResponse.json({ error: '获取API密钥失败' }, { status: 500 });
  }
}

// POST: Create new API key
export async function POST(request: Request) {
  try {
    const session = await getServerSession(authOptions);
    if (!session?.user) {
      return NextResponse.json({ error: '未授权' }, { status: 401 });
    }

    const userId = (session.user as { adminId?: string }).adminId;
    if (!userId) {
      return NextResponse.json({ error: '用户ID缺失' }, { status: 400 });
    }

    const role = (session.user as { role?: string }).role;
    if (role !== 'superadmin' && role !== 'admin') {
      return NextResponse.json({ error: '权限不足，仅管理员可创建API密钥' }, { status: 403 });
    }

    const body = await request.json();
    const { name, permissions, expiresAt } = body;

    if (!name || typeof name !== 'string' || name.trim().length === 0) {
      return NextResponse.json({ error: '密钥名称不能为空' }, { status: 400 });
    }

    const key = generateApiKey();
    const perms = Array.isArray(permissions) ? JSON.stringify(permissions) : '[]';

    const apiKey = await db.apiKey.create({
      data: {
        name: name.trim(),
        key,
        userId,
        permissions: perms,
        expiresAt: expiresAt ? new Date(expiresAt) : null,
      },
    });

    // Return full key only on creation (won't be shown again)
    return NextResponse.json({
      ...apiKey,
      message: '请妥善保管此密钥，创建后将无法再次查看完整密钥',
    }, { status: 201 });
  } catch (error) {
    console.error('API key POST error:', error);
    return NextResponse.json({ error: '创建API密钥失败' }, { status: 500 });
  }
}

// DELETE: Delete an API key
export async function DELETE(request: NextRequest) {
  try {
    const session = await getServerSession(authOptions);
    if (!session?.user) {
      return NextResponse.json({ error: '未授权' }, { status: 401 });
    }

    const userId = (session.user as { adminId?: string }).adminId;
    const { searchParams } = new URL(request.url);
    const id = searchParams.get('id');

    if (!id) {
      return NextResponse.json({ error: '缺少密钥ID' }, { status: 400 });
    }

    const existing = await db.apiKey.findUnique({ where: { id } });
    if (!existing) {
      return NextResponse.json({ error: '密钥不存在' }, { status: 404 });
    }

    // Only the key owner or superadmin can delete
    if (existing.userId !== userId && (session.user as { role?: string }).role !== 'superadmin') {
      return NextResponse.json({ error: '权限不足' }, { status: 403 });
    }

    await db.apiKey.delete({ where: { id } });

    return NextResponse.json({ message: 'API密钥已删除' });
  } catch (error) {
    console.error('API key DELETE error:', error);
    return NextResponse.json({ error: '删除API密钥失败' }, { status: 500 });
  }
}

// PUT: Update API key (permissions, enabled status, name)
export async function PUT(request: Request) {
  try {
    const session = await getServerSession(authOptions);
    if (!session?.user) {
      return NextResponse.json({ error: '未授权' }, { status: 401 });
    }

    const userId = (session.user as { adminId?: string }).adminId;
    const body = await request.json();
    const { id, name, permissions, enabled } = body;

    if (!id) {
      return NextResponse.json({ error: '缺少密钥ID' }, { status: 400 });
    }

    const existing = await db.apiKey.findUnique({ where: { id } });
    if (!existing) {
      return NextResponse.json({ error: '密钥不存在' }, { status: 404 });
    }

    // Only the key owner or superadmin can update
    if (existing.userId !== userId && (session.user as { role?: string }).role !== 'superadmin') {
      return NextResponse.json({ error: '权限不足' }, { status: 403 });
    }

    const updateData: { name?: string; permissions?: string; enabled?: boolean } = {};
    if (name !== undefined) updateData.name = name.trim();
    if (permissions !== undefined) updateData.permissions = Array.isArray(permissions) ? JSON.stringify(permissions) : '[]';
    if (enabled !== undefined) updateData.enabled = Boolean(enabled);

    const updated = await db.apiKey.update({
      where: { id },
      data: updateData,
    });

    return NextResponse.json({
      ...updated,
      key: updated.key.substring(0, 8) + '...' + updated.key.substring(updated.key.length - 4),
    });
  } catch (error) {
    console.error('API key PUT error:', error);
    return NextResponse.json({ error: '更新API密钥失败' }, { status: 500 });
  }
}
