'use client';

import { motion } from 'framer-motion';
import type { FeaturesContent } from '@/types';
import { Zap, Shield, Palette, Search, Smartphone, Headphones, Globe, Rocket, Lock, BarChart3, Users, Clock } from 'lucide-react';

const iconMap: Record<string, React.ElementType> = {
  Zap, Shield, Palette, Search, Smartphone, Headphones,
  Globe, Rocket, Lock, BarChart3, Users, Clock,
};

export function FeaturesBlockRender({ content }: { content: FeaturesContent }) {
  const cols = content.columns || 3;
  const gridCols = cols === 2 ? 'md:grid-cols-2' : cols === 4 ? 'md:grid-cols-2 lg:grid-cols-4' : 'md:grid-cols-2 lg:grid-cols-3';

  return (
    <section id="features" className="py-20 sm:py-28 bg-background">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={{ once: true }}
          transition={{ duration: 0.6 }}
          className="text-center mb-16"
        >
          <h2 className="text-3xl sm:text-4xl lg:text-5xl font-extrabold tracking-tight mb-4">
            {content.title}
          </h2>
          {content.subtitle && (
            <p className="text-lg text-muted-foreground max-w-2xl mx-auto">
              {content.subtitle}
            </p>
          )}
        </motion.div>

        <div className={`grid ${gridCols} gap-8`}>
          {content.features?.map((feature, idx) => {
            const IconComponent = iconMap[feature.icon] || Zap;
            return (
              <motion.div
                key={idx}
                initial={{ opacity: 0, y: 30 }}
                whileInView={{ opacity: 1, y: 0 }}
                viewport={{ once: true }}
                transition={{ delay: idx * 0.1, duration: 0.5 }}
                className="group relative p-8 rounded-2xl bg-card border border-border/50 hover:border-emerald-500/30 hover:shadow-lg hover:shadow-emerald-500/5 transition-all duration-300"
              >
                <div className="absolute inset-0 rounded-2xl bg-gradient-to-br from-emerald-500/5 to-transparent opacity-0 group-hover:opacity-100 transition-opacity" />
                <div className="relative z-10">
                  <div className="inline-flex items-center justify-center w-14 h-14 rounded-xl bg-emerald-500/10 text-emerald-600 mb-5 group-hover:scale-110 transition-transform duration-300">
                    <IconComponent className="h-7 w-7" />
                  </div>
                  <h3 className="text-xl font-bold mb-3">{feature.title}</h3>
                  <p className="text-muted-foreground leading-relaxed">{feature.description}</p>
                </div>
              </motion.div>
            );
          })}
        </div>
      </div>
    </section>
  );
}
