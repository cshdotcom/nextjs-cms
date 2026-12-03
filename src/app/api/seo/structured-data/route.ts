import { NextResponse } from 'next/server';
import { db } from '@/lib/db';
import { getToken } from 'next-auth/jwt';
import type { NextRequest } from 'next/server';

const STRUCTURED_DATA_KEYS = [
  'structured_data_enabled',
  'structured_data_type',
  'org_name',
  'org_logo',
  'org_url',
  'org_description',
];

export async function GET(req: NextRequest) {
  try {
    const token = await getToken({ req, secret: process.env.NEXTAUTH_SECRET });
    if (!token) {
      return NextResponse.json({ error: '未授权' }, { status: 401 });
    }

    const configs = await db.siteConfig.findMany({
      where: { key: { in: STRUCTURED_DATA_KEYS } },
    });

    const result: Record<string, string> = {};
    STRUCTURED_DATA_KEYS.forEach((k) => { result[k] = ''; });
    configs.forEach((c) => { result[c.key] = c.value; });

    // Set defaults
    if (!result.structured_data_enabled) result.structured_data_enabled = 'true';
    if (!result.structured_data_type) result.structured_data_type = 'Organization';
    if (!result.org_name) {
      const siteName = await db.siteConfig.findFirst({ where: { key: 'site_name' } });
      result.org_name = siteName?.value || '';
    }

    return NextResponse.json(result);
  } catch (error) {
    console.error('SEO structured data GET error:', error);
    return NextResponse.json({ error: '获取结构化数据设置失败' }, { status: 500 });
  }
}

export async function PUT(req: NextRequest) {
  try {
    const token = await getToken({ req, secret: process.env.NEXTAUTH_SECRET });
    if (!token) {
      return NextResponse.json({ error: '未授权' }, { status: 401 });
    }

    const body = await req.json();

    for (const key of STRUCTURED_DATA_KEYS) {
      if (body[key] !== undefined) {
        await db.siteConfig.upsert({
          where: { key },
          update: { value: String(body[key]) },
          create: { key, value: String(body[key]) },
        });
      }
    }

    return NextResponse.json({ success: true });
  } catch (error) {
    console.error('SEO structured data PUT error:', error);
    return NextResponse.json({ error: '保存结构化数据设置失败' }, { status: 500 });
  }
}
