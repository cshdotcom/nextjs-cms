'use client';

import { Node, mergeAttributes } from '@tiptap/core';
import { ReactNodeViewRenderer, NodeViewWrapper } from '@tiptap/react';
import { useState } from 'react';
import { FileDown, FileText, FileArchive, FileImage, File, Trash2, Settings2 } from 'lucide-react';

// ─── 文件类型到图标映射 ──────────────────────────────────────
function getFileIcon(mimeType: string) {
  if (mimeType.startsWith('image/')) return FileImage;
  if (mimeType.startsWith('text/') || mimeType.includes('pdf') || mimeType.includes('document')) return FileText;
  if (mimeType.includes('zip') || mimeType.includes('rar') || mimeType.includes('7z') || mimeType.includes('tar')) return FileArchive;
  return File;
}

/** 格式化文件大小 */
function formatFileSize(bytes: number | string): string {
  const size = typeof bytes === 'string' ? parseInt(bytes, 10) : bytes;
  if (isNaN(size) || size <= 0) return '0 B';
  const units = ['B', 'KB', 'MB', 'GB'];
  let i = 0;
  let s = size;
  while (s >= 1024 && i < units.length - 1) {
    s /= 1024;
    i++;
  }
  return `${s.toFixed(i === 0 ? 0 : 1)} ${units[i]}`;
}

// ─── FileAttachmentNode Tiptap 扩展 ─────────────────────────
export const FileAttachmentNode = Node.create({
  name: 'fileAttachment',
  group: 'block',
  content: '',
  draggable: true,
  selectable: true,
  inline: false,

  addAttributes() {
    return {
      url: {
        default: '',
        parseHTML: (element) => element.getAttribute('data-url') || '',
        renderHTML: (attributes) => ({ 'data-url': attributes.url ?? '' }),
      },
      name: {
        default: '',
        parseHTML: (element) => element.getAttribute('data-name') || '',
        renderHTML: (attributes) => ({ 'data-name': attributes.name ?? '' }),
      },
      size: {
        default: 0,
        parseHTML: (element) => parseInt(element.getAttribute('data-size') || '0', 10),
        renderHTML: (attributes) => ({ 'data-size': String(attributes.size ?? 0) }),
      },
      mimeType: {
        default: '',
        parseHTML: (element) => element.getAttribute('data-mime-type') || '',
        renderHTML: (attributes) => ({ 'data-mime-type': attributes.mimeType ?? '' }),
      },
    };
  },

  parseHTML() {
    return [{ tag: 'div[data-type="file-attachment"]' }];
  },

  renderHTML({ HTMLAttributes }) {
    return [
      'div',
      mergeAttributes(HTMLAttributes, { 'data-type': 'file-attachment' }),
    ];
  },

  addNodeView() {
    return ReactNodeViewRenderer(FileAttachmentNodeView);
  },

  addCommands() {
    return {
      insertFileAttachment:
        (attrs: { url: string; name?: string; size?: number; mimeType?: string }) =>
        ({ commands }) => {
          return commands.insertContent({
            type: this.name,
            attrs: {
              url: attrs.url,
              name: attrs.name ?? '',
              size: attrs.size ?? 0,
              mimeType: attrs.mimeType ?? '',
            },
          });
        },
    } as any;
  },
});

// ─── 文件附件 React 视图 ───────────────────────────────────
function FileAttachmentNodeView({ node, updateAttributes, deleteNode }: any) {
  const url: string = node.attrs.url ?? '';
  const name: string = node.attrs.name ?? '';
  const size: number = node.attrs.size ?? 0;
  const mimeType: string = node.attrs.mimeType ?? '';
  const [editing, setEditing] = useState(!url);
  const [tempUrl, setTempUrl] = useState(url);
  const [tempName, setTempName] = useState(name);
  const [tempMimeType, setTempMimeType] = useState(mimeType);

  /** 保存编辑 */
  const handleSave = () => {
    updateAttributes({ url: tempUrl, name: tempName, mimeType: tempMimeType });
    setEditing(false);
  };

  // Map mimeType to icon - declared outside to avoid recreating components during render
  const fileIconMap: Record<string, React.ComponentType<{ className?: string }>> = {
    image: FileImage,
    text: FileText,
    archive: FileArchive,
    default: File,
  };
  const iconKey = mimeType.startsWith('image/') ? 'image'
    : (mimeType.startsWith('text/') || mimeType.includes('pdf') || mimeType.includes('document')) ? 'text'
    : (mimeType.includes('zip') || mimeType.includes('rar') || mimeType.includes('7z') || mimeType.includes('tar')) ? 'archive'
    : 'default';
  const IconComp = fileIconMap[iconKey];

  return (
    <NodeViewWrapper className="file-attachment-node my-4">
      {/* 下载卡片 */}
      <div className="rounded-lg border border-zinc-800 bg-zinc-900/50 overflow-hidden">
        <div className="flex items-center gap-3 p-3">
          {/* 文件图标 */}
          <div className="flex-shrink-0 w-10 h-10 rounded-lg bg-zinc-800 flex items-center justify-center">
            <IconComp className="h-5 w-5 text-emerald-400" />
          </div>

          {/* 文件信息 */}
          <div className="flex-1 min-w-0">
            <div className="text-sm text-zinc-200 truncate">
              {name || (url ? url.split('/').pop() : '未设置文件')}
            </div>
            <div className="text-xs text-zinc-500 mt-0.5">
              {size > 0 ? formatFileSize(size) : '未知大小'}
              {mimeType && <span className="ml-2 text-zinc-600">{mimeType}</span>}
            </div>
          </div>

          {/* 操作按钮 */}
          <div className="flex items-center gap-1">
            {url && (
              <a
                href={url}
                download
                target="_blank"
                rel="noopener noreferrer"
                className="flex items-center gap-1.5 px-3 py-1.5 bg-emerald-500/10 text-emerald-400 rounded-md text-xs hover:bg-emerald-500/20 transition-colors"
              >
                <FileDown className="h-3.5 w-3.5" />
                下载
              </a>
            )}
            <button
              onClick={() => setEditing(!editing)}
              className="p-1.5 text-zinc-400 hover:text-emerald-400 transition-colors"
              title="设置"
            >
              <Settings2 className="h-4 w-4" />
            </button>
            <button
              onClick={deleteNode}
              className="p-1.5 text-zinc-500 hover:text-red-400 transition-colors"
              title="删除附件"
            >
              <Trash2 className="h-4 w-4" />
            </button>
          </div>
        </div>
      </div>

      {/* 编辑面板 */}
      {editing && (
        <div className="mt-2 p-3 bg-zinc-800/50 rounded-lg border border-zinc-700 space-y-2">
          <div className="flex items-center gap-2">
            <label className="text-xs text-zinc-400 w-16">文件地址</label>
            <input
              type="url"
              value={tempUrl}
              onChange={(e) => setTempUrl(e.target.value)}
              placeholder="输入文件下载 URL"
              className="flex-1 bg-zinc-800 border border-zinc-700 rounded-md px-3 py-1.5 text-sm text-zinc-200 placeholder:text-zinc-500"
              onKeyDown={(e) => { if (e.key === 'Enter') handleSave(); }}
            />
          </div>
          <div className="flex items-center gap-2">
            <label className="text-xs text-zinc-400 w-16">文件名</label>
            <input
              type="text"
              value={tempName}
              onChange={(e) => setTempName(e.target.value)}
              placeholder="显示文件名（可选）"
              className="flex-1 bg-zinc-800 border border-zinc-700 rounded-md px-3 py-1.5 text-sm text-zinc-200 placeholder:text-zinc-500"
            />
          </div>
          <div className="flex items-center gap-2">
            <label className="text-xs text-zinc-400 w-16">MIME</label>
            <input
              type="text"
              value={tempMimeType}
              onChange={(e) => setTempMimeType(e.target.value)}
              placeholder="如 application/pdf（可选）"
              className="flex-1 bg-zinc-800 border border-zinc-700 rounded-md px-3 py-1.5 text-sm text-zinc-200 placeholder:text-zinc-500"
            />
          </div>
          <div className="flex justify-end">
            <button
              onClick={handleSave}
              className="px-3 py-1.5 bg-emerald-500/20 text-emerald-400 rounded-md text-sm hover:bg-emerald-500/30 transition-colors"
            >
              保存
            </button>
          </div>
        </div>
      )}
    </NodeViewWrapper>
  );
}
