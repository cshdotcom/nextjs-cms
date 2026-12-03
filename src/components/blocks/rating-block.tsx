'use client';

import { Star } from 'lucide-react';

export function RatingBlockRender({ content }: { content: Record<string, unknown> }) {
  const c = content as { title?: string; items: { label: string; value: number; max?: number }[]; style: 'star' | 'number' };

  if (!c.items || c.items.length === 0) return null;

  return (
    <div className="py-8">
      {c.title && <h2 className="text-2xl font-bold mb-6 text-center">{c.title}</h2>}
      <div className="max-w-2xl mx-auto space-y-4">
        {c.items.map((item, i) => {
          const max = item.max || 5;
          if (c.style === 'number') {
            return (
              <div key={i} className="flex items-center justify-between">
                <span className="text-sm font-medium">{item.label}</span>
                <div className="flex items-center gap-2">
                  <div className="w-32 h-2 bg-muted rounded-full overflow-hidden">
                    <div className="h-full bg-emerald-500 rounded-full" style={{ width: `${(item.value / max) * 100}%` }} />
                  </div>
                  <span className="text-sm font-bold text-emerald-600 dark:text-emerald-400 tabular-nums">{item.value}/{max}</span>
                </div>
              </div>
            );
          }
          return (
            <div key={i} className="flex items-center justify-between">
              <span className="text-sm font-medium">{item.label}</span>
              <div className="flex items-center gap-1">
                {Array.from({ length: max }, (_, s) => (
                  <Star
                    key={s}
                    className={`h-4 w-4 ${
                      s < Math.floor(item.value)
                        ? 'text-amber-400 fill-amber-400'
                        : s < item.value
                        ? 'text-amber-400 fill-amber-400/50'
                        : 'text-muted/40'
                    }`}
                  />
                ))}
                <span className="text-xs text-muted-foreground ml-1 tabular-nums">{item.value}</span>
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
}
