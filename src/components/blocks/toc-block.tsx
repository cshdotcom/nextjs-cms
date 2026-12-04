'use client';

import { useEffect, useState } from 'react';
import { List } from 'lucide-react';

interface TocHeading {
  id: string;
  text: string;
  level: number;
}

function slugify(text: string): string {
  return text
    .toLowerCase()
    .replace(/[^\w\u4e00-\u9fa5]+/g, '-')
    .replace(/^-+|-+$/g, '');
}

/**
 * Extract h2/h3/h4 headings from the page's main content area at runtime.
 * Assigns an id to headings that lack one so anchor links always work.
 */
function extractHeadings(): TocHeading[] {
  const root = document.querySelector('#main-content') || document.querySelector('main') || document.body;
  const usedIds = new Set<string>();
  const headings: TocHeading[] = [];

  root.querySelectorAll('h2, h3, h4').forEach((el) => {
    // Skip headings rendered inside the TOC card itself
    if (el.closest('[data-toc-block]')) return;

    const text = (el.textContent || '').trim();
    if (!text) return;

    let id = el.id || slugify(text) || `heading-${headings.length}`;
    let n = 2;
    while (usedIds.has(id)) id = `${slugify(text) || 'heading'}-${n++}`;
    usedIds.add(id);
    if (!el.id) el.id = id;

    headings.push({ id, text, level: Number(el.tagName[1]) });
  });

  return headings;
}

export function TocBlockRender({ content }: { content: Record<string, unknown> }) {
  const c = content as {
    title?: string;
    source: 'auto' | 'custom';
    headings?: { text: string; level: number; id?: string };
  };
  const [autoHeadings, setAutoHeadings] = useState<TocHeading[]>([]);

  const isAuto = c.source === 'auto';

  useEffect(() => {
    if (!isAuto) return;
    // Wait a tick so sibling blocks (markdown etc.) finish rendering
    const timer = setTimeout(() => setAutoHeadings(extractHeadings()), 100);
    return () => clearTimeout(timer);
  }, [isAuto]);

  const headings: TocHeading[] = isAuto
    ? autoHeadings
    : ((c.headings ?? []) as { text: string; level: number; id?: string }[]).map((h, i) => ({
        id: h.id || slugify(h.text) || `heading-${i}`,
        text: h.text,
        level: h.level,
      }));

  if (headings.length === 0) {
    // In auto mode render nothing until headings are discovered
    return null;
  }

  return (
    <div className="py-8" data-toc-block>
      <div className="max-w-3xl mx-auto">
        <div className="bg-muted/30 border border-border/50 rounded-xl p-6">
          <div className="flex items-center gap-2 mb-4">
            <List className="h-5 w-5 text-emerald-500" />
            <h3 className="font-semibold">{c.title || '目录'}</h3>
          </div>
          <nav className="space-y-1" aria-label="目录">
            {headings.map((h, i) => (
              <a
                key={h.id || i}
                href={`#${h.id}`}
                className={`block text-sm text-muted-foreground hover:text-emerald-600 dark:hover:text-emerald-400 transition-colors ${
                  h.level === 2 ? 'font-medium' : h.level === 3 ? 'pl-4' : 'pl-8'
                }`}
              >
                {h.text}
              </a>
            ))}
          </nav>
        </div>
      </div>
    </div>
  );
}
