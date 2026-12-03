'use client';

import { motion, useInView } from 'framer-motion';
import type { StatsContent } from '@/types';
import { useRef } from 'react';

function AnimatedNumber({ value, suffix }: { value: string; suffix?: string }) {
  const ref = useRef<HTMLSpanElement>(null);
  const isInView = useInView(ref, { once: true });
  const num = parseFloat(value);
  const isDecimal = value.includes('.');
  const isInvalid = isNaN(num);

  if (isInvalid) {
    return <span ref={ref}>{value}{suffix || ''}</span>;
  }

  return (
    <span ref={ref}>
      {isInView ? (
        <motion.span
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          transition={{ duration: 0.3 }}
        >
          {isDecimal ? num.toFixed(1) : Math.floor(num)}
          {suffix || ''}
        </motion.span>
      ) : (
        <>0{suffix || ''}</>
      )}
    </span>
  );
}

const bgMap: Record<string, string> = {
  default: 'bg-muted/50',
  dark: 'bg-zinc-900 text-white',
  gradient: 'bg-gradient-to-r from-emerald-600 to-teal-600 text-white',
};

export function StatsBlockRender({ content }: { content: StatsContent }) {
  const bg = bgMap[content.backgroundStyle] || bgMap.dark;
  const isDark = content.backgroundStyle !== 'default';

  return (
    <section className={`py-20 sm:py-24 ${bg}`}>
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        {content.title && (
          <motion.h2
            initial={{ opacity: 0, y: 20 }}
            whileInView={{ opacity: 1, y: 0 }}
            viewport={{ once: true }}
            className="text-3xl sm:text-4xl font-extrabold text-center mb-16"
          >
            {content.title}
          </motion.h2>
        )}
        <div className="grid grid-cols-2 lg:grid-cols-4 gap-8 sm:gap-12">
          {content.stats?.map((stat, idx) => (
            <motion.div
              key={idx}
              initial={{ opacity: 0, scale: 0.8 }}
              whileInView={{ opacity: 1, scale: 1 }}
              viewport={{ once: true }}
              transition={{ delay: idx * 0.15, duration: 0.5 }}
              className="text-center"
            >
              <div className="text-4xl sm:text-5xl lg:text-6xl font-extrabold mb-2">
                <AnimatedNumber value={stat.value} suffix={stat.suffix} />
              </div>
              <div className={`text-sm sm:text-base ${isDark ? 'text-white/70' : 'text-muted-foreground'}`}>
                {stat.label}
              </div>
            </motion.div>
          ))}
        </div>
      </div>
    </section>
  );
}
