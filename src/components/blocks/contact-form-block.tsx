'use client';

import type { ContactFormContent } from '@/types';
import { Send } from 'lucide-react';

export function ContactFormBlockRender({ content }: { content: Record<string, unknown> }) {
  const data = content as unknown as ContactFormContent;

  return (
    <section className="py-16 px-4">
      <div className="max-w-2xl mx-auto">
        {data.title && <h2 className="text-3xl font-bold text-center mb-3">{data.title}</h2>}
        {data.subtitle && <p className="text-center text-zinc-500 mb-8">{data.subtitle}</p>}
        <form className="space-y-4 bg-white dark:bg-zinc-900 border border-zinc-200 dark:border-zinc-700 rounded-2xl p-6" onSubmit={(e) => e.preventDefault()}>
          {data.fields?.map((field, idx) => (
            <div key={idx}>
              <label className="block text-sm font-medium mb-1.5">
                {field.label}
                {field.required && <span className="text-red-500 ml-0.5">*</span>}
              </label>
              {field.type === 'textarea' ? (
                <textarea
                  placeholder={field.placeholder || `请输入${field.label}`}
                  required={field.required}
                  rows={4}
                  className="w-full rounded-lg border border-zinc-300 dark:border-zinc-600 bg-white dark:bg-zinc-800 px-4 py-2.5 text-sm focus:outline-none focus:ring-2 focus:ring-emerald-500/50 focus:border-emerald-500"
                />
              ) : (
                <input
                  type={field.type}
                  placeholder={field.placeholder || `请输入${field.label}`}
                  required={field.required}
                  className="w-full rounded-lg border border-zinc-300 dark:border-zinc-600 bg-white dark:bg-zinc-800 px-4 py-2.5 text-sm focus:outline-none focus:ring-2 focus:ring-emerald-500/50 focus:border-emerald-500"
                />
              )}
            </div>
          ))}
          <button
            type="submit"
            className="w-full flex items-center justify-center gap-2 bg-emerald-500 hover:bg-emerald-600 text-white font-medium py-2.5 px-4 rounded-lg transition-colors"
          >
            <Send className="h-4 w-4" />
            {data.submitText || '提交'}
          </button>
        </form>
      </div>
    </section>
  );
}
