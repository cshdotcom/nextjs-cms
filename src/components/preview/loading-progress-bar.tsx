'use client';

import { useEffect, useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';

/**
 * NProgress-style loading progress bar at the top of the page.
 * Uses framer-motion for smooth animations.
 * Triggers on route changes detected via navigation events.
 */
export function LoadingProgressBar() {
  const [loading, setLoading] = useState(false);
  const [progress, setProgress] = useState(0);

  useEffect(() => {
    let timeout: ReturnType<typeof setTimeout>;
    let progressInterval: ReturnType<typeof setInterval>;

    const startLoading = () => {
      setLoading(true);
      setProgress(0);

      // Simulate incremental progress
      let currentProgress = 0;
      progressInterval = setInterval(() => {
        currentProgress += Math.random() * 15;
        if (currentProgress >= 80) {
          currentProgress = 80;
          clearInterval(progressInterval);
        }
        setProgress(currentProgress);
      }, 200);
    };

    const stopLoading = () => {
      clearInterval(progressInterval);
      setProgress(100);
      timeout = setTimeout(() => {
        setLoading(false);
        setProgress(0);
      }, 300);
    };

    // Listen for clicks on internal links to trigger the progress bar
    const handleClick = (e: MouseEvent) => {
      const target = e.target as HTMLElement;
      const anchor = target.closest('a');
      if (anchor) {
        const href = anchor.getAttribute('href');
        // Only trigger for internal links (not external, not #, not mailto/tel)
        if (
          href &&
          !href.startsWith('http') &&
          !href.startsWith('#') &&
          !href.startsWith('mailto:') &&
          !href.startsWith('tel:') &&
          !href.startsWith('/api/')
        ) {
          startLoading();
          // Stop after a reasonable time (navigation will handle it)
          setTimeout(stopLoading, 1500);
        }
      }
    };

    // Also detect browser back/forward navigation
    const handlePopState = () => {
      startLoading();
      setTimeout(stopLoading, 500);
    };

    // Use MutationObserver to detect when new content is loaded
    const handleVisibilityChange = () => {
      if (document.visibilityState === 'visible' && loading) {
        stopLoading();
      }
    };

    document.addEventListener('click', handleClick);
    window.addEventListener('popstate', handlePopState);
    document.addEventListener('visibilitychange', handleVisibilityChange);

    return () => {
      document.removeEventListener('click', handleClick);
      window.removeEventListener('popstate', handlePopState);
      document.removeEventListener('visibilitychange', handleVisibilityChange);
      clearTimeout(timeout);
      clearInterval(progressInterval);
    };
  }, [loading]);

  return (
    <AnimatePresence>
      {loading && (
        <motion.div
          className="fixed top-0 left-0 right-0 z-[100] h-[2px]"
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          transition={{ duration: 0.15 }}
        >
          <motion.div
            className="h-full bg-gradient-to-r from-emerald-500 via-teal-400 to-emerald-500 shadow-[0_0_8px_rgba(16,185,129,0.5)]"
            initial={{ width: '0%' }}
            animate={{ width: `${progress}%` }}
            transition={{ duration: 0.2, ease: 'easeOut' }}
          />
          {/* Subtle shimmer effect on the progress bar */}
          <div
            className="absolute top-0 right-0 h-full w-20 bg-gradient-to-r from-transparent via-white/30 to-transparent animate-pulse"
            style={{ left: `${Math.max(0, progress - 10)}%` }}
          />
        </motion.div>
      )}
    </AnimatePresence>
  );
}
