import { db } from '@/lib/db';
import { NextResponse } from 'next/server';

export async function PUT(
  _request: Request,
  { params }: { params: Promise<{ id: string; blockId: string }> }
) {
  try {
    const { blockId } = await params;
    const body = await _request.json();
    const block = await db.block.update({
      where: { id: blockId },
      data: {
        type: body.type,
        content: body.content,
        order: body.order,
      },
    });
    return NextResponse.json(block);
  } catch (error) {
    console.error('Failed to update block:', error);
    return NextResponse.json({ error: 'Failed to update block' }, { status: 500 });
  }
}

export async function DELETE(
  _request: Request,
  { params }: { params: Promise<{ id: string; blockId: string }> }
) {
  try {
    const { blockId } = await params;
    await db.block.delete({ where: { id: blockId } });
    return NextResponse.json({ success: true });
  } catch (error) {
    console.error('Failed to delete block:', error);
    return NextResponse.json({ error: 'Failed to delete block' }, { status: 500 });
  }
}
