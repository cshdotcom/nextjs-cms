import { db } from '@/lib/db';
import { NextResponse } from 'next/server';
import { getServerSession } from 'next-auth';
import { authOptions } from '@/lib/auth';

export async function GET() {
  try {
    const configs = await db.siteConfig.findMany({
      orderBy: { key: 'asc' },
    });
    // Convert to key-value object for easier frontend use
    const configMap: Record<string, string> = {};
    for (const c of configs) {
      configMap[c.key] = c.value;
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
