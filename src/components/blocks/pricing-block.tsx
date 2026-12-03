'use client';

import type { PricingContent } from '@/types';
import { Check } from 'lucide-react';

export function PricingBlockRender({ content }: { content: Record<string, unknown> }) {
  const data = content as unknown as PricingContent;

  return (
    <section className="py-16 px-4">
      <div className="max-w-6xl mx-auto">
        {data.title && <h2 className="text-3xl font-bold text-center mb-3">{data.title}</h2>}
        {data.subtitle && <p className="text-center text-zinc-500 mb-10 max-w-2xl mx-auto">{data.subtitle}</p>}
        <div className={`grid gap-6 ${
          data.columns === 2 ? 'md:grid-cols-2' :
          data.columns === 4 ? 'md:grid-cols-4' :
          'md:grid-cols-3'
        }`}>
          {data.plans?.map((plan, idx) => (
            <div
              key={idx}
              className={`relative rounded-2xl border p-6 transition-all ${
                plan.highlighted
                  ? 'border-emerald-500 bg-emerald-500/5 shadow-lg shadow-emerald-500/10 scale-105'
                  : 'border-zinc-200 dark:border-zinc-700 bg-white dark:bg-zinc-900'
              }`}
            >
              {plan.highlighted && (
                <div className="absolute -top-3 left-1/2 -translate-x-1/2 bg-emerald-500 text-white text-xs font-bold px-3 py-1 rounded-full">
                  推荐
                </div>
              )}
              <h3 className="text-xl font-bold mb-1">{plan.name}</h3>
              {plan.description && <p className="text-sm text-zinc-500 mb-4">{plan.description}</p>}
              <div className="mb-6">
                <span className="text-4xl font-bold">{plan.price}</span>
                {plan.period && <span className="text-zinc-500 text-sm">{plan.period}</span>}
              </div>
              <ul className="space-y-3 mb-6">
                {plan.features?.map((feature, fi) => (
                  <li key={fi} className="flex items-center gap-2 text-sm">
                    <Check className="h-4 w-4 text-emerald-500 shrink-0" />
                    <span>{feature}</span>
                  </li>
                ))}
              </ul>
              <a
                href={plan.buttonUrl || '#'}
                className={`block text-center py-2.5 px-4 rounded-lg font-medium text-sm transition-colors ${
                  plan.highlighted
                    ? 'bg-emerald-500 text-white hover:bg-emerald-600'
                    : 'bg-zinc-100 dark:bg-zinc-800 text-zinc-900 dark:text-zinc-100 hover:bg-zinc-200 dark:hover:bg-zinc-700'
                }`}
              >
                {plan.buttonText}
              </a>
            </div>
          ))}
        </div>
      </div>
    </section>
  );
}
