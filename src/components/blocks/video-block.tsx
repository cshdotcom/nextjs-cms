'use client';

import { useState } from 'react';
import { Play } from 'lucide-react';
import type { VideoContent } from '@/types';

function getEmbedUrl(url: string, type: VideoContent['type'], autoplay: boolean): string {
  if (type === 'youtube') {
    const match = url.match(/(?:youtube\.com\/(?:watch\?v=|embed\/|shorts\/)|youtu\.be\/)([\w-]+)/);
    if (match) {
      return `https://www.youtube.com/embed/${match[1]}${autoplay ? '?autoplay=1' : ''}`;
    }
    return url;
  }
  if (type === 'bilibili') {
    const match = url.match(/bilibili\.com\/video\/(BV[\w]+)/);
    if (match) {
      return `https://player.bilibili.com/player.html?bvid=${match[1]}&autoplay=${autoplay ? 1 : 0}`;
    }
    return url;
  }
  return url;
}

export function VideoBlockRender({ content }: { content: VideoContent }) {
  const [playing, setPlaying] = useState(false);

  if (!content.url) return null;

  const height = content.height || '450';
  const embedUrl = getEmbedUrl(content.url, content.type || 'youtube', !!content.autoplay);
  const isNative = (content.type || 'youtube') === 'native';

  return (
    <div className="py-6">
      {content.title && <h3 className="font-semibold mb-4 text-lg">{content.title}</h3>}
      <div
        className="relative rounded-xl overflow-hidden border border-border/50 bg-black group"
        style={{ height: `${parseInt(height, 10) || 450}px` }}
      >
        {playing || !content.cover || content.autoplay ? (
          isNative ? (
            <video
              src={content.url}
              className="w-full h-full"
              controls
              autoPlay={!!content.autoplay}
              poster={content.cover || undefined}
            >
              您的浏览器不支持视频播放。
            </video>
          ) : (
            <iframe
              src={embedUrl}
              className="w-full h-full"
              allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture; web-share"
              allowFullScreen
              referrerPolicy="strict-origin-when-cross-origin"
              sandbox="allow-scripts allow-same-origin allow-presentation"
              title={content.title || 'Video'}
            />
          )
        ) : (
          <button
            type="button"
            onClick={() => setPlaying(true)}
            className="relative w-full h-full flex items-center justify-center"
            aria-label={content.title || '播放视频'}
          >
            <img
              src={content.cover}
              alt={content.title || '视频封面'}
              className="absolute inset-0 w-full h-full object-cover"
              loading="lazy"
            />
            <span className="absolute inset-0 bg-black/30 group-hover:bg-black/40 transition-colors" />
            <span className="relative z-10 w-16 h-16 rounded-full bg-white/90 shadow-xl flex items-center justify-center group-hover:scale-105 transition-transform">
              <Play className="h-7 w-7 text-emerald-600 ml-1 fill-emerald-600" />
            </span>
          </button>
        )}
      </div>
    </div>
  );
}
