import { db } from '@/lib/db';
import { NextResponse } from 'next/server';
import { getServerSession } from 'next-auth';
import { authOptions } from '@/lib/auth';

export async function GET(request: Request) {
  try {
    const session = await getServerSession(authOptions);
    if (!session?.user) {
      return NextResponse.json({ error: '未授权，请先登录' }, { status: 401 });
    }

    const { searchParams } = new URL(request.url);
    const page = parseInt(searchParams.get('page') || '1');
    const pageSize = parseInt(searchParams.get('pageSize') || '50');
    const type = searchParams.get('type');
    const folderId = searchParams.get('folderId');
    const search = searchParams.get('search');

    const skip = (page - 1) * pageSize;

    const where: Record<string, unknown> = {};

    if (type) {
      const mimePrefixMap: Record<string, string[]> = {
        image: ['image/'],
        video: ['video/'],
        audio: ['audio/'],
        document: ['application/pdf', 'application/msword', 'application/vnd.openxmlformats-officedocument', 'text/'],
      };

      if (mimePrefixMap[type]) {
        where.OR = mimePrefixMap[type].map((prefix) => ({
          mimeType: { startsWith: prefix },
        }));
      }
    }

    if (folderId) {
      where.folderId = folderId === 'null' ? null : folderId;
    }

    if (search) {
      const searchConditions = [
        { name: { contains: search } },
        { originalName: { contains: search } },
        { altText: { contains: search } },
      ];
      if (where.OR) {
        where.AND = [
          { OR: where.OR },
          { OR: searchConditions },
        ];
        delete where.OR;
      } else {
        where.OR = searchConditions;
      }
    }

    const [media, total] = await Promise.all([
      db.media.findMany({
        where,
        skip,
        take: pageSize,
        orderBy: { createdAt: 'desc' },
        include: {
          uploader: { select: { id: true, name: true, username: true } },
          folder: { select: { id: true, name: true } },
        },
      }),
      db.media.count({ where }),
    ]);

    return NextResponse.json({
      data: media,
      pagination: {
        page,
        pageSize,
        total,
        totalPages: Math.ceil(total / pageSize),
      },
    });
  } catch (error) {
    console.error('Failed to fetch media:', error);
    return NextResponse.json({ error: '获取媒体列表失败' }, { status: 500 });
  }
}

export async function POST(request: Request) {
  try {
    const session = await getServerSession(authOptions);
    if (!session?.user) {
      return NextResponse.json({ error: '未授权，请先登录' }, { status: 401 });
    }

    const adminId = (session.user as { adminId?: string }).adminId;
    if (!adminId) {
      return NextResponse.json({ error: '无法获取用户信息' }, { status: 401 });
    }

    const contentType = request.headers.get('content-type') || '';

    // Handle batch operations (JSON)
    if (contentType.includes('application/json')) {
      const body = await request.json();
      const { action, ids, folderId } = body;

      if (!action || !ids || !Array.isArray(ids) || ids.length === 0) {
        return NextResponse.json({ error: '无效的批量操作参数' }, { status: 400 });
      }

      switch (action) {
        case 'batch-delete': {
          // Delete multiple media items
          const deleted = await db.media.deleteMany({
            where: { id: { in: ids } },
          });
          await db.systemLog.create({
            data: {
              level: 'info',
              module: 'media',
              action: 'batch-delete',
              message: `批量删除 ${deleted.count} 个媒体文件`,
              userId: adminId,
            },
          });
          return NextResponse.json({ deleted: deleted.count });
        }

        case 'batch-move': {
          // Move multiple media items to a folder
          const updated = await db.media.updateMany({
            where: { id: { in: ids } },
            data: { folderId: folderId || null },
          });
          await db.systemLog.create({
            data: {
              level: 'info',
              module: 'media',
              action: 'batch-move',
              message: `批量移动 ${updated.count} 个媒体文件到文件夹 ${folderId || '根目录'}`,
              userId: adminId,
            },
          });
          return NextResponse.json({ moved: updated.count });
        }

        default:
          return NextResponse.json({ error: '未知的批量操作' }, { status: 400 });
      }
    }

    // Handle single media upload (FormData) - forward to the dedicated upload route
    return NextResponse.json(
      { error: '请使用 POST /api/media/upload 上传文件（multipart/form-data，字段名 file）' },
      { status: 400 }
    );
  } catch (error) {
    console.error('Failed to process media request:', error);
    return NextResponse.json({ error: '操作失败' }, { status: 500 });
  }
}
