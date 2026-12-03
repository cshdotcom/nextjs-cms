import { db } from '@/lib/db';
import { NextResponse } from 'next/server';
import { getServerSession } from 'next-auth';
import { authOptions } from '@/lib/auth';

// GET /api/themes - List all themes
export async function GET() {
  try {
    const themes = await db.theme.findMany({
      orderBy: [{ active: 'desc' }, { createdAt: 'desc' }],
    });
    return NextResponse.json(themes);
  } catch (error) {
    console.error('Failed to fetch themes:', error);
    return NextResponse.json({ error: 'Failed to fetch themes' }, { status: 500 });
  }
}

// POST /api/themes - Register a new theme
export async function POST(request: Request) {
  try {
    const session = await getServerSession(authOptions);
    if (!session) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }

    const body = await request.json();
    const { name, displayName, description, version, author, homepage, screenshot, config, settings } = body;

    if (!name || !displayName) {
      return NextResponse.json({ error: 'name and displayName are required' }, { status: 400 });
    }

    // Check if theme with same name already exists
    const existing = await db.theme.findUnique({ where: { name } });
    if (existing) {
      return NextResponse.json({ error: 'Theme with this name already exists' }, { status: 409 });
    }

    const theme = await db.theme.create({
      data: {
        name,
        displayName,
        description: description || null,
        version: version || '1.0.0',
        author: author || null,
        homepage: homepage || null,
        screenshot: screenshot || null,
        config: config ? JSON.stringify(config) : null,
        settings: settings ? JSON.stringify(settings) : null,
      },
    });

    return NextResponse.json(theme, { status: 201 });
  } catch (error) {
    console.error('Failed to create theme:', error);
    return NextResponse.json({ error: 'Failed to create theme' }, { status: 500 });
  }
}
