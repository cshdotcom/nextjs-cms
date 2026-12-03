'use client';

import { Globe } from 'lucide-react';

export function EmbedBlockRender({ content }: { content: Record<string, unknown> }) {
  const c = content as { title?: string; url: string; type: 'youtube' | 'twitter' | 'bilibili' | 'codepen' | 'generic'; width?: string; height?: string };

  if (!c.url) return null;

  const height = c.height || '400';

  const getEmbedUrl = () => {
    if (c.type === 'youtube') {
      const match = c.url.match(/(?:youtube\.com\/(?:watch\?v=|embed\/)|youtu\.be\/)([\w-]+)/);
      if (match) return `https://www.youtube.com/embed/${match[1]}`;
      return c.url;
    }
    if (c.type === 'bilibili') {
      const match = c.url.match(/bilibili\.com\/video\/(BV[\w]+)/);
      if (match) return `https://player.bilibili.com/player.html?bvid=${match[1]}`;
      return c.url;
    }
    return c.url;
  };

  return (
    <div className="py-8">
      {c.title && (
        <div className="flex items-center gap-2 mb-4">
          <Globe className="h-5 w-5 text-emerald-500" />
          <h3 className="font-semibold">{c.title}</h3>
        </div>
      )}
      <div className="rounded-xl overflow-hidden border border-border/40">
        {(c.type === 'youtube' || c.type === 'bilibili' || c.type === 'codepen') ? (
          <iframe src={getEmbedUrl()} className="w-full" style={{ height: `${height}px` }} allowFullScreen sandbox="allow-scripts allow-same-origin allow-presentation" title={c.title || 'Embedded content'} />
        ) : c.type === 'twitter' ? (
          <div className="p-6 text-center bg-muted/30">
            <blockquote className="border-l-4 border-emerald-500 pl-4 text-left">
              <a href={c.url} target="_blank" rel="noopener noreferrer" className="text-sm text-emerald-600 dark:text-emerald-400 hover:underline">
                查看推文
              </a>
            </blockquote>
          </div>
        ) : (
          <iframe src={c.url} className="w-full" style={{ height: `${height}px` }} sandbox="allow-scripts allow-same-origin" title={c.title || 'Embedded content'} />
        )}
      </div>
    </div>
  );
}
