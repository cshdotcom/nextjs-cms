'use client';

import { motion } from 'framer-motion';
import type { HeroContent } from '@/types';
import { ArrowRight, ChevronDown } from 'lucide-react';

const bgStyles: Record<string, string> = {
  gradient1: 'bg-gradient-to-br from-emerald-600 via-teal-600 to-cyan-700',
  gradient2: 'bg-gradient-to-br from-violet-700 via-purple-600 to-fuchsia-600',
  gradient3: 'bg-gradient-to-br from-amber-500 via-orange-500 to-red-500',
  gradient4: 'bg-gradient-to-br from-slate-800 via-zinc-800 to-neutral-900',
};

export function HeroBlockRender({ content }: { content: HeroContent }) {
  const bg = bgStyles[content.backgroundStyle] || bgStyles.gradient1;
  const isCenter = content.alignment === 'center';

  return (
    <section className={`relative overflow-hidden ${bg} text-white`}>
      {/* Decorative elements */}
      <div className="absolute inset-0 overflow-hidden pointer-events-none">
        <div className="absolute -top-40 -right-40 w-80 h-80 bg-white/10 rounded-full blur-3xl" />
        <div className="absolute -bottom-40 -left-40 w-96 h-96 bg-white/5 rounded-full blur-3xl" />
        <div className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 w-[600px] h-[600px] bg-white/5 rounded-full blur-3xl" />
        {/* Grid pattern */}
        <div className="absolute inset-0 opacity-10" style={{
          backgroundImage: 'radial-gradient(circle at 1px 1px, rgba(255,255,255,0.3) 1px, transparent 0)',
          backgroundSize: '40px 40px',
        }} />
      </div>

      <div className="relative z-10 max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-24 sm:py-32 lg:py-40">
        <motion.div
          initial={{ opacity: 0, y: 30 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.8, ease: 'easeOut' }}
          className={`flex flex-col ${isCenter ? 'items-center text-center' : 'items-start text-left'}`}
        >
          <motion.div
            initial={{ opacity: 0, scale: 0.9 }}
            animate={{ opacity: 1, scale: 1 }}
            transition={{ delay: 0.1, duration: 0.5 }}
            className="inline-flex items-center px-4 py-1.5 rounded-full bg-white/15 backdrop-blur-sm border border-white/20 text-sm font-medium mb-8"
          >
            <span className="w-2 h-2 rounded-full bg-emerald-300 mr-2 animate-pulse" />
            企业级数字化解决方案
          </motion.div>

          <h1 className="text-4xl sm:text-5xl lg:text-7xl font-extrabold tracking-tight leading-tight mb-6 max-w-4xl">
            {content.title}
          </h1>
          <p className="text-lg sm:text-xl lg:text-2xl text-white/80 max-w-2xl mb-10 leading-relaxed">
            {content.subtitle}
          </p>

          <div className={`flex flex-col sm:flex-row gap-4 ${isCenter ? 'justify-center' : ''}`}>
            <a
              href={content.buttonUrl}
              className="group inline-flex items-center justify-center px-8 py-4 rounded-xl bg-white text-emerald-700 font-bold text-lg shadow-lg shadow-black/20 hover:shadow-xl hover:scale-105 transition-all duration-300"
            >
              {content.buttonText}
              <ArrowRight className="ml-2 h-5 w-5 group-hover:translate-x-1 transition-transform" />
            </a>
            {content.secondaryButtonText && (
              <a
                href={content.secondaryButtonUrl || '#'}
                className="inline-flex items-center justify-center px-8 py-4 rounded-xl border-2 border-white/30 text-white font-semibold text-lg hover:bg-white/10 backdrop-blur-sm transition-all duration-300"
              >
                {content.secondaryButtonText}
              </a>
            )}
          </div>
        </motion.div>
      </div>

      {/* Scroll indicator */}
      <div className="absolute bottom-8 left-1/2 -translate-x-1/2 z-10">
        <motion.div
          animate={{ y: [0, 8, 0] }}
          transition={{ repeat: Infinity, duration: 2, ease: 'easeInOut' }}
        >
          <ChevronDown className="h-6 w-6 text-white/50" />
        </motion.div>
      </div>
    </section>
  );
}
