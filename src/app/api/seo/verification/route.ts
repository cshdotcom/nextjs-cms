import { NextResponse } from 'next/server';
import { db } from '@/lib/db';
import { getToken } from 'next-auth/jwt';
import type { NextRequest } from 'next/server';

const VERIFICATION_KEYS = [
  'seo_google_verify',
  'seo_bing_verify',
  'seo_baidu_verify',
];

export async function GET(req: NextRequest) {
  try {
    const token = await getToken({ req, secret: process.env.NEXTAUTH_SECRET });
    if (!token) {
      return NextResponse.json({ error: '未授权' }, { status: 401 });
    }

    const configs = await db.siteConfig.findMany({
      where: { key: { in: VERIFICATION_KEYS } },
    });

    const result: Record<string, string> = {
      seo_google_verify: '',
      seo_bing_verify: '',
      seo_baidu_verify: '',
    };

    configs.forEach((c) => {
      result[c.key] = c.value;
    });

    return NextResponse.json(result);
  } catch (error) {
    console.error('SEO verification GET error:', error);
    return NextResponse.json({ error: '获取验证信息失败' }, { status: 500 });
  }
}

export async function PUT(req: NextRequest) {
  try {
    const token = await getToken({ req, secret: process.env.NEXTAUTH_SECRET });
    if (!token) {
      return NextResponse.json({ error: '未授权' }, { status: 401 });
    }

    const body = await req.json();

    for (const key of VERIFICATION_KEYS) {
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
    console.error('SEO verification PUT error:', error);
    return NextResponse.json({ error: '保存验证信息失败' }, { status: 500 });
  }
}
