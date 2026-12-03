import { db } from '@/lib/db';
import { NextResponse } from 'next/server';
import { getServerSession } from 'next-auth';
import { authOptions } from '@/lib/auth';

export async function POST(request: Request) {
  try {
    const session = await getServerSession(authOptions);
    if (!session?.user) {
      return NextResponse.json({ error: '未授权' }, { status: 401 });
    }

    const body = await request.json();
    const { content, title } = body;

    if (!content || content.trim().length === 0) {
      return NextResponse.json({ error: '内容不能为空' }, { status: 400 });
    }

    const admin = await db.admin.findFirst({
      where: { email: session.user.email ?? undefined },
    });

    // Generate a unique slug
    const slug = `draft-${Date.now()}-${Math.random().toString(36).slice(2, 8)}`;

    const article = await db.article.create({
      data: {
        title: title || `草稿 - ${new Date().toLocaleDateString('zh-CN')}`,
        slug,
        content,
        published: false,
        status: 'draft',
        authorId: admin?.id || session.user.email || 'unknown',
      },
    });

    return NextResponse.json({ success: true, article });
  } catch (error) {
    console.error('Failed to save quick draft:', error);
    return NextResponse.json({ error: '保存草稿失败' }, { status: 500 });
  }
}
