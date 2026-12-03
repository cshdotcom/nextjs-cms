import { NextResponse } from 'next/server';
import { db } from '@/lib/db';
import { getServerSession } from 'next-auth';
import { authOptions } from '@/lib/auth';
import { getDefaultWafSettings, getWafStats } from '@/lib/waf';

const WAF_CONFIG_KEY = 'waf_settings';

async function getWafSettingsFromDb(): Promise<ReturnType<typeof getDefaultWafSettings>> {
  const config = await db.siteConfig.findUnique({ where: { key: WAF_CONFIG_KEY } });
  if (!config) return getDefaultWafSettings();
  try {
    return { ...getDefaultWafSettings(), ...JSON.parse(config.value) };
  } catch {
    return getDefaultWafSettings();
  }
}

export async function GET() {
  try {
    const session = await getServerSession(authOptions);
    if (!session?.user) {
      return NextResponse.json({ error: '未授权' }, { status: 401 });
    }

    const settings = await getWafSettingsFromDb();
    const stats = getWafStats();

    return NextResponse.json({ settings, stats });
  } catch (error) {
    console.error('WAF settings GET error:', error);
    return NextResponse.json({ error: '获取WAF设置失败' }, { status: 500 });
  }
}

export async function PUT(request: Request) {
  try {
    const session = await getServerSession(authOptions);
    if (!session?.user) {
      return NextResponse.json({ error: '未授权' }, { status: 401 });
    }

    const role = (session.user as { role?: string }).role;
    if (role !== 'superadmin' && role !== 'admin') {
      return NextResponse.json({ error: '权限不足' }, { status: 403 });
    }

    const body = await request.json();
    const defaults = getDefaultWafSettings();

    // Validate and merge with defaults
    const settings: Record<string, unknown> = {};
    for (const key of Object.keys(defaults)) {
      if (key in body) {
        settings[key] = body[key];
      } else {
        settings[key] = defaults[key as keyof typeof defaults];
      }
    }

    await db.siteConfig.upsert({
      where: { key: WAF_CONFIG_KEY },
      update: { value: JSON.stringify(settings) },
      create: { key: WAF_CONFIG_KEY, value: JSON.stringify(settings) },
    });

    return NextResponse.json({ settings, message: 'WAF设置已更新' });
  } catch (error) {
    console.error('WAF settings PUT error:', error);
    return NextResponse.json({ error: '更新WAF设置失败' }, { status: 500 });
  }
}
