'use client';

import { useEffect, useState, useCallback } from 'react';

interface ReadingProgressBarProps {
  articleId: string;
  className?: string;
}

function getSavedProgress(storageKey: string): number {
  try {
    const saved = localStorage.getItem(storageKey);
    if (saved) {
      const val = parseInt(saved, 10);
      if (!isNaN(val) && val >= 0 && val <= 100) {
        return val;
      }
    }
  } catch {
    // Ignore localStorage errors
  }
  return 0;
}

export function ReadingProgressBar({ articleId, className = '' }: ReadingProgressBarProps) {
  const storageKey = `reading-progress-${articleId}`;
  const [progress, setProgress] = useState(() => getSavedProgress(storageKey));

  const updateProgress = useCallback(() => {
    const articleEl = document.querySelector('.article-content');
    if (!articleEl) return;

    const rect = articleEl.getBoundingClientRect();
    const windowHeight = window.innerHeight;
    const contentHeight = rect.height;

    if (contentHeight <= 0) return;

    const scrolled = Math.max(0, -rect.top);
    const scrollableDistance = contentHeight - windowHeight;
    if (scrollableDistance <= 0) {
      setProgress(100);
      return;
    }

    const percentage = Math.min(100, Math.max(0, Math.round((scrolled / scrollableDistance) * 100)));
    setProgress(percentage);

    try {
      localStorage.setItem(storageKey, percentage.toString());
    } catch {
      // Ignore localStorage errors
    }
  }, [storageKey]);

  useEffect(() => {
    window.addEventListener('scroll', updateProgress, { passive: true });
    window.addEventListener('resize', updateProgress, { passive: true });
    // Initial calculation
    const timer = setTimeout(updateProgress, 500);
    return () => {
      window.removeEventListener('scroll', updateProgress);
      window.removeEventListener('resize', updateProgress);
      clearTimeout(timer);
    };
  }, [updateProgress]);

  if (progress <= 0) return null;

  return (
    <div className={`fixed top-0 left-0 right-0 z-[60] ${className}`}>
      <div
        className="h-[3px] bg-gradient-to-r from-emerald-500 to-teal-400 transition-all duration-150 ease-out"
        style={{ width: `${progress}%` }}
      />
      {progress > 0 && progress < 100 && (
        <div className="fixed top-3 right-4 z-[61] bg-background/80 backdrop-blur-sm border border-border/40 rounded-full px-2.5 py-0.5 text-[10px] font-medium text-muted-foreground shadow-sm">
          {progress}% 已读
        </div>
      )}
      {progress >= 100 && (
        <div className="fixed top-3 right-4 z-[61] bg-emerald-500/10 border border-emerald-500/20 rounded-full px-2.5 py-0.5 text-[10px] font-medium text-emerald-600 dark:text-emerald-400 shadow-sm">
          ✓ 已读完
        </div>
      )}
    </div>
  );
}
