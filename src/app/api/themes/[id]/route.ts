import { db } from '@/lib/db';
import { NextResponse } from 'next/server';
import { getServerSession } from 'next-auth';
import { authOptions } from '@/lib/auth';

// GET /api/themes/[id] - Get theme details
export async function GET(
  _request: Request,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const { id } = await params;
    const theme = await db.theme.findUnique({ where: { id } });
    if (!theme) {
      return NextResponse.json({ error: 'Theme not found' }, { status: 404 });
    }
    return NextResponse.json(theme);
  } catch (error) {
    console.error('Failed to fetch theme:', error);
    return NextResponse.json({ error: 'Failed to fetch theme' }, { status: 500 });
  }
}

// PUT /api/themes/[id] - Update theme (activate, configure)
export async function PUT(
  request: Request,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const session = await getServerSession(authOptions);
    if (!session) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }

    const { id } = await params;
    const body = await request.json();
    const { active, config, displayName, description, version, author, homepage, screenshot, settings } = body;

    const existing = await db.theme.findUnique({ where: { id } });
    if (!existing) {
      return NextResponse.json({ error: 'Theme not found' }, { status: 404 });
    }

    // If activating this theme, deactivate all others first
    if (active === true) {
      await db.theme.updateMany({
        where: { active: true },
        data: { active: false },
      });
    }

    const updateData: Record<string, unknown> = {};
    if (active !== undefined) updateData.active = active;
    if (config !== undefined) updateData.config = typeof config === 'string' ? config : JSON.stringify(config);
    if (settings !== undefined) updateData.settings = typeof settings === 'string' ? settings : JSON.stringify(settings);
    if (displayName !== undefined) updateData.displayName = displayName;
    if (description !== undefined) updateData.description = description;
    if (version !== undefined) updateData.version = version;
    if (author !== undefined) updateData.author = author;
    if (homepage !== undefined) updateData.homepage = homepage;
    if (screenshot !== undefined) updateData.screenshot = screenshot;

    const theme = await db.theme.update({
      where: { id },
      data: updateData,
    });

    return NextResponse.json(theme);
  } catch (error) {
    console.error('Failed to update theme:', error);
    return NextResponse.json({ error: 'Failed to update theme' }, { status: 500 });
  }
}

// DELETE /api/themes/[id] - Remove theme
export async function DELETE(
  _request: Request,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const session = await getServerSession(authOptions);
    if (!session) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }

    const { id } = await params;
    const existing = await db.theme.findUnique({ where: { id } });
    if (!existing) {
      return NextResponse.json({ error: 'Theme not found' }, { status: 404 });
    }

    if (existing.active) {
      return NextResponse.json({ error: 'Cannot delete active theme' }, { status: 400 });
    }

    await db.theme.delete({ where: { id } });
    return NextResponse.json({ success: true });
  } catch (error) {
    console.error('Failed to delete theme:', error);
    return NextResponse.json({ error: 'Failed to delete theme' }, { status: 500 });
  }
}
