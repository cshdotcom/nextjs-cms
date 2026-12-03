'use client';

import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { motion } from 'framer-motion';
import { Home, ArrowLeft, Search, FileText, BookOpen, Sparkles } from 'lucide-react';
import { useState } from 'react';

export default function NotFound() {
  const router = useRouter();
  const [searchQuery, setSearchQuery] = useState('');

  const handleSearch = (e: React.FormEvent) => {
    e.preventDefault();
    if (searchQuery.trim()) {
      router.push(`/search?q=${encodeURIComponent(searchQuery.trim())}`);
    }
  };

  return (
    <div className="min-h-screen bg-background flex items-center justify-center p-4 relative overflow-hidden">
      {/* Background decorations */}
      <div className="absolute inset-0 overflow-hidden pointer-events-none">
        <div className="absolute top-1/4 left-1/4 w-96 h-96 bg-emerald-500/5 rounded-full blur-3xl" />
        <div className="absolute bottom-1/4 right-1/4 w-96 h-96 bg-teal-500/5 rounded-full blur-3xl" />
        {/* Floating dots */}
        {[...Array(20)].map((_, i) => (
          <motion.div
            key={i}
            className="absolute w-1 h-1 rounded-full bg-emerald-500/20"
            style={{
              left: `${Math.random() * 100}%`,
              top: `${Math.random() * 100}%`,
            }}
            animate={{
              y: [0, -20, 0],
              opacity: [0.2, 0.5, 0.2],
            }}
            transition={{
              duration: 3 + Math.random() * 4,
              repeat: Infinity,
              delay: Math.random() * 2,
            }}
          />
        ))}
      </div>

      <div className="max-w-lg w-full text-center relative z-10">
        {/* Animated 404 */}
        <motion.div
          initial={{ scale: 0.5, opacity: 0 }}
          animate={{ scale: 1, opacity: 1 }}
          transition={{ type: 'spring', stiffness: 200, damping: 15 }}
          className="relative mb-8"
        >
          <div className="text-[120px] md:text-[160px] font-black leading-none bg-gradient-to-br from-emerald-500 via-teal-500 to-cyan-500 bg-clip-text text-transparent select-none">
            404
          </div>
          {/* Glowing effect behind 404 */}
          <div className="absolute inset-0 text-[120px] md:text-[160px] font-black leading-none bg-gradient-to-br from-emerald-500 via-teal-500 to-cyan-500 bg-clip-text text-transparent blur-2xl opacity-20 -z-10">
            404
          </div>
        </motion.div>

        {/* Animated subtitle */}
        <motion.div
          initial={{ y: 20, opacity: 0 }}
          animate={{ y: 0, opacity: 1 }}
          transition={{ delay: 0.2 }}
        >
          <h1 className="text-2xl md:text-3xl font-bold text-foreground mb-3">
            页面走丢了
          </h1>
          <p className="text-muted-foreground text-sm md:text-base mb-8 max-w-sm mx-auto leading-relaxed">
            您访问的页面不存在或已被移动。别担心，试试搜索您想找的内容，或者返回首页浏览。
          </p>
        </motion.div>

        {/* Search box */}
        <motion.form
          onSubmit={handleSearch}
          initial={{ y: 20, opacity: 0 }}
          animate={{ y: 0, opacity: 1 }}
          transition={{ delay: 0.3 }}
          className="mb-8"
        >
          <div className="flex gap-2 max-w-sm mx-auto">
            <div className="relative flex-1">
              <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
              <Input
                type="text"
                placeholder="搜索文章、页面..."
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                className="pl-9 h-10 border-border bg-background"
              />
            </div>
            <Button
              type="submit"
              className="bg-emerald-600 hover:bg-emerald-700 text-white h-10"
            >
              搜索
            </Button>
          </div>
        </motion.form>

        {/* Action buttons */}
        <motion.div
          initial={{ y: 20, opacity: 0 }}
          animate={{ y: 0, opacity: 1 }}
          transition={{ delay: 0.4 }}
          className="flex flex-col sm:flex-row gap-3 justify-center mb-10"
        >
          <Button
            variant="outline"
            onClick={() => router.back()}
            className="gap-2 border-border text-foreground hover:bg-accent"
          >
            <ArrowLeft className="h-4 w-4" />
            返回上页
          </Button>
          <Link href="/">
            <Button className="gap-2 bg-emerald-600 hover:bg-emerald-700 text-white w-full">
              <Home className="h-4 w-4" />
              回到首页
            </Button>
          </Link>
          <Link href="/blog">
            <Button variant="outline" className="gap-2 border-border text-foreground hover:bg-accent w-full">
              <BookOpen className="h-4 w-4" />
              浏览博客
            </Button>
          </Link>
        </motion.div>

        {/* Decorative illustration */}
        <motion.div
          initial={{ y: 30, opacity: 0 }}
          animate={{ y: 0, opacity: 1 }}
          transition={{ delay: 0.5, type: 'spring', stiffness: 100 }}
          className="relative"
        >
          <div className="flex items-center justify-center gap-6">
            {/* Paper icon */}
            <motion.div
              animate={{ y: [0, -8, 0] }}
              transition={{ duration: 3, repeat: Infinity, ease: 'easeInOut' }}
              className="w-16 h-16 rounded-2xl bg-gradient-to-br from-emerald-500/10 to-teal-500/10 border border-emerald-500/20 flex items-center justify-center"
            >
              <FileText className="h-7 w-7 text-emerald-500" />
            </motion.div>

            {/* Sparkle icon */}
            <motion.div
              animate={{ rotate: [0, 360], scale: [1, 1.1, 1] }}
              transition={{ duration: 8, repeat: Infinity, ease: 'linear' }}
              className="w-16 h-16 rounded-2xl bg-gradient-to-br from-teal-500/10 to-cyan-500/10 border border-teal-500/20 flex items-center justify-center"
            >
              <Sparkles className="h-7 w-7 text-teal-500" />
            </motion.div>

            {/* Book icon */}
            <motion.div
              animate={{ y: [0, -8, 0] }}
              transition={{ duration: 3, repeat: Infinity, ease: 'easeInOut', delay: 1.5 }}
              className="w-16 h-16 rounded-2xl bg-gradient-to-br from-cyan-500/10 to-blue-500/10 border border-cyan-500/20 flex items-center justify-center"
            >
              <BookOpen className="h-7 w-7 text-cyan-500" />
            </motion.div>
          </div>
        </motion.div>
      </div>
    </div>
  );
}
