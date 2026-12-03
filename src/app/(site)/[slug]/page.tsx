'use client';

import { useEffect, useState } from 'react';
import { useParams } from 'next/navigation';
import { useAppStore } from '@/lib/store';
import { SiteHeader } from '@/components/preview/site-header';
import { SiteFooter } from '@/components/preview/site-footer';
import { renderBlock } from '@/components/blocks';
import { motion } from 'framer-motion';
import { FileQuestion } from 'lucide-react';
import { Button } from '@/components/ui/button';
import Link from 'next/link';
import type { PageData } from '@/types';

export default function SubPage() {
  const params = useParams();
  const slug = params.slug as string;
  const setCurrentPage = useAppStore((s) => s.setCurrentPage);
  const [page, setPage] = useState<PageData | null>(null);
  const [loading, setLoading] = useState(true);
  const [notFound, setNotFound] = useState(false);

  useEffect(() => {
    async function loadPage() {
      try {
        const res = await fetch(`/api/pages/slug/${slug}`);
        if (!res.ok) {
          setNotFound(true);
          return;
        }
        const data = await res.json();
        setPage(data);
        setCurrentPage(data);
      } catch {
        setNotFound(true);
      } finally {
        setLoading(false);
      }
    }
    if (slug) loadPage();
  }, [slug, setCurrentPage]);

  if (loading) {
    return (
      <div className="min-h-screen flex flex-col items-center justify-center bg-background">
        <div className="animate-spin w-8 h-8 border-2 border-emerald-500 border-t-transparent rounded-full" />
        <p className="mt-4 text-muted-foreground text-sm">加载中...</p>
      </div>
    );
  }

  if (notFound || !page) {
    return (
      <div className="min-h-screen flex flex-col">
        <SiteHeader />
        <div className="flex-1 flex flex-col items-center justify-center py-32 text-center">
          <div className="w-16 h-16 rounded-2xl bg-muted text-muted-foreground flex items-center justify-center mb-6">
            <FileQuestion className="h-8 w-8" />
          </div>
          <h2 className="text-2xl font-bold mb-2">页面未找到</h2>
          <p className="text-muted-foreground mb-6">您访问的页面不存在或尚未发布</p>
          <Link href="/">
            <Button className="bg-emerald-600 hover:bg-emerald-700 text-white">返回首页</Button>
          </Link>
        </div>
        <SiteFooter />
      </div>
    );
  }

  return (
    <div className="min-h-screen flex flex-col">
      <SiteHeader />
      <main className="flex-1">
        {page.blocks?.map((block) => (
          <motion.div
            key={block.id}
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            transition={{ duration: 0.3 }}
          >
            {renderBlock(block)}
          </motion.div>
        ))}
      </main>
      <SiteFooter />
    </div>
  );
}
