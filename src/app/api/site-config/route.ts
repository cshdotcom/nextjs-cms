import { db } from '@/lib/db';
import { NextResponse } from 'next/server';
import { getServerSession } from 'next-auth';
import { authOptions } from '@/lib/auth';

// Keys whose values must never be exposed to unauthenticated clients
// (SMTP passwords, API keys, tokens, 2FA secrets, ...)
const SENSITIVE_KEY_PATTERN = /(password|secret|api_key|apikey|token|smtp_pass)/i;
const MASKED_VALUE = '******';

// Only superadmin/admin may read sensitive values or write config
function isAdminRole(role?: string): boolean {
  return role === 'superadmin' || role === 'admin';
}

export async function GET() {
  try {
    const session = await getServerSession(authOptions);
    const role = (session?.user as { role?: string } | undefined)?.role;
    const canSeeSensitive = isAdminRole(role);

    const configs = await db.siteConfig.findMany({
      orderBy: { key: 'asc' },
    });
    // Convert to key-value object for easier frontend use,
    // masking sensitive values for unauthenticated / low-privilege requests
    const configMap: Record<string, string> = {};
    for (const c of configs) {
      configMap[c.key] =
        !canSeeSensitive && SENSITIVE_KEY_PATTERN.test(c.key) ? MASKED_VALUE : c.value;
    }
    return NextResponse.json(configMap);
  } catch (error) {
    console.error('Failed to fetch site config:', error);
    return NextResponse.json({ error: 'Failed' }, { status: 500 });
  }
}

export async function PUT(request: Request) {
  try {
    const session = await getServerSession(authOptions);
    if (!session) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }

    // Site config controls the whole site (SMTP, SEO, integrations, ...) -
    // restrict writes to admin roles
    const role = (session.user as { role?: string } | undefined)?.role;
    if (!isAdminRole(role)) {
      return NextResponse.json({ error: '权限不足，仅管理员可修改站点配置' }, { status: 403 });
    }

    const body = await request.json();
    // body: { configs: { key: value, ... } }
    const configs = body.configs;
    if (!configs || typeof configs !== 'object') {
      return NextResponse.json({ error: 'Invalid config data' }, { status: 400 });
    }

    // Upsert each config
    for (const [key, value] of Object.entries(configs)) {
      await db.siteConfig.upsert({
        where: { key },
        update: { value: String(value) },
        create: { key, value: String(value) },
      });
    }

    // Return updated configs
    const updatedConfigs = await db.siteConfig.findMany({ orderBy: { key: 'asc' } });
    const configMap: Record<string, string> = {};
    for (const c of updatedConfigs) {
      configMap[c.key] = c.value;
    }

    return NextResponse.json(configMap);
  } catch (error) {
    console.error('Failed to update site config:', error);
    return NextResponse.json({ error: 'Failed' }, { status: 500 });
  }
}
