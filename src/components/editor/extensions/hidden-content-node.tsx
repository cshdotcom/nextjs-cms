'use client';

import { Node, mergeAttributes } from '@tiptap/core';
import { ReactNodeViewRenderer, NodeViewWrapper, NodeViewContent } from '@tiptap/react';
import { useState } from 'react';
import { EyeOff, Trash2, Settings2, Eye } from 'lucide-react';

// ─── HiddenContentNode Tiptap 扩展 ──────────────────────────
// 点击后才显示的隐藏/剧透内容
export const HiddenContentNode = Node.create({
  name: 'hiddenContent',
  group: 'block',
  content: 'block+',
  draggable: true,
  selectable: true,
  inline: false,

  addAttributes() {
    return {
      title: {
        default: '隐藏内容',
        parseHTML: (element) => element.getAttribute('data-title') || '隐藏内容',
        renderHTML: (attributes) => ({ 'data-title': attributes.title ?? '隐藏内容' }),
      },
      buttonText: {
        default: '点击显示',
        parseHTML: (element) => element.getAttribute('data-button-text') || '点击显示',
        renderHTML: (attributes) => ({ 'data-button-text': attributes.buttonText ?? '点击显示' }),
      },
    };
  },

  parseHTML() {
    return [{ tag: 'div[data-type="hidden-content"]' }];
  },

  renderHTML({ HTMLAttributes }) {
    return [
      'div',
      mergeAttributes(HTMLAttributes, { 'data-type': 'hidden-content' }),
      0,
    ];
  },

  addNodeView() {
    return ReactNodeViewRenderer(HiddenContentView);
  },

  addCommands() {
    return {
      insertHiddenContent:
        (attrs?: { title?: string; buttonText?: string }) =>
        ({ commands }) => {
          return commands.insertContent({
            type: this.name,
            attrs: {
              title: attrs?.title ?? '隐藏内容',
              buttonText: attrs?.buttonText ?? '点击显示',
            },
            content: [{ type: 'paragraph' }],
          });
        },
    } as any;
  },
});

// ─── 隐藏内容 React 视图 ───────────────────────────────────
function HiddenContentView({ node, updateAttributes, deleteNode }: any) {
  const title: string = node.attrs.title ?? '隐藏内容';
  const buttonText: string = node.attrs.buttonText ?? '点击显示';
  const [revealed, setRevealed] = useState(false);
  const [editing, setEditing] = useState(false);

  return (
    <NodeViewWrapper className="hidden-content-node my-4">
      {/* 工具栏 */}
      <div className="flex items-center gap-2 mb-1 px-1">
        <EyeOff className="h-3.5 w-3.5 text-zinc-500" />
        <span className="text-xs text-zinc-500">隐藏内容</span>
        <button
          onClick={() => setEditing(!editing)}
          className="p-1 text-zinc-400 hover:text-emerald-400 transition-colors"
          title="设置"
        >
          <Settings2 className="h-3.5 w-3.5" />
        </button>
        <button
          onClick={deleteNode}
          className="ml-auto p-1 text-zinc-500 hover:text-red-400 transition-colors"
          title="删除隐藏内容"
        >
          <Trash2 className="h-3.5 w-3.5" />
        </button>
      </div>

      {/* 编辑面板 */}
      {editing && (
        <div className="mb-2 p-3 bg-zinc-800/50 rounded-lg border border-zinc-700 space-y-2">
          <div className="flex items-center gap-2">
            <label className="text-xs text-zinc-400 w-16">标题</label>
            <input
              type="text"
              value={title}
              onChange={(e) => updateAttributes({ title: e.target.value })}
              className="flex-1 bg-zinc-800 border border-zinc-700 rounded px-2 py-1 text-xs text-zinc-200"
            />
          </div>
          <div className="flex items-center gap-2">
            <label className="text-xs text-zinc-400 w-16">按钮文字</label>
            <input
              type="text"
              value={buttonText}
              onChange={(e) => updateAttributes({ buttonText: e.target.value })}
              className="flex-1 bg-zinc-800 border border-zinc-700 rounded px-2 py-1 text-xs text-zinc-200"
            />
          </div>
        </div>
      )}

      {/* 隐藏内容卡片 */}
      <div className="rounded-lg border border-zinc-800 bg-zinc-900/50 overflow-hidden">
        {/* 头部标题 */}
        <div className="px-4 py-2.5 bg-zinc-800/60 border-b border-zinc-700 flex items-center gap-2">
          <EyeOff className="h-4 w-4 text-amber-400/70" />
          <span className="text-sm text-zinc-300 font-medium">{title}</span>
        </div>

        {/* 显示/隐藏按钮 */}
        <div className="px-4 py-3 border-b border-zinc-800">
          <button
            onClick={() => setRevealed(!revealed)}
            className="flex items-center gap-1.5 px-3 py-1.5 bg-amber-500/10 text-amber-400 rounded-md text-sm hover:bg-amber-500/20 transition-colors"
          >
            {revealed ? (
              <>
                <Eye className="h-4 w-4" />
                点击隐藏
              </>
            ) : (
              <>
                <EyeOff className="h-4 w-4" />
                {buttonText}
              </>
            )}
          </button>
        </div>

        {/* 内容区域 */}
        <div
          className={`px-4 py-3 transition-all duration-300 ${
            revealed ? 'opacity-100 max-h-[2000px]' : 'opacity-0 max-h-0 overflow-hidden px-0 py-0'
          }`}
        >
          <NodeViewContent className="hidden-content-inner" />
        </div>

        {/* 未显示时的提示 */}
        {!revealed && (
          <div className="px-4 py-6 text-center">
            <span className="text-xs text-zinc-600">
              🔒 此内容已隐藏，请点击上方按钮查看
            </span>
          </div>
        )}
      </div>
    </NodeViewWrapper>
  );
}
