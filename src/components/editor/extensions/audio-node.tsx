'use client';

import { Node, mergeAttributes } from '@tiptap/core';
import { ReactNodeViewRenderer, NodeViewWrapper } from '@tiptap/react';
import { useState } from 'react';
import { Music, Trash2, Settings2 } from 'lucide-react';

// ─── AudioNode Tiptap 扩展 ──────────────────────────────────
export const AudioNode = Node.create({
  name: 'audio',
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
      title: {
        default: '',
        parseHTML: (element) => element.getAttribute('data-title') || '',
        renderHTML: (attributes) => ({ 'data-title': attributes.title ?? '' }),
      },
      autoplay: {
        default: false,
        parseHTML: (element) => element.getAttribute('data-autoplay') === 'true',
        renderHTML: (attributes) => ({ 'data-autoplay': String(attributes.autoplay ?? false) }),
      },
    };
  },

  parseHTML() {
    return [{ tag: 'div[data-type="audio"]' }];
  },

  renderHTML({ HTMLAttributes }) {
    return [
      'div',
      mergeAttributes(HTMLAttributes, { 'data-type': 'audio' }),
    ];
  },

  addNodeView() {
    return ReactNodeViewRenderer(AudioNodeView);
  },

  addCommands() {
    return {
      insertAudio:
        (attrs: { src: string; title?: string; autoplay?: boolean }) =>
        ({ commands }) => {
          return commands.insertContent({
            type: this.name,
            attrs: {
              src: attrs.src,
              title: attrs.title ?? '',
              autoplay: attrs.autoplay ?? false,
            },
          });
        },
    } as any;
  },
});

// ─── 音频 React 视图 ───────────────────────────────────────
function AudioNodeView({ node, updateAttributes, deleteNode }: any) {
  const src: string = node.attrs.src ?? '';
  const title: string = node.attrs.title ?? '';
  const autoplay: boolean = node.attrs.autoplay ?? false;
  const [editing, setEditing] = useState(!src);
  const [tempSrc, setTempSrc] = useState(src);
  const [tempTitle, setTempTitle] = useState(title);

  /** 保存编辑 */
  const handleSave = () => {
    updateAttributes({ src: tempSrc, title: tempTitle });
    setEditing(false);
  };

  return (
    <NodeViewWrapper className="audio-node my-4">
      {/* 音频播放器卡片 */}
      <div className="rounded-lg border border-zinc-800 bg-zinc-900/50 overflow-hidden">
        <div className="flex items-center gap-3 p-3">
          {/* 图标 */}
          <div className="flex-shrink-0 w-10 h-10 rounded-lg bg-emerald-500/10 flex items-center justify-center">
            <Music className="h-5 w-5 text-emerald-400" />
          </div>

          {/* 信息与播放器 */}
          <div className="flex-1 min-w-0">
            <div className="text-sm text-zinc-200 truncate mb-1">
              {title || (src ? src.split('/').pop() : '未设置音频')}
            </div>
            {src ? (
              <audio
                src={src}
                controls
                autoPlay={autoplay}
                className="w-full h-8"
                style={{ filter: 'invert(1) hue-rotate(180deg)' }}
              >
                您的浏览器不支持音频播放
              </audio>
            ) : (
              <div className="text-xs text-zinc-500">点击设置按钮添加音频地址</div>
            )}
          </div>

          {/* 操作按钮 */}
          <div className="flex items-center gap-1">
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
              title="删除音频"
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
            <label className="text-xs text-zinc-400 w-16">音频地址</label>
            <input
              type="url"
              value={tempSrc}
              onChange={(e) => setTempSrc(e.target.value)}
              placeholder="输入音频文件 URL（mp3, ogg, wav...）"
              className="flex-1 bg-zinc-800 border border-zinc-700 rounded-md px-3 py-1.5 text-sm text-zinc-200 placeholder:text-zinc-500"
              onKeyDown={(e) => { if (e.key === 'Enter') handleSave(); }}
            />
          </div>
          <div className="flex items-center gap-2">
            <label className="text-xs text-zinc-400 w-16">标题</label>
            <input
              type="text"
              value={tempTitle}
              onChange={(e) => setTempTitle(e.target.value)}
              placeholder="音频标题（可选）"
              className="flex-1 bg-zinc-800 border border-zinc-700 rounded-md px-3 py-1.5 text-sm text-zinc-200 placeholder:text-zinc-500"
            />
          </div>
          <div className="flex items-center justify-between">
            <label className="flex items-center gap-1.5 text-xs text-zinc-400 cursor-pointer">
              <input
                type="checkbox"
                checked={autoplay}
                onChange={(e) => updateAttributes({ autoplay: e.target.checked })}
                className="accent-emerald-500"
              />
              自动播放
            </label>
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
