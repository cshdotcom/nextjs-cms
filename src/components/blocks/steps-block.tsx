'use client';

import { CheckCircle } from 'lucide-react';

export function StepsBlockRender({ content }: { content: Record<string, unknown> }) {
  const c = content as { title?: string; items: { title: string; content: string }[]; style: 'numbered' | 'timeline' | 'card' };

  if (!c.items || c.items.length === 0) return null;

  return (
    <div className="py-8">
      {c.title && <h2 className="text-2xl font-bold mb-8 text-center">{c.title}</h2>}
      {c.style === 'card' ? (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4 max-w-5xl mx-auto">
          {c.items.map((item, i) => (
            <div key={i} className="relative border border-border rounded-xl p-5 bg-card hover:shadow-md transition-shadow">
              <div className="w-8 h-8 rounded-full bg-emerald-500/10 text-emerald-600 dark:text-emerald-400 flex items-center justify-center text-sm font-bold mb-3">
                {i + 1}
              </div>
              <h4 className="font-semibold text-sm mb-1.5">{item.title}</h4>
              <p className="text-xs text-muted-foreground leading-relaxed">{item.content}</p>
            </div>
          ))}
        </div>
      ) : c.style === 'timeline' ? (
        <div className="max-w-3xl mx-auto relative">
          <div className="absolute left-4 top-0 bottom-0 w-0.5 bg-emerald-500/20" />
          <div className="space-y-8">
            {c.items.map((item, i) => (
              <div key={i} className="relative pl-12">
                <div className="absolute left-0 w-8 h-8 rounded-full bg-emerald-500/10 border-2 border-emerald-500/30 flex items-center justify-center text-xs font-bold text-emerald-600 dark:text-emerald-400">
                  {i + 1}
                </div>
                <h4 className="font-semibold mb-1">{item.title}</h4>
                <p className="text-sm text-muted-foreground leading-relaxed">{item.content}</p>
              </div>
            ))}
          </div>
        </div>
      ) : (
        <div className="max-w-3xl mx-auto space-y-0">
          {c.items.map((item, i) => (
            <div key={i} className="flex gap-4">
              <div className="flex flex-col items-center">
                <div className="w-10 h-10 rounded-full bg-emerald-500 text-white flex items-center justify-center text-sm font-bold shrink-0">
                  {i + 1}
                </div>
                {i < c.items.length - 1 && <div className="w-0.5 flex-1 bg-emerald-500/20 my-1" />}
              </div>
              <div className={`pb-8 ${i === c.items.length - 1 ? 'pb-0' : ''}`}>
                <h4 className="font-semibold mb-1">{item.title}</h4>
                <p className="text-sm text-muted-foreground leading-relaxed">{item.content}</p>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
