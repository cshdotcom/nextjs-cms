import { db } from '@/lib/db';
import { NextResponse } from 'next/server';
import { getServerSession } from 'next-auth';
import { authOptions } from '@/lib/auth';

interface FolderNode {
  id: string;
  name: string;
  parentId: string | null;
  createdAt: string;
  updatedAt: string;
  children: FolderNode[];
  mediaCount: number;
}

function buildTree(folders: { id: string; name: string; parentId: string | null; createdAt: string; updatedAt: string; mediaCount: number }[]): FolderNode[] {
  const map = new Map<string, FolderNode>();
  const roots: FolderNode[] = [];

  for (const f of folders) {
    map.set(f.id, { ...f, children: [] });
  }

  for (const f of folders) {
    const node = map.get(f.id)!;
    if (f.parentId && map.has(f.parentId)) {
      map.get(f.parentId)!.children.push(node);
    } else {
      roots.push(node);
    }
  }

  return roots;
}

// GET /api/media/folders - List all folders as tree
export async function GET() {
  try {
    const session = await getServerSession(authOptions);
    if (!session?.user) {
      return NextResponse.json({ error: '未授权，请先登录' }, { status: 401 });
    }

    const folders = await db.mediaFolder.findMany({
      orderBy: { name: 'asc' },
      include: {
        _count: { select: { media: true } },
      },
    });

    const flatFolders = folders.map((f) => ({
      id: f.id,
      name: f.name,
      parentId: f.parentId,
      createdAt: f.createdAt.toISOString(),
      updatedAt: f.updatedAt.toISOString(),
      mediaCount: f._count.media,
    }));

    const tree = buildTree(flatFolders);

    return NextResponse.json({ tree, flat: flatFolders });
  } catch (error) {
    console.error('Failed to fetch folders:', error);
    return NextResponse.json({ error: '获取文件夹列表失败' }, { status: 500 });
  }
}

// POST /api/media/folders - Create folder
export async function POST(request: Request) {
  try {
    const session = await getServerSession(authOptions);
    if (!session?.user) {
      return NextResponse.json({ error: '未授权，请先登录' }, { status: 401 });
    }

    const body = await request.json();
    const { name, parentId } = body;

    if (!name || typeof name !== 'string' || name.trim().length === 0) {
      return NextResponse.json({ error: '文件夹名称不能为空' }, { status: 400 });
    }

    if (name.trim().length > 50) {
      return NextResponse.json({ error: '文件夹名称不能超过50个字符' }, { status: 400 });
    }

    // Check for duplicate name in same parent
    const existing = await db.mediaFolder.findFirst({
      where: {
        name: name.trim(),
        parentId: parentId || null,
      },
    });

    if (existing) {
      return NextResponse.json({ error: '同级目录下已存在同名文件夹' }, { status: 409 });
    }

    // Validate parent exists if provided
    if (parentId) {
      const parent = await db.mediaFolder.findUnique({ where: { id: parentId } });
      if (!parent) {
        return NextResponse.json({ error: '父文件夹不存在' }, { status: 404 });
      }
    }

    const folder = await db.mediaFolder.create({
      data: {
        name: name.trim(),
        parentId: parentId || null,
      },
    });

    return NextResponse.json(folder, { status: 201 });
  } catch (error) {
    console.error('Failed to create folder:', error);
    return NextResponse.json({ error: '创建文件夹失败' }, { status: 500 });
  }
}
