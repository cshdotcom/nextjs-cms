'use client';

import { useState, useCallback, useMemo } from 'react';
import { useAppStore } from '@/lib/store';
import type {
  TableContent, TableCell, VideoContent, QuoteContent, ColumnsContent,
  ButtonContent, HeadingContent, ListContent, CodeContent, MathContent,
  CardContent, ChartsContent,
} from '@/types';
import { Input } from '@/components/ui/input';
import { Textarea } from '@/components/ui/textarea';
import { Label } from '@/components/ui/label';
import { Button } from '@/components/ui/button';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Trash2, Plus, Merge, Split, Rows3, Columns3 } from 'lucide-react';

// ── helpers ────────────────────────────────────────────────────────────────

let cellSeq = 0;
function newCell(text = ''): TableCell {
  cellSeq += 1;
  return { id: `cell-${Date.now().toString(36)}-${cellSeq}`, text, colSpan: 1, rowSpan: 1 };
}

/**
 * Expand the row model into a dense grid of cell references.
 * Covered positions (under a rowSpan/colSpan) reference the anchor cell,
 * so spans can always be derived from the grid itself.
 */
function toGrid(rows: TableCell[][]): TableCell[][] {
  const grid: TableCell[][] = [];
  const occupied: Set<string> = new Set();
  const width = rows.reduce((max, row) => Math.max(max, row.reduce((s, c) => s + (c.colSpan || 1), 0)), 0);

  rows.forEach((row, r) => {
    let col = 0;
    for (const cell of row) {
      while (occupied.has(`${r}:${col}`)) col++;
      const cs = cell.colSpan || 1;
      const rs = cell.rowSpan || 1;
      for (let dr = 0; dr < rs; dr++) {
        for (let dc = 0; dc < cs; dc++) {
          occupied.add(`${r + dr}:${col + dc}`);
          if (!grid[r + dr]) grid[r + dr] = [];
          grid[r + dr][col + dc] = cell;
        }
      }
      col += cs;
    }
  });

  // Fill holes with fresh empty cells so the grid is dense
  const height = rows.length;
  for (let r = 0; r < height; r++) {
    if (!grid[r]) grid[r] = [];
    for (let c = 0; c < width; c++) {
      if (!grid[r][c]) grid[r][c] = newCell();
    }
  }
  return grid;
}

/** Serialize a dense cell grid back into rows, deriving col/row spans. */
function fromGrid(grid: TableCell[][]): TableCell[][] {
  const rows: TableCell[][] = [];
  grid.forEach((gridRow, r) => {
    const row: TableCell[] = [];
    gridRow.forEach((cell, c) => {
      const isAnchor =
        (r === 0 || grid[r - 1][c] !== cell) &&
        (c === 0 || gridRow[c - 1] !== cell);
      if (!isAnchor) return;
      let colSpan = 1;
      while (c + colSpan < gridRow.length && gridRow[c + colSpan] === cell) colSpan++;
      let rowSpan = 1;
      while (r + rowSpan < grid.length && grid[r + rowSpan][c] === cell) rowSpan++;
      row.push({ ...cell, colSpan, rowSpan });
    });
    rows.push(row);
  });
  return rows;
}

/** Full rectangular extent of the cell anchored at (r, c) in the grid. */
function cellExtent(grid: TableCell[][], r: number, c: number) {
  const cell = grid[r][c];
  let c2 = c;
  while (c2 + 1 < grid[r].length && grid[r][c2 + 1] === cell) c2++;
  let r2 = r;
  while (r2 + 1 < grid.length && grid[r2 + 1][c] === cell) r2++;
  return { r1: r, c1: c, r2, c2 };
}

// ── Table editor (with merge / split) ───────────────────────────────────────

export function TableEditor({ blockId, content }: { blockId: string; content: TableContent }) {
  const updateBlock = useAppStore((s) => s.updateBlock);
  const [selected, setSelected] = useState<Set<string>>(new Set());

  const rows = Array.isArray(content.rows) && content.rows.length > 0
    ? content.rows
    : [[newCell('列 1'), newCell('列 2')], [newCell(''), newCell('')]];

  const grid = useMemo(() => toGrid(rows), [rows]);
  const commit = useCallback((nextGrid: TableCell[][]) => {
    updateBlock(blockId, JSON.stringify({ ...content, rows: fromGrid(nextGrid) } as TableContent));
    setSelected(new Set());
  }, [blockId, content, updateBlock]);

  const update = (patch: Partial<TableContent>) => {
    updateBlock(blockId, JSON.stringify({ ...content, ...patch } as TableContent));
  };

  const setCellText = (cellId: string, text: string) => {
    updateBlock(blockId, JSON.stringify({
      ...content,
      rows: rows.map((row) => row.map((cell) => (cell.id === cellId ? { ...cell, text } : cell))),
    } as TableContent));
  };

  const addRow = () => {
    const next = grid.map((row) => [...row]);
    next.push(next[0].map(() => newCell()));
    commit(next);
  };

  const addCol = () => {
    commit(grid.map((row) => [...row, newCell()]));
  };

  const removeRow = () => {
    if (grid.length <= 1) return;
    let target = grid.length - 1;
    outer: for (let r = 0; r < grid.length; r++) {
      for (const cell of grid[r]) {
        if (selected.has(cell.id)) { target = r; break outer; }
      }
    }
    commit(grid.filter((_, r) => r !== target));
  };

  const removeCol = () => {
    if (grid[0].length <= 1) return;
    let target = grid[0].length - 1;
    outer: for (let c = 0; c < grid[0].length; c++) {
      for (const cell of grid.map((row) => row[c])) {
        if (selected.has(cell.id)) { target = c; break outer; }
      }
    }
    commit(grid.map((row) => row.filter((_, c) => c !== target)));
  };

  // Selection extent + mergeability
  const selInfo = useMemo(() => {
    if (selected.size < 2) return null;
    let r1 = Infinity, c1 = Infinity, r2 = -1, c2 = -1;
    grid.forEach((row, r) => row.forEach((cell, c) => {
      if (selected.has(cell.id)) {
        r1 = Math.min(r1, r); c1 = Math.min(c1, c);
        r2 = Math.max(r2, r); c2 = Math.max(c2, c);
      }
    }));
    if (r2 < 0) return null;
    // Every position inside the bounding box must be selected, and no
    // selected cell may extend outside of it (merge must be rectangular).
    for (let r = r1; r <= r2; r++) {
      for (let c = c1; c <= c2; c++) {
        if (!selected.has(grid[r][c].id)) return null;
        const ext = cellExtent(grid, r, c);
        if (ext.r1 < r1 || ext.c1 < c1 || ext.r2 > r2 || ext.c2 > c2) return null;
      }
    }
    return { r1, c1, r2, c2 };
  }, [selected, grid]);

  const mergeCells = () => {
    if (!selInfo) return;
    const next = grid.map((row) => [...row]);
    const primary = { ...next[selInfo.r1][selInfo.c1] };
    const texts = new Set<string>();
    for (let r = selInfo.r1; r <= selInfo.r2; r++) {
      for (let c = selInfo.c1; c <= selInfo.c2; c++) {
        const cell = next[r][c];
        if (cell.text) texts.add(cell.text);
        next[r][c] = primary;
      }
    }
    primary.text = [...texts].join(' ');
    commit(next);
  };

  const splitCell = () => {
    if (selected.size !== 1) return;
    let target: { r: number; c: number } | null = null;
    outer: for (let r = 0; r < grid.length; r++) {
      for (let c = 0; c < grid[r].length; c++) {
        if (selected.has(grid[r][c].id)) {
          const ext = cellExtent(grid, r, c);
          if (ext.r1 === r && ext.c1 === c) {
            target = { r, c };
            break outer;
          }
        }
      }
    }
    if (!target) return;
    const ext = cellExtent(grid, target.r, target.c);
    if (ext.r1 === ext.r2 && ext.c1 === ext.c2) return;
    const next = grid.map((row) => [...row]);
    for (let r = ext.r1; r <= ext.r2; r++) {
      for (let c = ext.c1; c <= ext.c2; c++) {
        if (r !== ext.r1 || c !== ext.c1) next[r][c] = newCell();
      }
    }
    commit(next);
  };

  const toggleSelect = (cellId: string) => {
    setSelected((prev) => {
      const next = new Set(prev);
      if (next.has(cellId)) next.delete(cellId);
      else next.add(cellId);
      return next;
    });
  };

  return (
    <div className="space-y-4">
      <div>
        <Label>表格内容（点击单元格边框区域选中，可多选后合并）</Label>
        <div className="mt-2 overflow-x-auto rounded-lg border border-border/60">
          <table className="w-full text-xs border-collapse">
            <tbody>
              {rows.map((row, ri) => (
                <tr key={ri}>
                  {row.map((cell) => (
                    <td
                      key={cell.id}
                      colSpan={cell.colSpan > 1 ? cell.colSpan : undefined}
                      rowSpan={cell.rowSpan > 1 ? cell.rowSpan : undefined}
                      onClick={() => toggleSelect(cell.id)}
                      className={`border border-border/60 p-0.5 cursor-pointer transition-colors ${
                        selected.has(cell.id) ? 'bg-emerald-500/20 ring-1 ring-emerald-500' : 'hover:bg-muted/60'
                      }`}
                    >
                      <Input
                        value={cell.text}
                        onChange={(e) => setCellText(cell.id, e.target.value)}
                        onClick={(e) => e.stopPropagation()}
                        className="h-6 text-xs border-0 bg-transparent focus-visible:ring-1"
                      />
                    </td>
                  ))}
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>

      <div className="grid grid-cols-2 gap-2">
        <Button variant="outline" size="sm" onClick={addRow} className="gap-1 text-xs"><Plus className="h-3 w-3" />添加行</Button>
        <Button variant="outline" size="sm" onClick={addCol} className="gap-1 text-xs"><Plus className="h-3 w-3" />添加列</Button>
        <Button variant="outline" size="sm" onClick={removeRow} disabled={grid.length <= 1} className="gap-1 text-xs"><Rows3 className="h-3 w-3" />删除行</Button>
        <Button variant="outline" size="sm" onClick={removeCol} disabled={grid[0].length <= 1} className="gap-1 text-xs"><Columns3 className="h-3 w-3" />删除列</Button>
        <Button
          variant="outline"
          size="sm"
          onClick={mergeCells}
          disabled={!selInfo}
          title={selected.size < 2 ? '先选择两个以上相邻单元格' : '所选区域必须构成完整矩形'}
          className="gap-1 text-xs"
        >
          <Merge className="h-3 w-3" />合并单元格
        </Button>
        <Button
          variant="outline"
          size="sm"
          onClick={splitCell}
          disabled={selected.size !== 1}
          title={selected.size !== 1 ? '请选择单个已合并的单元格' : undefined}
          className="gap-1 text-xs"
        >
          <Split className="h-3 w-3" />拆分单元格
        </Button>
      </div>

      <div><Label>表格标题</Label><Input value={content.caption || ''} onChange={(e) => update({ caption: e.target.value })} placeholder="可选" /></div>
      <div className="flex flex-wrap gap-4">
        <label className="flex items-center gap-1.5 text-xs"><input type="checkbox" checked={content.striped !== false} onChange={(e) => update({ striped: e.target.checked })} />斑马纹</label>
        <label className="flex items-center gap-1.5 text-xs"><input type="checkbox" checked={content.bordered !== false} onChange={(e) => update({ bordered: e.target.checked })} />边框</label>
        <label className="flex items-center gap-1.5 text-xs"><input type="checkbox" checked={content.firstRowHeader !== false} onChange={(e) => update({ firstRowHeader: e.target.checked })} />首行为表头</label>
      </div>
    </div>
  );
}

// ── Video editor ────────────────────────────────────────────────────────────

export function VideoEditor({ blockId, content }: { blockId: string; content: VideoContent }) {
  const updateBlock = useAppStore((s) => s.updateBlock);
  const update = (patch: Partial<VideoContent>) => updateBlock(blockId, JSON.stringify({ ...content, ...patch }));
  return (
    <div className="space-y-4">
      <div><Label>标题</Label><Input value={content.title || ''} onChange={(e) => update({ title: e.target.value })} placeholder="可选" /></div>
      <div><Label>视频类型</Label>
        <Select value={content.type || 'youtube'} onValueChange={(v) => update({ type: v as VideoContent['type'] })}>
          <SelectTrigger><SelectValue /></SelectTrigger>
          <SelectContent>
            <SelectItem value="youtube">YouTube</SelectItem>
            <SelectItem value="bilibili">哔哩哔哩</SelectItem>
            <SelectItem value="native">直接地址 (mp4/webm)</SelectItem>
          </SelectContent>
        </Select>
      </div>
      <div><Label>视频地址</Label><Input value={content.url || ''} onChange={(e) => update({ url: e.target.value })} placeholder="https://..." /></div>
      <div><Label>封面图片 URL</Label><Input value={content.cover || ''} onChange={(e) => update({ cover: e.target.value })} placeholder="可选，设置后点击播放" /></div>
      <div className="grid grid-cols-2 gap-3">
        <div><Label>高度 (px)</Label><Input type="number" value={content.height || '450'} onChange={(e) => update({ height: e.target.value })} /></div>
        <label className="flex items-center gap-1.5 text-xs self-end pb-2"><input type="checkbox" checked={!!content.autoplay} onChange={(e) => update({ autoplay: e.target.checked })} />自动播放</label>
      </div>
    </div>
  );
}

// ── Quote editor ────────────────────────────────────────────────────────────

export function QuoteEditor({ blockId, content }: { blockId: string; content: QuoteContent }) {
  const updateBlock = useAppStore((s) => s.updateBlock);
  const update = (patch: Partial<QuoteContent>) => updateBlock(blockId, JSON.stringify({ ...content, ...patch }));
  return (
    <div className="space-y-4">
      <div><Label>引用内容</Label><Textarea value={content.text || ''} onChange={(e) => update({ text: e.target.value })} rows={4} /></div>
      <div><Label>作者</Label><Input value={content.author || ''} onChange={(e) => update({ author: e.target.value })} placeholder="可选" /></div>
      <div><Label>来源</Label><Input value={content.source || ''} onChange={(e) => update({ source: e.target.value })} placeholder="可选" /></div>
      <div><Label>来源链接</Label><Input value={content.sourceUrl || ''} onChange={(e) => update({ sourceUrl: e.target.value })} placeholder="https://... 可选" /></div>
      <div><Label>对齐</Label>
        <Select value={content.align || 'left'} onValueChange={(v) => update({ align: v as QuoteContent['align'] })}>
          <SelectTrigger><SelectValue /></SelectTrigger>
          <SelectContent>
            <SelectItem value="left">左对齐</SelectItem>
            <SelectItem value="center">居中</SelectItem>
          </SelectContent>
        </Select>
      </div>
    </div>
  );
}

// ── Columns editor ──────────────────────────────────────────────────────────

export function ColumnsEditor({ blockId, content }: { blockId: string; content: ColumnsContent }) {
  const updateBlock = useAppStore((s) => s.updateBlock);
  const columns = Array.isArray(content.columns) ? content.columns : [];
  const update = (next: ColumnsContent['columns']) => updateBlock(blockId, JSON.stringify({ ...content, columns: next }));
  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between">
        <Label>栏目（每栏支持 Markdown）</Label>
        <Button
          variant="outline"
          size="sm"
          className="gap-1 text-xs"
          disabled={columns.length >= 3}
          onClick={() => update([...columns, { id: `col-${Date.now()}`, content: '' }])}
        >
          <Plus className="h-3 w-3" />添加栏目
        </Button>
      </div>
      {columns.map((col, i) => (
        <div key={col.id || i} className="space-y-1.5 rounded-lg border border-border/50 p-2">
          <div className="flex items-center justify-between">
            <span className="text-xs font-medium text-muted-foreground">栏目 {i + 1}</span>
            <Button
              variant="ghost"
              size="icon"
              className="h-6 w-6 text-red-500"
              disabled={columns.length <= 2}
              onClick={() => update(columns.filter((_, j) => j !== i))}
            >
              <Trash2 className="h-3 w-3" />
            </Button>
          </div>
          <Textarea
            value={col.content}
            onChange={(e) => update(columns.map((c, j) => (j === i ? { ...c, content: e.target.value } : c)))}
            rows={5}
            className="text-xs font-mono"
          />
        </div>
      ))}
      <div><Label>间距</Label>
        <Select value={content.gap || 'md'} onValueChange={(v) => updateBlock(blockId, JSON.stringify({ ...content, gap: v as ColumnsContent['gap'] }))}>
          <SelectTrigger><SelectValue /></SelectTrigger>
          <SelectContent>
            <SelectItem value="sm">小</SelectItem>
            <SelectItem value="md">中</SelectItem>
            <SelectItem value="lg">大</SelectItem>
          </SelectContent>
        </Select>
      </div>
      <label className="flex items-center gap-1.5 text-xs">
        <input type="checkbox" checked={content.stackedOnMobile !== false} onChange={(e) => updateBlock(blockId, JSON.stringify({ ...content, stackedOnMobile: e.target.checked }))} />
        移动端堆叠显示
      </label>
    </div>
  );
}

// ── Button editor ───────────────────────────────────────────────────────────

export function ButtonBlockEditor({ blockId, content }: { blockId: string; content: ButtonContent }) {
  const updateBlock = useAppStore((s) => s.updateBlock);
  const update = (patch: Partial<ButtonContent>) => updateBlock(blockId, JSON.stringify({ ...content, ...patch }));
  return (
    <div className="space-y-4">
      <div><Label>按钮文字</Label><Input value={content.text || ''} onChange={(e) => update({ text: e.target.value })} /></div>
      <div><Label>链接地址</Label><Input value={content.url || ''} onChange={(e) => update({ url: e.target.value })} placeholder="https://..." /></div>
      <div className="grid grid-cols-2 gap-3">
        <div><Label>样式</Label>
          <Select value={content.style || 'primary'} onValueChange={(v) => update({ style: v as ButtonContent['style'] })}>
            <SelectTrigger><SelectValue /></SelectTrigger>
            <SelectContent>
              <SelectItem value="primary">主要</SelectItem>
              <SelectItem value="secondary">次要</SelectItem>
              <SelectItem value="outline">描边</SelectItem>
              <SelectItem value="ghost">幽灵</SelectItem>
              <SelectItem value="destructive">危险</SelectItem>
            </SelectContent>
          </Select>
        </div>
        <div><Label>尺寸</Label>
          <Select value={content.size || 'md'} onValueChange={(v) => update({ size: v as ButtonContent['size'] })}>
            <SelectTrigger><SelectValue /></SelectTrigger>
            <SelectContent>
              <SelectItem value="sm">小</SelectItem>
              <SelectItem value="md">中</SelectItem>
              <SelectItem value="lg">大</SelectItem>
            </SelectContent>
          </Select>
        </div>
      </div>
      <div><Label>对齐</Label>
        <Select value={content.align || 'left'} onValueChange={(v) => update({ align: v as ButtonContent['align'] })}>
          <SelectTrigger><SelectValue /></SelectTrigger>
          <SelectContent>
            <SelectItem value="left">左</SelectItem>
            <SelectItem value="center">中</SelectItem>
            <SelectItem value="right">右</SelectItem>
          </SelectContent>
        </Select>
      </div>
      <div className="flex flex-wrap gap-4">
        <label className="flex items-center gap-1.5 text-xs"><input type="checkbox" checked={!!content.openInNewTab} onChange={(e) => update({ openInNewTab: e.target.checked })} />新标签页打开</label>
        <label className="flex items-center gap-1.5 text-xs"><input type="checkbox" checked={!!content.fullWidth} onChange={(e) => update({ fullWidth: e.target.checked })} />全宽</label>
      </div>
    </div>
  );
}

// ── Heading editor ──────────────────────────────────────────────────────────

export function HeadingEditor({ blockId, content }: { blockId: string; content: HeadingContent }) {
  const updateBlock = useAppStore((s) => s.updateBlock);
  const update = (patch: Partial<HeadingContent>) => updateBlock(blockId, JSON.stringify({ ...content, ...patch }));
  return (
    <div className="space-y-4">
      <div><Label>标题文本</Label><Input value={content.text || ''} onChange={(e) => update({ text: e.target.value })} /></div>
      <div className="grid grid-cols-2 gap-3">
        <div><Label>级别</Label>
          <Select value={String(content.level || 2)} onValueChange={(v) => update({ level: Number(v) as HeadingContent['level'] })}>
            <SelectTrigger><SelectValue /></SelectTrigger>
            <SelectContent>
              <SelectItem value="1">H1</SelectItem>
              <SelectItem value="2">H2</SelectItem>
              <SelectItem value="3">H3</SelectItem>
              <SelectItem value="4">H4</SelectItem>
            </SelectContent>
          </Select>
        </div>
        <div><Label>对齐</Label>
          <Select value={content.align || 'left'} onValueChange={(v) => update({ align: v as HeadingContent['align'] })}>
            <SelectTrigger><SelectValue /></SelectTrigger>
            <SelectContent>
              <SelectItem value="left">左</SelectItem>
              <SelectItem value="center">中</SelectItem>
              <SelectItem value="right">右</SelectItem>
            </SelectContent>
          </Select>
        </div>
      </div>
      <div><Label>锚点 ID</Label><Input value={content.id || ''} onChange={(e) => update({ id: e.target.value })} placeholder="可选，用于目录跳转" /></div>
    </div>
  );
}

// ── List editor ─────────────────────────────────────────────────────────────

export function ListEditor({ blockId, content }: { blockId: string; content: ListContent }) {
  const updateBlock = useAppStore((s) => s.updateBlock);
  const items = Array.isArray(content.items) ? content.items : [];
  const update = (patch: Partial<ListContent>) => updateBlock(blockId, JSON.stringify({ ...content, ...patch }));
  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between">
        <Label>列表项</Label>
        <label className="flex items-center gap-1.5 text-xs">
          <input type="checkbox" checked={!!content.ordered} onChange={(e) => update({ ordered: e.target.checked })} />
          有序列表
        </label>
      </div>
      <div className="space-y-2">
        {items.map((item, i) => (
          <div key={i} className="flex items-center gap-2">
            <span className="text-xs text-muted-foreground w-5 shrink-0">{content.ordered ? `${(content.start || 1) + i}.` : '•'}</span>
            <Input
              value={item}
              onChange={(e) => updateBlock(blockId, JSON.stringify({ ...content, items: items.map((it, j) => (j === i ? e.target.value : it)) }))}
              className="h-8 text-xs"
            />
            <Button variant="ghost" size="icon" className="h-7 w-7 shrink-0 text-red-500" onClick={() => updateBlock(blockId, JSON.stringify({ ...content, items: items.filter((_, j) => j !== i) }))}>
              <Trash2 className="h-3.5 w-3.5" />
            </Button>
          </div>
        ))}
      </div>
      <Button variant="outline" size="sm" className="gap-1 text-xs w-full" onClick={() => update({ items: [...items, ''] })}>
        <Plus className="h-3 w-3" />添加列表项
      </Button>
      {content.ordered && (
        <div><Label>起始序号</Label><Input type="number" value={content.start || 1} onChange={(e) => update({ start: Number(e.target.value) })} /></div>
      )}
    </div>
  );
}

// ── Code editor ─────────────────────────────────────────────────────────────

const CODE_LANGUAGES = [
  'javascript', 'typescript', 'python', 'java', 'go', 'rust', 'c', 'cpp', 'csharp',
  'php', 'ruby', 'swift', 'kotlin', 'sql', 'html', 'css', 'json', 'yaml',
  'markdown', 'bash', 'shell', 'tsx', 'jsx',
];

export function CodeBlockEditor({ blockId, content }: { blockId: string; content: CodeContent }) {
  const updateBlock = useAppStore((s) => s.updateBlock);
  const update = (patch: Partial<CodeContent>) => updateBlock(blockId, JSON.stringify({ ...content, ...patch }));
  return (
    <div className="space-y-4">
      <div><Label>标题</Label><Input value={content.title || ''} onChange={(e) => update({ title: e.target.value })} placeholder="可选" /></div>
      <div><Label>语言</Label>
        <Select value={content.language || 'javascript'} onValueChange={(v) => update({ language: v })}>
          <SelectTrigger><SelectValue /></SelectTrigger>
          <SelectContent>
            {CODE_LANGUAGES.map((lang) => (
              <SelectItem key={lang} value={lang}>{lang}</SelectItem>
            ))}
          </SelectContent>
        </Select>
      </div>
      <div><Label>代码</Label><Textarea value={content.code || ''} onChange={(e) => update({ code: e.target.value })} rows={10} className="font-mono text-xs" /></div>
      <label className="flex items-center gap-1.5 text-xs">
        <input type="checkbox" checked={content.showLineNumbers !== false} onChange={(e) => update({ showLineNumbers: e.target.checked })} />
        显示行号
      </label>
    </div>
  );
}

// ── Math editor ─────────────────────────────────────────────────────────────

export function MathEditor({ blockId, content }: { blockId: string; content: MathContent }) {
  const updateBlock = useAppStore((s) => s.updateBlock);
  const update = (patch: Partial<MathContent>) => updateBlock(blockId, JSON.stringify({ ...content, ...patch }));
  return (
    <div className="space-y-4">
      <div><Label>LaTeX 公式</Label><Textarea value={content.latex || ''} onChange={(e) => update({ latex: e.target.value })} rows={4} className="font-mono text-xs" placeholder="例如: E = mc^2" /></div>
      <div><Label>说明</Label><Input value={content.caption || ''} onChange={(e) => update({ caption: e.target.value })} placeholder="可选" /></div>
      <label className="flex items-center gap-1.5 text-xs">
        <input type="checkbox" checked={content.display !== false} onChange={(e) => update({ display: e.target.checked })} />
        块级显示（取消则为行内模式）
      </label>
    </div>
  );
}

// ── Card editor ─────────────────────────────────────────────────────────────

export function CardEditor({ blockId, content }: { blockId: string; content: CardContent }) {
  const updateBlock = useAppStore((s) => s.updateBlock);
  const update = (patch: Partial<CardContent>) => updateBlock(blockId, JSON.stringify({ ...content, ...patch }));
  return (
    <div className="space-y-4">
      <div><Label>标题</Label><Input value={content.title || ''} onChange={(e) => update({ title: e.target.value })} /></div>
      <div><Label>描述文本</Label><Textarea value={content.text || ''} onChange={(e) => update({ text: e.target.value })} rows={3} /></div>
      <div><Label>图片 URL</Label><Input value={content.image || ''} onChange={(e) => update({ image: e.target.value })} placeholder="可选" /></div>
      <div><Label>链接地址</Label><Input value={content.link || ''} onChange={(e) => update({ link: e.target.value })} placeholder="可选" /></div>
      <div><Label>链接文字</Label><Input value={content.linkText || ''} onChange={(e) => update({ linkText: e.target.value })} placeholder="了解更多" /></div>
      <div><Label>图片位置</Label>
        <Select value={content.imagePosition || 'top'} onValueChange={(v) => update({ imagePosition: v as CardContent['imagePosition'] })}>
          <SelectTrigger><SelectValue /></SelectTrigger>
          <SelectContent>
            <SelectItem value="top">顶部</SelectItem>
            <SelectItem value="bottom">底部</SelectItem>
            <SelectItem value="left">左侧</SelectItem>
            <SelectItem value="right">右侧</SelectItem>
            <SelectItem value="none">不显示</SelectItem>
          </SelectContent>
        </Select>
      </div>
    </div>
  );
}

// ── Charts editor ───────────────────────────────────────────────────────────

export function ChartsEditor({ blockId, content }: { blockId: string; content: ChartsContent }) {
  const updateBlock = useAppStore((s) => s.updateBlock);
  const data = Array.isArray(content.data) ? content.data : [];
  const update = (patch: Partial<ChartsContent>) => updateBlock(blockId, JSON.stringify({ ...content, ...patch }));
  const updateData = (next: ChartsContent['data']) => updateBlock(blockId, JSON.stringify({ ...content, data: next }));
  return (
    <div className="space-y-4">
      <div><Label>标题</Label><Input value={content.title || ''} onChange={(e) => update({ title: e.target.value })} placeholder="可选" /></div>
      <div><Label>图表类型</Label>
        <Select value={content.chartType || 'bar'} onValueChange={(v) => update({ chartType: v as ChartsContent['chartType'] })}>
          <SelectTrigger><SelectValue /></SelectTrigger>
          <SelectContent>
            <SelectItem value="bar">柱状图</SelectItem>
            <SelectItem value="line">折线图</SelectItem>
            <SelectItem value="pie">饼图</SelectItem>
          </SelectContent>
        </Select>
      </div>
      <div className="space-y-2">
        <div className="flex items-center justify-between">
          <Label>数据项</Label>
          <Button variant="outline" size="sm" className="gap-1 text-xs" onClick={() => updateData([...data, { label: '', value: 0 }])}>
            <Plus className="h-3 w-3" />添加数据
          </Button>
        </div>
        {data.map((d, i) => (
          <div key={i} className="flex items-center gap-2">
            <Input
              value={d.label}
              onChange={(e) => updateData(data.map((it, j) => (j === i ? { ...it, label: e.target.value } : it)))}
              placeholder="标签"
              className="h-8 text-xs flex-1"
            />
            <Input
              type="number"
              value={d.value}
              onChange={(e) => updateData(data.map((it, j) => (j === i ? { ...it, value: Number(e.target.value) } : it)))}
              placeholder="数值"
              className="h-8 text-xs w-20"
            />
            <Button variant="ghost" size="icon" className="h-7 w-7 shrink-0 text-red-500" onClick={() => updateData(data.filter((_, j) => j !== i))}>
              <Trash2 className="h-3.5 w-3.5" />
            </Button>
          </div>
        ))}
      </div>
      <div className="flex flex-wrap gap-4">
        <label className="flex items-center gap-1.5 text-xs"><input type="checkbox" checked={content.showLegend !== false} onChange={(e) => update({ showLegend: e.target.checked })} />显示图例</label>
        <label className="flex items-center gap-1.5 text-xs"><input type="checkbox" checked={content.showValues !== false} onChange={(e) => update({ showValues: e.target.checked })} />显示数值</label>
      </div>
    </div>
  );
}
