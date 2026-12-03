'use client';

import { Node, mergeAttributes } from '@tiptap/core';
import { ReactNodeViewRenderer, NodeViewWrapper } from '@tiptap/react';
import { useEffect, useRef, useState } from 'react';
import { GitBranch, Trash2, Settings2 } from 'lucide-react';

// ─── MermaidNode Tiptap 扩展 ────────────────────────────────
export const MermaidNode = Node.create({
  name: 'mermaid',
  group: 'block',
  content: '',
  draggable: true,
  selectable: true,
  inline: false,

  addAttributes() {
    return {
      code: {
        default: '',
        parseHTML: (element) => {
          try {
            const data = element.getAttribute('data-code');
            return data ? decodeURIComponent(data) : '';
          } catch {
            return '';
          }
        },
        renderHTML: (attributes) => ({
          'data-code': attributes.code ? encodeURIComponent(attributes.code) : '',
        }),
      },
      theme: {
        default: 'dark',
        parseHTML: (element) => element.getAttribute('data-theme') || 'dark',
        renderHTML: (attributes) => ({ 'data-theme': attributes.theme ?? 'dark' }),
      },
    };
  },

  parseHTML() {
    return [{ tag: 'div[data-type="mermaid"]' }];
  },

  renderHTML({ HTMLAttributes }) {
    return [
      'div',
      mergeAttributes(HTMLAttributes, { 'data-type': 'mermaid' }),
    ];
  },

  addNodeView() {
    return ReactNodeViewRenderer(MermaidNodeView);
  },

  addCommands() {
    return {
      insertMermaid:
        (attrs: { code?: string; theme?: string }) =>
        ({ commands }) => {
          const defaultCode = `graph TD
    A[开始] --> B{判断}
    B -->|是| C[结果1]
    B -->|否| D[结果2]`;
          return commands.insertContent({
            type: this.name,
            attrs: {
              code: attrs.code ?? defaultCode,
              theme: attrs.theme ?? 'dark',
            },
          });
        },
    } as any;
  },
});

// ─── Mermaid React 视图 ─────────────────────────────────────
let mermaidIdCounter = 0;

function MermaidNodeView({ node, updateAttributes, deleteNode }: any) {
  const code: string = node.attrs.code ?? '';
  const theme: string = node.attrs.theme ?? 'dark';
  const containerRef = useRef<HTMLDivElement>(null);
  const [editing, setEditing] = useState(!code);
  const [tempCode, setTempCode] = useState(code);
  const [error, setError] = useState<string | null>(null);
  const idRef = useRef(`mermaid-editor-${++mermaidIdCounter}`);

  // 渲染 mermaid 图表
  useEffect(() => {
    if (!code || editing) return;

    const renderChart = async () => {
      if (!containerRef.current) return;
      try {
        const mermaid = (await import('mermaid')).default;
        mermaid.initialize({
          startOnLoad: false,
          theme: theme as any,
          themeVariables: {
            primaryColor: '#10b981',
            primaryTextColor: '#fff',
            primaryBorderColor: '#374151',
            lineColor: '#6b7280',
            secondaryColor: '#1f2937',
            tertiaryColor: '#111827',
            background: '#18181b',
            mainBkg: '#1f2937',
            nodeBorder: '#374151',
            clusterBkg: '#1f2937',
            titleColor: '#e5e7eb',
            edgeLabelBackground: '#1f2937',
          },
          fontFamily: 'ui-sans-serif, system-ui, sans-serif',
        });

        const { svg } = await mermaid.render(idRef.current, code);
        if (containerRef.current) {
          containerRef.current.innerHTML = svg;
        }
        setError(null);
      } catch (e: any) {
        console.error('Mermaid render error:', e);
        setError(e.message || '渲染错误');
      }
    };

    renderChart();
  }, [code, theme, editing]);

  /** 保存编辑 */
  const handleSave = () => {
    updateAttributes({ code: tempCode });
    setEditing(false);
  };

  /** 主题切换 */
  const setTheme = (t: string) => updateAttributes({ theme: t });

  return (
    <NodeViewWrapper className="mermaid-node my-4">
      {/* 工具栏 */}
      <div className="flex items-center gap-2 mb-2 px-1">
        <GitBranch className="h-3.5 w-3.5 text-zinc-500" />
        <span className="text-xs text-zinc-500">Mermaid 图表</span>
        <div className="flex items-center gap-1 bg-zinc-800 rounded-md p-0.5">
          {['default', 'dark', 'forest', 'neutral'].map((t) => (
            <button
              key={t}
              onClick={() => setTheme(t)}
              className={`px-2 py-0.5 text-[10px] rounded transition-colors ${
                theme === t ? 'bg-emerald-500/20 text-emerald-400' : 'text-zinc-400 hover:text-zinc-300'
              }`}
            >
              {t === 'default' ? '默认' : t === 'dark' ? '暗色' : t === 'forest' ? '森林' : '中性'}
            </button>
          ))}
        </div>
        <button
          onClick={() => setEditing(!editing)}
          className="p-1 text-zinc-400 hover:text-emerald-400 transition-colors"
          title="编辑代码"
        >
          <Settings2 className="h-4 w-4" />
        </button>
        <button
          onClick={deleteNode}
          className="ml-auto p-1 text-zinc-500 hover:text-red-400 transition-colors"
          title="删除图表"
        >
          <Trash2 className="h-4 w-4" />
        </button>
      </div>

      {/* 渲染结果 */}
      {!editing && (
        <div className="rounded-lg border border-zinc-800 bg-zinc-900/50 p-4 overflow-x-auto">
          {code ? (
            <div ref={containerRef} className="mermaid-container" />
          ) : (
            <div className="flex flex-col items-center justify-center py-10 text-zinc-500">
              <GitBranch className="h-10 w-10 mb-2" />
              <p className="text-sm">点击编辑按钮添加 Mermaid 代码</p>
            </div>
          )}
          {error && (
            <div className="mt-2 text-xs text-red-400 bg-red-500/10 rounded px-2 py-1">
              渲染错误: {error}
            </div>
          )}
        </div>
      )}

      {/* 编辑面板 */}
      {editing && (
        <div className="p-3 bg-zinc-800/50 rounded-lg border border-zinc-700 space-y-2">
          <div className="text-xs text-zinc-400 mb-1">
            输入 Mermaid 语法（支持 flowchart, sequence, class, state, ER, gantt 等）
          </div>
          <textarea
            value={tempCode}
            onChange={(e) => setTempCode(e.target.value)}
            placeholder={`graph TD\n    A[开始] --> B{判断}\n    B -->|是| C[结果1]\n    B -->|否| D[结果2]`}
            rows={8}
            className="w-full bg-zinc-800 border border-zinc-700 rounded-md px-3 py-2 text-sm text-zinc-200 placeholder:text-zinc-500 font-mono resize-y"
          />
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
