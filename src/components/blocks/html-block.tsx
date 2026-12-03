'use client';

import { motion } from 'framer-motion';
import type { HTMLContent } from '@/types';

export function HTMLBlockRender({ content }: { content: HTMLContent }) {
  return (
    <section className="py-8 bg-background">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <motion.div
          initial={{ opacity: 0 }}
          whileInView={{ opacity: 1 }}
          viewport={{ once: true }}
          dangerouslySetInnerHTML={{ __html: content.content }}
        />
      </div>
    </section>
  );
}
