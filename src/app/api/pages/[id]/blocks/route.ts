import { db } from '@/lib/db';
import { NextResponse } from 'next/server';

export async function GET(
  _request: Request,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const { id } = await params;
    const blocks = await db.block.findMany({
      where: { pageId: id },
      orderBy: { order: 'asc' },
    });
    return NextResponse.json(blocks);
  } catch (error) {
    console.error('Failed to fetch blocks:', error);
    return NextResponse.json({ error: 'Failed to fetch blocks' }, { status: 500 });
  }
}

export async function POST(
  request: Request,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const { id } = await params;
    const body = await request.json();
    const block = await db.block.create({
      data: {
        pageId: id,
        type: body.type,
        content: body.content,
        order: body.order ?? 0,
      },
    });
    return NextResponse.json(block, { status: 201 });
  } catch (error) {
    console.error('Failed to create block:', error);
    return NextResponse.json({ error: 'Failed to create block' }, { status: 500 });
  }
}
