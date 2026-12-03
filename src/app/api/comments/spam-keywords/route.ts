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

    const keywords = await db.spamKeyword.findMany({
      orderBy: { score: 'desc' },
    });

    return NextResponse.json(keywords);
  } catch (error) {
    console.error('Failed to fetch spam keywords:', error);
    return NextResponse.json({ error: '获取垃圾关键词失败' }, { status: 500 });
  }
}

export async function POST(request: Request) {
  try {
    const session = await getServerSession(authOptions);
    if (!session?.user) {
      return NextResponse.json({ error: '未授权' }, { status: 401 });
    }

    const body = await request.json();

    if (!body.keyword) {
      return NextResponse.json({ error: '关键词不能为空' }, { status: 400 });
    }

    const score = Math.min(10, Math.max(1, body.score || 5));

    const existing = await db.spamKeyword.findUnique({
      where: { keyword: body.keyword },
    });

    if (existing) {
      return NextResponse.json({ error: '关键词已存在' }, { status: 400 });
    }

    const keyword = await db.spamKeyword.create({
      data: {
        keyword: body.keyword,
        score,
      },
    });

    return NextResponse.json(keyword, { status: 201 });
  } catch (error) {
    console.error('Failed to create spam keyword:', error);
    return NextResponse.json({ error: '创建垃圾关键词失败' }, { status: 500 });
  }
}

export async function PUT(request: Request) {
  try {
    const session = await getServerSession(authOptions);
    if (!session?.user) {
      return NextResponse.json({ error: '未授权' }, { status: 401 });
    }

    const body = await request.json();

    // Batch replace all keywords
    if (body.keywords && Array.isArray(body.keywords)) {
      await db.spamKeyword.deleteMany({});

      const created = await db.spamKeyword.createMany({
        data: body.keywords.map((kw: { keyword: string; score: number }) => ({
          keyword: kw.keyword,
          score: Math.min(10, Math.max(1, kw.score || 5)),
        })),
        skipDuplicates: true,
      });

      return NextResponse.json({ count: created.count });
    }

    return NextResponse.json({ error: '无效请求数据' }, { status: 400 });
  } catch (error) {
    console.error('Failed to update spam keywords:', error);
    return NextResponse.json({ error: '更新垃圾关键词失败' }, { status: 500 });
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
      return NextResponse.json({ error: '缺少关键词ID' }, { status: 400 });
    }

    await db.spamKeyword.delete({ where: { id } });

    return NextResponse.json({ message: '已删除' });
  } catch (error) {
    console.error('Failed to delete spam keyword:', error);
    return NextResponse.json({ error: '删除垃圾关键词失败' }, { status: 500 });
  }
}
