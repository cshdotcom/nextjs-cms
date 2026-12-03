'use client';

import { useEffect, useCallback, useState, useRef } from 'react';
import { Button } from '@/components/ui/button';
import { AnimatePresence, motion } from 'framer-motion';
import {
  X, ChevronLeft, ChevronRight, Copy, ExternalLink,
  Info, Maximize2, Minimize2, Download, Trash2, ZoomIn, ZoomOut,
  Smartphone,
} from 'lucide-react';
import { toast } from 'sonner';

// ========== Types ==========

interface MediaItem {
  id: string;
  name: string;
  originalName: string;
  mimeType: string;
  size: number;
  url: string;
  thumbUrl?: string;
  width?: number;
  height?: number;
  altText?: string;
  description?: string;
  folderId?: string | null;
  createdAt: string;
  folder?: { id: string; name: string } | null;
}

interface GalleryLightboxProps {
  images: MediaItem[];
  currentIndex: number;
  isOpen: boolean;
  onClose: () => void;
  onIndexChange: (index: number) => void;
  onDelete?: (id: string) => void;
}

// ========== Helper ==========

function formatSize(bytes: number) {
  if (bytes < 1024) return bytes + ' B';
  if (bytes < 1048576) return (bytes / 1024).toFixed(1) + ' KB';
  return (bytes / 1048576).toFixed(1) + ' MB';
}

// ========== Slide Transition Variants ==========

const slideVariants = {
  enter: (direction: number) => ({
    x: direction > 0 ? 80 : -80,
    opacity: 0,
    scale: 0.95,
  }),
  center: {
    x: 0,
    opacity: 1,
    scale: 1,
  },
  exit: (direction: number) => ({
    x: direction < 0 ? 80 : -80,
    opacity: 0,
    scale: 0.95,
  }),
};

// ========== Component ==========

export function GalleryLightbox({
  images,
  currentIndex,
  isOpen,
  onClose,
  onIndexChange,
  onDelete,
}: GalleryLightboxProps) {
  const [showInfo, setShowInfo] = useState(true);
  const [isFullscreen, setIsFullscreen] = useState(false);
  const [zoomLevel, setZoomLevel] = useState(1);
  const [panOffset, setPanOffset] = useState({ x: 0, y: 0 });
  const [isDragging, setIsDragging] = useState(false);
  const [dragStart, setDragStart] = useState({ x: 0, y: 0 });
  const [showDeleteConfirm, setShowDeleteConfirm] = useState(false);
  const [touchStart, setTouchStart] = useState<number | null>(null);
  const [direction, setDirection] = useState(0);
  const [showSwipeHint, setShowSwipeHint] = useState(false);
  const [hasShownSwipeHint, setHasShownSwipeHint] = useState(false);
  const containerRef = useRef<HTMLDivElement>(null);
  const imageRef = useRef<HTMLImageElement>(null);
  const lightboxRef = useRef<HTMLDivElement>(null);
  const thumbStripRef = useRef<HTMLDivElement>(null);

  const current = images[currentIndex];

  const goNext = useCallback(() => {
    if (currentIndex < images.length - 1) {
      setDirection(1);
      onIndexChange(currentIndex + 1);
      setZoomLevel(1);
      setPanOffset({ x: 0, y: 0 });
    }
  }, [currentIndex, images.length, onIndexChange]);

  const goPrev = useCallback(() => {
    if (currentIndex > 0) {
      setDirection(-1);
      onIndexChange(currentIndex - 1);
      setZoomLevel(1);
      setPanOffset({ x: 0, y: 0 });
    }
  }, [currentIndex, onIndexChange]);

  const copyUrl = useCallback(() => {
    if (current) {
      navigator.clipboard.writeText(window.location.origin + current.url);
      toast.success('链接已复制');
    }
  }, [current]);

  const handleDownload = useCallback(() => {
    if (!current) return;
    const link = document.createElement('a');
    link.href = current.url;
    link.download = current.originalName || current.name;
    link.target = '_blank';
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    toast.success('开始下载');
  }, [current]);

  const handleDelete = useCallback(() => {
    if (!current || !onDelete) return;
    onDelete(current.id);
    setShowDeleteConfirm(false);
  }, [current, onDelete]);

  const toggleZoom = useCallback(() => {
    if (zoomLevel > 1) {
      setZoomLevel(1);
      setPanOffset({ x: 0, y: 0 });
    } else {
      setZoomLevel(2.5);
    }
  }, [zoomLevel]);

  // Click-to-zoom on image
  const handleImageClick = useCallback((e: React.MouseEvent) => {
    // Only toggle if clicking directly on image area, not buttons
    if ((e.target as HTMLElement).tagName === 'IMG') {
      toggleZoom();
    }
  }, [toggleZoom]);

  const handleWheel = useCallback((e: React.WheelEvent) => {
    e.preventDefault();
    const delta = e.deltaY > 0 ? -0.2 : 0.2;
    setZoomLevel(prev => {
      const next = Math.max(0.5, Math.min(5, prev + delta));
      if (next <= 1) setPanOffset({ x: 0, y: 0 });
      return next;
    });
  }, []);

  const handleMouseDown = useCallback((e: React.MouseEvent) => {
    if (zoomLevel <= 1) return;
    setIsDragging(true);
    setDragStart({ x: e.clientX - panOffset.x, y: e.clientY - panOffset.y });
  }, [zoomLevel, panOffset]);

  const handleMouseMove = useCallback((e: React.MouseEvent) => {
    if (!isDragging || zoomLevel <= 1) return;
    setPanOffset({
      x: e.clientX - dragStart.x,
      y: e.clientY - dragStart.y,
    });
  }, [isDragging, dragStart, zoomLevel]);

  const handleMouseUp = useCallback(() => {
    setIsDragging(false);
  }, []);

  // Touch handlers for swipe
  const handleTouchStart = useCallback((e: React.TouchEvent) => {
    if (zoomLevel > 1) return;
    setTouchStart(e.touches[0].clientX);
  }, [zoomLevel]);

  const handleTouchEnd = useCallback((e: React.TouchEvent) => {
    if (touchStart === null || zoomLevel > 1) return;
    const touchEnd = e.changedTouches[0].clientX;
    const diff = touchStart - touchEnd;
    if (Math.abs(diff) > 50) {
      if (diff > 0) goNext();
      else goPrev();
    }
    setTouchStart(null);
  }, [touchStart, goNext, goPrev, zoomLevel]);

  // Toggle fullscreen
  const toggleFullscreen = useCallback(() => {
    if (!lightboxRef.current) return;
    if (!isFullscreen) {
      lightboxRef.current.requestFullscreen?.();
    } else {
      document.exitFullscreen?.();
    }
  }, [isFullscreen]);

  // Listen for fullscreen change
  useEffect(() => {
    const handleFsChange = () => {
      setIsFullscreen(!!document.fullscreenElement);
    };
    document.addEventListener('fullscreenchange', handleFsChange);
    return () => document.removeEventListener('fullscreenchange', handleFsChange);
  }, []);

  // Auto-scroll thumbnail strip to active item
  useEffect(() => {
    if (!thumbStripRef.current) return;
    const thumbButtons = thumbStripRef.current.querySelectorAll('button');
    if (thumbButtons[currentIndex]) {
      thumbButtons[currentIndex].scrollIntoView({
        behavior: 'smooth',
        block: 'nearest',
        inline: 'center',
      });
    }
  }, [currentIndex]);

  // Show mobile swipe hint once (use setTimeout to avoid synchronous setState in effect)
  useEffect(() => {
    if (!isOpen || hasShownSwipeHint || !('ontouchstart' in window) || images.length <= 1) return;
    const showTimer = setTimeout(() => setShowSwipeHint(true), 100);
    const hideTimer = setTimeout(() => {
      setShowSwipeHint(false);
      setHasShownSwipeHint(true);
    }, 3100);
    return () => {
      clearTimeout(showTimer);
      clearTimeout(hideTimer);
    };
  }, [isOpen, hasShownSwipeHint, images.length]);

  // Keyboard navigation
  useEffect(() => {
    if (!isOpen) return;

    const handleKeyDown = (e: KeyboardEvent) => {
      switch (e.key) {
        case 'Escape':
          if (showDeleteConfirm) { setShowDeleteConfirm(false); return; }
          onClose();
          break;
        case 'ArrowRight':
          goNext();
          break;
        case 'ArrowLeft':
          goPrev();
          break;
        case 'i':
          setShowInfo(prev => !prev);
          break;
        case 'f':
          toggleFullscreen();
          break;
        case 'd':
          handleDownload();
          break;
        case '+':
        case '=':
          setZoomLevel(prev => Math.min(5, prev + 0.5));
          break;
        case '-':
          setZoomLevel(prev => {
            const next = Math.max(0.5, prev - 0.5);
            if (next <= 1) setPanOffset({ x: 0, y: 0 });
            return next;
          });
          break;
        case '0':
          setZoomLevel(1);
          setPanOffset({ x: 0, y: 0 });
          break;
      }
    };

    document.addEventListener('keydown', handleKeyDown);
    document.body.style.overflow = 'hidden';

    return () => {
      document.removeEventListener('keydown', handleKeyDown);
      document.body.style.overflow = '';
    };
  }, [isOpen, goNext, goPrev, onClose, toggleFullscreen, showDeleteConfirm, handleDownload]);

  if (!isOpen || !current) return null;

  const hasPrev = currentIndex > 0;
  const hasNext = currentIndex < images.length - 1;

  return (
    <AnimatePresence>
      {isOpen && (
        <motion.div
          ref={lightboxRef}
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          transition={{ duration: 0.2 }}
          className="fixed inset-0 z-[100] flex flex-col bg-black"
          role="dialog"
          aria-modal="true"
          aria-label="图片查看器"
        >
          {/* Dark overlay - click to close */}
          <div
            className="absolute inset-0 bg-black/90"
            onClick={zoomLevel <= 1 ? onClose : undefined}
          />

          {/* Top bar */}
          <div className="relative z-10 flex items-center justify-between px-4 py-3 bg-gradient-to-b from-black/80 to-transparent shrink-0">
            <div className="flex items-center gap-3 min-w-0">
              <span className="text-white/80 text-sm font-medium truncate max-w-[300px]">
                {current.originalName}
              </span>
              {/* Image counter badge */}
              <span className="text-white/40 text-xs shrink-0 px-2.5 py-1 rounded-full bg-white/10 font-mono tabular-nums">
                {currentIndex + 1}/{images.length}
              </span>
            </div>
            <div className="flex items-center gap-1 shrink-0">
              <Button
                variant="ghost"
                size="icon"
                onClick={toggleZoom}
                className="h-9 w-9 text-white/70 hover:text-white hover:bg-white/10"
                title={zoomLevel > 1 ? '缩小 (0)' : '放大 (+)'}
              >
                {zoomLevel > 1 ? <ZoomOut className="h-4 w-4" /> : <ZoomIn className="h-4 w-4" />}
              </Button>
              <Button
                variant="ghost"
                size="icon"
                onClick={handleDownload}
                className="h-9 w-9 text-white/70 hover:text-white hover:bg-white/10"
                title="下载 (D)"
              >
                <Download className="h-4 w-4" />
              </Button>
              <Button
                variant="ghost"
                size="icon"
                onClick={copyUrl}
                className="h-9 w-9 text-white/70 hover:text-white hover:bg-white/10"
                title="复制链接"
              >
                <Copy className="h-4 w-4" />
              </Button>
              <Button
                variant="ghost"
                size="icon"
                onClick={() => window.open(current.url, '_blank')}
                className="h-9 w-9 text-white/70 hover:text-white hover:bg-white/10"
                title="查看原图"
              >
                <ExternalLink className="h-4 w-4" />
              </Button>
              {onDelete && (
                <Button
                  variant="ghost"
                  size="icon"
                  onClick={() => setShowDeleteConfirm(true)}
                  className="h-9 w-9 text-white/70 hover:text-red-400 hover:bg-red-500/10"
                  title="删除"
                >
                  <Trash2 className="h-4 w-4" />
                </Button>
              )}
              <Button
                variant="ghost"
                size="icon"
                onClick={() => setShowInfo(prev => !prev)}
                className={`h-9 w-9 hover:text-white hover:bg-white/10 ${showInfo ? 'text-emerald-400' : 'text-white/70'}`}
                title="图片信息 (I)"
              >
                <Info className="h-4 w-4" />
              </Button>
              <Button
                variant="ghost"
                size="icon"
                onClick={toggleFullscreen}
                className="h-9 w-9 text-white/70 hover:text-white hover:bg-white/10"
                title="全屏 (F)"
              >
                {isFullscreen ? <Minimize2 className="h-4 w-4" /> : <Maximize2 className="h-4 w-4" />}
              </Button>
              <Button
                variant="ghost"
                size="icon"
                onClick={onClose}
                className="h-9 w-9 text-white/70 hover:text-white hover:bg-white/10"
                title="关闭 (Esc)"
              >
                <X className="h-5 w-5" />
              </Button>
            </div>
          </div>

          {/* Main image area */}
          <div
            ref={containerRef}
            className="relative flex-1 flex items-center justify-center z-[1] min-h-0 overflow-hidden"
            onWheel={handleWheel}
            onMouseDown={handleMouseDown}
            onMouseMove={handleMouseMove}
            onMouseUp={handleMouseUp}
            onMouseLeave={handleMouseUp}
            onTouchStart={handleTouchStart}
            onTouchEnd={handleTouchEnd}
            onClick={handleImageClick}
            style={{ cursor: zoomLevel > 1 ? (isDragging ? 'grabbing' : 'grab') : 'zoom-in' }}
          >
            {/* Previous button */}
            {hasPrev && zoomLevel <= 1 && (
              <button
                onClick={(e) => { e.stopPropagation(); goPrev(); }}
                className="absolute left-4 z-10 p-3 rounded-full bg-black/40 hover:bg-black/60 text-white/80 hover:text-white transition-all backdrop-blur-sm hover:scale-110"
                title="上一张 (←)"
              >
                <ChevronLeft className="h-6 w-6" />
              </button>
            )}

            {/* Image with fade+slide transition */}
            <AnimatePresence mode="wait" custom={direction}>
              <motion.div
                key={current.id}
                custom={direction}
                variants={slideVariants}
                initial="enter"
                animate="center"
                exit="exit"
                transition={{ duration: 0.3, ease: [0.25, 0.46, 0.45, 0.94] }}
                className="flex items-center justify-center"
                style={{
                  maxWidth: zoomLevel > 1 ? 'none' : '85vw',
                  maxHeight: zoomLevel > 1 ? 'none' : '85vh',
                }}
              >
                <img
                  ref={imageRef}
                  src={current.url}
                  alt={current.altText || current.originalName}
                  className="object-contain select-none"
                  style={{
                    maxWidth: zoomLevel > 1 ? 'none' : '85vw',
                    maxHeight: zoomLevel > 1 ? 'none' : 'calc(85vh - 120px)',
                    transform: `scale(${zoomLevel}) translate(${panOffset.x / zoomLevel}px, ${panOffset.y / zoomLevel}px)`,
                    transformOrigin: 'center center',
                    transition: isDragging ? 'none' : 'transform 0.2s ease-out',
                    borderRadius: zoomLevel <= 1 ? '0.5rem' : '0',
                  }}
                  draggable={false}
                />
              </motion.div>
            </AnimatePresence>

            {/* Next button */}
            {hasNext && zoomLevel <= 1 && (
              <button
                onClick={(e) => { e.stopPropagation(); goNext(); }}
                className="absolute right-4 z-10 p-3 rounded-full bg-black/40 hover:bg-black/60 text-white/80 hover:text-white transition-all backdrop-blur-sm hover:scale-110"
                title="下一张 (→)"
              >
                <ChevronRight className="h-6 w-6" />
              </button>
            )}

            {/* Zoom level indicator */}
            <AnimatePresence>
              {zoomLevel > 1 && (
                <motion.div
                  initial={{ opacity: 0, y: 10 }}
                  animate={{ opacity: 1, y: 0 }}
                  exit={{ opacity: 0, y: 10 }}
                  className="absolute bottom-20 left-1/2 -translate-x-1/2 z-10 flex items-center gap-2 bg-black/70 backdrop-blur-sm rounded-full px-3 py-1.5"
                >
                  <button
                    onClick={() => {
                      const next = Math.max(0.5, zoomLevel - 0.5);
                      setZoomLevel(next);
                      if (next <= 1) setPanOffset({ x: 0, y: 0 });
                    }}
                    className="text-white/70 hover:text-white"
                  >
                    <ZoomOut className="h-4 w-4" />
                  </button>
                  <span className="text-white text-xs font-mono min-w-[3rem] text-center">
                    {Math.round(zoomLevel * 100)}%
                  </span>
                  <button
                    onClick={() => setZoomLevel(prev => Math.min(5, prev + 0.5))}
                    className="text-white/70 hover:text-white"
                  >
                    <ZoomIn className="h-4 w-4" />
                  </button>
                  <button
                    onClick={() => { setZoomLevel(1); setPanOffset({ x: 0, y: 0 }); }}
                    className="text-white/50 hover:text-white text-xs ml-1"
                  >
                    重置
                  </button>
                </motion.div>
              )}
            </AnimatePresence>

            {/* Mobile swipe hint */}
            <AnimatePresence>
              {showSwipeHint && (
                <motion.div
                  initial={{ opacity: 0, y: 20 }}
                  animate={{ opacity: 1, y: 0 }}
                  exit={{ opacity: 0, y: 20 }}
                  className="absolute bottom-24 left-1/2 -translate-x-1/2 z-10 flex items-center gap-2 bg-black/70 backdrop-blur-sm rounded-full px-4 py-2"
                >
                  <Smartphone className="h-4 w-4 text-emerald-400" />
                  <span className="text-white text-xs">左右滑动切换图片</span>
                  <ChevronLeft className="h-3 w-3 text-white/50 animate-pulse" />
                  <ChevronRight className="h-3 w-3 text-white/50 animate-pulse" />
                </motion.div>
              )}
            </AnimatePresence>

            {/* Delete confirmation overlay */}
            <AnimatePresence>
              {showDeleteConfirm && (
                <motion.div
                  initial={{ opacity: 0 }}
                  animate={{ opacity: 1 }}
                  exit={{ opacity: 0 }}
                  className="absolute inset-0 z-20 flex items-center justify-center bg-black/60 backdrop-blur-sm"
                  onClick={() => setShowDeleteConfirm(false)}
                >
                  <motion.div
                    initial={{ scale: 0.9, opacity: 0 }}
                    animate={{ scale: 1, opacity: 1 }}
                    exit={{ scale: 0.9, opacity: 0 }}
                    className="bg-zinc-900 border border-zinc-700 rounded-xl p-6 max-w-sm mx-4"
                    onClick={(e) => e.stopPropagation()}
                  >
                    <div className="flex items-center gap-3 mb-3">
                      <div className="p-2 rounded-full bg-red-500/10">
                        <Trash2 className="h-5 w-5 text-red-400" />
                      </div>
                      <h3 className="text-white font-semibold">确认删除</h3>
                    </div>
                    <p className="text-zinc-400 text-sm mb-5">
                      确定要删除 &quot;{current.originalName}&quot; 吗？此操作不可恢复。
                    </p>
                    <div className="flex justify-end gap-3">
                      <Button
                        variant="ghost"
                        size="sm"
                        onClick={() => setShowDeleteConfirm(false)}
                        className="text-zinc-400 hover:text-white"
                      >
                        取消
                      </Button>
                      <Button
                        size="sm"
                        onClick={handleDelete}
                        className="bg-red-600 hover:bg-red-700 text-white"
                      >
                        删除
                      </Button>
                    </div>
                  </motion.div>
                </motion.div>
              )}
            </AnimatePresence>
          </div>

          {/* Thumbnail strip */}
          <div className="relative z-10 shrink-0 bg-gradient-to-t from-black/80 to-transparent pt-2 pb-3">
            <div
              ref={thumbStripRef}
              className="flex items-center justify-center gap-1.5 px-4 overflow-x-auto max-h-24 scrollbar-thin scrollbar-thumb-zinc-700 scroll-smooth"
            >
              {images.map((img, idx) => (
                <button
                  key={img.id}
                  onClick={() => {
                    setDirection(idx > currentIndex ? 1 : -1);
                    onIndexChange(idx);
                    setZoomLevel(1);
                    setPanOffset({ x: 0, y: 0 });
                  }}
                  className={`shrink-0 rounded-md overflow-hidden transition-all duration-200 ${
                    idx === currentIndex
                      ? 'ring-2 ring-emerald-400 scale-110 opacity-100 shadow-lg shadow-emerald-500/20'
                      : 'opacity-50 hover:opacity-80'
                  }`}
                >
                  <img
                    src={img.thumbUrl || img.url}
                    alt={img.altText || img.name}
                    className="w-14 h-10 object-cover"
                    loading="lazy"
                  />
                </button>
              ))}
            </div>
            {/* Counter below thumbnails */}
            <div className="flex items-center justify-center mt-1.5">
              <span className="text-white/40 text-[11px] font-mono">
                {currentIndex + 1} / {images.length}
              </span>
            </div>
          </div>

          {/* Info sidebar */}
          <AnimatePresence>
            {showInfo && (
              <motion.div
                initial={{ x: 300, opacity: 0 }}
                animate={{ x: 0, opacity: 1 }}
                exit={{ x: 300, opacity: 0 }}
                transition={{ duration: 0.2, ease: 'easeOut' }}
                className="absolute top-0 right-0 bottom-0 w-72 z-20 bg-zinc-900/95 backdrop-blur-xl border-l border-zinc-800 overflow-y-auto"
              >
                <div className="p-5 pt-16">
                  {/* Preview thumbnail */}
                  <div className="rounded-lg overflow-hidden bg-zinc-800 mb-5">
                    <img
                      src={current.thumbUrl || current.url}
                      alt={current.altText || ''}
                      className="w-full h-40 object-cover"
                    />
                  </div>

                  {/* Metadata */}
                  <div className="space-y-3">
                    <h3 className="text-white font-semibold text-sm truncate" title={current.originalName}>
                      {current.originalName}
                    </h3>

                    <div className="space-y-2 text-xs">
                      <div className="flex justify-between">
                        <span className="text-zinc-400">文件类型</span>
                        <span className="text-zinc-200">{current.mimeType}</span>
                      </div>
                      <div className="flex justify-between">
                        <span className="text-zinc-400">文件大小</span>
                        <span className="text-zinc-200">{formatSize(current.size)}</span>
                      </div>
                      {current.width && current.height && (
                        <div className="flex justify-between">
                          <span className="text-zinc-400">图片尺寸</span>
                          <span className="text-zinc-200">{current.width} × {current.height} px</span>
                        </div>
                      )}
                      <div className="flex justify-between">
                        <span className="text-zinc-400">上传时间</span>
                        <span className="text-zinc-200">{new Date(current.createdAt).toLocaleDateString('zh-CN')}</span>
                      </div>
                      {current.altText && (
                        <div>
                          <span className="text-zinc-400 block mb-1">替代文本</span>
                          <p className="text-zinc-200 bg-zinc-800/50 rounded p-2 text-[11px] leading-relaxed">
                            {current.altText}
                          </p>
                        </div>
                      )}
                      {current.description && (
                        <div>
                          <span className="text-zinc-400 block mb-1">描述</span>
                          <p className="text-zinc-200 bg-zinc-800/50 rounded p-2 text-[11px] leading-relaxed">
                            {current.description}
                          </p>
                        </div>
                      )}
                      {current.folder && (
                        <div className="flex justify-between">
                          <span className="text-zinc-400">所属文件夹</span>
                          <span className="text-zinc-200">{current.folder.name}</span>
                        </div>
                      )}
                      <div>
                        <span className="text-zinc-400 block mb-1">URL</span>
                        <div className="flex items-center gap-1.5">
                          <code className="text-emerald-400 text-[11px] bg-zinc-800/50 rounded px-1.5 py-0.5 flex-1 truncate">
                            {current.url}
                          </code>
                          <button
                            onClick={copyUrl}
                            className="p-1 rounded hover:bg-zinc-700 text-zinc-400 hover:text-white transition-colors shrink-0"
                            title="复制链接"
                          >
                            <Copy className="h-3 w-3" />
                          </button>
                        </div>
                      </div>
                    </div>
                  </div>

                  {/* Keyboard shortcuts */}
                  <div className="mt-6 pt-4 border-t border-zinc-800">
                    <p className="text-[10px] text-zinc-500 uppercase tracking-wider font-semibold mb-2">快捷键</p>
                    <div className="space-y-1.5 text-[11px] text-zinc-400">
                      <div className="flex justify-between">
                        <span>上一张</span>
                        <kbd className="px-1.5 py-0.5 bg-zinc-800 rounded text-[10px] text-zinc-300">←</kbd>
                      </div>
                      <div className="flex justify-between">
                        <span>下一张</span>
                        <kbd className="px-1.5 py-0.5 bg-zinc-800 rounded text-[10px] text-zinc-300">→</kbd>
                      </div>
                      <div className="flex justify-between">
                        <span>关闭</span>
                        <kbd className="px-1.5 py-0.5 bg-zinc-800 rounded text-[10px] text-zinc-300">Esc</kbd>
                      </div>
                      <div className="flex justify-between">
                        <span>信息面板</span>
                        <kbd className="px-1.5 py-0.5 bg-zinc-800 rounded text-[10px] text-zinc-300">I</kbd>
                      </div>
                      <div className="flex justify-between">
                        <span>全屏</span>
                        <kbd className="px-1.5 py-0.5 bg-zinc-800 rounded text-[10px] text-zinc-300">F</kbd>
                      </div>
                      <div className="flex justify-between">
                        <span>下载</span>
                        <kbd className="px-1.5 py-0.5 bg-zinc-800 rounded text-[10px] text-zinc-300">D</kbd>
                      </div>
                      <div className="flex justify-between">
                        <span>缩放</span>
                        <kbd className="px-1.5 py-0.5 bg-zinc-800 rounded text-[10px] text-zinc-300">+/-</kbd>
                      </div>
                      <div className="flex justify-between">
                        <span>重置缩放</span>
                        <kbd className="px-1.5 py-0.5 bg-zinc-800 rounded text-[10px] text-zinc-300">0</kbd>
                      </div>
                    </div>
                  </div>
                </div>
              </motion.div>
            )}
          </AnimatePresence>
        </motion.div>
      )}
    </AnimatePresence>
  );
}
