'use client';

import type { ColumnsContent } from '@/types';
import { MarkdownRenderer } from '@/components/markdown/markdown-renderer';

const gapClass: Record<string, string> = {
  sm: 'gap-4',
  md: 'gap-6',
  lg: 'gap-10',
};

export function ColumnsBlockRender({ content }: { content: ColumnsContent }) {
  const columns = Array.isArray(content.columns) ? content.columns : [];
  if (columns.length === 0) return null;

  const colsClass =
    columns.length === 2
      ? 'md:grid-cols-2'
      : columns.length >= 3
        ? 'md:grid-cols-3'
        : 'md:grid-cols-1';

  return (
    <div className="py-6">
      <div className={`grid grid-cols-1 ${colsClass} ${gapClass[content.gap || 'md']}`}>
        {columns.map((col, i) => (
          <div key={col.id || i} className="min-w-0">
            <MarkdownRenderer content={col.content || ''} className="columns-block prose-sm" />
          </div>
        ))}
      </div>
    </div>
  );
}
