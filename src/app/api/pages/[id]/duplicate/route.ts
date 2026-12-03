import { db } from '@/lib/db';
import { NextResponse } from 'next/server';
import { getServerSession } from 'next-auth';
import { authOptions } from '@/lib/auth';

export async function POST(
  request: Request,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const session = await getServerSession(authOptions);
    if (!session) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }

    const { id } = await params;

    // Find the original page
    const originalPage = await db.page.findUnique({
      where: { id },
      include: { blocks: { orderBy: { order: 'asc' } } },
    });

    if (!originalPage) {
      return NextResponse.json({ error: '页面不存在' }, { status: 404 });
    }

    // Generate unique slug
    let newSlug = `${originalPage.slug}-copy`;
    let counter = 1;
    while (await db.page.findUnique({ where: { slug: newSlug } })) {
      newSlug = `${originalPage.slug}-copy-${counter}`;
      counter++;
    }

    // Create duplicated page with all blocks
    const duplicatedPage = await db.page.create({
      data: {
        slug: newSlug,
        title: `${originalPage.title} (副本)`,
        description: originalPage.description,
        keywords: originalPage.keywords,
        ogImage: originalPage.ogImage,
        published: false, // Duplicated pages start as draft
        parentId: originalPage.parentId,
        sortOrder: originalPage.sortOrder + 1,
        blocks: {
          create: originalPage.blocks.map((block) => ({
            type: block.type,
            content: block.content,
            order: block.order,
          })),
        },
      },
      include: {
        blocks: { orderBy: { order: 'asc' } },
        children: { orderBy: { sortOrder: 'asc' } },
      },
    });

    return NextResponse.json(duplicatedPage, { status: 201 });
  } catch (error) {
    console.error('Failed to duplicate page:', error);
    return NextResponse.json({ error: 'Failed' }, { status: 500 });
  }
}
