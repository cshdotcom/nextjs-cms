import { db } from '@/lib/db';
import { NextResponse } from 'next/server';
import { getServerSession } from 'next-auth';
import { authOptions } from '@/lib/auth';
import { randomUUID } from 'crypto';
import { promises as fs } from 'fs';
import path from 'path';
import sharp from 'sharp';

const UPLOAD_DIR = path.join(process.cwd(), 'public', 'uploads');

const MAX_FILE_SIZE = 50 * 1024 * 1024; // 50MB

/** Roles allowed to upload media files (readers cannot) */
const ALLOWED_ROLES = ['superadmin', 'admin', 'editor', 'author', 'contributor'];

/** Whitelisted mime types: prefix matches for broad families, exact for the rest */
const ALLOWED_MIME_PREFIXES = ['image/', 'video/', 'audio/'];
const ALLOWED_MIME_EXACT = new Set([
  'application/pdf',
  'application/zip',
  'application/x-zip-compressed',
  'application/msword',
  'application/vnd.ms-excel',
  'application/vnd.ms-powerpoint',
  'application/vnd.openxmlformats-officedocument.wordprocessingml.document',
  'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
  'application/vnd.openxmlformats-officedocument.presentationml.presentation',
  'text/plain',
  'text/csv',
  'application/json',
]);

/** Fallback extension lookup when the file name has no usable extension */
const MIME_EXT_MAP: Record<string, string> = {
  'image/jpeg': 'jpg',
  'image/png': 'png',
  'image/gif': 'gif',
  'image/webp': 'webp',
  'image/svg+xml': 'svg',
  'image/avif': 'avif',
  'video/mp4': 'mp4',
  'video/webm': 'webm',
  'video/quicktime': 'mov',
  'audio/mpeg': 'mp3',
  'audio/wav': 'wav',
  'audio/x-wav': 'wav',
  'audio/ogg': 'ogg',
  'application/pdf': 'pdf',
  'application/zip': 'zip',
  'text/plain': 'txt',
  'text/csv': 'csv',
};

function isAllowedMimeType(mimeType: string): boolean {
  if (ALLOWED_MIME_PREFIXES.some((prefix) => mimeType.startsWith(prefix))) return true;
  return ALLOWED_MIME_EXACT.has(mimeType);
}

/** Extract a safe, lowercase extension (without dot) from the original filename or mime type */
function resolveExtension(filename: string, mimeType: string): string {
  const ext = path.extname(filename).replace(/^\./, '').toLowerCase().replace(/[^a-z0-9]/g, '').slice(0, 10);
  if (ext) return ext;
  return MIME_EXT_MAP[mimeType] || 'bin';
}

export async function POST(request: Request) {
  try {
    // ----- Auth -----
    const session = await getServerSession(authOptions);
    if (!session?.user) {
      return NextResponse.json({ error: '未授权，请先登录' }, { status: 401 });
    }

    const adminId = (session.user as { adminId?: string }).adminId;
    const role = (session.user as { role?: string }).role;
    if (!adminId || !role || !ALLOWED_ROLES.includes(role)) {
      return NextResponse.json({ error: '没有上传权限' }, { status: 403 });
    }

    // ----- Parse FormData -----
    const contentType = request.headers.get('content-type') || '';
    if (!contentType.includes('multipart/form-data')) {
      return NextResponse.json({ error: '请求必须为 multipart/form-data 格式' }, { status: 400 });
    }

    const formData = await request.formData();
    const file = formData.get('file');
    if (!(file instanceof File)) {
      return NextResponse.json({ error: '未找到上传文件' }, { status: 400 });
    }

    // ----- Validate -----
    if (file.size === 0) {
      return NextResponse.json({ error: '文件为空' }, { status: 400 });
    }
    if (file.size > MAX_FILE_SIZE) {
      return NextResponse.json({ error: '文件大小超过 50MB 限制' }, { status: 400 });
    }

    const mimeType = (file.type || 'application/octet-stream').toLowerCase();
    if (!isAllowedMimeType(mimeType)) {
      return NextResponse.json({ error: `不支持的文件类型: ${mimeType}` }, { status: 400 });
    }

    // Optional folder assignment
    const folderIdRaw = formData.get('folderId');
    const folderId = typeof folderIdRaw === 'string' && folderIdRaw.trim() !== '' ? folderIdRaw.trim() : null;
    if (folderId) {
      const folder = await db.mediaFolder.findUnique({ where: { id: folderId } });
      if (!folder) {
        return NextResponse.json({ error: '目标文件夹不存在' }, { status: 404 });
      }
    }

    // ----- Persist file to disk: public/uploads/YYYY/MM/<uuid>.<ext> -----
    const now = new Date();
    const year = String(now.getFullYear());
    const month = String(now.getMonth() + 1).padStart(2, '0');
    const relativeDir = path.posix.join('uploads', year, month);
    const absoluteDir = path.join(UPLOAD_DIR, year, month);
    await fs.mkdir(absoluteDir, { recursive: true });

    const fileId = randomUUID();
    const ext = resolveExtension(file.name, mimeType);
    const filename = `${fileId}.${ext}`;
    const url = `/${path.posix.join(relativeDir, filename)}`;

    const buffer = Buffer.from(await file.arrayBuffer());
    await fs.writeFile(path.join(absoluteDir, filename), buffer);

    // ----- Image metadata + thumbnail (best-effort) -----
    let width: number | null = null;
    let height: number | null = null;
    let thumbUrl: string | null = null;

    if (mimeType.startsWith('image/') && mimeType !== 'image/svg+xml') {
      try {
        const metadata = await sharp(buffer).metadata();
        width = metadata.width ?? null;
        height = metadata.height ?? null;

        const thumbFilename = `${fileId}_thumb.webp`;
        await sharp(buffer, { failOn: 'none' })
          .rotate()
          .resize(400, 400, { fit: 'inside', withoutEnlargement: true })
          .webp({ quality: 80 })
          .toFile(path.join(absoluteDir, thumbFilename));
        thumbUrl = `/${path.posix.join(relativeDir, thumbFilename)}`;
      } catch (imgError) {
        // Thumbnails / dimensions are optional - never fail the upload because of them
        console.warn('Image processing skipped:', imgError);
      }
    }

    // ----- Create DB record -----
    const baseName = path.basename(file.name, path.extname(file.name)) || 'untitled';
    const media = await db.media.create({
      data: {
        name: `${baseName}.${ext}`.slice(0, 255),
        originalName: file.name.slice(0, 255),
        mimeType,
        size: file.size,
        url,
        thumbUrl,
        width,
        height,
        altText: null,
        description: null,
        folderId,
        uploaderId: adminId,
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
        action: 'upload',
        message: `上传媒体文件: ${file.name} (${media.id})`,
        userId: adminId,
      },
    });

    return NextResponse.json(
      {
        success: true,
        url,
        media,
      },
      { status: 201 }
    );
  } catch (error) {
    console.error('Media upload failed:', error);
    return NextResponse.json({ error: '上传失败，请稍后重试' }, { status: 500 });
  }
}
