'use client';

import { useState, useEffect } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { Cookie, X } from 'lucide-react';
import { Button } from '@/components/ui/button';

/**
 * Simple cookie consent banner at the bottom of the page.
 * Dismiss is stored in localStorage so it only appears once.
 */
export function CookieConsent() {
  const [visible, setVisible] = useState(false);

  useEffect(() => {
    // Check if user has already dismissed
    const dismissed = localStorage.getItem('cookie-consent-dismissed');
    if (!dismissed) {
      // Small delay so it doesn't appear immediately on page load
      const timer = setTimeout(() => setVisible(true), 2000);
      return () => clearTimeout(timer);
    }
  }, []);

  const handleDismiss = () => {
    localStorage.setItem('cookie-consent-dismissed', 'true');
    setVisible(false);
  };

  return (
    <AnimatePresence>
      {visible && (
        <motion.div
          initial={{ opacity: 0, y: 40 }}
          animate={{ opacity: 1, y: 0 }}
          exit={{ opacity: 0, y: 40 }}
          transition={{ duration: 0.3, ease: 'easeOut' }}
          className="fixed bottom-0 left-0 right-0 z-[60] p-4 sm:p-6"
        >
          <div className="max-w-4xl mx-auto bg-background/95 backdrop-blur-xl border border-border/60 rounded-xl shadow-lg shadow-black/10 dark:shadow-black/30 p-4 sm:p-5">
            <div className="flex flex-col sm:flex-row items-start sm:items-center gap-3 sm:gap-4">
              <div className="flex items-start gap-3 flex-1 min-w-0">
                <div className="w-9 h-9 rounded-lg bg-emerald-500/10 flex items-center justify-center shrink-0 mt-0.5">
                  <Cookie className="h-4.5 w-4.5 text-emerald-600 dark:text-emerald-400" />
                </div>
                <div className="min-w-0">
                  <p className="text-sm font-medium text-foreground">我们使用 Cookie</p>
                  <p className="text-xs text-muted-foreground mt-0.5 leading-relaxed">
                    本网站使用 Cookie 来提供更好的浏览体验和内容推荐。继续浏览即表示您同意我们的 Cookie 使用政策。
                  </p>
                </div>
              </div>
              <div className="flex items-center gap-2 shrink-0 w-full sm:w-auto">
                <Button
                  size="sm"
                  onClick={handleDismiss}
                  className="bg-emerald-600 hover:bg-emerald-700 text-white text-xs h-8 px-4 flex-1 sm:flex-initial"
                >
                  我知道了
                </Button>
                <Button
                  variant="ghost"
                  size="sm"
                  onClick={handleDismiss}
                  className="text-muted-foreground h-8 w-8 p-0 shrink-0"
                  aria-label="关闭"
                >
                  <X className="h-4 w-4" />
                </Button>
              </div>
            </div>
          </div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}
