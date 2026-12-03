'use client';

import { useState, useMemo } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { Search, Tag, X } from 'lucide-react';
import type { FAQContent } from '@/types';
import { Accordion, AccordionContent, AccordionItem, AccordionTrigger } from '@/components/ui/accordion';
import { Badge } from '@/components/ui/badge';
import { Input } from '@/components/ui/input';

// ========== Category Badge Colors ==========

const CATEGORY_COLORS: Record<string, string> = {
  '通用': 'bg-emerald-100 text-emerald-700 dark:bg-emerald-900/30 dark:text-emerald-400',
  '技术': 'bg-blue-100 text-blue-700 dark:bg-blue-900/30 dark:text-blue-400',
  '安全': 'bg-red-100 text-red-700 dark:bg-red-900/30 dark:text-red-400',
  '服务': 'bg-amber-100 text-amber-700 dark:bg-amber-900/30 dark:text-amber-400',
  '价格': 'bg-purple-100 text-purple-700 dark:bg-purple-900/30 dark:text-purple-400',
  '产品': 'bg-cyan-100 text-cyan-700 dark:bg-cyan-900/30 dark:text-cyan-400',
};

const DEFAULT_CATEGORY_COLOR = 'bg-zinc-100 text-zinc-700 dark:bg-zinc-800 dark:text-zinc-400';

function getCategoryColor(category?: string): string {
  if (!category) return DEFAULT_CATEGORY_COLOR;
  return CATEGORY_COLORS[category] || DEFAULT_CATEGORY_COLOR;
}

// ========== Component ==========

export function FAQBlockRender({ content }: { content: FAQContent }) {
  const [searchQuery, setSearchQuery] = useState('');
  const [activeCategory, setActiveCategory] = useState<string | null>(null);

  // Extract unique categories from items
  const categories = useMemo(() => {
    const cats = new Set<string>();
    content.items?.forEach(item => {
      if (item.category) cats.add(item.category);
    });
    return Array.from(cats);
  }, [content.items]);

  // Filter items by search and category
  const filteredItems = useMemo(() => {
    let items = content.items || [];
    if (activeCategory) {
      items = items.filter(item => item.category === activeCategory);
    }
    if (searchQuery.trim()) {
      const q = searchQuery.toLowerCase().trim();
      items = items.filter(
        item =>
          item.question.toLowerCase().includes(q) ||
          item.answer.toLowerCase().includes(q)
      );
    }
    return items;
  }, [content.items, searchQuery, activeCategory]);

  const hasCategories = categories.length > 0;

  return (
    <section className="py-20 sm:py-28 bg-background">
      <div className="max-w-3xl mx-auto px-4 sm:px-6 lg:px-8">
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={{ once: true }}
          className="text-center mb-12"
        >
          <h2 className="text-3xl sm:text-4xl font-extrabold tracking-tight mb-4">
            {content.title}
          </h2>
          {content.subtitle && (
            <p className="text-lg text-muted-foreground">{content.subtitle}</p>
          )}
        </motion.div>

        {/* Search bar */}
        <motion.div
          initial={{ opacity: 0, y: 10 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={{ once: true }}
          transition={{ delay: 0.1 }}
          className="relative mb-6"
        >
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
          <Input
            type="text"
            placeholder="搜索问题..."
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            className="pl-10 pr-10 h-11 rounded-xl border-border/50 bg-muted/30 focus:border-emerald-500/50 focus:ring-emerald-500/20 transition-colors"
          />
          {searchQuery && (
            <button
              onClick={() => setSearchQuery('')}
              className="absolute right-3 top-1/2 -translate-y-1/2 p-1 rounded-full hover:bg-muted text-muted-foreground hover:text-foreground transition-colors"
            >
              <X className="h-3.5 w-3.5" />
            </button>
          )}
        </motion.div>

        {/* Category filters */}
        {hasCategories && (
          <motion.div
            initial={{ opacity: 0, y: 10 }}
            whileInView={{ opacity: 1, y: 0 }}
            viewport={{ once: true }}
            transition={{ delay: 0.15 }}
            className="flex items-center gap-2 flex-wrap mb-8"
          >
            <Tag className="h-3.5 w-3.5 text-muted-foreground shrink-0" />
            <button
              onClick={() => setActiveCategory(null)}
              className={`text-xs px-3 py-1.5 rounded-full transition-all font-medium ${
                !activeCategory
                  ? 'bg-emerald-100 text-emerald-700 dark:bg-emerald-900/30 dark:text-emerald-400 shadow-sm'
                  : 'bg-muted/50 text-muted-foreground hover:bg-muted hover:text-foreground'
              }`}
            >
              全部
            </button>
            {categories.map(category => (
              <button
                key={category}
                onClick={() => setActiveCategory(activeCategory === category ? null : category)}
                className={`text-xs px-3 py-1.5 rounded-full transition-all font-medium ${
                  activeCategory === category
                    ? getCategoryColor(category) + ' shadow-sm'
                    : 'bg-muted/50 text-muted-foreground hover:bg-muted hover:text-foreground'
                }`}
              >
                {category}
              </button>
            ))}
          </motion.div>
        )}

        {/* FAQ Items */}
        <motion.div
          initial={{ opacity: 0 }}
          whileInView={{ opacity: 1 }}
          viewport={{ once: true }}
          transition={{ delay: 0.2 }}
        >
          {filteredItems.length > 0 ? (
            <Accordion type="single" collapsible className="space-y-3">
              {filteredItems.map((item, idx) => (
                <motion.div
                  key={`${item.question}-${idx}`}
                  initial={{ opacity: 0, y: 8 }}
                  animate={{ opacity: 1, y: 0 }}
                  transition={{ delay: idx * 0.03, duration: 0.3 }}
                >
                  <AccordionItem
                    value={`item-${idx}`}
                    className="border border-border/50 rounded-xl px-6 data-[state=open]:border-emerald-500/30 data-[state=open]:shadow-sm data-[state=open]:shadow-emerald-500/5 transition-all hover:border-border"
                  >
                    <AccordionTrigger className="text-left font-semibold hover:no-underline py-5 text-base group">
                      <span className="flex items-center gap-3 flex-1">
                        {/* Question number */}
                        <span className="shrink-0 w-7 h-7 rounded-lg bg-emerald-50 dark:bg-emerald-900/20 text-emerald-600 dark:text-emerald-400 text-xs font-bold flex items-center justify-center group-data-[state=open]:bg-emerald-100 dark:group-data-[state=open]:bg-emerald-900/30 transition-colors">
                          {idx + 1}
                        </span>
                        <span className="flex-1">{item.question}</span>
                        {/* Category badge */}
                        {item.category && (
                          <Badge
                            variant="secondary"
                            className={`shrink-0 text-[10px] px-2 py-0.5 font-medium rounded-full ${getCategoryColor(item.category)}`}
                          >
                            {item.category}
                          </Badge>
                        )}
                      </span>
                    </AccordionTrigger>
                    <AccordionContent className="text-muted-foreground leading-relaxed pb-5 pl-10">
                      <motion.div
                        initial={{ opacity: 0, y: -5 }}
                        animate={{ opacity: 1, y: 0 }}
                        transition={{ duration: 0.2 }}
                      >
                        {item.answer}
                      </motion.div>
                    </AccordionContent>
                  </AccordionItem>
                </motion.div>
              ))}
            </Accordion>
          ) : (
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              className="text-center py-16"
            >
              <div className="w-16 h-16 rounded-2xl bg-emerald-50 dark:bg-emerald-900/20 flex items-center justify-center mx-auto mb-4">
                <Search className="h-7 w-7 text-emerald-500/50" />
              </div>
              <p className="text-muted-foreground text-sm mb-1">
                没有找到匹配的问题
              </p>
              <p className="text-muted-foreground/60 text-xs">
                尝试不同的搜索词或清除筛选条件
              </p>
              {(searchQuery || activeCategory) && (
                <button
                  onClick={() => { setSearchQuery(''); setActiveCategory(null); }}
                  className="mt-4 text-xs text-emerald-600 dark:text-emerald-400 hover:underline"
                >
                  清除筛选
                </button>
              )}
            </motion.div>
          )}
        </motion.div>

        {/* Stats footer */}
        {filteredItems.length > 0 && (searchQuery || activeCategory) && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            className="text-center mt-8"
          >
            <p className="text-xs text-muted-foreground">
              显示 {filteredItems.length} / {content.items?.length || 0} 个问题
            </p>
          </motion.div>
        )}
      </div>
    </section>
  );
}
