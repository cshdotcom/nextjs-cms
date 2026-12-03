import { db } from '@/lib/db';
import { NextResponse } from 'next/server';
import { getServerSession } from 'next-auth';
import { authOptions } from '@/lib/auth';

// GET - List all redirects
export async function GET() {
  try {
    const redirects = await db.redirect.findMany({
      orderBy: { createdAt: 'desc' },
    });
    return NextResponse.json(redirects);
  } catch (error) {
    console.error('Failed to fetch redirects:', error);
    return NextResponse.json({ error: '获取重定向列表失败' }, { status: 500 });
  }
}

// POST - Create redirect
export async function POST(request: Request) {
  try {
    const session = await getServerSession(authOptions);
    if (!session?.user) {
      return NextResponse.json({ error: '未授权' }, { status: 401 });
    }

    const body = await request.json();
    const redirect = await db.redirect.create({
      data: {
        fromPath: body.fromPath,
        toPath: body.toPath,
        statusCode: body.statusCode || 301,
        enabled: body.enabled ?? true,
      },
    });

    return NextResponse.json(redirect, { status: 201 });
  } catch (error) {
    console.error('Failed to create redirect:', error);
    return NextResponse.json({ error: '创建重定向失败' }, { status: 500 });
  }
}
