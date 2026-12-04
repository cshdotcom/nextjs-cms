import { db } from '@/lib/db';
import { NextResponse } from 'next/server';
import { getServerSession } from 'next-auth';
import { authOptions } from '@/lib/auth';

// GET - List friend links (public visitors only see visible links; admin sessions see all)
export async function GET() {
  try {
    const session = await getServerSession(authOptions);

    const links = await db.friendLink.findMany({
      where: session?.user ? {} : { visible: true },
      orderBy: { sortOrder: 'asc' },
    });
    return NextResponse.json(links);
  } catch (error) {
    console.error('Failed to fetch friend links:', error);
    return NextResponse.json({ error: '获取友情链接失败' }, { status: 500 });
  }
}

// POST - Create friend link
export async function POST(request: Request) {
  try {
    const session = await getServerSession(authOptions);
    if (!session?.user) {
      return NextResponse.json({ error: '未授权' }, { status: 401 });
    }

    const body = await request.json();
    const link = await db.friendLink.create({
      data: {
        name: body.name,
        url: body.url,
        logo: body.logo || null,
        description: body.description || null,
        sortOrder: body.sortOrder || 0,
        visible: body.visible ?? true,
        group: body.group || 'default',
      },
    });

    // Log action
    const adminId = (session.user as { adminId?: string }).adminId;
    await db.systemLog.create({
      data: { level: 'info', module: 'friend-link', action: 'create', message: `添加友情链接: ${link.name}`, userId: adminId },
    });

    return NextResponse.json(link, { status: 201 });
  } catch (error) {
    console.error('Failed to create friend link:', error);
    return NextResponse.json({ error: '创建友情链接失败' }, { status: 500 });
  }
}
