'use client';

import { useState, useEffect, useCallback } from 'react';
import { X, ZoomIn, ChevronLeft, ChevronRight } from 'lucide-react';
import { motion, AnimatePresence } from 'framer-motion';

interface ImageLightboxProps {
  src: string;
  alt?: string;
  onClose: () => void;
  images?: string[];
  currentIndex?: number;
  onNavigate?: (index: number) => void;
}

export function ImageLightbox({ src, alt = '', onClose, images, currentIndex = 0, onNavigate }: ImageLightboxProps) {
  const [scale, setScale] = useState(1);

  const handleKeyDown = useCallback((e: KeyboardEvent) => {
    if (e.key === 'Escape') onClose();
    if (e.key === 'ArrowLeft' && images && onNavigate) {
      onNavigate(currentIndex > 0 ? currentIndex - 1 : (images.length - 1));
    }
    if (e.key === 'ArrowRight' && images && onNavigate) {
      onNavigate(currentIndex < images.length - 1 ? currentIndex + 1 : 0);
    }
    if (e.key === '+' || e.key === '=') setScale(s => Math.min(3, s + 0.25));
    if (e.key === '-') setScale(s => Math.max(0.5, s - 0.25));
    if (e.key === '0') setScale(1);
  }, [onClose, images, currentIndex, onNavigate]);

  useEffect(() => {
    document.addEventListener('keydown', handleKeyDown);
    document.body.style.overflow = 'hidden';
    return () => {
      document.removeEventListener('keydown', handleKeyDown);
      document.body.style.overflow = '';
    };
  }, [handleKeyDown]);

  return (
    <motion.div
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      exit={{ opacity: 0 }}
      transition={{ duration: 0.2 }}
      className="fixed inset-0 z-[100] flex items-center justify-center bg-black/90 backdrop-blur-sm"
      onClick={onClose}
    >
      {/* Close button */}
      <button
        onClick={onClose}
        className="absolute top-4 right-4 z-10 w-10 h-10 rounded-full bg-white/10 hover:bg-white/20 text-white flex items-center justify-center transition-colors"
      >
        <X className="h-5 w-5" />
      </button>

      {/* Image counter */}
      {images && images.length > 1 && (
        <div className="absolute top-4 left-4 z-10 px-3 py-1.5 rounded-full bg-white/10 text-white text-sm">
          {currentIndex + 1} / {images.length}
        </div>
      )}

      {/* Navigation arrows */}
      {images && images.length > 1 && (
        <>
          <button
            onClick={(e) => { e.stopPropagation(); onNavigate?.(currentIndex > 0 ? currentIndex - 1 : images.length - 1); }}
            className="absolute left-4 z-10 w-10 h-10 rounded-full bg-white/10 hover:bg-white/20 text-white flex items-center justify-center transition-colors"
          >
            <ChevronLeft className="h-5 w-5" />
          </button>
          <button
            onClick={(e) => { e.stopPropagation(); onNavigate?.(currentIndex < images.length - 1 ? currentIndex + 1 : 0); }}
            className="absolute right-4 z-10 w-10 h-10 rounded-full bg-white/10 hover:bg-white/20 text-white flex items-center justify-center transition-colors"
          >
            <ChevronRight className="h-5 w-5" />
          </button>
        </>
      )}

      {/* Main image */}
      <motion.div
        initial={{ scale: 0.9, opacity: 0 }}
        animate={{ scale: 1, opacity: 1 }}
        exit={{ scale: 0.9, opacity: 0 }}
        transition={{ duration: 0.2 }}
        className="relative max-w-[90vw] max-h-[90vh]"
        onClick={(e) => e.stopPropagation()}
      >
        <img
          src={src}
          alt={alt}
          className="max-w-full max-h-[85vh] object-contain rounded-lg shadow-2xl transition-transform duration-200"
          style={{ transform: `scale(${scale})` }}
          onDoubleClick={() => setScale(s => s === 1 ? 2 : 1)}
        />
      </motion.div>

      {/* Zoom controls */}
      <div className="absolute bottom-4 left-1/2 -translate-x-1/2 flex items-center gap-2 px-4 py-2 rounded-full bg-white/10 backdrop-blur-sm">
        <button onClick={() => setScale(s => Math.max(0.5, s - 0.25))} className="text-white text-sm hover:text-emerald-300 transition-colors">-</button>
        <span className="text-white/70 text-xs min-w-[3rem] text-center">{Math.round(scale * 100)}%</span>
        <button onClick={() => setScale(s => Math.min(3, s + 0.25))} className="text-white text-sm hover:text-emerald-300 transition-colors">+</button>
        <button onClick={() => setScale(1)} className="text-white/70 text-xs hover:text-white transition-colors ml-2">重置</button>
      </div>
    </motion.div>
  );
}

// Hook to set up image click handlers on article content
export function useImageLightbox() {
  const [lightboxOpen, setLightboxOpen] = useState(false);
  const [lightboxSrc, setLightboxSrc] = useState('');
  const [lightboxAlt, setLightboxAlt] = useState('');
  const [allImages, setAllImages] = useState<string[]>([]);
  const [currentImageIndex, setCurrentImageIndex] = useState(0);

  useEffect(() => {
    const setupImageClicks = () => {
      const container = document.querySelector('.article-content');
      if (!container) return;

      const images = container.querySelectorAll('img');
      const srcs: string[] = [];

      images.forEach((img) => {
        srcs.push(img.src);
        img.style.cursor = 'zoom-in';
        img.onclick = () => {
          const idx = srcs.indexOf(img.src);
          setLightboxSrc(img.src);
          setLightboxAlt(img.alt || '');
          setAllImages(srcs);
          setCurrentImageIndex(idx >= 0 ? idx : 0);
          setLightboxOpen(true);
        };
      });
    };

    const timer = setTimeout(setupImageClicks, 500);
    return () => clearTimeout(timer);
  }, []);

  const lightboxElement = lightboxOpen ? (
    <AnimatePresence>
      <ImageLightbox
        src={lightboxSrc}
        alt={lightboxAlt}
        onClose={() => setLightboxOpen(false)}
        images={allImages}
        currentIndex={currentImageIndex}
        onNavigate={(idx) => {
          setCurrentImageIndex(idx);
          setLightboxSrc(allImages[idx]);
        }}
      />
    </AnimatePresence>
  ) : null;

  return { lightboxElement };
}
