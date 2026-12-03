import { db } from '@/lib/db';
import { NextResponse } from 'next/server';
import { getServerSession } from 'next-auth';
import { authOptions } from '@/lib/auth';
import fs from 'fs';
import path from 'path';

const UPLOAD_DIR = path.join(process.cwd(), 'public', 'uploads');
const THUMB_DIR = path.join(UPLOAD_DIR, 'thumbnails');

export async function GET(
  _request: Request,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const { id } = await params;
    const media = await db.media.findUnique({
      where: { id },
      include: {
        uploader: { select: { id: true, name: true, username: true } },
        folder: { select: { id: true, name: true } },
      },
    });

    if (!media) {
      return NextResponse.json({ error: '媒体不存在' }, { status: 404 });
    }

    return NextResponse.json(media);
  } catch (error) {
    console.error('Failed to fetch media:', error);
    return NextResponse.json({ error: '获取媒体详情失败' }, { status: 500 });
  }
}

export async function PUT(
  request: Request,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const session = await getServerSession(authOptions);
    if (!session?.user) {
      return NextResponse.json({ error: '未授权，请先登录' }, { status: 401 });
    }

    const adminId = (session.user as { adminId?: string }).adminId;
    const { id } = await params;

    const existing = await db.media.findUnique({ where: { id } });
    if (!existing) {
      return NextResponse.json({ error: '媒体不存在' }, { status: 404 });
    }

    const body = await request.json();

    const media = await db.media.update({
      where: { id },
      data: {
        name: body.name !== undefined ? body.name : existing.name,
        altText: body.altText !== undefined ? body.altText : existing.altText,
        description: body.description !== undefined ? body.description : existing.description,
        folderId: body.folderId !== undefined ? body.folderId : existing.folderId,
      },
      include: {
        uploader: { select: { id: true, name: true, username: true } },
        folder: { select: { id: true, name: true } },
      },
    });

    // Log action
    await db.systemLog.create({
      data: {
        level: 'info',
        module: 'media',
        action: 'update',
        message: `更新媒体: ${existing.originalName}`,
        userId: adminId,
      },
    });

    return NextResponse.json(media);
  } catch (error) {
    console.error('Failed to update media:', error);
    return NextResponse.json({ error: '更新媒体失败' }, { status: 500 });
  }
}

export async function DELETE(
  _request: Request,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const session = await getServerSession(authOptions);
    if (!session?.user) {
      return NextResponse.json({ error: '未授权，请先登录' }, { status: 401 });
    }

    const adminId = (session.user as { adminId?: string }).adminId;
    const { id } = await params;

    const existing = await db.media.findUnique({ where: { id } });
    if (!existing) {
      return NextResponse.json({ error: '媒体不存在' }, { status: 404 });
    }

    // Delete files from disk
    try {
      const filePath = path.join(process.cwd(), 'public', existing.url);
      if (fs.existsSync(filePath)) {
        fs.unlinkSync(filePath);
      }

      if (existing.thumbUrl) {
        const thumbPath = path.join(process.cwd(), 'public', existing.thumbUrl);
        if (fs.existsSync(thumbPath)) {
          fs.unlinkSync(thumbPath);
        }
      }
    } catch (fileError) {
      console.error('Failed to delete file from disk:', fileError);
      // Continue with database deletion even if file deletion fails
    }

    // Delete from database
    await db.media.delete({ where: { id } });

    // Log action
    await db.systemLog.create({
      data: {
        level: 'info',
        module: 'media',
        action: 'delete',
        message: `删除媒体: ${existing.originalName}`,
        userId: adminId,
      },
    });

    return NextResponse.json({ message: '媒体已删除' });
  } catch (error) {
    console.error('Failed to delete media:', error);
    return NextResponse.json({ error: '删除媒体失败' }, { status: 500 });
  }
}
