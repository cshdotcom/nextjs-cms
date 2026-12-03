'use client';

import type { NewsletterContent } from '@/types';
import { Mail, ArrowRight } from 'lucide-react';

export function NewsletterBlockRender({ content }: { content: Record<string, unknown> }) {
  const data = content as unknown as NewsletterContent;

  const bgClass = data.backgroundStyle === 'dark'
    ? 'bg-zinc-900 text-white'
    : data.backgroundStyle === 'light'
    ? 'bg-zinc-50 dark:bg-zinc-800'
    : 'bg-gradient-to-r from-emerald-600 to-teal-500 text-white';

  return (
    <section className={`py-16 px-4 ${bgClass}`}>
      <div className="max-w-2xl mx-auto text-center">
        <div className="w-14 h-14 rounded-full bg-white/10 flex items-center justify-center mx-auto mb-6">
          <Mail className="h-7 w-7" />
        </div>
        {data.title && <h2 className="text-3xl font-bold mb-3">{data.title}</h2>}
        {data.subtitle && <p className="text-lg opacity-80 mb-8">{data.subtitle}</p>}
        <form className="flex flex-col sm:flex-row gap-3 max-w-md mx-auto" onSubmit={(e) => e.preventDefault()}>
          <input
            type="email"
            placeholder={data.placeholder || '输入您的邮箱地址'}
            className="flex-1 px-4 py-3 rounded-lg bg-white dark:bg-zinc-800 text-zinc-900 dark:text-white border-0 text-sm focus:outline-none focus:ring-2 focus:ring-white/50 placeholder:text-zinc-400"
          />
          <button
            type="submit"
            className="inline-flex items-center justify-center gap-2 bg-white text-emerald-600 font-semibold py-3 px-6 rounded-lg hover:bg-zinc-100 transition-colors whitespace-nowrap"
          >
            {data.buttonText || '订阅'}
            <ArrowRight className="h-4 w-4" />
          </button>
        </form>
        {data.description && (
          <p className="text-xs opacity-60 mt-4">{data.description}</p>
        )}
      </div>
    </section>
  );
}
