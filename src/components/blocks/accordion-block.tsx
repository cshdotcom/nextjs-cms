'use client';

import { useState } from 'react';
import { ChevronDown } from 'lucide-react';

export function AccordionBlockRender({ content }: { content: Record<string, unknown> }) {
  const c = content as { title?: string; items: { title: string; content: string; open?: boolean }[]; allowMultiple?: boolean };
  const [openItems, setOpenItems] = useState<Set<number>>(() => {
    const initial = new Set<number>();
    c.items?.forEach((item, i) => { if (item.open) initial.add(i); });
    return initial;
  });

  const toggle = (idx: number) => {
    setOpenItems(prev => {
      const next = new Set(c.allowMultiple ? prev : []);
      if (prev.has(idx)) {
        if (c.allowMultiple) next.delete(idx);
      } else {
        next.add(idx);
      }
      return next;
    });
  };

  if (!c.items || c.items.length === 0) return null;

  return (
    <div className="py-8">
      {c.title && <h2 className="text-2xl font-bold mb-6 text-center">{c.title}</h2>}
      <div className="space-y-2 max-w-3xl mx-auto">
        {c.items.map((item, i) => (
          <div key={i} className="border border-border rounded-lg overflow-hidden">
            <button
              onClick={() => toggle(i)}
              className="w-full flex items-center justify-between p-4 text-left hover:bg-muted/50 transition-colors"
            >
              <span className="font-medium">{item.title}</span>
              <ChevronDown className={`h-4 w-4 text-muted-foreground transition-transform ${openItems.has(i) ? 'rotate-180' : ''}`} />
            </button>
            {openItems.has(i) && (
              <div className="px-4 pb-4 text-sm text-muted-foreground leading-relaxed border-t border-border/50 pt-3">
                {item.content}
              </div>
            )}
          </div>
        ))}
      </div>
    </div>
  );
}
