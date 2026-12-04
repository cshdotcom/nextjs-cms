'use client';

import { useCallback, useEffect, useState } from 'react';
import { useRouter } from 'next/navigation';
import { Keyboard } from 'lucide-react';
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog';

/**
 * Global admin keyboard shortcuts.
 *
 * Sequences:
 *   ?     open this shortcuts help dialog
 *   g d   go to dashboard
 *   g a   go to articles
 *   g p   go to pages
 *   g m   go to media
 *   g c   go to comments
 *   g u   go to users
 *   g s   go to settings
 *   n a   new article (articles page hosts the "写文章" composer)
 *   /     focus the admin search input, if one exists on the page
 *   Esc   close dialogs (handled by Radix, pending sequence is also reset)
 *
 * Events originating from inputs / textareas / contenteditable are ignored so
 * typing never triggers navigation.
 */

const OPEN_SHORTCUTS_EVENT = 'admin:open-shortcuts';
const SEQUENCE_RESET_MS = 1000;

/** Second-key -> route mappings for the "g" (go) prefix. */
const GO_ROUTES: Record<string, string> = {
  d: '/admin/dashboard',
  a: '/admin/articles',
  p: '/admin/pages',
  m: '/admin/media',
  c: '/admin/comments',
  u: '/admin/users',
  s: '/admin/settings',
};

interface ShortcutEntry {
  keys: string[];
  label: string;
}

const SHORTCUT_GROUPS: Array<{ title: string; shortcuts: ShortcutEntry[] }> = [
  {
    title: '导航',
    shortcuts: [
      { keys: ['g', 'd'], label: '前往仪表盘' },
      { keys: ['g', 'a'], label: '前往文章管理' },
      { keys: ['g', 'p'], label: '前往页面管理' },
      { keys: ['g', 'm'], label: '前往媒体管理' },
      { keys: ['g', 'c'], label: '前往评论管理' },
      { keys: ['g', 'u'], label: '前往用户管理' },
      { keys: ['g', 's'], label: '前往站点设置' },
    ],
  },
  {
    title: '操作',
    shortcuts: [
      { keys: ['n', 'a'], label: '新建文章' },
      { keys: ['/'], label: '聚焦搜索框' },
      { keys: ['?'], label: '显示快捷键帮助' },
      { keys: ['Esc'], label: '关闭对话框' },
    ],
  },
];

function isTypingTarget(target: EventTarget | null): boolean {
  if (!target || !(target instanceof HTMLElement)) return false;
  const tag = target.tagName;
  if (tag === 'INPUT' || tag === 'TEXTAREA' || tag === 'SELECT') return true;
  return target.isContentEditable;
}

function Kbd({ children }: { children: React.ReactNode }) {
  return (
    <kbd className="inline-flex h-6 min-w-[24px] items-center justify-center rounded border border-zinc-700 bg-zinc-800 px-1.5 font-mono text-[11px] font-medium text-zinc-200 shadow-sm">
      {children}
    </kbd>
  );
}

/**
 * Invisible mount: registers the global keydown listener and renders the help
 * dialog. Mount ONCE per admin layout.
 */
export function KeyboardShortcuts() {
  const router = useRouter();
  const [open, setOpen] = useState(false);

  const openHelp = useCallback(() => setOpen(true), []);

  // Allow the hint button (rendered elsewhere) to open this dialog.
  useEffect(() => {
    window.addEventListener(OPEN_SHORTCUTS_EVENT, openHelp);
    return () => window.removeEventListener(OPEN_SHORTCUTS_EVENT, openHelp);
  }, [openHelp]);

  useEffect(() => {
    let pending: string | null = null;
    let resetTimer: ReturnType<typeof setTimeout> | null = null;

    const resetSequence = () => {
      pending = null;
      if (resetTimer) {
        clearTimeout(resetTimer);
        resetTimer = null;
      }
    };

    const onKeyDown = (event: KeyboardEvent) => {
      if (event.defaultPrevented) return;
      // Never hijack browser/system shortcuts.
      if (event.ctrlKey || event.metaKey || event.altKey) return;
      if (isTypingTarget(event.target)) return;

      const key = event.key.length === 1 ? event.key.toLowerCase() : event.key;

      // Esc resets any pending sequence; dialog closing is handled by Radix.
      if (key === 'Escape') {
        resetSequence();
        return;
      }

      // Continuation of a two-key sequence.
      if (pending === 'g') {
        resetSequence();
        const route = GO_ROUTES[key];
        if (route) {
          event.preventDefault();
          router.push(route);
        }
        return;
      }
      if (pending === 'n') {
        resetSequence();
        if (key === 'a') {
          event.preventDefault();
          router.push('/admin/articles');
        }
        return;
      }

      // Start of a two-key sequence.
      if (key === 'g' || key === 'n') {
        pending = key;
        resetTimer = setTimeout(resetSequence, SEQUENCE_RESET_MS);
        return;
      }

      if (key === '?') {
        event.preventDefault();
        setOpen(true);
        return;
      }

      if (key === '/') {
        const search = document.querySelector<HTMLElement>(
          '[data-admin-search], input[type="search"]'
        );
        if (search) {
          event.preventDefault();
          search.focus();
        }
      }
    };

    window.addEventListener('keydown', onKeyDown);
    return () => {
      window.removeEventListener('keydown', onKeyDown);
      resetSequence();
    };
  }, [router]);

  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogContent className="max-w-md bg-zinc-900 border-zinc-800 text-white">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2 text-white">
            <Keyboard className="h-5 w-5 text-emerald-400" />
            键盘快捷键
          </DialogTitle>
          <DialogDescription className="text-zinc-400">
            在后台任意页面使用以下快捷键（输入框内输入时不会触发）
          </DialogDescription>
        </DialogHeader>

        <div className="space-y-5">
          {SHORTCUT_GROUPS.map((group) => (
            <div key={group.title}>
              <h4 className="mb-2 text-xs font-semibold uppercase tracking-wider text-zinc-500">
                {group.title}
              </h4>
              <ul className="space-y-2">
                {group.shortcuts.map((shortcut) => (
                  <li
                    key={shortcut.label}
                    className="flex items-center justify-between gap-4 text-sm"
                  >
                    <span className="text-zinc-300">{shortcut.label}</span>
                    <span className="flex items-center gap-1">
                      {shortcut.keys.map((k, idx) => (
                        <span key={idx} className="flex items-center gap-1">
                          {idx > 0 && (
                            <span className="text-[10px] text-zinc-500">then</span>
                          )}
                          <Kbd>{k}</Kbd>
                        </span>
                      ))}
                    </span>
                  </li>
                ))}
              </ul>
            </div>
          ))}
        </div>
      </DialogContent>
    </Dialog>
  );
}

/**
 * Small "快捷键 ?" hint button. Can be rendered in multiple places; it merely
 * dispatches an event that the single <KeyboardShortcuts /> mount listens to.
 */
export function KeyboardShortcutsHint({ className = '' }: { className?: string }) {
  return (
    <button
      type="button"
      onClick={() => window.dispatchEvent(new Event(OPEN_SHORTCUTS_EVENT))}
      className={`inline-flex h-8 items-center gap-1 rounded-md border border-zinc-700 bg-zinc-800/60 px-2 text-[11px] text-zinc-400 transition-colors hover:bg-zinc-700 hover:text-zinc-200 ${className}`}
      title="键盘快捷键 (?)"
      aria-label="查看键盘快捷键"
    >
      <span>快捷键</span>
      <kbd className="rounded border border-zinc-600 bg-zinc-800 px-1 font-mono text-[10px] text-zinc-300">
        ?
      </kbd>
    </button>
  );
}
