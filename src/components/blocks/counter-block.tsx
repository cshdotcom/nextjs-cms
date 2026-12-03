'use client';

import type { CounterContent } from '@/types';

export function CounterBlockRender({ content }: { content: Record<string, unknown> }) {
  const data = content as unknown as CounterContent;

  const bgClass = data.backgroundStyle === 'dark'
    ? 'bg-zinc-900 text-white'
    : data.backgroundStyle === 'gradient'
    ? 'bg-gradient-to-r from-emerald-500 to-teal-500 text-white'
    : 'bg-white dark:bg-zinc-900';

  return (
    <section className={`py-16 px-4 ${bgClass}`}>
      <div className="max-w-6xl mx-auto">
        {data.title && <h2 className="text-3xl font-bold text-center mb-3">{data.title}</h2>}
        {data.subtitle && <p className="text-center opacity-75 mb-10 max-w-2xl mx-auto">{data.subtitle}</p>}
        <div className="grid grid-cols-2 md:grid-cols-4 gap-8">
          {data.items?.map((item, idx) => (
            <div key={idx} className="text-center">
              <div className="text-4xl md:text-5xl font-bold mb-2">
                {item.prefix || ''}{item.value}{item.suffix || ''}
              </div>
              <div className="text-sm opacity-75 font-medium">{item.label}</div>
            </div>
          ))}
        </div>
      </div>
    </section>
  );
}
