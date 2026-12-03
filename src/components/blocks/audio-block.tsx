'use client';

import { Music } from 'lucide-react';

export function AudioBlockRender({ content }: { content: Record<string, unknown> }) {
  const c = content as { title?: string; src: string; autoplay?: boolean; loop?: boolean };

  if (!c.src) return null;

  return (
    <div className="py-8">
      <div className="max-w-2xl mx-auto">
        {c.title && (
          <div className="flex items-center gap-2 mb-4">
            <Music className="h-5 w-5 text-emerald-500" />
            <h3 className="font-semibold">{c.title}</h3>
          </div>
        )}
        <div className="bg-muted/50 rounded-xl p-4 border border-border/40">
          <audio controls className="w-full" autoPlay={c.autoplay} loop={c.loop}>
            <source src={c.src} />
            您的浏览器不支持音频播放。
          </audio>
        </div>
      </div>
    </div>
  );
}
