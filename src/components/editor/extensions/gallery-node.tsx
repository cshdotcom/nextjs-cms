'use client';

import { Node, mergeAttributes } from '@tiptap/core';
import { ReactNodeViewRenderer, NodeViewWrapper } from '@tiptap/react';
import { useState } from 'react';
import { ImagePlus, Grid3X3, LayoutGrid, GalleryHorizontalEnd, Trash2, GripVertical } from 'lucide-react';

// ─── 图片画廊项类型 ────────────────────────────────────────
export interface GalleryItem {
  url: string;
  alt: string;
  caption: string;
}

// ─── 画廊布局类型 ──────────────────────────────────────────
export type GalleryLayout = 'grid' | 'masonry' | 'carousel';

// ─── GalleryNode Tiptap 扩展 ────────────────────────────────
export const GalleryNode = Node.create({
  name: 'gallery',
  group: 'block',
  content: '',
  draggable: true,
  selectable: true,
  inline: false,

  addAttributes() {
    return {
      items: {
        default: [],
        parseHTML: (element) => {
          try {
            const data = element.getAttribute('data-items');
            return data ? JSON.parse(data) : [];
          } catch {
            return [];
          }
        },
        renderHTML: (attributes) => {
          return { 'data-items': JSON.stringify(attributes.items ?? []) };
        },
      },
      layout: {
        default: 'grid',
        parseHTML: (element) => element.getAttribute('data-layout') || 'grid',
        renderHTML: (attributes) => ({ 'data-layout': attributes.layout ?? 'grid' }),
      },
      columns: {
        default: 3,
        parseHTML: (element) => parseInt(element.getAttribute('data-columns') || '3', 10),
        renderHTML: (attributes) => ({ 'data-columns': String(attributes.columns ?? 3) }),
      },
    };
  },

  parseHTML() {
    return [{ tag: 'div[data-type="gallery"]' }];
  },

  renderHTML({ HTMLAttributes }) {
    return [
      'div',
      mergeAttributes(HTMLAttributes, { 'data-type': 'gallery' }),
    ];
  },

  addNodeView() {
    return ReactNodeViewRenderer(GalleryNodeView);
  },

  addCommands() {
    return {
      insertGallery:
        (attrs: { items?: GalleryItem[]; layout?: GalleryLayout; columns?: number }) =>
        ({ commands }) => {
          return commands.insertContent({
            type: this.name,
            attrs: {
              items: attrs.items ?? [],
              layout: attrs.layout ?? 'grid',
              columns: attrs.columns ?? 3,
            },
          });
        },
    } as any;
  },
});

// ─── 画廊 React 视图 ───────────────────────────────────────
function GalleryNodeView({ node, updateAttributes, deleteNode }: any) {
  const items: GalleryItem[] = node.attrs.items ?? [];
  const layout: GalleryLayout = node.attrs.layout ?? 'grid';
  const columns: number = node.attrs.columns ?? 3;
  const [editing, setEditing] = useState(false);
  const [newUrl, setNewUrl] = useState('');

  /** 添加图片 */
  const addItem = () => {
    if (!newUrl.trim()) return;
    const updated = [...items, { url: newUrl.trim(), alt: '', caption: '' }];
    updateAttributes({ items: updated });
    setNewUrl('');
  };

  /** 删除图片 */
  const removeItem = (index: number) => {
    const updated = items.filter((_: any, i: number) => i !== index);
    updateAttributes({ items: updated });
  };

  /** 更新单张图片属性 */
  const updateItem = (index: number, field: keyof GalleryItem, value: string) => {
    const updated = items.map((item: GalleryItem, i: number) =>
      i === index ? { ...item, [field]: value } : item
    );
    updateAttributes({ items: updated });
  };

  /** 切换布局 */
  const setLayout = (l: GalleryLayout) => updateAttributes({ layout: l });

  /** 设置列数 */
  const setColumns = (c: number) => updateAttributes({ columns: c });

  // 网格样式映射
  const gridColsClass: Record<number, string> = {
    2: 'grid-cols-2',
    3: 'grid-cols-3',
    4: 'grid-cols-4',
  };

  return (
    <NodeViewWrapper className="gallery-node my-4">
      {/* 工具栏 */}
      <div className="flex items-center gap-2 mb-2 px-1">
        <div className="flex items-center gap-1 bg-zinc-800 rounded-md p-0.5">
          <button
            onClick={() => setLayout('grid')}
            className={`p-1.5 rounded transition-colors ${
              layout === 'grid' ? 'bg-emerald-500/20 text-emerald-400' : 'text-zinc-400 hover:text-zinc-300'
            }`}
            title="网格布局"
          >
            <Grid3X3 className="h-4 w-4" />
          </button>
          <button
            onClick={() => setLayout('masonry')}
            className={`p-1.5 rounded transition-colors ${
              layout === 'masonry' ? 'bg-emerald-500/20 text-emerald-400' : 'text-zinc-400 hover:text-zinc-300'
            }`}
            title="瀑布流布局"
          >
            <LayoutGrid className="h-4 w-4" />
          </button>
          <button
            onClick={() => setLayout('carousel')}
            className={`p-1.5 rounded transition-colors ${
              layout === 'carousel' ? 'bg-emerald-500/20 text-emerald-400' : 'text-zinc-400 hover:text-zinc-300'
            }`}
            title="轮播布局"
          >
            <GalleryHorizontalEnd className="h-4 w-4" />
          </button>
        </div>

        {layout !== 'carousel' && (
          <div className="flex items-center gap-1 bg-zinc-800 rounded-md p-0.5">
            {[2, 3, 4].map((c) => (
              <button
                key={c}
                onClick={() => setColumns(c)}
                className={`px-2 py-1 text-xs rounded transition-colors ${
                  columns === c ? 'bg-emerald-500/20 text-emerald-400' : 'text-zinc-400 hover:text-zinc-300'
                }`}
              >
                {c}列
              </button>
            ))}
          </div>
        )}

        <button
          onClick={() => setEditing(!editing)}
          className="ml-auto text-xs text-zinc-400 hover:text-emerald-400 transition-colors"
        >
          {editing ? '完成编辑' : '编辑图片'}
        </button>

        <button
          onClick={deleteNode}
          className="p-1 text-zinc-500 hover:text-red-400 transition-colors"
          title="删除画廊"
        >
          <Trash2 className="h-4 w-4" />
        </button>
      </div>

      {/* 画廊内容 */}
      <div
        className={`rounded-lg border border-zinc-800 bg-zinc-900/50 overflow-hidden ${
          layout === 'masonry'
            ? `columns-${columns} gap-3`
            : layout === 'grid'
            ? `grid ${gridColsClass[columns] || 'grid-cols-3'} gap-3`
            : 'flex gap-3 overflow-x-auto pb-2'
        }`}
      >
        {items.map((item: GalleryItem, index: number) => (
          <div
            key={index}
            className={`group relative bg-zinc-800/50 rounded-lg overflow-hidden ${
              layout === 'carousel' ? 'min-w-[280px] flex-shrink-0' : ''
            } ${layout === 'masonry' ? 'break-inside-avoid mb-3' : ''}`}
          >
            <img
              src={item.url}
              alt={item.alt || item.caption || '画廊图片'}
              className="w-full h-auto object-cover"
              loading="lazy"
            />
            {item.caption && (
              <div className="px-3 py-2 text-xs text-zinc-300 bg-zinc-900/80">
                {item.caption}
              </div>
            )}
            {editing && (
              <div className="absolute inset-0 bg-zinc-900/70 flex flex-col gap-2 p-3">
                <input
                  type="text"
                  value={item.alt}
                  onChange={(e) => updateItem(index, 'alt', e.target.value)}
                  placeholder="替代文本"
                  className="w-full bg-zinc-800 border border-zinc-700 rounded px-2 py-1 text-xs text-zinc-200"
                />
                <input
                  type="text"
                  value={item.caption}
                  onChange={(e) => updateItem(index, 'caption', e.target.value)}
                  placeholder="图片说明"
                  className="w-full bg-zinc-800 border border-zinc-700 rounded px-2 py-1 text-xs text-zinc-200"
                />
                <button
                  onClick={() => removeItem(index)}
                  className="flex items-center gap-1 text-xs text-red-400 hover:text-red-300"
                >
                  <Trash2 className="h-3 w-3" /> 删除图片
                </button>
              </div>
            )}
          </div>
        ))}

        {/* 空状态 / 添加图片提示 */}
        {items.length === 0 && (
          <div className="col-span-full flex flex-col items-center justify-center py-12 text-zinc-500">
            <ImagePlus className="h-10 w-10 mb-2" />
            <p className="text-sm">点击下方添加图片</p>
          </div>
        )}
      </div>

      {/* 添加图片输入框 */}
      {editing && (
        <div className="flex items-center gap-2 mt-2">
          <input
            type="url"
            value={newUrl}
            onChange={(e) => setNewUrl(e.target.value)}
            placeholder="输入图片 URL 后按回车添加..."
            className="flex-1 bg-zinc-800 border border-zinc-700 rounded-md px-3 py-1.5 text-sm text-zinc-200 placeholder:text-zinc-500"
            onKeyDown={(e) => {
              if (e.key === 'Enter') addItem();
            }}
          />
          <button
            onClick={addItem}
            className="px-3 py-1.5 bg-emerald-500/20 text-emerald-400 rounded-md text-sm hover:bg-emerald-500/30 transition-colors"
          >
            添加
          </button>
        </div>
      )}
    </NodeViewWrapper>
  );
}
