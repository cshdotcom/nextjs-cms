import { db } from '@/lib/db';
import { NextResponse } from 'next/server';

export async function GET(
  _request: Request,
  { params }: { params: Promise<{ slug: string }> }
) {
  try {
    const { slug } = await params;
    const page = await db.page.findUnique({
      where: { slug },
      include: {
        blocks: { orderBy: { order: 'asc' } },
        children: {
          where: { published: true },
          orderBy: { sortOrder: 'asc' },
          include: { blocks: { orderBy: { order: 'asc' } } },
        },
      },
    });
    if (!page) return NextResponse.json({ error: 'Page not found' }, { status: 404 });
    return NextResponse.json(page);
  } catch (error) {
    console.error('Failed to fetch page by slug:', error);
    return NextResponse.json({ error: 'Failed' }, { status: 500 });
  }
}
