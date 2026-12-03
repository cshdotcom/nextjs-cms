'use client';

import { useState, useCallback, useEffect, useRef } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import {
  X, ChevronLeft, ChevronRight, ZoomIn, ZoomOut,
  Download, Maximize2, Minimize2, Info, Smartphone,
} from 'lucide-react';
import type { GalleryContent } from '@/types';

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

// ========== Enhanced Lightbox Component ==========

function GalleryLightbox({
  items,
  currentIndex,
  onClose,
  onIndexChange,
}: {
  items: GalleryContent['items'];
  currentIndex: number;
  onClose: () => void;
  onIndexChange: (index: number) => void;
}) {
  const [touchStart, setTouchStart] = useState<number | null>(null);
  const [direction, setDirection] = useState(0);
  const [zoomLevel, setZoomLevel] = useState(1);
  const [panOffset, setPanOffset] = useState({ x: 0, y: 0 });
  const [isDragging, setIsDragging] = useState(false);
  const [dragStart, setDragStart] = useState({ x: 0, y: 0 });
  const [isFullscreen, setIsFullscreen] = useState(false);
  const [showInfo, setShowInfo] = useState(false);
  const [showSwipeHint, setShowSwipeHint] = useState(false);
  const [hasShownSwipeHint, setHasShownSwipeHint] = useState(false);
  const lightboxRef = useRef<HTMLDivElement>(null);
  const thumbStripRef = useRef<HTMLDivElement>(null);

  // All hooks MUST be called before any conditional return
  const goNext = useCallback(() => {
    if (currentIndex < items.length - 1) {
      setDirection(1);
      onIndexChange(currentIndex + 1);
      setZoomLevel(1);
      setPanOffset({ x: 0, y: 0 });
    }
  }, [currentIndex, items.length, onIndexChange]);

  const goPrev = useCallback(() => {
    if (currentIndex > 0) {
      setDirection(-1);
      onIndexChange(currentIndex - 1);
      setZoomLevel(1);
      setPanOffset({ x: 0, y: 0 });
    }
  }, [currentIndex, onIndexChange]);

  const toggleZoom = useCallback(() => {
    if (zoomLevel > 1) {
      setZoomLevel(1);
      setPanOffset({ x: 0, y: 0 });
    } else {
      setZoomLevel(2.5);
    }
  }, [zoomLevel]);

  const handleImageClick = useCallback((e: React.MouseEvent) => {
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

  const toggleFullscreen = useCallback(() => {
    if (!lightboxRef.current) return;
    if (!isFullscreen) {
      lightboxRef.current.requestFullscreen?.();
    } else {
      document.exitFullscreen?.();
    }
  }, [isFullscreen]);

  const handleDownload = useCallback(() => {
    const current = items[currentIndex];
    if (!current) return;
    const link = document.createElement('a');
    link.href = current.url;
    link.download = current.alt || 'image';
    link.target = '_blank';
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
  }, [items, currentIndex]);

  // Fullscreen change listener
  useEffect(() => {
    const handleFsChange = () => setIsFullscreen(!!document.fullscreenElement);
    document.addEventListener('fullscreenchange', handleFsChange);
    return () => document.removeEventListener('fullscreenchange', handleFsChange);
  }, []);

  // Auto-scroll thumbnail strip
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
    if (hasShownSwipeHint || !('ontouchstart' in window) || items.length <= 1) return;
    const showTimer = setTimeout(() => setShowSwipeHint(true), 100);
    const hideTimer = setTimeout(() => {
      setShowSwipeHint(false);
      setHasShownSwipeHint(true);
    }, 3100);
    return () => {
      clearTimeout(showTimer);
      clearTimeout(hideTimer);
    };
  }, [hasShownSwipeHint, items.length]);

  // Keyboard navigation
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
      if (e.key === 'ArrowRight') goNext();
      if (e.key === 'ArrowLeft') goPrev();
      if (e.key === 'f') toggleFullscreen();
      if (e.key === 'i') setShowInfo(prev => !prev);
      if (e.key === '+' || e.key === '=') setZoomLevel(prev => Math.min(5, prev + 0.5));
      if (e.key === '-') setZoomLevel(prev => Math.max(0.5, prev - 0.5));
      if (e.key === '0') { setZoomLevel(1); setPanOffset({ x: 0, y: 0 }); }
    };
    document.addEventListener('keydown', handleKeyDown);
    document.body.style.overflow = 'hidden';
    return () => {
      document.removeEventListener('keydown', handleKeyDown);
      document.body.style.overflow = '';
    };
  }, [onClose, goNext, goPrev, toggleFullscreen]);

  // NOW we can do the conditional return AFTER all hooks
  const current = items[currentIndex];
  if (!current) return null;

  return (
    <AnimatePresence>
      <motion.div
        ref={lightboxRef}
        initial={{ opacity: 0 }}
        animate={{ opacity: 1 }}
        exit={{ opacity: 0 }}
        className="fixed inset-0 z-[100] flex flex-col bg-black"
        role="dialog"
        aria-modal="true"
      >
        <div className="absolute inset-0 bg-black/90" onClick={zoomLevel <= 1 ? onClose : undefined} />

        {/* Top bar */}
        <div className="relative z-10 flex items-center justify-between px-4 py-3 bg-gradient-to-b from-black/80 to-transparent shrink-0">
          <div className="flex items-center gap-3 min-w-0">
            {current.title && (
              <span className="text-white/80 text-sm font-medium truncate max-w-[200px]">
                {current.title}
              </span>
            )}
            <span className="text-white/40 text-xs shrink-0 px-2.5 py-1 rounded-full bg-white/10 font-mono tabular-nums">
              {currentIndex + 1}/{items.length}
            </span>
          </div>
          <div className="flex items-center gap-1 shrink-0">
            <button
              onClick={toggleZoom}
              className="h-9 w-9 flex items-center justify-center rounded-md text-white/70 hover:text-white hover:bg-white/10 transition-colors"
              title={zoomLevel > 1 ? '缩小 (0)' : '放大 (+)'}
            >
              {zoomLevel > 1 ? <ZoomOut className="h-4 w-4" /> : <ZoomIn className="h-4 w-4" />}
            </button>
            <button
              onClick={handleDownload}
              className="h-9 w-9 flex items-center justify-center rounded-md text-white/70 hover:text-white hover:bg-white/10 transition-colors"
              title="下载"
            >
              <Download className="h-4 w-4" />
            </button>
            <button
              onClick={() => setShowInfo(prev => !prev)}
              className={`h-9 w-9 flex items-center justify-center rounded-md hover:bg-white/10 transition-colors ${showInfo ? 'text-emerald-400' : 'text-white/70 hover:text-white'}`}
              title="图片信息 (I)"
            >
              <Info className="h-4 w-4" />
            </button>
            <button
              onClick={toggleFullscreen}
              className="h-9 w-9 flex items-center justify-center rounded-md text-white/70 hover:text-white hover:bg-white/10 transition-colors"
              title="全屏 (F)"
            >
              {isFullscreen ? <Minimize2 className="h-4 w-4" /> : <Maximize2 className="h-4 w-4" />}
            </button>
            <button
              onClick={onClose}
              className="h-9 w-9 flex items-center justify-center rounded-md text-white/70 hover:text-white hover:bg-white/10 transition-colors"
              title="关闭 (Esc)"
            >
              <X className="h-5 w-5" />
            </button>
          </div>
        </div>

        {/* Main image area */}
        <div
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
          {/* Prev */}
          {currentIndex > 0 && zoomLevel <= 1 && (
            <button
              onClick={(e) => { e.stopPropagation(); goPrev(); }}
              className="absolute left-4 z-10 p-3 rounded-full bg-black/40 hover:bg-black/60 text-white/80 hover:text-white transition-all backdrop-blur-sm hover:scale-110"
            >
              <ChevronLeft className="h-6 w-6" />
            </button>
          )}

          {/* Image with slide transition */}
          <AnimatePresence mode="wait" custom={direction}>
            <motion.div
              key={current.url}
              custom={direction}
              variants={slideVariants}
              initial="enter"
              animate="center"
              exit="exit"
              transition={{ duration: 0.3, ease: [0.25, 0.46, 0.45, 0.94] }}
              className="relative z-[1] flex items-center justify-center"
              style={{
                maxWidth: zoomLevel > 1 ? 'none' : '90vw',
                maxHeight: zoomLevel > 1 ? 'none' : '85vh',
              }}
            >
              <img
                src={current.url}
                alt={current.alt}
                className="object-contain select-none"
                style={{
                  maxWidth: zoomLevel > 1 ? 'none' : '90vw',
                  maxHeight: zoomLevel > 1 ? 'none' : '85vh',
                  transform: `scale(${zoomLevel}) translate(${panOffset.x / zoomLevel}px, ${panOffset.y / zoomLevel}px)`,
                  transformOrigin: 'center center',
                  transition: isDragging ? 'none' : 'transform 0.2s ease-out',
                  borderRadius: zoomLevel <= 1 ? '0.5rem' : '0',
                }}
                draggable={false}
              />
            </motion.div>
          </AnimatePresence>

          {/* Next */}
          {currentIndex < items.length - 1 && zoomLevel <= 1 && (
            <button
              onClick={(e) => { e.stopPropagation(); goNext(); }}
              className="absolute right-4 z-10 p-3 rounded-full bg-black/40 hover:bg-black/60 text-white/80 hover:text-white transition-all backdrop-blur-sm hover:scale-110"
            >
              <ChevronRight className="h-6 w-6" />
            </button>
          )}

          {/* Zoom controls */}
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
              </motion.div>
            )}
          </AnimatePresence>

          {/* Caption */}
          {current.caption && zoomLevel <= 1 && (
            <div className="absolute bottom-16 left-1/2 -translate-x-1/2 z-10 text-white text-center max-w-[80vw]">
              <p className="text-sm font-medium bg-black/50 px-4 py-2 rounded-lg backdrop-blur-sm">{current.caption}</p>
            </div>
          )}
        </div>

        {/* Thumbnail strip */}
        <div className="relative z-10 shrink-0 bg-gradient-to-t from-black/80 to-transparent pt-2 pb-3">
          <div
            ref={thumbStripRef}
            className="flex items-center justify-center gap-1.5 px-4 overflow-x-auto max-h-20 scroll-smooth"
          >
            {items.map((item, idx) => (
              <button
                key={idx}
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
                <img src={item.url} alt={item.alt} className="w-12 h-8 object-cover" loading="lazy" />
              </button>
            ))}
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
              className="absolute top-0 right-0 bottom-0 w-64 z-20 bg-zinc-900/95 backdrop-blur-xl border-l border-zinc-800 overflow-y-auto"
            >
              <div className="p-5 pt-16">
                <div className="rounded-lg overflow-hidden bg-zinc-800 mb-4">
                  <img
                    src={current.url}
                    alt={current.alt}
                    className="w-full h-32 object-cover"
                  />
                </div>
                <h3 className="text-white font-semibold text-sm mb-3">
                  {current.title || current.alt}
                </h3>
                {current.caption && (
                  <p className="text-zinc-400 text-xs mb-4 leading-relaxed">
                    {current.caption}
                  </p>
                )}
                <div className="space-y-2 text-xs">
                  <div className="flex justify-between">
                    <span className="text-zinc-500">序号</span>
                    <span className="text-zinc-300">{currentIndex + 1} / {items.length}</span>
                  </div>
                </div>
                <div className="mt-6 pt-4 border-t border-zinc-800">
                  <p className="text-[10px] text-zinc-500 uppercase tracking-wider font-semibold mb-2">快捷键</p>
                  <div className="space-y-1.5 text-[11px] text-zinc-400">
                    <div className="flex justify-between">
                      <span>切换图片</span>
                      <kbd className="px-1.5 py-0.5 bg-zinc-800 rounded text-[10px] text-zinc-300">←/→</kbd>
                    </div>
                    <div className="flex justify-between">
                      <span>关闭</span>
                      <kbd className="px-1.5 py-0.5 bg-zinc-800 rounded text-[10px] text-zinc-300">Esc</kbd>
                    </div>
                    <div className="flex justify-between">
                      <span>全屏</span>
                      <kbd className="px-1.5 py-0.5 bg-zinc-800 rounded text-[10px] text-zinc-300">F</kbd>
                    </div>
                    <div className="flex justify-between">
                      <span>缩放</span>
                      <kbd className="px-1.5 py-0.5 bg-zinc-800 rounded text-[10px] text-zinc-300">+/-/0</kbd>
                    </div>
                  </div>
                </div>
              </div>
            </motion.div>
          )}
        </AnimatePresence>
      </motion.div>
    </AnimatePresence>
  );
}

// ========== Blur Placeholder Image ==========

function BlurImage({
  src,
  alt,
  className,
  blurDataURL,
  style,
  loading = 'lazy',
}: {
  src: string;
  alt: string;
  className?: string;
  blurDataURL?: string;
  style?: React.CSSProperties;
  loading?: 'lazy' | 'eager';
}) {
  const [loaded, setLoaded] = useState(false);

  return (
    <div className={`relative overflow-hidden ${className || ''}`} style={style}>
      {/* Blur placeholder */}
      {(blurDataURL || !loaded) && (
        <div
          className={`absolute inset-0 transition-opacity duration-500 ${
            loaded ? 'opacity-0' : 'opacity-100'
          }`}
          style={{
            backgroundImage: blurDataURL ? `url(${blurDataURL})` : undefined,
            backgroundColor: blurDataURL ? undefined : 'rgb(24 24 27 / 0.5)',
            backgroundSize: 'cover',
            backgroundPosition: 'center',
            filter: blurDataURL ? 'blur(20px)' : undefined,
            transform: blurDataURL ? 'scale(1.1)' : undefined,
          }}
        />
      )}
      <img
        src={src}
        alt={alt}
        className={`w-full h-full object-cover transition-opacity duration-500 ${loaded ? 'opacity-100' : 'opacity-0'}`}
        loading={loading}
        onLoad={() => setLoaded(true)}
      />
    </div>
  );
}

// ========== Carousel Component ==========

function CarouselLayout({ items, aspectClass, hoverEffect, enableLightbox, onImageClick }: {
  items: GalleryContent['items'];
  aspectClass: string;
  hoverEffect: string;
  enableLightbox: boolean;
  onImageClick: (index: number) => void;
}) {
  const [currentSlide, setCurrentSlide] = useState(0);
  const [direction, setDirection] = useState(0);
  const intervalRef = useRef<ReturnType<typeof setInterval> | null>(null);

  const startAutoplay = useCallback(() => {
    if (intervalRef.current) clearInterval(intervalRef.current);
    intervalRef.current = setInterval(() => {
      setDirection(1);
      setCurrentSlide(prev => (prev + 1) % items.length);
    }, 4000);
  }, [items.length]);

  useEffect(() => {
    startAutoplay();
    return () => { if (intervalRef.current) clearInterval(intervalRef.current); };
  }, [startAutoplay]);

  const goNext = () => {
    setDirection(1);
    setCurrentSlide(prev => (prev + 1) % items.length);
    startAutoplay();
  };
  const goPrev = () => {
    setDirection(-1);
    setCurrentSlide(prev => (prev - 1 + items.length) % items.length);
    startAutoplay();
  };

  return (
    <div className="relative group/carousel">
      <div className="overflow-hidden rounded-2xl">
        <AnimatePresence mode="wait" custom={direction}>
          <motion.div
            key={currentSlide}
            custom={direction}
            variants={slideVariants}
            initial="enter"
            animate="center"
            exit="exit"
            transition={{ duration: 0.4, ease: [0.25, 0.46, 0.45, 0.94] }}
            className="relative"
          >
            <div className={`relative overflow-hidden bg-muted ${aspectClass}`}>
              <BlurImage
                src={items[currentSlide].url}
                alt={items[currentSlide].alt}
                blurDataURL={items[currentSlide].blurDataURL}
                className={`w-full h-full transition-transform duration-500 ${
                  hoverEffect === 'zoom' ? 'group-hover/carousel:scale-105' : ''
                }`}
              />
              {enableLightbox && (
                <button
                  onClick={() => onImageClick(currentSlide)}
                  className="absolute top-3 right-3 p-2 rounded-full bg-black/40 text-white opacity-0 group-hover/carousel:opacity-100 transition-opacity backdrop-blur-sm"
                >
                  <ZoomIn className="h-4 w-4" />
                </button>
              )}
              {items[currentSlide].caption && (
                <div className="absolute inset-0 bg-gradient-to-t from-black/60 via-transparent to-transparent flex items-end">
                  <span className="text-white font-medium p-6 text-lg">{items[currentSlide].caption}</span>
                </div>
              )}
            </div>
          </motion.div>
        </AnimatePresence>
      </div>
      {/* Controls */}
      <button onClick={goPrev} className="absolute left-3 top-1/2 -translate-y-1/2 p-2 rounded-full bg-black/40 text-white opacity-0 group-hover/carousel:opacity-100 transition-opacity backdrop-blur-sm">
        <ChevronLeft className="h-5 w-5" />
      </button>
      <button onClick={goNext} className="absolute right-3 top-1/2 -translate-y-1/2 p-2 rounded-full bg-black/40 text-white opacity-0 group-hover/carousel:opacity-100 transition-opacity backdrop-blur-sm">
        <ChevronRight className="h-5 w-5" />
      </button>
      {/* Dots */}
      <div className="flex items-center justify-center gap-2 mt-4">
        {items.map((_, idx) => (
          <button
            key={idx}
            onClick={() => { setDirection(idx > currentSlide ? 1 : -1); setCurrentSlide(idx); startAutoplay(); }}
            className={`w-2 h-2 rounded-full transition-all ${
              idx === currentSlide ? 'bg-emerald-500 w-6' : 'bg-zinc-400 dark:bg-zinc-600 hover:bg-zinc-500'
            }`}
          />
        ))}
      </div>
    </div>
  );
}

// ========== Main Gallery Block ==========

export function GalleryBlockRender({ content }: { content: GalleryContent }) {
  const [lightboxOpen, setLightboxOpen] = useState(false);
  const [lightboxIndex, setLightboxIndex] = useState(0);

  const layout = content.layout || 'grid';
  const cols = content.columns || 3;
  const aspectRatio = content.aspectRatio || '4:3';
  const gap = content.gap || 'md';
  const hoverEffect = content.hoverEffect || 'zoom';
  const enableLightbox = content.enableLightbox !== false;

  // Grid columns class
  const gridColsClass = {
    2: 'md:grid-cols-2',
    3: 'md:grid-cols-2 lg:grid-cols-3',
    4: 'md:grid-cols-2 lg:grid-cols-4',
    5: 'md:grid-cols-2 lg:grid-cols-3 xl:grid-cols-5',
  }[cols] || 'md:grid-cols-2 lg:grid-cols-3';

  // Gap class
  const gapClass = { sm: 'gap-3', md: 'gap-6', lg: 'gap-8' }[gap] || 'gap-6';

  // Aspect ratio class
  const aspectClass = {
    original: '',
    square: 'aspect-square',
    '16:9': 'aspect-video',
    '4:3': 'aspect-[4/3]',
  }[aspectRatio] || 'aspect-[4/3]';

  // Hover class for image transform
  const hoverTransformClass = {
    zoom: 'group-hover:scale-110',
    overlay: 'group-hover:scale-105',
    grayscale: 'group-hover:brightness-110',
    none: '',
  }[hoverEffect] || 'group-hover:scale-110';

  const handleImageClick = (index: number) => {
    if (enableLightbox) {
      setLightboxIndex(index);
      setLightboxOpen(true);
    }
  };

  // Render hover overlay based on effect type
  const renderHoverOverlay = (item: GalleryContent['items'][0], idx: number) => (
    <>
      {/* Title/caption overlay on hover */}
      {(hoverEffect === 'overlay' || item.title || item.caption) && (
        <div className={`absolute inset-0 transition-opacity duration-300 flex flex-col justify-end p-4 ${
          hoverEffect === 'overlay'
            ? 'bg-gradient-to-t from-black/70 via-black/20 to-transparent opacity-0 group-hover:opacity-100'
            : 'bg-gradient-to-t from-black/50 via-transparent to-transparent opacity-0 group-hover:opacity-100'
        }`}>
          {item.title && (
            <span className="text-white font-semibold text-sm mb-0.5">{item.title}</span>
          )}
          {item.caption && (
            <span className="text-white/80 text-xs line-clamp-2">{item.caption}</span>
          )}
        </div>
      )}
      {/* Lightbox zoom indicator */}
      {enableLightbox && (
        <div className="absolute top-3 right-3 opacity-0 group-hover:opacity-100 transition-opacity">
          <div className="p-1.5 rounded-full bg-black/40 text-white backdrop-blur-sm">
            <ZoomIn className="h-3.5 w-3.5" />
          </div>
        </div>
      )}
      {/* Item number */}
      <div className="absolute bottom-3 left-3 opacity-0 group-hover:opacity-100 transition-opacity">
        <span className="text-[10px] text-white/60 bg-black/30 rounded-full px-2 py-0.5 backdrop-blur-sm font-mono">
          {idx + 1}
        </span>
      </div>
    </>
  );

  return (
    <section className="py-20 sm:py-28 bg-background">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        {content.title && (
          <motion.h2
            initial={{ opacity: 0, y: 20 }}
            whileInView={{ opacity: 1, y: 0 }}
            viewport={{ once: true }}
            className="text-3xl sm:text-4xl font-extrabold text-center mb-4"
          >
            {content.title}
          </motion.h2>
        )}
        {content.items && content.items.length > 0 && (
          <motion.p
            initial={{ opacity: 0 }}
            whileInView={{ opacity: 1 }}
            viewport={{ once: true }}
            className="text-center text-muted-foreground text-sm mb-16"
          >
            共 {content.items.length} 张图片 · {layout === 'masonry' ? '瀑布流' : layout === 'carousel' ? '轮播' : '网格'}布局
          </motion.p>
        )}

        {/* Carousel Layout */}
        {layout === 'carousel' ? (
          <CarouselLayout
            items={content.items || []}
            aspectClass={aspectClass || 'aspect-[4/3]'}
            hoverEffect={hoverEffect}
            enableLightbox={enableLightbox}
            onImageClick={handleImageClick}
          />
        ) : layout === 'masonry' ? (
          /* Masonry Layout */
          <div className={`columns-1 sm:columns-2 ${cols >= 3 ? 'md:columns-3' : ''} ${cols >= 4 ? 'lg:columns-4' : ''} ${cols >= 5 ? 'xl:columns-5' : ''}`}>
            {(content.items || []).map((item, idx) => (
              <motion.div
                key={idx}
                initial={{ opacity: 0, y: 20 }}
                whileInView={{ opacity: 1, y: 0 }}
                viewport={{ once: true }}
                transition={{ delay: idx * 0.05, duration: 0.5 }}
                className="group relative overflow-hidden rounded-2xl bg-muted cursor-pointer mb-6 break-inside-avoid"
                onClick={() => handleImageClick(idx)}
              >
                <BlurImage
                  src={item.url}
                  alt={item.alt}
                  blurDataURL={item.blurDataURL}
                  className={`w-full transition-transform duration-500 ${hoverTransformClass}`}
                  loading="lazy"
                />
                {renderHoverOverlay(item, idx)}
              </motion.div>
            ))}
          </div>
        ) : (
          /* Grid Layout (default) */
          <div className={`grid grid-cols-1 ${gridColsClass} ${gapClass}`}>
            {(content.items || []).map((item, idx) => (
              <motion.div
                key={idx}
                initial={{ opacity: 0, scale: 0.9 }}
                whileInView={{ opacity: 1, scale: 1 }}
                viewport={{ once: true }}
                transition={{ delay: idx * 0.1, duration: 0.5 }}
                className={`group relative overflow-hidden rounded-2xl bg-muted cursor-pointer ${aspectClass || 'aspect-[3/2]'}`}
                onClick={() => handleImageClick(idx)}
              >
                <BlurImage
                  src={item.url}
                  alt={item.alt}
                  blurDataURL={item.blurDataURL}
                  className={`w-full h-full transition-transform duration-500 ${hoverTransformClass}`}
                  style={aspectRatio === 'original' ? { aspectRatio: 'auto' } : undefined}
                  loading="lazy"
                />
                {renderHoverOverlay(item, idx)}
              </motion.div>
            ))}
          </div>
        )}
      </div>

      {/* Lightbox */}
      {lightboxOpen && enableLightbox && (
        <GalleryLightbox
          items={content.items || []}
          currentIndex={lightboxIndex}
          onClose={() => setLightboxOpen(false)}
          onIndexChange={setLightboxIndex}
        />
      )}
    </section>
  );
}
