import { db } from '@/lib/db';
import { NextResponse } from 'next/server';

// GET /api/themes/active - Get the currently active theme and its configuration
export async function GET() {
  try {
    const theme = await db.theme.findFirst({
      where: { active: true },
    });

    if (!theme) {
      return NextResponse.json(null);
    }

    // Parse config and settings JSON
    let config = null;
    let settings = null;
    try {
      if (theme.config) config = JSON.parse(theme.config);
    } catch { /* ignore parse error */ }
    try {
      if (theme.settings) settings = JSON.parse(theme.settings);
    } catch { /* ignore parse error */ }

    return NextResponse.json({
      ...theme,
      config,
      settings,
    });
  } catch (error) {
    console.error('Failed to fetch active theme:', error);
    return NextResponse.json({ error: 'Failed to fetch active theme' }, { status: 500 });
  }
}
