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

    const link = await db.friendLink.update({
      where: { id },
      data: {
        name: body.name,
        url: body.url,
        logo: body.logo,
        description: body.description,
        sortOrder: body.sortOrder,
        visible: body.visible,
        group: body.group,
      },
    });

    return NextResponse.json(link);
  } catch (error) {
    console.error('Failed to update friend link:', error);
    return NextResponse.json({ error: '更新友情链接失败' }, { status: 500 });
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
    await db.friendLink.delete({ where: { id } });

    return NextResponse.json({ message: '已删除' });
  } catch (error) {
    console.error('Failed to delete friend link:', error);
    return NextResponse.json({ error: '删除友情链接失败' }, { status: 500 });
  }
}
