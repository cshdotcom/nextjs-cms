import { NextResponse } from 'next/server';
import { db } from '@/lib/db';
import { getToken } from 'next-auth/jwt';
import type { NextRequest } from 'next/server';

const SOCIAL_KEYS = [
  'social_twitter',
  'social_github',
  'social_weibo',
  'social_wechat',
  'social_linkedin',
  'og_default_image',
  'og_default_type',
];

export async function GET(req: NextRequest) {
  try {
    const token = await getToken({ req, secret: process.env.NEXTAUTH_SECRET });
    if (!token) {
      return NextResponse.json({ error: '未授权' }, { status: 401 });
    }

    const configs = await db.siteConfig.findMany({
      where: { key: { in: SOCIAL_KEYS } },
    });

    const result: Record<string, string> = {};
    SOCIAL_KEYS.forEach((k) => { result[k] = ''; });
    configs.forEach((c) => { result[c.key] = c.value; });

    return NextResponse.json(result);
  } catch (error) {
    console.error('SEO social GET error:', error);
    return NextResponse.json({ error: '获取社交媒体设置失败' }, { status: 500 });
  }
}

export async function PUT(req: NextRequest) {
  try {
    const token = await getToken({ req, secret: process.env.NEXTAUTH_SECRET });
    if (!token) {
      return NextResponse.json({ error: '未授权' }, { status: 401 });
    }

    const body = await req.json();

    for (const key of SOCIAL_KEYS) {
      if (body[key] !== undefined) {
        await db.siteConfig.upsert({
          where: { key },
          update: { value: body[key] },
          create: { key, value: body[key] },
        });
      }
    }

    return NextResponse.json({ success: true });
  } catch (error) {
    console.error('SEO social PUT error:', error);
    return NextResponse.json({ error: '保存社交媒体设置失败' }, { status: 500 });
  }
}
