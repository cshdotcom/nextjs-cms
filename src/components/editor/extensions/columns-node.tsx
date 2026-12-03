'use client';

import { Node, mergeAttributes } from '@tiptap/core';
import { ReactNodeViewRenderer, NodeViewWrapper, NodeViewContent } from '@tiptap/react';
import { Columns2, Columns3, Columns4, Trash2 } from 'lucide-react';

// ─── ColumnBlock 容器节点 ────────────────────────────────────
// 多列布局容器，包含 columnCount 个 Column 子节点
export const ColumnBlock = Node.create({
  name: 'columnBlock',
  group: 'block',
  content: 'column{2,4}',       // 允许 2~4 个 Column 子节点
  draggable: true,
  selectable: true,
  inline: false,

  addAttributes() {
    return {
      columnCount: {
        default: 2,
        parseHTML: (element) => parseInt(element.getAttribute('data-column-count') || '2', 10),
        renderHTML: (attributes) => ({
          'data-column-count': String(attributes.columnCount ?? 2),
        }),
      },
    };
  },

  parseHTML() {
    return [{ tag: 'div[data-type="column-block"]' }];
  },

  renderHTML({ HTMLAttributes }) {
    return [
      'div',
      mergeAttributes(HTMLAttributes, { 'data-type': 'column-block' }),
      0,
    ];
  },

  addNodeView() {
    return ReactNodeViewRenderer(ColumnBlockView);
  },

  addCommands() {
    return {
      insertColumnBlock:
        (columnCount: 2 | 3 | 4 = 2) =>
        ({ commands, tr }) => {
          // 构建 columnCount 个空 column 节点
          const columns = Array.from({ length: columnCount }, () => ({
            type: 'column',
            content: [{ type: 'paragraph' }],
          }));

          return commands.insertContent({
            type: this.name,
            attrs: { columnCount },
            content: columns,
          });
        },
      setColumnCount:
        (count: 2 | 3 | 4) =>
        ({ commands, state, tr, dispatch }) => {
          // 找到当前光标所在的 columnBlock 并更新列数
          const { $from } = state.selection;
          let blockPos: number | null = null;
          let blockNode: any = null;

          for (let d = $from.depth; d > 0; d--) {
            const node = $from.node(d);
            if (node.type.name === 'columnBlock') {
              blockPos = $from.before(d);
              blockNode = node;
              break;
            }
          }

          if (blockPos === null || !blockNode || !dispatch) return false;

          const currentCount = blockNode.attrs.columnCount;
          if (currentCount === count) return false;

          // 如果增加列数，添加空列
          if (count > currentCount) {
            const columnType = state.schema.nodes.column;
            const paragraphType = state.schema.nodes.paragraph;
            const newColumns = Array.from({ length: count - currentCount }, () =>
              columnType.create(null, paragraphType.create())
            );
            const newBlock = blockNode.type.create(
              { ...blockNode.attrs, columnCount: count },
              [...blockNode.content.content, ...newColumns]
            );
            tr.replaceWith(blockPos, blockPos + blockNode.nodeSize, newBlock);
            dispatch(tr);
            return true;
          }

          // 如果减少列数，移除多余的列
          if (count < currentCount) {
            const keptContent = blockNode.content.content.slice(0, count);
            const newBlock = blockNode.type.create(
              { ...blockNode.attrs, columnCount: count },
              keptContent
            );
            tr.replaceWith(blockPos, blockPos + blockNode.nodeSize, newBlock);
            dispatch(tr);
            return true;
          }

          return false;
        },
    } as any;
  },
});

// ─── Column 列节点 ──────────────────────────────────────────
export const Column = Node.create({
  name: 'column',
  group: 'block',
  content: 'block+',             // 列内可包含任意块级内容
  isolating: true,                // 防止光标跨列移动
  selectable: false,
  draggable: false,
  inline: false,

  parseHTML() {
    return [{ tag: 'div[data-type="column"]' }];
  },

  renderHTML({ HTMLAttributes }) {
    return [
      'div',
      mergeAttributes(HTMLAttributes, { 'data-type': 'column' }),
      0,
    ];
  },

  addAttributes() {
    return {
      index: {
        default: 0,
        parseHTML: (element) => parseInt(element.getAttribute('data-index') || '0', 10),
        renderHTML: (attributes) => ({ 'data-index': String(attributes.index ?? 0) }),
      },
    };
  },
});

// ─── ColumnBlock React 视图 ──────────────────────────────────
function ColumnBlockView({ node, updateAttributes, deleteNode }: any) {
  const columnCount: number = node.attrs.columnCount ?? 2;

  /** 设置列数 */
  const setColumnCount = (count: 2 | 3 | 4) => {
    updateAttributes({ columnCount: count });
  };

  // 列宽百分比
  const colWidth = `${100 / columnCount}%`;

  return (
    <NodeViewWrapper className="column-block-node my-4">
      {/* 工具栏 */}
      <div className="flex items-center gap-2 mb-2 px-1">
        <span className="text-xs text-zinc-500">多列布局</span>
        <div className="flex items-center gap-1 bg-zinc-800 rounded-md p-0.5">
          <button
            onClick={() => setColumnCount(2)}
            className={`flex items-center gap-1 p-1 rounded transition-colors ${
              columnCount === 2 ? 'bg-emerald-500/20 text-emerald-400' : 'text-zinc-400 hover:text-zinc-300'
            }`}
            title="两列"
          >
            <Columns2 className="h-4 w-4" />
          </button>
          <button
            onClick={() => setColumnCount(3)}
            className={`flex items-center gap-1 p-1 rounded transition-colors ${
              columnCount === 3 ? 'bg-emerald-500/20 text-emerald-400' : 'text-zinc-400 hover:text-zinc-300'
            }`}
            title="三列"
          >
            <Columns3 className="h-4 w-4" />
          </button>
          <button
            onClick={() => setColumnCount(4)}
            className={`flex items-center gap-1 p-1 rounded transition-colors ${
              columnCount === 4 ? 'bg-emerald-500/20 text-emerald-400' : 'text-zinc-400 hover:text-zinc-300'
            }`}
            title="四列"
          >
            <Columns4 className="h-4 w-4" />
          </button>
        </div>
        <button
          onClick={deleteNode}
          className="ml-auto p-1 text-zinc-500 hover:text-red-400 transition-colors"
          title="删除多列布局"
        >
          <Trash2 className="h-4 w-4" />
        </button>
      </div>

      {/* 列容器 */}
      <div
        className="column-block-content flex gap-3 rounded-lg border border-zinc-800 bg-zinc-900/30 p-3"
        style={{ minHeight: '80px' }}
      >
        <NodeViewContent className="column-block-content-inner flex gap-3 w-full" />
      </div>
    </NodeViewWrapper>
  );
}
