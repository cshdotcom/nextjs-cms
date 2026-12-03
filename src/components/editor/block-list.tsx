'use client';

import { useAppStore } from '@/lib/store';
import type { BlockType, BlockData } from '@/types';
import { BLOCK_LABELS, BLOCK_ICONS } from '@/types';
import { ScrollArea } from '@/components/ui/scroll-area';
import { GripVertical, Trash2, Copy, Sparkles, Grid3X3, BarChart3, MousePointerClick, Image, Quote, HelpCircle, FileText, Code2, MoveVertical, Minus, Columns, ChevronDownSquare, Loader, AlertTriangle, Music, List, CodeXml, Globe, Star, ListOrdered, CreditCard, Clock, Users, Mail, MapPin, Hash, Play, MailOpen } from 'lucide-react';
import { motion, AnimatePresence } from 'framer-motion';

const iconComponents: Record<string, React.ElementType> = {
  Sparkles, Grid3X3, BarChart3, MousePointerClick, Image, Quote, HelpCircle, FileText, Code2, MoveVertical, Minus,
  Columns, ChevronDownSquare, Loader, AlertTriangle, Music, List, CodeXml, Globe, Star, ListOrdered,
  CreditCard, Clock, Users, Mail, MapPin, Hash, Play, MailOpen,
};

export function BlockList() {
  const currentPage = useAppStore((s) => s.currentPage);
  const selectedBlockId = useAppStore((s) => s.selectedBlockId);
  const setSelectedBlockId = useAppStore((s) => s.setSelectedBlockId);
  const deleteBlock = useAppStore((s) => s.deleteBlock);
  const duplicateBlock = useAppStore((s) => s.duplicateBlock);
  const moveBlock = useAppStore((s) => s.reorderBlocks);

  if (!currentPage) return null;

  const moveUp = (idx: number) => {
    if (idx === 0) return;
    const blocks = [...currentPage.blocks];
    [blocks[idx - 1], blocks[idx]] = [blocks[idx], blocks[idx - 1]];
    moveBlock(blocks);
  };

  const moveDown = (idx: number) => {
    if (idx === currentPage.blocks.length - 1) return;
    const blocks = [...currentPage.blocks];
    [blocks[idx], blocks[idx + 1]] = [blocks[idx + 1], blocks[idx]];
    moveBlock(blocks);
  };

  return (
    <ScrollArea className="h-full">
      <div className="p-4 space-y-2">
        <h3 className="font-semibold text-sm mb-3">页面区块</h3>
        <AnimatePresence>
          {currentPage.blocks.map((block, idx) => {
            const Icon = iconComponents[BLOCK_ICONS[block.type as BlockType]] || Sparkles;
            const isSelected = selectedBlockId === block.id;
            return (
              <motion.div
                key={block.id}
                layout
                initial={{ opacity: 0, x: -20 }}
                animate={{ opacity: 1, x: 0 }}
                exit={{ opacity: 0, x: -20 }}
                onClick={() => setSelectedBlockId(block.id)}
                className={`flex items-center gap-2 p-3 rounded-xl cursor-pointer transition-all border ${
                  isSelected
                    ? 'border-emerald-500/50 bg-emerald-500/10 shadow-sm'
                    : 'border-transparent hover:bg-muted/50'
                }`}
              >
                <GripVertical className="h-4 w-4 text-muted-foreground shrink-0" />
                <div className="w-7 h-7 rounded-md bg-emerald-500/10 text-emerald-600 flex items-center justify-center shrink-0">
                  <Icon className="h-3.5 w-3.5" />
                </div>
                <span className="text-sm font-medium flex-1 truncate">{BLOCK_LABELS[block.type as BlockType]}</span>
                <div className="flex items-center gap-1 shrink-0">
                  <button
                    onClick={(e) => { e.stopPropagation(); moveUp(idx); }}
                    className="p-1 rounded hover:bg-muted text-muted-foreground disabled:opacity-30"
                    disabled={idx === 0}
                    title="上移"
                  >
                    <svg className="h-3 w-3" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M5 15l7-7 7 7" /></svg>
                  </button>
                  <button
                    onClick={(e) => { e.stopPropagation(); moveDown(idx); }}
                    className="p-1 rounded hover:bg-muted text-muted-foreground disabled:opacity-30"
                    disabled={idx === currentPage.blocks.length - 1}
                    title="下移"
                  >
                    <svg className="h-3 w-3" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 9l-7 7-7-7" /></svg>
                  </button>
                  <button
                    onClick={(e) => { e.stopPropagation(); duplicateBlock(block.id); }}
                    className="p-1 rounded hover:bg-muted text-muted-foreground"
                    title="复制"
                  >
                    <Copy className="h-3 w-3" />
                  </button>
                  <button
                    onClick={(e) => { e.stopPropagation(); deleteBlock(block.id); }}
                    className="p-1 rounded hover:bg-red-500/10 text-muted-foreground hover:text-red-500"
                    title="删除"
                  >
                    <Trash2 className="h-3 w-3" />
                  </button>
                </div>
              </motion.div>
            );
          })}
        </AnimatePresence>
        {currentPage.blocks.length === 0 && (
          <div className="text-center py-8 text-muted-foreground text-sm">
            暂无区块，点击下方添加
          </div>
        )}
      </div>
    </ScrollArea>
  );
}
