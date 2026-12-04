'use client';

import { useAppStore } from '@/lib/store';
import type { BlockType } from '@/types';
import { BLOCK_LABELS, BLOCK_ICONS } from '@/types';
import { ScrollArea } from '@/components/ui/scroll-area';
import { Button } from '@/components/ui/button';
import {
  Plus, Sparkles, Grid3X3, BarChart3, MousePointerClick, Image, Quote, HelpCircle,
  FileText, Code2, MoveVertical, Minus, CreditCard, Clock, Users, Mail, MapPin,
  Hash, Play, MailOpen, Columns, ChevronDownSquare, Loader, AlertTriangle, Music,
  List, CodeXml, Globe, Star, ListOrdered, Table, Video, Heading, Sigma,
} from 'lucide-react';
import { motion } from 'framer-motion';

const iconComponents: Record<string, React.ElementType> = {
  Sparkles, Grid3X3, BarChart3, MousePointerClick, Image, Quote, HelpCircle,
  FileText, Code2, MoveVertical, Minus, CreditCard, Clock, Users, Mail, MapPin,
  Hash, Play, MailOpen, Columns, ChevronDownSquare, Loader, AlertTriangle, Music,
  List, CodeXml, Globe, Star, ListOrdered, Table, Video, Heading, Sigma,
};

const blockTypes: BlockType[] = [
  'hero', 'features', 'stats', 'cta', 'gallery', 'testimonials', 'faq',
  'pricing', 'timeline', 'team', 'counter', 'cta_video', 'newsletter',
  'contact_form', 'map_embed', 'tabs', 'accordion', 'progress', 'alert',
  'audio', 'toc', 'code_preview', 'embed', 'rating', 'steps',
  'markdown', 'html', 'spacer', 'divider',
  'table', 'video', 'quote', 'columns', 'button', 'heading', 'list',
  'code', 'math', 'card', 'charts',
];

const blockCategories: Record<string, BlockType[]> = {
  '🎯 营销': ['hero', 'cta', 'cta_video', 'newsletter'],
  '📊 数据展示': ['stats', 'counter', 'pricing', 'gallery', 'progress', 'rating', 'charts', 'table'],
  '👥 社交': ['testimonials', 'team', 'timeline', 'steps'],
  '📬 互动': ['contact_form', 'map_embed', 'faq', 'tabs', 'accordion', 'alert', 'button'],
  '🎨 媒体': ['audio', 'embed', 'code_preview', 'toc', 'video', 'card'],
  '📝 内容': ['markdown', 'html', 'heading', 'list', 'quote', 'code', 'math'],
  '🔧 布局': ['spacer', 'divider', 'features', 'columns'],
};

export function BlockPalette() {
  const addBlock = useAppStore((s) => s.addBlock);

  return (
    <ScrollArea className="h-full">
      <div className="p-4">
        <div className="flex items-center gap-2 mb-4">
          <Plus className="h-4 w-4 text-emerald-500" />
          <h3 className="font-semibold text-sm">添加区块</h3>
        </div>

        {Object.entries(blockCategories).map(([category, types]) => (
          <div key={category} className="mb-4">
            <h4 className="text-[10px] font-semibold text-zinc-500 uppercase tracking-wider mb-2 px-1">{category}</h4>
            <div className="grid grid-cols-2 gap-1.5">
              {types.map((type) => {
                const Icon = iconComponents[BLOCK_ICONS[type]] || Sparkles;
                return (
                  <motion.button
                    key={type}
                    whileHover={{ scale: 1.03 }}
                    whileTap={{ scale: 0.97 }}
                    onClick={() => addBlock(type)}
                    className="flex items-center gap-2 p-2 rounded-lg border border-border/50 hover:border-emerald-500/40 hover:bg-emerald-500/5 transition-all text-left group"
                  >
                    <div className="w-7 h-7 rounded-md bg-emerald-500/10 text-emerald-600 flex items-center justify-center group-hover:bg-emerald-500/20 transition-colors shrink-0">
                      <Icon className="h-3.5 w-3.5" />
                    </div>
                    <span className="text-[11px] font-medium truncate">{BLOCK_LABELS[type]}</span>
                  </motion.button>
                );
              })}
            </div>
          </div>
        ))}
      </div>
    </ScrollArea>
  );
}
