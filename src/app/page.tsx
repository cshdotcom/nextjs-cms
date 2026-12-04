'use client';

import { useEffect, useState } from 'react';
import { useSession } from 'next-auth/react';
import { useAppStore } from '@/lib/store';
import { SiteHeader } from '@/components/preview/site-header';
import { SiteFooter } from '@/components/preview/site-footer';
import { AnnouncementBanner } from '@/components/admin/announcement-banner';
import { EditorPanel } from '@/components/editor/editor-panel';
import { renderBlock } from '@/components/blocks';
import { motion, AnimatePresence } from 'framer-motion';
import { Edit3, Loader2 } from 'lucide-react';
import { Button } from '@/components/ui/button';

const EDIT_ROLES = ['superadmin', 'admin', 'editor', 'author', 'contributor'];

export default function Home() {
  const { data: session } = useSession();
  const canEdit = EDIT_ROLES.includes((session?.user as { role?: string } | undefined)?.role ?? '');
  const mode = useAppStore((s) => s.mode);
  const currentPage = useAppStore((s) => s.currentPage);
  const setCurrentPage = useAppStore((s) => s.setCurrentPage);
  const isLoading = useAppStore((s) => s.isLoading);
  const setIsLoading = useAppStore((s) => s.setIsLoading);
  const toggleMode = useAppStore((s) => s.toggleMode);
  const [initialized, setInitialized] = useState(false);

  useEffect(() => {
    async function initData() {
      try {
        // Seed if needed
        const seedRes = await fetch('/api/seed', { method: 'POST' });
        const seedData = await seedRes.json();

        // Load pages
        const pagesRes = await fetch('/api/pages');
        const pages = await pagesRes.json();

        if (pages.length > 0) {
          const home = pages.find((p: { slug: string }) => p.slug === 'home') || pages[0];
          setCurrentPage(home);
        } else if (seedData) {
          setCurrentPage(seedData);
        }
      } catch (err) {
        console.error('Failed to initialize:', err);
      } finally {
        setIsLoading(false);
        setInitialized(true);
      }
    }
    initData();
  }, [setCurrentPage, setIsLoading]);

  // Auto-save with debounce
  const isDirty = useAppStore((s) => s.isDirty);
  const saveToServer = useAppStore((s) => s.saveToServer);

  useEffect(() => {
    if (!isDirty || !currentPage) return;
    const timer = setTimeout(() => {
      saveToServer();
    }, 3000);
    return () => clearTimeout(timer);
  }, [isDirty, currentPage, saveToServer]);

  if (!initialized || isLoading) {
    return (
      <div className="min-h-screen flex flex-col items-center justify-center bg-background">
        <motion.div
          animate={{ rotate: 360 }}
          transition={{ repeat: Infinity, duration: 1, ease: 'linear' }}
        >
          <div className="w-12 h-12 rounded-xl bg-gradient-to-br from-emerald-500 to-teal-600 flex items-center justify-center">
            <span className="text-white font-bold text-lg">Z</span>
          </div>
        </motion.div>
        <p className="mt-4 text-muted-foreground text-sm">加载中...</p>
      </div>
    );
  }

  if (mode === 'editor') {
    return <EditorPanel />;
  }

  // Preview mode
  return (
    <div className="min-h-screen flex flex-col">
      <AnnouncementBanner />
      <SiteHeader onEditClick={toggleMode} />
      <main className="flex-1">
        <AnimatePresence>
          {currentPage?.blocks?.map((block) => (
            <motion.div
              key={block.id}
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              transition={{ duration: 0.3 }}
            >
              {renderBlock(block)}
            </motion.div>
          ))}
        </AnimatePresence>
        {(!currentPage || currentPage.blocks.length === 0) && (
          <div className="flex flex-col items-center justify-center py-32 text-center">
            <div className="w-16 h-16 rounded-2xl bg-emerald-500/10 text-emerald-600 flex items-center justify-center mb-6">
              <Edit3 className="h-8 w-8" />
            </div>
            <h2 className="text-2xl font-bold mb-2">开始设计你的网站</h2>
            <p className="text-muted-foreground mb-6 max-w-md">
              点击编辑按钮，使用可视化编辑器创建你的企业网站内容
            </p>
            {canEdit && (
              <Button onClick={toggleMode} className="gap-2 bg-emerald-600 hover:bg-emerald-700 text-white">
                <Edit3 className="h-4 w-4" />
                开始编辑
              </Button>
            )}
          </div>
        )}
      </main>
      <SiteFooter />

      {/* Floating edit button - only for privileged roles */}
      {canEdit && currentPage && currentPage.blocks.length > 0 && (
        <motion.div
          initial={{ scale: 0, opacity: 0 }}
          animate={{ scale: 1, opacity: 1 }}
          transition={{ delay: 1, type: 'spring', stiffness: 200 }}
          className="fixed bottom-6 right-6 z-40"
        >
          <Button
            onClick={toggleMode}
            size="lg"
            className="rounded-full shadow-lg shadow-emerald-500/25 bg-emerald-600 hover:bg-emerald-700 text-white gap-2 h-14 px-6"
          >
            <Edit3 className="h-5 w-5" />
            编辑网站
          </Button>
        </motion.div>
      )}
    </div>
  );
}
