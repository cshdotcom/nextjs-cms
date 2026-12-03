'use client';

import { useState, useEffect } from 'react';
import { X, Info, AlertTriangle, AlertCircle } from 'lucide-react';
import { motion, AnimatePresence } from 'framer-motion';

interface Announcement {
  id: string;
  title: string;
  content: string;
  type: string;
}

const TYPE_STYLES: Record<string, { bg: string; border: string; text: string; icon: React.ComponentType<{ className?: string }> }> = {
  info: {
    bg: 'bg-sky-500/10',
    border: 'border-sky-500/20',
    text: 'text-sky-400',
    icon: Info,
  },
  warning: {
    bg: 'bg-amber-500/10',
    border: 'border-amber-500/20',
    text: 'text-amber-400',
    icon: AlertTriangle,
  },
  urgent: {
    bg: 'bg-red-500/10',
    border: 'border-red-500/20',
    text: 'text-red-400',
    icon: AlertCircle,
  },
};

export function AnnouncementBanner() {
  const [announcements, setAnnouncements] = useState<Announcement[]>([]);
  const [dismissedIds, setDismissedIds] = useState<Set<string>>(() => {
    try {
      const stored = sessionStorage.getItem('dismissed_announcements');
      if (stored) {
        return new Set(JSON.parse(stored));
      }
    } catch {
      // Ignore
    }
    return new Set();
  });

  useEffect(() => {
    // Fetch active announcements
    fetch('/api/announcements')
      .then((res) => res.ok ? res.json() : null)
      .then((data) => {
        if (data?.data) {
          setAnnouncements(data.data);
        }
      })
      .catch(() => {
        // Silently ignore
      });
  }, []);

  const dismiss = (id: string) => {
    setDismissedIds((prev) => {
      const next = new Set(prev);
      next.add(id);
      try {
        sessionStorage.setItem('dismissed_announcements', JSON.stringify([...next]));
      } catch {
        // Ignore
      }
      return next;
    });
  };

  const visibleAnnouncements = announcements.filter((a) => !dismissedIds.has(a.id));

  if (visibleAnnouncements.length === 0) return null;

  return (
    <div className="space-y-0">
      <AnimatePresence>
        {visibleAnnouncements.map((announcement) => {
          const style = TYPE_STYLES[announcement.type] || TYPE_STYLES.info;
          const Icon = style.icon;

          return (
            <motion.div
              key={announcement.id}
              initial={{ opacity: 0, height: 0 }}
              animate={{ opacity: 1, height: 'auto' }}
              exit={{ opacity: 0, height: 0 }}
              className={`${style.bg} border-b ${style.border} px-4 py-2.5 flex items-center gap-3`}
            >
              <Icon className={`h-4 w-4 shrink-0 ${style.text}`} />
              <div className="flex-1 min-w-0">
                <span className={`text-sm font-medium ${style.text}`}>{announcement.title}</span>
                {announcement.content && (
                  <span className="text-sm text-zinc-400 ml-2">{announcement.content}</span>
                )}
              </div>
              <button
                onClick={() => dismiss(announcement.id)}
                className={`shrink-0 p-0.5 rounded hover:bg-white/5 transition-colors ${style.text}`}
                aria-label="关闭公告"
              >
                <X className="h-3.5 w-3.5" />
              </button>
            </motion.div>
          );
        })}
      </AnimatePresence>
    </div>
  );
}
