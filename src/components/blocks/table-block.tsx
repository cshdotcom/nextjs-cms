'use client';

import type { TableContent, TableCell } from '@/types';

/**
 * Table block renderer.
 *
 * The grid model stores rows of cells where each cell tracks its own
 * colSpan/rowSpan. Cells that are covered by a merged neighbor are removed
 * from the model (the editor's merge/split logic maintains this invariant),
 * so rendering is a straightforward map with colSpan/rowSpan attributes.
 */
export function TableBlockRender({ content }: { content: TableContent }) {
  const rows = Array.isArray(content.rows) ? content.rows : [];
  if (rows.length === 0) return null;

  return (
    <div className="py-6 my-2">
      <div className="overflow-x-auto rounded-xl border border-border/60">
        <table className={`w-full text-sm ${content.bordered === false ? 'border-0' : ''}`}>
          {content.caption && (
            <caption className="caption-top pb-2 text-sm font-medium text-muted-foreground px-3">
              {content.caption}
            </caption>
          )}
          <tbody>
            {rows.map((row, ri) => (
              <tr
                key={ri}
                className={`${content.striped !== false && ri % 2 === 1 ? 'bg-muted/40' : ''} ${
                  ri > 0 && content.bordered !== false ? 'border-t border-border/60' : ''
                }`}
              >
                {row.map((cell: TableCell) => {
                  const isHeader = cell.header || (content.firstRowHeader && ri === 0);
                  const Tag = isHeader ? 'th' : 'td';
                  return (
                    <Tag
                      key={cell.id || `${ri}-${cell.text}`}
                      colSpan={cell.colSpan > 1 ? cell.colSpan : undefined}
                      rowSpan={cell.rowSpan > 1 ? cell.rowSpan : undefined}
                      className={`px-4 py-2.5 text-left align-top ${
                        isHeader ? 'font-semibold bg-muted/60' : ''
                      } ${content.bordered !== false ? 'border-r border-border/40 last:border-r-0' : ''}`}
                      style={{ minWidth: 80 * (cell.colSpan || 1) }}
                    >
                      {cell.text}
                    </Tag>
                  );
                })}
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}
