'use client';

import type { MapEmbedContent } from '@/types';
import { MapPin } from 'lucide-react';

export function MapEmbedBlockRender({ content }: { content: Record<string, unknown> }) {
  const data = content as unknown as MapEmbedContent;

  if (!data.embedUrl) {
    return (
      <section className="py-16 px-4">
        <div className="max-w-4xl mx-auto text-center text-zinc-500">
          <MapPin className="h-10 w-10 mx-auto mb-2 text-zinc-300" />
          <p>请配置地图嵌入链接</p>
        </div>
      </section>
    );
  }

  return (
    <section className="py-8 px-4">
      <div className="max-w-5xl mx-auto">
        {data.title && <h2 className="text-2xl font-bold text-center mb-3">{data.title}</h2>}
        {data.address && (
          <div className="flex items-center justify-center gap-2 text-sm text-zinc-500 mb-4">
            <MapPin className="h-4 w-4 text-emerald-500" />
            {data.address}
          </div>
        )}
        <div className="rounded-2xl overflow-hidden border border-zinc-200 dark:border-zinc-700">
          <iframe
            src={data.embedUrl}
            width={data.width || '100%'}
            height={data.height || '400'}
            style={{ border: 0 }}
            allowFullScreen
            loading="lazy"
            referrerPolicy="no-referrer-when-downgrade"
            title={data.title || '地图'}
          />
        </div>
      </div>
    </section>
  );
}
