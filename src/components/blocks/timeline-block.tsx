'use client';

import type { TimelineContent } from '@/types';

export function TimelineBlockRender({ content }: { content: Record<string, unknown> }) {
  const data = content as unknown as TimelineContent;

  return (
    <section className="py-16 px-4">
      <div className="max-w-4xl mx-auto">
        {data.title && <h2 className="text-3xl font-bold text-center mb-3">{data.title}</h2>}
        {data.subtitle && <p className="text-center text-zinc-500 mb-10 max-w-2xl mx-auto">{data.subtitle}</p>}
        <div className="relative">
          {/* Vertical line */}
          <div className="absolute left-4 md:left-1/2 md:-translate-x-px top-0 bottom-0 w-0.5 bg-emerald-500/30" />
          <div className="space-y-8">
            {data.items?.map((item, idx) => (
              <div key={idx} className={`relative flex items-start gap-6 ${idx % 2 === 0 ? 'md:flex-row' : 'md:flex-row-reverse'}`}>
                {/* Dot */}
                <div className="absolute left-4 md:left-1/2 -translate-x-1/2 w-3 h-3 rounded-full bg-emerald-500 border-2 border-white dark:border-zinc-950 z-10 mt-1.5" />
                {/* Content card */}
                <div className={`ml-10 md:ml-0 md:w-[calc(50%-2rem)] ${idx % 2 === 0 ? 'md:pr-8 md:text-right' : 'md:pl-8 md:text-left'}`}>
                  <div className="bg-white dark:bg-zinc-900 border border-zinc-200 dark:border-zinc-700 rounded-xl p-4">
                    <span className="text-xs font-medium text-emerald-600 dark:text-emerald-400">{item.date}</span>
                    <h3 className="text-lg font-bold mt-1 mb-1">{item.title}</h3>
                    <p className="text-sm text-zinc-500">{item.description}</p>
                  </div>
                </div>
                {/* Spacer for the other side */}
                <div className="hidden md:block md:w-[calc(50%-2rem)]" />
              </div>
            ))}
          </div>
        </div>
      </div>
    </section>
  );
}
