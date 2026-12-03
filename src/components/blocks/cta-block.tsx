'use client';

import { motion } from 'framer-motion';
import type { CTAContent } from '@/types';
import { ArrowRight } from 'lucide-react';

const bgMap: Record<string, string> = {
  gradient: 'bg-gradient-to-r from-emerald-600 via-teal-600 to-cyan-600 text-white',
  dark: 'bg-zinc-900 text-white',
  light: 'bg-emerald-50 dark:bg-emerald-950/30',
};

export function CTABlockRender({ content }: { content: CTAContent }) {
  const bg = bgMap[content.backgroundStyle] || bgMap.gradient;
  const isLight = content.backgroundStyle === 'light';

  return (
    <section className={`py-20 sm:py-24 ${bg}`}>
      <div className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8 text-center">
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={{ once: true }}
          transition={{ duration: 0.6 }}
        >
          <h2 className="text-3xl sm:text-4xl lg:text-5xl font-extrabold tracking-tight mb-4">
            {content.title}
          </h2>
          {content.subtitle && (
            <p className={`text-lg sm:text-xl mb-8 ${isLight ? 'text-muted-foreground' : 'text-white/80'}`}>
              {content.subtitle}
            </p>
          )}
          <a
            href={content.buttonUrl}
            className={`group inline-flex items-center justify-center px-10 py-5 rounded-xl font-bold text-lg shadow-lg transition-all duration-300 hover:scale-105 ${
              isLight
                ? 'bg-emerald-600 text-white hover:bg-emerald-700'
                : 'bg-white text-emerald-700 hover:shadow-xl'
            }`}
          >
            {content.buttonText}
            <ArrowRight className="ml-2 h-5 w-5 group-hover:translate-x-1 transition-transform" />
          </a>
        </motion.div>
      </div>
    </section>
  );
}
