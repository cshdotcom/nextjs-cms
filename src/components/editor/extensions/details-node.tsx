'use client';

import { Node, mergeAttributes } from '@tiptap/core';
import { ReactNodeViewRenderer, NodeViewWrapper, NodeViewContent } from '@tiptap/react';
import { useState } from 'react';
import { ChevronDown, ChevronRight, Trash2, Settings2 } from 'lucide-react';

// ─── DetailsNode Tiptap 扩展 ────────────────────────────────
// 可折叠/手风琴块，对应 HTML <details>/<summary>
export const DetailsNode = Node.create({
  name: 'details',
  group: 'block',
  content: 'block+',             // 允许包含任意块级内容
  draggable: true,
  selectable: true,
  inline: false,

  addAttributes() {
    return {
      summary: {
        default: '点击展开',
        parseHTML: (element) => element.getAttribute('data-summary') || '点击展开',
        renderHTML: (attributes) => ({ 'data-summary': attributes.summary ?? '点击展开' }),
      },
      open: {
        default: false,
        parseHTML: (element) => element.getAttribute('data-open') === 'true',
        renderHTML: (attributes) => ({ 'data-open': String(attributes.open ?? false) }),
      },
    };
  },

  parseHTML() {
    return [{ tag: 'div[data-type="details"]' }];
  },

  renderHTML({ HTMLAttributes }) {
    return [
      'div',
      mergeAttributes(HTMLAttributes, { 'data-type': 'details' }),
      0,
    ];
  },

  addNodeView() {
    return ReactNodeViewRenderer(DetailsNodeView);
  },

  addCommands() {
    return {
      insertDetails:
        (attrs?: { summary?: string; open?: boolean }) =>
        ({ commands }) => {
          return commands.insertContent({
            type: this.name,
            attrs: {
              summary: attrs?.summary ?? '点击展开',
              open: attrs?.open ?? false,
            },
            content: [{ type: 'paragraph' }],
          });
        },
    } as any;
  },
});

// ─── Details React 视图 ─────────────────────────────────────
function DetailsNodeView({ node, updateAttributes, deleteNode }: any) {
  const summary: string = node.attrs.summary ?? '点击展开';
  const open: boolean = node.attrs.open ?? false;
  const [editing, setEditing] = useState(false);

  /** 切换展开/折叠 */
  const toggleOpen = () => updateAttributes({ open: !open });

  return (
    <NodeViewWrapper className="details-node my-4">
      {/* 工具栏 */}
      <div className="flex items-center gap-2 mb-1 px-1">
        <span className="text-xs text-zinc-500">可折叠区块</span>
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
          title="删除折叠块"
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
              value={summary}
              onChange={(e) => updateAttributes({ summary: e.target.value })}
              className="flex-1 bg-zinc-800 border border-zinc-700 rounded px-2 py-1 text-xs text-zinc-200"
            />
          </div>
          <label className="flex items-center gap-1.5 text-xs text-zinc-400 cursor-pointer">
            <input
              type="checkbox"
              checked={open}
              onChange={(e) => updateAttributes({ open: e.target.checked })}
              className="accent-emerald-500"
            />
            默认展开
          </label>
        </div>
      )}

      {/* 折叠面板 */}
      <div className="rounded-lg border border-zinc-800 bg-zinc-900/50 overflow-hidden">
        {/* Summary 头部 */}
        <button
          onClick={toggleOpen}
          className="w-full flex items-center gap-2 px-4 py-2.5 bg-zinc-800/60 hover:bg-zinc-800/90 transition-colors text-left"
        >
          {open ? (
            <ChevronDown className="h-4 w-4 text-emerald-400 flex-shrink-0" />
          ) : (
            <ChevronRight className="h-4 w-4 text-zinc-400 flex-shrink-0" />
          )}
          <span className="text-sm text-zinc-200 font-medium">{summary}</span>
        </button>

        {/* 内容区域 */}
        <div
          className={`transition-all duration-200 ${
            open ? 'opacity-100' : 'opacity-0 max-h-0 overflow-hidden'
          }`}
        >
          <div className="px-4 py-3 border-t border-zinc-800">
            <NodeViewContent className="details-inner-content" />
          </div>
        </div>
      </div>
    </NodeViewWrapper>
  );
}
