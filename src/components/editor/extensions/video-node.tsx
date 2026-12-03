'use client';

import { Node, mergeAttributes } from '@tiptap/core';
import { ReactNodeViewRenderer, NodeViewWrapper } from '@tiptap/react';
import { useState } from 'react';
import { Play, Trash2, ExternalLink, Settings2 } from 'lucide-react';

// ─── 视频来源类型 ──────────────────────────────────────────
type VideoSource = 'native' | 'youtube' | 'bilibili';

/** 判断 URL 属于哪种视频来源 */
function detectVideoSource(src: string): VideoSource {
  if (/^(https?:\/\/)?(www\.)?youtube\.com\/watch/.test(src) || /^(https?:\/\/)?youtu\.be\//.test(src)) {
    return 'youtube';
  }
  if (/^(https?:\/\/)?(www\.)?bilibili\.com\/video/.test(src)) {
    return 'bilibili';
  }
  return 'native';
}

/** 将 YouTube URL 转换为嵌入 URL */
function toYouTubeEmbed(url: string): string {
  const match = url.match(/(?:youtube\.com\/watch\?v=|youtu\.be\/)([a-zA-Z0-9_-]+)/);
  return match ? `https://www.youtube.com/embed/${match[1]}` : url;
}

/** 将 Bilibili URL 转换为嵌入 URL */
function toBilibiliEmbed(url: string): string {
  const match = url.match(/bilibili\.com\/video\/(BV[a-zA-Z0-9]+)/);
  return match ? `https://player.bilibili.com/player.html?bvid=${match[1]}&high_quality=1` : url;
}

// ─── VideoNode Tiptap 扩展 ──────────────────────────────────
export const VideoNode = Node.create({
  name: 'video',
  group: 'block',
  content: '',
  draggable: true,
  selectable: true,
  inline: false,

  addAttributes() {
    return {
      src: {
        default: '',
        parseHTML: (element) => element.getAttribute('data-src') || '',
        renderHTML: (attributes) => ({ 'data-src': attributes.src ?? '' }),
      },
      poster: {
        default: '',
        parseHTML: (element) => element.getAttribute('data-poster') || '',
        renderHTML: (attributes) => ({ 'data-poster': attributes.poster ?? '' }),
      },
      width: {
        default: '100%',
        parseHTML: (element) => element.getAttribute('data-width') || '100%',
        renderHTML: (attributes) => ({ 'data-width': attributes.width ?? '100%' }),
      },
      height: {
        default: 'auto',
        parseHTML: (element) => element.getAttribute('data-height') || 'auto',
        renderHTML: (attributes) => ({ 'data-height': attributes.height ?? 'auto' }),
      },
      autoplay: {
        default: false,
        parseHTML: (element) => element.getAttribute('data-autoplay') === 'true',
        renderHTML: (attributes) => ({ 'data-autoplay': String(attributes.autoplay ?? false) }),
      },
    };
  },

  parseHTML() {
    return [{ tag: 'div[data-type="video"]' }];
  },

  renderHTML({ HTMLAttributes }) {
    return [
      'div',
      mergeAttributes(HTMLAttributes, { 'data-type': 'video' }),
    ];
  },

  addNodeView() {
    return ReactNodeViewRenderer(VideoNodeView);
  },

  addCommands() {
    return {
      insertVideo:
        (attrs: { src: string; poster?: string; width?: string; height?: string; autoplay?: boolean }) =>
        ({ commands }) => {
          return commands.insertContent({
            type: this.name,
            attrs: {
              src: attrs.src,
              poster: attrs.poster ?? '',
              width: attrs.width ?? '100%',
              height: attrs.height ?? 'auto',
              autoplay: attrs.autoplay ?? false,
            },
          });
        },
    } as any;
  },
});

// ─── 视频 React 视图 ───────────────────────────────────────
function VideoNodeView({ node, updateAttributes, deleteNode }: any) {
  const src: string = node.attrs.src ?? '';
  const poster: string = node.attrs.poster ?? '';
  const width: string = node.attrs.width ?? '100%';
  const height: string = node.attrs.height ?? 'auto';
  const autoplay: boolean = node.attrs.autoplay ?? false;
  const [editing, setEditing] = useState(!src);
  const [tempSrc, setTempSrc] = useState(src);

  const source = detectVideoSource(src);

  /** 保存编辑 */
  const handleSave = () => {
    updateAttributes({ src: tempSrc });
    setEditing(false);
  };

  /** 渲染视频播放器 */
  const renderPlayer = () => {
    if (!src) {
      return (
        <div className="flex flex-col items-center justify-center py-16 text-zinc-500">
          <Play className="h-10 w-10 mb-2" />
          <p className="text-sm">点击设置视频地址</p>
        </div>
      );
    }

    if (source === 'youtube') {
      return (
        <iframe
          src={toYouTubeEmbed(src)}
          className="w-full aspect-video rounded-lg"
          allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture"
          allowFullScreen
          title="YouTube 视频"
        />
      );
    }

    if (source === 'bilibili') {
      return (
        <iframe
          src={toBilibiliEmbed(src)}
          className="w-full aspect-video rounded-lg"
          allowFullScreen
          title="Bilibili 视频"
        />
      );
    }

    // 原生视频
    return (
      <video
        src={src}
        poster={poster || undefined}
        autoPlay={autoplay}
        controls
        className="w-full rounded-lg"
        style={{ maxWidth: width === '100%' ? '100%' : width, height: height === 'auto' ? 'auto' : height }}
      >
        您的浏览器不支持视频播放
      </video>
    );
  };

  return (
    <NodeViewWrapper className="video-node my-4">
      {/* 工具栏 */}
      <div className="flex items-center gap-2 mb-2 px-1">
        <span className="text-xs text-zinc-500">
          {source === 'youtube' ? 'YouTube' : source === 'bilibili' ? 'Bilibili' : '视频'}
        </span>
        <button
          onClick={() => setEditing(!editing)}
          className="p-1 text-zinc-400 hover:text-emerald-400 transition-colors"
          title="设置"
        >
          <Settings2 className="h-4 w-4" />
        </button>
        {src && (
          <a
            href={src}
            target="_blank"
            rel="noopener noreferrer"
            className="p-1 text-zinc-400 hover:text-zinc-300 transition-colors"
            title="在新标签页打开"
          >
            <ExternalLink className="h-3.5 w-3.5" />
          </a>
        )}
        <button
          onClick={deleteNode}
          className="ml-auto p-1 text-zinc-500 hover:text-red-400 transition-colors"
          title="删除视频"
        >
          <Trash2 className="h-4 w-4" />
        </button>
      </div>

      {/* 视频内容 */}
      <div className="rounded-lg border border-zinc-800 bg-zinc-900/50 overflow-hidden">
        {renderPlayer()}
      </div>

      {/* 编辑面板 */}
      {editing && (
        <div className="mt-2 p-3 bg-zinc-800/50 rounded-lg border border-zinc-700 space-y-2">
          <div className="flex items-center gap-2">
            <label className="text-xs text-zinc-400 w-16">视频地址</label>
            <input
              type="url"
              value={tempSrc}
              onChange={(e) => setTempSrc(e.target.value)}
              placeholder="输入 YouTube / Bilibili / 视频文件 URL"
              className="flex-1 bg-zinc-800 border border-zinc-700 rounded-md px-3 py-1.5 text-sm text-zinc-200 placeholder:text-zinc-500"
              onKeyDown={(e) => { if (e.key === 'Enter') handleSave(); }}
            />
          </div>
          <div className="flex items-center gap-2">
            <label className="text-xs text-zinc-400 w-16">封面图</label>
            <input
              type="url"
              value={poster}
              onChange={(e) => updateAttributes({ poster: e.target.value })}
              placeholder="可选，视频封面图片 URL"
              className="flex-1 bg-zinc-800 border border-zinc-700 rounded-md px-3 py-1.5 text-sm text-zinc-200 placeholder:text-zinc-500"
            />
          </div>
          <div className="flex items-center gap-4">
            <div className="flex items-center gap-2">
              <label className="text-xs text-zinc-400">宽度</label>
              <input
                type="text"
                value={width}
                onChange={(e) => updateAttributes({ width: e.target.value })}
                className="w-20 bg-zinc-800 border border-zinc-700 rounded px-2 py-1 text-xs text-zinc-200"
              />
            </div>
            <div className="flex items-center gap-2">
              <label className="text-xs text-zinc-400">高度</label>
              <input
                type="text"
                value={height}
                onChange={(e) => updateAttributes({ height: e.target.value })}
                className="w-20 bg-zinc-800 border border-zinc-700 rounded px-2 py-1 text-xs text-zinc-200"
              />
            </div>
            <label className="flex items-center gap-1.5 text-xs text-zinc-400 cursor-pointer">
              <input
                type="checkbox"
                checked={autoplay}
                onChange={(e) => updateAttributes({ autoplay: e.target.checked })}
                className="accent-emerald-500"
              />
              自动播放
            </label>
          </div>
          <div className="flex justify-end">
            <button
              onClick={handleSave}
              className="px-3 py-1.5 bg-emerald-500/20 text-emerald-400 rounded-md text-sm hover:bg-emerald-500/30 transition-colors"
            >
              保存
            </button>
          </div>
        </div>
      )}
    </NodeViewWrapper>
  );
}
