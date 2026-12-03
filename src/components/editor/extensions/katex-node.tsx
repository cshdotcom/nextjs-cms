'use client';

import { Node, mergeAttributes } from '@tiptap/core';
import { ReactNodeViewRenderer, NodeViewWrapper } from '@tiptap/react';
import { useEffect, useRef, useState } from 'react';
import katex from 'katex';
import { Sigma, Settings2, Trash2 } from 'lucide-react';

// ─── KaTeX 行内数学节点 ──────────────────────────────────────
export const KatexInline = Node.create({
  name: 'katexInline',
  group: 'inline',
  content: '',
  inline: true,
  selectable: true,

  addAttributes() {
    return {
      formula: {
        default: '',
        parseHTML: (element) => element.getAttribute('data-formula') || '',
        renderHTML: (attributes) => ({ 'data-formula': attributes.formula ?? '' }),
      },
    };
  },

  parseHTML() {
    return [{ tag: 'span[data-type="katex-inline"]' }];
  },

  renderHTML({ HTMLAttributes }) {
    return [
      'span',
      mergeAttributes(HTMLAttributes, { 'data-type': 'katex-inline' }),
    ];
  },

  addNodeView() {
    return ReactNodeViewRenderer(KatexInlineView);
  },

  addCommands() {
    return {
      insertKatexInline:
        (formula: string) =>
        ({ commands }) => {
          return commands.insertContent({
            type: this.name,
            attrs: { formula },
          });
        },
    } as any;
  },
});

// ─── KaTeX 块级数学节点 ──────────────────────────────────────
export const KatexBlock = Node.create({
  name: 'katexBlock',
  group: 'block',
  content: '',
  draggable: true,
  selectable: true,
  inline: false,

  addAttributes() {
    return {
      formula: {
        default: '',
        parseHTML: (element) => element.getAttribute('data-formula') || '',
        renderHTML: (attributes) => ({ 'data-formula': attributes.formula ?? '' }),
      },
    };
  },

  parseHTML() {
    return [{ tag: 'div[data-type="katex-block"]' }];
  },

  renderHTML({ HTMLAttributes }) {
    return [
      'div',
      mergeAttributes(HTMLAttributes, { 'data-type': 'katex-block' }),
    ];
  },

  addNodeView() {
    return ReactNodeViewRenderer(KatexBlockView);
  },

  addCommands() {
    return {
      insertKatexBlock:
        (formula: string) =>
        ({ commands }) => {
          return commands.insertContent({
            type: this.name,
            attrs: { formula },
          });
        },
    } as any;
  },
});

// ─── KaTeX 行内视图 ─────────────────────────────────────────
function KatexInlineView({ node, updateAttributes }: any) {
  const formula: string = node.attrs.formula ?? '';
  const containerRef = useRef<HTMLSpanElement>(null);

  useEffect(() => {
    if (containerRef.current && formula) {
      try {
        katex.render(formula, containerRef.current, {
          throwOnError: false,
          displayMode: false,
        });
      } catch {
        if (containerRef.current) {
          containerRef.current.textContent = formula;
        }
      }
    }
  }, [formula]);

  return (
    <NodeViewWrapper as="span" className="katex-inline-node">
      <span
        ref={containerRef}
        className="inline-block align-middle cursor-pointer hover:ring-1 hover:ring-emerald-400/50 rounded px-0.5"
        onClick={() => {
          const newFormula = prompt('编辑公式:', formula);
          if (newFormula !== null) updateAttributes({ formula: newFormula });
        }}
        title="点击编辑公式"
      >
        {formula || '∅'}
      </span>
    </NodeViewWrapper>
  );
}

// ─── KaTeX 块级视图 ─────────────────────────────────────────
function KatexBlockView({ node, updateAttributes, deleteNode }: any) {
  const formula: string = node.attrs.formula ?? '';
  const containerRef = useRef<HTMLDivElement>(null);
  const [editing, setEditing] = useState(!formula);
  const [tempFormula, setTempFormula] = useState(formula);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (containerRef.current && formula && !editing) {
      try {
        katex.render(formula, containerRef.current, {
          throwOnError: true,
          displayMode: true,
        });
      } catch (e: any) {
        if (containerRef.current) {
          containerRef.current.textContent = formula;
        }
        // Use microtask to avoid setState-in-effect warning
        queueMicrotask(() => setError(e.message));
        return;
      }
      queueMicrotask(() => setError(null));
    }
  }, [formula, editing]);

  /** 保存公式 */
  const handleSave = () => {
    // 先验证公式
    try {
      katex.renderToString(tempFormula, { throwOnError: true, displayMode: true });
      setError(null);
    } catch (e: any) {
      setError(e.message);
      // 仍然允许保存，但显示错误
    }
    updateAttributes({ formula: tempFormula });
    setEditing(false);
  };

  return (
    <NodeViewWrapper className="katex-block-node my-4">
      {/* 工具栏 */}
      <div className="flex items-center gap-2 mb-1 px-1">
        <Sigma className="h-3.5 w-3.5 text-zinc-500" />
        <span className="text-xs text-zinc-500">数学公式</span>
        <button
          onClick={() => setEditing(!editing)}
          className="p-1 text-zinc-400 hover:text-emerald-400 transition-colors"
          title="编辑公式"
        >
          <Settings2 className="h-3.5 w-3.5" />
        </button>
        <button
          onClick={deleteNode}
          className="ml-auto p-1 text-zinc-500 hover:text-red-400 transition-colors"
          title="删除公式"
        >
          <Trash2 className="h-3.5 w-3.5" />
        </button>
      </div>

      {/* 渲染后的公式 */}
      {!editing && (
        <div className="rounded-lg border border-zinc-800 bg-zinc-900/50 p-4 overflow-x-auto text-center">
          <div ref={containerRef} className="katex-display" />
          {error && (
            <div className="mt-2 text-xs text-red-400 bg-red-500/10 rounded px-2 py-1">
              公式错误: {error}
            </div>
          )}
        </div>
      )}

      {/* 编辑面板 */}
      {editing && (
        <div className="p-3 bg-zinc-800/50 rounded-lg border border-zinc-700 space-y-2">
          <textarea
            value={tempFormula}
            onChange={(e) => setTempFormula(e.target.value)}
            placeholder="输入 LaTeX 公式，如 E = mc^2"
            rows={3}
            className="w-full bg-zinc-800 border border-zinc-700 rounded-md px-3 py-2 text-sm text-zinc-200 placeholder:text-zinc-500 font-mono resize-y"
          />
          {/* 实时预览 */}
          <div className="rounded border border-zinc-700 bg-zinc-900/50 p-3 text-center overflow-x-auto">
            {tempFormula ? (
              <KatexPreview formula={tempFormula} displayMode />
            ) : (
              <span className="text-xs text-zinc-500">公式预览</span>
            )}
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

// ─── KaTeX 预览组件 ─────────────────────────────────────────
function KatexPreview({ formula, displayMode = false }: { formula: string; displayMode?: boolean }) {
  const ref = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (ref.current && formula) {
      try {
        katex.render(formula, ref.current, {
          throwOnError: false,
          displayMode,
        });
      } catch {
        if (ref.current) {
          ref.current.textContent = formula;
        }
      }
    }
  }, [formula, displayMode]);

  return <div ref={ref} />;
}
