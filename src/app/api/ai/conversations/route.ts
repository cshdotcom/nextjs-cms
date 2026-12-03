import { db } from '@/lib/db';
import { NextResponse } from 'next/server';
import { getServerSession } from 'next-auth';
import { authOptions } from '@/lib/auth';

// GET - List all conversations for the current user
export async function GET(request: Request) {
  try {
    const session = await getServerSession(authOptions);
    if (!session) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }

    const userId = (session.user as { adminId?: string })?.adminId;
    if (!userId) {
      return NextResponse.json({ error: 'User ID not found' }, { status: 400 });
    }

    const conversations = await db.aIConversation.findMany({
      where: { userId },
      orderBy: { updatedAt: 'desc' },
    });

    // Parse messages JSON for each conversation
    const parsed = conversations.map((c) => ({
      ...c,
      messages: JSON.parse(c.messages),
    }));

    return NextResponse.json(parsed);
  } catch (error) {
    console.error('Failed to fetch conversations:', error);
    return NextResponse.json({ error: 'Failed to fetch conversations' }, { status: 500 });
  }
}

// POST - Create a new conversation
export async function POST(request: Request) {
  try {
    const session = await getServerSession(authOptions);
    if (!session) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }

    const userId = (session.user as { adminId?: string })?.adminId;
    if (!userId) {
      return NextResponse.json({ error: 'User ID not found' }, { status: 400 });
    }

    const body = await request.json();
    const { title, category, messages } = body;

    const conversation = await db.aIConversation.create({
      data: {
        title: title || '新对话',
        category: category || 'default',
        messages: JSON.stringify(messages || []),
        userId,
      },
    });

    return NextResponse.json({
      ...conversation,
      messages: JSON.parse(conversation.messages),
    });
  } catch (error) {
    console.error('Failed to create conversation:', error);
    return NextResponse.json({ error: 'Failed to create conversation' }, { status: 500 });
  }
}

// PUT - Update a conversation
export async function PUT(request: Request) {
  try {
    const session = await getServerSession(authOptions);
    if (!session) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }

    const userId = (session.user as { adminId?: string })?.adminId;
    if (!userId) {
      return NextResponse.json({ error: 'User ID not found' }, { status: 400 });
    }

    const body = await request.json();
    const { id, title, category, messages } = body;

    if (!id) {
      return NextResponse.json({ error: 'Conversation ID is required' }, { status: 400 });
    }

    // Verify ownership
    const existing = await db.aIConversation.findUnique({ where: { id } });
    if (!existing || existing.userId !== userId) {
      return NextResponse.json({ error: 'Conversation not found' }, { status: 404 });
    }

    const updateData: Record<string, string> = {};
    if (title !== undefined) updateData.title = title;
    if (category !== undefined) updateData.category = category;
    if (messages !== undefined) updateData.messages = JSON.stringify(messages);

    const conversation = await db.aIConversation.update({
      where: { id },
      data: updateData,
    });

    return NextResponse.json({
      ...conversation,
      messages: JSON.parse(conversation.messages),
    });
  } catch (error) {
    console.error('Failed to update conversation:', error);
    return NextResponse.json({ error: 'Failed to update conversation' }, { status: 500 });
  }
}

// DELETE - Delete a conversation or all in a category
export async function DELETE(request: Request) {
  try {
    const session = await getServerSession(authOptions);
    if (!session) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }

    const userId = (session.user as { adminId?: string })?.adminId;
    if (!userId) {
      return NextResponse.json({ error: 'User ID not found' }, { status: 400 });
    }

    const { searchParams } = new URL(request.url);
    const id = searchParams.get('id');
    const category = searchParams.get('category');

    if (category) {
      // Delete all conversations in a category
      await db.aIConversation.deleteMany({
        where: { userId, category },
      });
      return NextResponse.json({ success: true, deleted: 'category' });
    }

    if (id) {
      // Delete a single conversation
      const existing = await db.aIConversation.findUnique({ where: { id } });
      if (!existing || existing.userId !== userId) {
        return NextResponse.json({ error: 'Conversation not found' }, { status: 404 });
      }
      await db.aIConversation.delete({ where: { id } });
      return NextResponse.json({ success: true, deleted: 'conversation' });
    }

    return NextResponse.json({ error: 'ID or category is required' }, { status: 400 });
  } catch (error) {
    console.error('Failed to delete conversation:', error);
    return NextResponse.json({ error: 'Failed to delete conversation' }, { status: 500 });
  }
}
