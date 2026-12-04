import { db } from '@/lib/db';
import { NextResponse } from 'next/server';
import { getServerSession } from 'next-auth';
import { authOptions } from '@/lib/auth';
import AdmZip from 'adm-zip';
import { promises as fs } from 'fs';
import path from 'path';

const PLUGINS_DIR = path.join(process.cwd(), 'public', 'plugins');
const MAX_ZIP_SIZE = 50 * 1024 * 1024; // 50MB

/** Only superadmins may upload/install plugins */
const ALLOWED_ROLES = ['superadmin'];

/** Strip a single leading folder from an entry path ("my-plugin/x" -> "x") */
function stripRootFolder(entryName: string, rootFolder: string): string {
  return rootFolder ? entryName.slice(rootFolder.length + 1) : entryName;
}

/** Detect whether all entries live inside one common top-level folder */
function detectRootFolder(entryNames: string[]): string | null {
  const topLevel = new Set<string>();
  for (const name of entryNames) {
    if (!name || name.endsWith('/')) continue;
    const parts = name.split('/');
    if (parts.length < 2) return null; // file at zip root -> no wrapper folder
    topLevel.add(parts[0]);
    if (topLevel.size > 1) return null; // multiple top-level folders -> files at root level
  }
  return topLevel.size === 1 ? [...topLevel][0] : null;
}

/** Guard against path traversal and absolute paths inside the zip */
function isSafeEntry(entryName: string): boolean {
  if (!entryName || entryName.startsWith('/') || entryName.startsWith('\\')) return false;
  if (/^[a-zA-Z]:/.test(entryName)) return false;
  const normalized = path.posix.normalize(entryName);
  return !normalized.startsWith('..') && !normalized.split('/').includes('..');
}

interface PluginManifest {
  name?: string;
  displayName?: string;
  version?: string;
  description?: string;
  author?: string;
  homepage?: string;
  icon?: string;
  main?: string;
  enabled?: boolean;
  config?: unknown;
  settings?: unknown;
}

export async function POST(request: Request) {
  try {
    // ----- Auth (superadmin only) -----
    const session = await getServerSession(authOptions);
    if (!session?.user) {
      return NextResponse.json({ error: '未授权，请先登录' }, { status: 401 });
    }

    const adminId = (session.user as { adminId?: string }).adminId;
    const role = (session.user as { role?: string }).role;
    if (!adminId || !role || !ALLOWED_ROLES.includes(role)) {
      return NextResponse.json({ error: '仅超级管理员可上传插件' }, { status: 403 });
    }

    // ----- Parse FormData -----
    const formData = await request.formData();
    const file = formData.get('file');
    if (!(file instanceof File)) {
      return NextResponse.json({ error: '未找到上传的插件压缩包' }, { status: 400 });
    }
    if (file.size === 0) {
      return NextResponse.json({ error: '文件为空' }, { status: 400 });
    }
    if (file.size > MAX_ZIP_SIZE) {
      return NextResponse.json({ error: '插件包大小超过 50MB 限制' }, { status: 400 });
    }

    // ----- Parse zip -----
    let zip: AdmZip;
    try {
      zip = new AdmZip(Buffer.from(await file.arrayBuffer()));
    } catch {
      return NextResponse.json({ error: '无效的 zip 文件，无法解析' }, { status: 400 });
    }

    const entries = zip.getEntries().filter((entry) => !entry.isDirectory);
    if (entries.length === 0) {
      return NextResponse.json({ error: '插件包为空' }, { status: 400 });
    }

    const unsafeEntry = entries.find((entry) => !isSafeEntry(entry.entryName));
    if (unsafeEntry) {
      return NextResponse.json({ error: `插件包包含非法路径: ${unsafeEntry.entryName}` }, { status: 400 });
    }

    const rootFolder = detectRootFolder(entries.map((entry) => entry.entryName));

    // ----- Read manifest (plugin.json at root or single top-level folder) -----
    const manifestEntry = entries.find((entry) => {
      const relative = stripRootFolder(entry.entryName, rootFolder);
      return relative === 'plugin.json';
    });

    if (!manifestEntry) {
      return NextResponse.json(
        { error: '缺少清单文件：插件包根目录必须包含 plugin.json' },
        { status: 400 }
      );
    }

    let manifest: PluginManifest;
    try {
      manifest = JSON.parse(manifestEntry.getData().toString('utf8')) as PluginManifest;
    } catch {
      return NextResponse.json({ error: 'plugin.json 解析失败' }, { status: 400 });
    }

    const name = typeof manifest.name === 'string' ? manifest.name.trim() : '';
    if (!name) {
      return NextResponse.json({ error: '清单缺少必填字段 name' }, { status: 400 });
    }

    // Sanitize name to [a-z0-9-]
    const sanitized = name.toLowerCase().replace(/[^a-z0-9-]/g, '-').replace(/-+/g, '-').replace(/^-|-$/g, '');
    if (!sanitized) {
      return NextResponse.json({ error: '插件名称无效，需包含字母或数字' }, { status: 400 });
    }

    const displayName = (typeof manifest.displayName === 'string' && manifest.displayName.trim()) || sanitized;

    // Resolve optional entry file (main) - kept in config for the plugin loader
    let main: string | null = null;
    if (typeof manifest.main === 'string' && manifest.main.trim()) {
      const mainRelative = path.posix.normalize(manifest.main.trim().replace(/^\//, ''));
      const mainEntry = entries.find((entry) => {
        const relative = stripRootFolder(entry.entryName, rootFolder);
        return relative === mainRelative;
      });
      if (mainEntry) {
        main = stripRootFolder(mainEntry.entryName, rootFolder);
      }
    }

    // ----- Extract to public/plugins/<sanitized>/ -----
    const targetDir = path.join(PLUGINS_DIR, sanitized);
    await fs.mkdir(targetDir, { recursive: true });

    for (const entry of entries) {
      const relative = stripRootFolder(entry.entryName, rootFolder);
      if (!relative) continue;
      const targetPath = path.join(targetDir, relative);
      await fs.mkdir(path.dirname(targetPath), { recursive: true });
      await fs.writeFile(targetPath, entry.getData());
    }

    // ----- Register in DB (re-install updates existing) -----
    const manifestConfig =
      manifest.config !== undefined && manifest.config !== null
        ? (manifest.config as Record<string, unknown>)
        : {};

    const data = {
      displayName,
      description: typeof manifest.description === 'string' ? manifest.description : null,
      version: typeof manifest.version === 'string' && manifest.version.trim() ? manifest.version.trim() : '1.0.0',
      author: typeof manifest.author === 'string' ? manifest.author : null,
      homepage: typeof manifest.homepage === 'string' ? manifest.homepage : null,
      icon: typeof manifest.icon === 'string' ? manifest.icon : null,
      config: JSON.stringify({ ...manifestConfig, ...(main ? { main } : {}) }),
      settings: manifest.settings !== undefined ? JSON.stringify(manifest.settings) : null,
    };

    const existing = await db.plugin.findUnique({ where: { name: sanitized } });
    const plugin = existing
      ? await db.plugin.update({ where: { name: sanitized }, data })
      : await db.plugin.create({
          data: {
            name: sanitized,
            enabled: manifest.enabled === true,
            sortOrder: (await nextSortOrder()),
            ...data,
          },
        });

    // Log action
    await db.systemLog.create({
      data: {
        level: 'info',
        module: 'plugin',
        action: existing ? 'reinstall' : 'install',
        message: `${existing ? '重新安装' : '安装'}插件: ${plugin.displayName} (v${plugin.version})`,
        userId: adminId,
      },
    });

    return NextResponse.json({
      success: true,
      plugin,
      // Convenience fields expected by the admin UI toast
      name: plugin.name,
      displayName: plugin.displayName,
      version: plugin.version,
    });
  } catch (error) {
    console.error('Plugin upload failed:', error);
    return NextResponse.json({ error: '插件上传失败，请稍后重试' }, { status: 500 });
  }
}

/** Next sort order for a newly registered plugin (appended to the end of the list) */
async function nextSortOrder(): Promise<number> {
  const maxSortPlugin = await db.plugin.findFirst({
    orderBy: { sortOrder: 'desc' },
    select: { sortOrder: true },
  });
  return (maxSortPlugin?.sortOrder ?? -1) + 1;
}
