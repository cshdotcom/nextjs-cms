'use client';

export function ProgressBlockRender({ content }: { content: Record<string, unknown> }) {
  const c = content as { title?: string; items: { label: string; value: number; max?: number; color?: string; showValue?: boolean }[]; style: 'bar' | 'circle' };

  if (!c.items || c.items.length === 0) return null;

  return (
    <div className="py-8">
      {c.title && <h2 className="text-2xl font-bold mb-6 text-center">{c.title}</h2>}
      <div className={`max-w-3xl mx-auto ${c.style === 'circle' ? 'flex flex-wrap justify-center gap-8' : 'space-y-5'}`}>
        {c.items.map((item, i) => {
          const max = item.max || 100;
          const pct = Math.min((item.value / max) * 100, 100);
          const color = item.color || '#10b981';

          if (c.style === 'circle') {
            const radius = 40;
            const circumference = 2 * Math.PI * radius;
            const offset = circumference - (pct / 100) * circumference;
            return (
              <div key={i} className="flex flex-col items-center gap-2">
                <svg width="100" height="100" className="transform -rotate-90">
                  <circle cx="50" cy="50" r={radius} fill="none" stroke="currentColor" strokeWidth="6" className="text-muted/30" />
                  <circle cx="50" cy="50" r={radius} fill="none" stroke={color} strokeWidth="6" strokeDasharray={circumference} strokeDashoffset={offset} strokeLinecap="round" />
                </svg>
                {item.showValue !== false && <span className="text-lg font-bold" style={{ color }}>{item.value}{max === 100 ? '%' : `/${max}`}</span>}
                <span className="text-sm text-muted-foreground">{item.label}</span>
              </div>
            );
          }

          return (
            <div key={i}>
              <div className="flex justify-between mb-1.5">
                <span className="text-sm font-medium">{item.label}</span>
                {item.showValue !== false && <span className="text-sm text-muted-foreground">{item.value}{max === 100 ? '%' : `/${max}`}</span>}
              </div>
              <div className="h-3 bg-muted rounded-full overflow-hidden">
                <div className="h-full rounded-full transition-all duration-700" style={{ width: `${pct}%`, backgroundColor: color }} />
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
}
