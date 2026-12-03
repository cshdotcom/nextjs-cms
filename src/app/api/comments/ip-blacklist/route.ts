import { db } from '@/lib/db';
import { NextResponse } from 'next/server';
import { getServerSession } from 'next-auth';
import { authOptions } from '@/lib/auth';

export async function GET() {
  try {
    const session = await getServerSession(authOptions);
    if (!session?.user) {
      return NextResponse.json({ error: '未授权' }, { status: 401 });
    }

    const blacklist = await db.ipBlacklist.findMany({
      orderBy: { createdAt: 'desc' },
    });

    return NextResponse.json(blacklist);
  } catch (error) {
    console.error('Failed to fetch IP blacklist:', error);
    return NextResponse.json({ error: '获取IP黑名单失败' }, { status: 500 });
  }
}

export async function POST(request: Request) {
  try {
    const session = await getServerSession(authOptions);
    if (!session?.user) {
      return NextResponse.json({ error: '未授权' }, { status: 401 });
    }

    const body = await request.json();

    if (!body.ip) {
      return NextResponse.json({ error: 'IP地址不能为空' }, { status: 400 });
    }

    const existing = await db.ipBlacklist.findUnique({
      where: { ip: body.ip },
    });

    if (existing) {
      return NextResponse.json({ error: '该IP已在黑名单中' }, { status: 400 });
    }

    const entry = await db.ipBlacklist.create({
      data: {
        ip: body.ip,
        reason: body.reason || null,
      },
    });

    return NextResponse.json(entry, { status: 201 });
  } catch (error) {
    console.error('Failed to add IP blacklist:', error);
    return NextResponse.json({ error: '添加IP黑名单失败' }, { status: 500 });
  }
}

export async function DELETE(request: Request) {
  try {
    const session = await getServerSession(authOptions);
    if (!session?.user) {
      return NextResponse.json({ error: '未授权' }, { status: 401 });
    }

    const { searchParams } = new URL(request.url);
    const id = searchParams.get('id');

    if (!id) {
      return NextResponse.json({ error: '缺少黑名单ID' }, { status: 400 });
    }

    await db.ipBlacklist.delete({ where: { id } });

    return NextResponse.json({ message: '已移除' });
  } catch (error) {
    console.error('Failed to remove IP blacklist:', error);
    return NextResponse.json({ error: '移除IP黑名单失败' }, { status: 500 });
  }
}
