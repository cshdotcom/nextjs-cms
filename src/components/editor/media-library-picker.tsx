'use client';

import { useState, useEffect, useCallback } from 'react';
import { Input } from '@/components/ui/input';
import { Button } from '@/components/ui/button';
import { ScrollArea } from '@/components/ui/scroll-area';
import { Loader2, Search, Image as ImageIcon, Film, Music, File, Check } from 'lucide-react';

interface MediaItem {
  id: string;
  name: string;
  originalName: string;
  url: string;
  mimeType: string;
  size: number;
  altText?: string;
  width?: number | null;
  height?: number | null;
  createdAt: string;
}

interface MediaLibraryPickerProps {
  onSelect: (media: MediaItem) => void;
  selectedUrl?: string;
  filterType?: 'image' | 'video' | 'audio' | 'all';
}

export function MediaLibraryPicker({ onSelect, selectedUrl, filterType = 'image' }: MediaLibraryPickerProps) {
  const [media, setMedia] = useState<MediaItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState('');
  const [typeFilter, setTypeFilter] = useState<string>(filterType === 'all' ? 'all' : filterType);
  const [page, setPage] = useState(1);
  const [totalPages, setTotalPages] = useState(1);
  const [selected, setSelected] = useState<string | null>(selectedUrl || null);

  const fetchMedia = useCallback(async () => {
    setLoading(true);
    try {
      const params = new URLSearchParams({
        page: String(page),
        pageSize: '20',
      });
      if (typeFilter !== 'all') params.set('type', typeFilter);
      if (search) params.set('search', search);

      const res = await fetch(`/api/media?${params}`);
      if (res.ok) {
        const data = await res.json();
        setMedia(data.data || []);
        setTotalPages(data.pagination?.totalPages || 1);
      }
    } catch (err) {
      console.error('Failed to fetch media:', err);
    } finally {
      setLoading(false);
    }
  }, [page, typeFilter, search]);

  useEffect(() => {
    fetchMedia();
  }, [fetchMedia]);

  const handleSelect = (item: MediaItem) => {
    setSelected(item.url);
    onSelect(item);
  };

  const getMediaTypeIcon = (mimeType: string) => {
    if (mimeType.startsWith('image/')) return <ImageIcon className="h-4 w-4" />;
    if (mimeType.startsWith('video/')) return <Film className="h-4 w-4" />;
    if (mimeType.startsWith('audio/')) return <Music className="h-4 w-4" />;
    return <File className="h-4 w-4" />;
  };

  const formatSize = (bytes: number) => {
    if (bytes < 1024) return `${bytes} B`;
    if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
    return `${(bytes / (1024 * 1024)).toFixed(1)} MB`;
  };

  return (
    <div className="flex flex-col h-full">
      {/* Search & filter bar */}
      <div className="flex items-center gap-2 mb-3">
        <div className="relative flex-1">
          <Search className="absolute left-2.5 top-1/2 -translate-y-1/2 h-3.5 w-3.5 text-zinc-500" />
          <Input
            value={search}
            onChange={(e) => { setSearch(e.target.value); setPage(1); }}
            placeholder="搜索媒体..."
            className="bg-zinc-800 border-zinc-700 text-white text-sm pl-8 h-8"
          />
        </div>
        <div className="flex gap-1">
          {[
            { value: 'image', label: '图片' },
            { value: 'video', label: '视频' },
            { value: 'all', label: '全部' },
          ].map((f) => (
            <Button
              key={f.value}
              variant="ghost"
              size="sm"
              onClick={() => { setTypeFilter(f.value); setPage(1); }}
              className={`h-8 text-xs px-2 ${
                typeFilter === f.value
                  ? 'bg-emerald-500/10 text-emerald-400 border border-emerald-500/30'
                  : 'text-zinc-400 border border-transparent hover:text-zinc-200'
              }`}
            >
              {f.label}
            </Button>
          ))}
        </div>
      </div>

      {/* Media grid */}
      <ScrollArea className="flex-1 min-h-0">
        {loading ? (
          <div className="flex items-center justify-center py-12">
            <Loader2 className="h-6 w-6 animate-spin text-zinc-500" />
          </div>
        ) : media.length === 0 ? (
          <div className="text-center py-12 text-zinc-500 text-sm">
            <ImageIcon className="h-10 w-10 mx-auto mb-2 text-zinc-700" />
            <p>暂无媒体文件</p>
            <p className="text-xs mt-1">请先上传图片到媒体库</p>
          </div>
        ) : (
          <div className="grid grid-cols-3 gap-2">
            {media.map((item) => (
              <button
                key={item.id}
                onClick={() => handleSelect(item)}
                className={`relative group rounded-lg overflow-hidden border-2 transition-all ${
                  selected === item.url
                    ? 'border-emerald-500 ring-1 ring-emerald-500/50'
                    : 'border-zinc-700 hover:border-zinc-500'
                }`}
              >
                {item.mimeType.startsWith('image/') ? (
                  <div className="aspect-square bg-zinc-800">
                    <img
                      src={item.url}
                      alt={item.altText || item.originalName}
                      className="w-full h-full object-cover"
                      loading="lazy"
                    />
                  </div>
                ) : (
                  <div className="aspect-square bg-zinc-800 flex flex-col items-center justify-center gap-1 p-2">
                    {getMediaTypeIcon(item.mimeType)}
                    <span className="text-[10px] text-zinc-400 truncate w-full text-center">{item.originalName}</span>
                    <span className="text-[9px] text-zinc-600">{formatSize(item.size)}</span>
                  </div>
                )}
                {/* Selected overlay */}
                {selected === item.url && (
                  <div className="absolute top-1 right-1 bg-emerald-500 rounded-full p-0.5">
                    <Check className="h-3 w-3 text-white" />
                  </div>
                )}
                {/* Hover overlay */}
                <div className="absolute inset-x-0 bottom-0 bg-gradient-to-t from-black/80 to-transparent p-1.5 opacity-0 group-hover:opacity-100 transition-opacity">
                  <p className="text-[10px] text-zinc-200 truncate">{item.originalName}</p>
                  <p className="text-[9px] text-zinc-400">{formatSize(item.size)}</p>
                </div>
              </button>
            ))}
          </div>
        )}
      </ScrollArea>

      {/* Pagination */}
      {totalPages > 1 && (
        <div className="flex items-center justify-center gap-2 mt-3 pt-3 border-t border-zinc-800">
          <Button
            variant="ghost"
            size="sm"
            disabled={page <= 1}
            onClick={() => setPage(p => p - 1)}
            className="h-7 text-xs text-zinc-400"
          >
            上一页
          </Button>
          <span className="text-xs text-zinc-500">{page} / {totalPages}</span>
          <Button
            variant="ghost"
            size="sm"
            disabled={page >= totalPages}
            onClick={() => setPage(p => p + 1)}
            className="h-7 text-xs text-zinc-400"
          >
            下一页
          </Button>
        </div>
      )}
    </div>
  );
}
