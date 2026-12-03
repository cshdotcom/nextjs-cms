'use client';

import { List } from 'lucide-react';

export function TocBlockRender({ content }: { content: Record<string, unknown> }) {
  const c = content as { title?: string; source: 'auto' | 'custom'; headings?: { text: string; level: number }[] };
  const headings = c.headings || [];

  if (headings.length === 0) return null;

  return (
    <div className="py-8">
      <div className="max-w-3xl mx-auto">
        <div className="bg-muted/30 border border-border/50 rounded-xl p-6">
          <div className="flex items-center gap-2 mb-4">
            <List className="h-5 w-5 text-emerald-500" />
            <h3 className="font-semibold">{c.title || '目录'}</h3>
          </div>
          <nav className="space-y-1">
            {headings.map((h, i) => (
              <a
                key={i}
                href={`#${h.text.toLowerCase().replace(/[^\w\u4e00-\u9fa5]+/g, '-').replace(/^-+|-+$/g, '')}`}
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
