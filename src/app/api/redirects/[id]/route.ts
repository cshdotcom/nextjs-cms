import { db } from '@/lib/db';
import { NextResponse } from 'next/server';
import { getServerSession } from 'next-auth';
import { authOptions } from '@/lib/auth';

export async function PUT(
  request: Request,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const session = await getServerSession(authOptions);
    if (!session?.user) {
      return NextResponse.json({ error: '未授权' }, { status: 401 });
    }

    const { id } = await params;
    const body = await request.json();

    const redirect = await db.redirect.update({
      where: { id },
      data: {
        fromPath: body.fromPath,
        toPath: body.toPath,
        statusCode: body.statusCode,
        enabled: body.enabled,
      },
    });

    return NextResponse.json(redirect);
  } catch (error) {
    console.error('Failed to update redirect:', error);
    return NextResponse.json({ error: '更新重定向失败' }, { status: 500 });
  }
}

export async function DELETE(
  _request: Request,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const session = await getServerSession(authOptions);
    if (!session?.user) {
      return NextResponse.json({ error: '未授权' }, { status: 401 });
    }

    const { id } = await params;
    await db.redirect.delete({ where: { id } });

    return NextResponse.json({ message: '已删除' });
  } catch (error) {
    console.error('Failed to delete redirect:', error);
    return NextResponse.json({ error: '删除重定向失败' }, { status: 500 });
  }
}
