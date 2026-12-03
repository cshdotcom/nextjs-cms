'use client';

import { useEffect, useState } from 'react';
import { List } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Sheet, SheetContent, SheetTitle, SheetTrigger } from '@/components/ui/sheet';

interface TocItem {
  id: string;
  text: string;
  level: number;
}

interface TocSidebarProps {
  items: TocItem[];
  activeId: string;
  onHeadingClick: (id: string) => void;
}

function TocList({ items, activeId, onHeadingClick }: TocSidebarProps) {
  return (
    <nav className="space-y-0.5 text-sm">
      {items.map(item => (
        <a
          key={item.id}
          href={`#${item.id}`}
          className={`block py-1 transition-colors truncate cursor-pointer ${
            item.level === 2 ? 'pl-0 font-medium' : item.level === 3 ? 'pl-3' : 'pl-6 text-xs'
          } ${
            activeId === item.id
              ? 'text-emerald-600 dark:text-emerald-400 font-semibold'
              : 'text-muted-foreground hover:text-foreground'
          }`}
          onClick={(e) => {
            e.preventDefault();
            onHeadingClick(item.id);
          }}
        >
          {item.text}
        </a>
      ))}
    </nav>
  );
}

export function TocSidebar({ items, activeId, onHeadingClick }: TocSidebarProps) {
  if (items.length === 0) return null;

  return (
    <>
      {/* Desktop: sticky sidebar */}
      <aside className="hidden lg:block w-56 xl:w-64 shrink-0">
        <div className="sticky top-20">
          <h3 className="font-semibold text-sm mb-3 flex items-center gap-2">
            <List className="h-4 w-4 text-emerald-500" />
            目录
          </h3>
          <div className="max-h-[calc(100vh-120px)] overflow-y-auto custom-scrollbar pr-2">
            <TocList items={items} activeId={activeId} onHeadingClick={onHeadingClick} />
          </div>
          <div className="mt-4 pt-3 border-t border-border/40">
            <p className="text-[10px] text-muted-foreground">{items.length} 个章节</p>
          </div>
        </div>
      </aside>

      {/* Mobile: Sheet drawer */}
      <div className="lg:hidden fixed bottom-6 right-6 z-50">
        <Sheet>
          <SheetTrigger asChild>
            <Button
              size="icon"
              className="h-11 w-11 rounded-full shadow-lg bg-emerald-600 hover:bg-emerald-700 text-white"
            >
              <List className="h-5 w-5" />
            </Button>
          </SheetTrigger>
          <SheetContent side="right" className="w-[300px] p-0">
            <SheetTitle className="sr-only">文章目录</SheetTitle>
            <div className="p-4">
              <div className="flex items-center justify-between mb-4">
                <h3 className="font-semibold flex items-center gap-2">
                  <List className="h-4 w-4 text-emerald-500" />
                  目录
                </h3>
                <span className="text-xs text-muted-foreground">{items.length} 个章节</span>
              </div>
              <div className="max-h-[calc(100vh-120px)] overflow-y-auto custom-scrollbar">
                <TocList items={items} activeId={activeId} onHeadingClick={onHeadingClick} />
              </div>
            </div>
          </SheetContent>
        </Sheet>
      </div>
    </>
  );
}
