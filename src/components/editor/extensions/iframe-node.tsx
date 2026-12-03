'use client';

import { Node, mergeAttributes } from '@tiptap/core';
import { ReactNodeViewRenderer, NodeViewWrapper } from '@tiptap/react';
import { useState } from 'react';
import { Code2, Trash2, ExternalLink, Settings2 } from 'lucide-react';

// ─── IframeNode Tiptap 扩展 ─────────────────────────────────
export const IframeNode = Node.create({
  name: 'iframe',
  group: 'block',
  content: '',
  draggable: true,
  selectable: true,
  inline: false,

  addAttributes() {
    return {
      src: {
        default: '',
        parseHTML: (element) => element.getAttribute('data-src') || '',
        renderHTML: (attributes) => ({ 'data-src': attributes.src ?? '' }),
      },
      width: {
        default: '100%',
        parseHTML: (element) => element.getAttribute('data-width') || '100%',
        renderHTML: (attributes) => ({ 'data-width': attributes.width ?? '100%' }),
      },
      height: {
        default: '400',
        parseHTML: (element) => element.getAttribute('data-height') || '400',
        renderHTML: (attributes) => ({ 'data-height': attributes.height ?? '400' }),
      },
      title: {
        default: '',
        parseHTML: (element) => element.getAttribute('data-title') || '',
        renderHTML: (attributes) => ({ 'data-title': attributes.title ?? '' }),
      },
      allowFullscreen: {
        default: true,
        parseHTML: (element) => element.getAttribute('data-allow-fullscreen') !== 'false',
        renderHTML: (attributes) => ({ 'data-allow-fullscreen': String(attributes.allowFullscreen ?? true) }),
      },
    };
  },

  parseHTML() {
    return [{ tag: 'div[data-type="iframe"]' }];
  },

  renderHTML({ HTMLAttributes }) {
    return [
      'div',
      mergeAttributes(HTMLAttributes, { 'data-type': 'iframe' }),
    ];
  },

  addNodeView() {
    return ReactNodeViewRenderer(IframeNodeView);
  },

  addCommands() {
    return {
      insertIframe:
        (attrs: { src: string; width?: string; height?: string; title?: string; allowFullscreen?: boolean }) =>
        ({ commands }) => {
          return commands.insertContent({
            type: this.name,
            attrs: {
              src: attrs.src,
              width: attrs.width ?? '100%',
              height: attrs.height ?? '400',
              title: attrs.title ?? '',
              allowFullscreen: attrs.allowFullscreen ?? true,
            },
          });
        },
    } as any;
  },
});

// ─── Iframe React 视图 ──────────────────────────────────────
function IframeNodeView({ node, updateAttributes, deleteNode }: any) {
  const src: string = node.attrs.src ?? '';
  const width: string = node.attrs.width ?? '100%';
  const height: string = node.attrs.height ?? '400';
  const title: string = node.attrs.title ?? '';
  const allowFullscreen: boolean = node.attrs.allowFullscreen ?? true;
  const [editing, setEditing] = useState(!src);
  const [tempSrc, setTempSrc] = useState(src);

  /** 保存编辑 */
  const handleSave = () => {
    updateAttributes({ src: tempSrc });
    setEditing(false);
  };

  return (
    <NodeViewWrapper className="iframe-node my-4">
      {/* 工具栏 */}
      <div className="flex items-center gap-2 mb-2 px-1">
        <Code2 className="h-3.5 w-3.5 text-zinc-500" />
        <span className="text-xs text-zinc-500">
          {title ? `嵌入: ${title}` : '嵌入页面'}
        </span>
        <button
          onClick={() => setEditing(!editing)}
          className="p-1 text-zinc-400 hover:text-emerald-400 transition-colors"
          title="设置"
        >
          <Settings2 className="h-4 w-4" />
        </button>
        {src && (
          <a
            href={src}
            target="_blank"
            rel="noopener noreferrer"
            className="p-1 text-zinc-400 hover:text-zinc-300 transition-colors"
            title="在新标签页打开"
          >
            <ExternalLink className="h-3.5 w-3.5" />
          </a>
        )}
        <button
          onClick={deleteNode}
          className="ml-auto p-1 text-zinc-500 hover:text-red-400 transition-colors"
          title="删除嵌入"
        >
          <Trash2 className="h-4 w-4" />
        </button>
      </div>

      {/* Iframe 容器 */}
      <div className="rounded-lg border border-zinc-800 bg-zinc-900/50 overflow-hidden">
        {src ? (
          <iframe
            src={src}
            width={width}
            height={height}
            title={title || '嵌入内容'}
            allowFullScreen={allowFullscreen}
            className="w-full border-0"
            sandbox="allow-scripts allow-same-origin allow-popups allow-forms"
          />
        ) : (
          <div className="flex flex-col items-center justify-center py-16 text-zinc-500">
            <Code2 className="h-10 w-10 mb-2" />
            <p className="text-sm">点击设置按钮添加嵌入页面地址</p>
          </div>
        )}
      </div>

      {/* 编辑面板 */}
      {editing && (
        <div className="mt-2 p-3 bg-zinc-800/50 rounded-lg border border-zinc-700 space-y-2">
          <div className="flex items-center gap-2">
            <label className="text-xs text-zinc-400 w-16">页面地址</label>
            <input
              type="url"
              value={tempSrc}
              onChange={(e) => setTempSrc(e.target.value)}
              placeholder="输入要嵌入的页面 URL"
              className="flex-1 bg-zinc-800 border border-zinc-700 rounded-md px-3 py-1.5 text-sm text-zinc-200 placeholder:text-zinc-500"
              onKeyDown={(e) => { if (e.key === 'Enter') handleSave(); }}
            />
          </div>
          <div className="flex items-center gap-2">
            <label className="text-xs text-zinc-400 w-16">标题</label>
            <input
              type="text"
              value={title}
              onChange={(e) => updateAttributes({ title: e.target.value })}
              placeholder="嵌入内容标题（可选）"
              className="flex-1 bg-zinc-800 border border-zinc-700 rounded-md px-3 py-1.5 text-sm text-zinc-200 placeholder:text-zinc-500"
            />
          </div>
          <div className="flex items-center gap-4">
            <div className="flex items-center gap-2">
              <label className="text-xs text-zinc-400">宽度</label>
              <input
                type="text"
                value={width}
                onChange={(e) => updateAttributes({ width: e.target.value })}
                className="w-20 bg-zinc-800 border border-zinc-700 rounded px-2 py-1 text-xs text-zinc-200"
              />
            </div>
            <div className="flex items-center gap-2">
              <label className="text-xs text-zinc-400">高度</label>
              <input
                type="text"
                value={height}
                onChange={(e) => updateAttributes({ height: e.target.value })}
                className="w-20 bg-zinc-800 border border-zinc-700 rounded px-2 py-1 text-xs text-zinc-200"
              />
            </div>
            <label className="flex items-center gap-1.5 text-xs text-zinc-400 cursor-pointer">
              <input
                type="checkbox"
                checked={allowFullscreen}
                onChange={(e) => updateAttributes({ allowFullscreen: e.target.checked })}
                className="accent-emerald-500"
              />
              允许全屏
            </label>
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
