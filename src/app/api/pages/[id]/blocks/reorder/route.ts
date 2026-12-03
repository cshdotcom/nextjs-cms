import { db } from '@/lib/db';
import { NextResponse } from 'next/server';

export async function PUT(
  request: Request,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const { id } = await params;
    const body = await request.json();
    const updates: Promise<unknown>[] = [];
    for (const item of body.blocks as { id: string; order: number }[]) {
      updates.push(
        db.block.update({ where: { id: item.id }, data: { order: item.order } })
      );
    }
    await Promise.all(updates);
    const blocks = await db.block.findMany({
      where: { pageId: id },
      orderBy: { order: 'asc' },
    });
    return NextResponse.json(blocks);
  } catch (error) {
    console.error('Failed to reorder blocks:', error);
    return NextResponse.json({ error: 'Failed to reorder blocks' }, { status: 500 });
  }
}
