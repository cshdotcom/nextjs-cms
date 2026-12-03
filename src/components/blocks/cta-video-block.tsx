'use client';

import type { CTAVideoContent } from '@/types';
import { Play, ArrowRight } from 'lucide-react';

export function CTAVideoBlockRender({ content }: { content: Record<string, unknown> }) {
  const data = content as unknown as CTAVideoContent;

  const bgClass = data.backgroundStyle === 'dark'
    ? 'bg-zinc-900 text-white'
    : data.backgroundStyle === 'light'
    ? 'bg-zinc-50 dark:bg-zinc-800'
    : 'bg-gradient-to-r from-emerald-600 to-teal-500 text-white';

  const getEmbedUrl = () => {
    if (data.videoType === 'youtube') {
      // Convert watch URL to embed URL
      if (data.videoUrl.includes('watch?v=')) {
        const id = data.videoUrl.split('watch?v=')[1]?.split('&')[0];
        return `https://www.youtube.com/embed/${id}`;
      }
      return data.videoUrl;
    }
    if (data.videoType === 'bilibili') {
      if (data.videoUrl.includes('bilibili.com/video/')) {
        const bvid = data.videoUrl.split('video/')[1]?.split('?')[0];
        return `https://player.bilibili.com/player.html?bvid=${bvid}&autoplay=0`;
      }
      return data.videoUrl;
    }
    return data.videoUrl;
  };

  return (
    <section className={`py-16 px-4 ${bgClass}`}>
      <div className="max-w-5xl mx-auto">
        <div className="grid md:grid-cols-2 gap-10 items-center">
          <div>
            {data.title && <h2 className="text-3xl font-bold mb-4">{data.title}</h2>}
            {data.subtitle && <p className="text-lg opacity-80 mb-6">{data.subtitle}</p>}
            {data.buttonText && (
              <a
                href={data.buttonUrl || '#'}
                className="inline-flex items-center gap-2 bg-white text-zinc-900 dark:bg-zinc-800 dark:text-white font-medium py-3 px-6 rounded-lg hover:opacity-90 transition-opacity"
              >
                {data.buttonText}
                <ArrowRight className="h-4 w-4" />
              </a>
            )}
          </div>
          <div className="rounded-2xl overflow-hidden border border-zinc-200/20 shadow-2xl">
            {data.videoUrl ? (
              <iframe
                src={getEmbedUrl()}
                width="100%"
                height="280"
                style={{ border: 0 }}
                allowFullScreen
                loading="lazy"
                title={data.title || '视频'}
              />
            ) : (
              <div className="aspect-video bg-zinc-800 flex items-center justify-center">
                <div className="text-center">
                  <Play className="h-12 w-12 mx-auto mb-2 opacity-50" />
                  <p className="text-sm opacity-50">请配置视频链接</p>
                </div>
              </div>
            )}
          </div>
        </div>
      </div>
    </section>
  );
}
