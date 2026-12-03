'use client';

import { useAppStore } from '@/lib/store';
import { BlockList } from './block-list';
import { BlockPalette } from './block-palette';
import { BlockEditorPanel } from './block-editor';
import { Button } from '@/components/ui/button';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { Eye, Save, Loader2, X, Plus, List, Settings, ArrowLeft, Menu, PanelRightOpen, PanelLeftClose } from 'lucide-react';
import { renderBlock } from '@/components/blocks';
import { motion, AnimatePresence } from 'framer-motion';
import { useRouter } from 'next/navigation';
import { useState, useEffect, useCallback } from 'react';
import { useIsMobile } from '@/hooks/use-mobile';

export function EditorPanel() {
  const router = useRouter();
  const currentPage = useAppStore((s) => s.currentPage);
  const selectedBlockId = useAppStore((s) => s.selectedBlockId);
  const setSelectedBlockId = useAppStore((s) => s.setSelectedBlockId);
  const isSaving = useAppStore((s) => s.isSaving);
  const isDirty = useAppStore((s) => s.isDirty);
  const saveToServer = useAppStore((s) => s.saveToServer);
  const isMobile = useIsMobile();
  const leftPanelDefault = typeof window !== 'undefined' ? window.innerWidth >= 768 : true;
  const [leftPanel, setLeftPanel] = useState(leftPanelDefault);
  const [rightPanel, setRightPanel] = useState(leftPanelDefault);
  const [mobileMenu, setMobileMenu] = useState<'blocks' | 'add' | 'edit' | null>(null);

  const handleSave = useCallback(async () => {
    await saveToServer();
  }, [saveToServer]);

  if (!currentPage) return null;

  // Mobile layout
  if (isMobile) {
    return (
      <div className="fixed inset-0 z-50 bg-background flex flex-col">
        {/* Mobile top toolbar */}
        <div className="h-12 border-b border-border/50 bg-background/95 backdrop-blur-sm flex items-center justify-between px-3 shrink-0">
          <div className="flex items-center gap-2 min-w-0">
            <Button variant="ghost" size="icon" onClick={() => router.push('/admin/pages')} className="h-8 w-8 shrink-0">
              <ArrowLeft className="h-4 w-4" />
            </Button>
            <span className="font-bold text-sm truncate">{currentPage.title}</span>
            {isDirty && <span className="px-1.5 py-0.5 rounded-full bg-amber-500/10 text-amber-600 text-[10px] font-medium shrink-0">未保存</span>}
          </div>
          <div className="flex items-center gap-1">
            <Button variant="outline" size="sm" onClick={handleSave} disabled={isSaving} className="gap-1 h-8 text-xs">
              {isSaving ? <Loader2 className="h-3 w-3 animate-spin" /> : <Save className="h-3 w-3" />}
              保存
            </Button>
            <Button
              size="sm"
              onClick={async () => { if (isDirty) await handleSave(); router.push('/admin/pages'); }}
              className="gap-1 h-8 text-xs bg-emerald-600 hover:bg-emerald-700 text-white"
            >
              完成
            </Button>
          </div>
        </div>

        {/* Mobile preview area */}
        <div className="flex-1 overflow-auto bg-muted/30 relative">
          <div className="max-w-4xl mx-auto">
            <div className="bg-background overflow-hidden">
              {currentPage.blocks.map((block) => (
                <motion.div
                  key={block.id}
                  onClick={() => {
                    setSelectedBlockId(block.id);
                    setMobileMenu('edit');
                  }}
                  className={`relative cursor-pointer transition-all ${
                    selectedBlockId === block.id
                      ? 'ring-2 ring-emerald-500 ring-inset'
                      : 'hover:ring-1 hover:ring-emerald-500/30 hover:ring-inset'
                  }`}
                >
                  {selectedBlockId === block.id && (
                    <div className="absolute top-1 right-1 z-20 px-1.5 py-0.5 rounded bg-emerald-500 text-white text-[9px] font-medium shadow">
                      {block.type}
                    </div>
                  )}
                  {renderBlock(block)}
                </motion.div>
              ))}
              {currentPage.blocks.length === 0 && (
                <div className="flex flex-col items-center justify-center py-24 text-muted-foreground">
                  <Plus className="h-10 w-10 mb-3 opacity-30" />
                  <p className="text-sm font-medium">添加你的第一个区块</p>
                  <p className="text-xs mt-1">点击下方"+"按钮开始</p>
                </div>
              )}
            </div>
          </div>
        </div>

        {/* Mobile bottom action bar */}
        <div className="border-t border-border/50 bg-background px-2 py-2 flex items-center justify-around shrink-0">
          <Button
            variant={mobileMenu === 'blocks' ? 'default' : 'ghost'}
            size="sm"
            onClick={() => setMobileMenu(mobileMenu === 'blocks' ? null : 'blocks')}
            className="gap-1 text-xs h-9"
          >
            <List className="h-3.5 w-3.5" />
            区块
          </Button>
          <Button
            variant={mobileMenu === 'add' ? 'default' : 'ghost'}
            size="sm"
            onClick={() => setMobileMenu(mobileMenu === 'add' ? null : 'add')}
            className="gap-1 text-xs h-9"
          >
            <Plus className="h-3.5 w-3.5" />
            添加
          </Button>
          <Button
            variant={mobileMenu === 'edit' ? 'default' : 'ghost'}
            size="sm"
            onClick={() => {
              if (selectedBlockId) setMobileMenu(mobileMenu === 'edit' ? null : 'edit');
            }}
            className="gap-1 text-xs h-9"
            disabled={!selectedBlockId}
          >
            <Settings className="h-3.5 w-3.5" />
            编辑
          </Button>
          <Button
            variant="ghost"
            size="sm"
            onClick={() => window.open(`/${currentPage.slug === 'home' ? '' : currentPage.slug}`, '_blank')}
            className="gap-1 text-xs h-9"
          >
            <Eye className="h-3.5 w-3.5" />
            预览
          </Button>
        </div>

        {/* Mobile slide-up panels */}
        <AnimatePresence>
          {mobileMenu && (
            <motion.div
              initial={{ y: '100%' }}
              animate={{ y: 0 }}
              exit={{ y: '100%' }}
              transition={{ type: 'spring', damping: 25, stiffness: 300 }}
              className="fixed inset-x-0 bottom-0 z-60 bg-background border-t border-border/50 rounded-t-2xl shadow-2xl"
              style={{ maxHeight: '70vh' }}
            >
              <div className="flex items-center justify-between p-3 border-b border-border/30">
                <h3 className="font-semibold text-sm">
                  {mobileMenu === 'blocks' ? '区块列表' : mobileMenu === 'add' ? '添加区块' : '属性设置'}
                </h3>
                <Button variant="ghost" size="icon" className="h-7 w-7" onClick={() => setMobileMenu(null)}>
                  <X className="h-4 w-4" />
                </Button>
              </div>
              <div className="overflow-auto" style={{ maxHeight: 'calc(70vh - 48px)' }}>
                {mobileMenu === 'blocks' && <BlockList />}
                {mobileMenu === 'add' && <BlockPalette />}
                {mobileMenu === 'edit' && <BlockEditorPanel />}
              </div>
            </motion.div>
          )}
        </AnimatePresence>
      </div>
    );
  }

  // Desktop layout
  return (
    <div className="fixed inset-0 z-50 bg-background flex flex-col">
      {/* Top toolbar */}
      <div className="h-14 border-b border-border/50 bg-background/95 backdrop-blur-sm flex items-center justify-between px-4 shrink-0">
        <div className="flex items-center gap-3">
          <Button
            variant="ghost"
            size="icon"
            onClick={() => router.push('/admin/pages')}
            className="h-8 w-8"
            title="返回管理后台"
          >
            <ArrowLeft className="h-4 w-4" />
          </Button>
          <div className="w-8 h-8 rounded-lg bg-gradient-to-br from-emerald-500 to-teal-600 flex items-center justify-center">
            <span className="text-white font-bold text-sm">Z</span>
          </div>
          <div>
            <span className="font-bold text-lg">{currentPage.title}</span>
            <span className="text-muted-foreground text-sm ml-2">/{currentPage.slug}</span>
          </div>
          {isDirty && <span className="px-2 py-0.5 rounded-full bg-amber-500/10 text-amber-600 text-xs font-medium">未保存</span>}
        </div>
        <div className="flex items-center gap-2">
          <Button
            variant="ghost"
            size="icon"
            onClick={() => setLeftPanel(!leftPanel)}
            className="h-8 w-8"
            title={leftPanel ? '隐藏左侧面板' : '显示左侧面板'}
          >
            <PanelLeftClose className="h-4 w-4" />
          </Button>
          <Button
            variant="ghost"
            size="icon"
            onClick={() => setRightPanel(!rightPanel)}
            className="h-8 w-8"
            title={rightPanel ? '隐藏右侧面板' : '显示右侧面板'}
          >
            <PanelRightOpen className="h-4 w-4" />
          </Button>
          <div className="w-px h-5 bg-border/50" />
          <Button
            variant="outline"
            size="sm"
            onClick={() => window.open(`/${currentPage.slug === 'home' ? '' : currentPage.slug}`, '_blank')}
            className="gap-2"
          >
            <Eye className="h-4 w-4" />
            预览
          </Button>
          <Button
            variant="outline"
            size="sm"
            onClick={handleSave}
            disabled={isSaving}
            className="gap-2"
          >
            {isSaving ? <Loader2 className="h-4 w-4 animate-spin" /> : <Save className="h-4 w-4" />}
            保存
          </Button>
          <Button
            size="sm"
            onClick={async () => {
              if (isDirty) await handleSave();
              router.push('/admin/pages');
            }}
            className="gap-2 bg-emerald-600 hover:bg-emerald-700 text-white"
          >
            完成
          </Button>
          <Button variant="ghost" size="icon" onClick={() => router.push('/admin/pages')} className="h-8 w-8">
            <X className="h-4 w-4" />
          </Button>
        </div>
      </div>

      {/* Main editor layout */}
      <div className="flex-1 flex overflow-hidden">
        {/* Left sidebar - Block list + Add blocks */}
        <AnimatePresence>
          {leftPanel && (
            <motion.div
              initial={{ width: 0, opacity: 0 }}
              animate={{ width: 264, opacity: 1 }}
              exit={{ width: 0, opacity: 0 }}
              transition={{ duration: 0.2 }}
              className="border-r border-border/50 bg-muted/20 flex flex-col shrink-0 overflow-hidden"
            >
              <Tabs defaultValue="blocks" className="flex flex-col h-full">
                <TabsList className="w-full rounded-none border-b bg-transparent p-0 h-10">
                  <TabsTrigger value="blocks" className="flex-1 gap-1 rounded-none data-[state=active]:bg-background data-[state=active]:shadow-sm text-xs">
                    <List className="h-3 w-3" />区块列表
                  </TabsTrigger>
                  <TabsTrigger value="add" className="flex-1 gap-1 rounded-none data-[state=active]:bg-background data-[state=active]:shadow-sm text-xs">
                    <Plus className="h-3 w-3" />添加区块
                  </TabsTrigger>
                </TabsList>
                <TabsContent value="blocks" className="flex-1 m-0 overflow-hidden">
                  <BlockList />
                </TabsContent>
                <TabsContent value="add" className="flex-1 m-0 overflow-hidden">
                  <BlockPalette />
                </TabsContent>
              </Tabs>
            </motion.div>
          )}
        </AnimatePresence>

        {/* Center - Live preview */}
        <div className="flex-1 overflow-auto bg-muted/30">
          <div className="max-w-4xl mx-auto my-8">
            <div className="bg-background rounded-2xl shadow-2xl shadow-black/5 overflow-hidden border border-border/30">
              {/* Mini header in preview */}
              <div className="h-12 bg-background border-b border-border/40 flex items-center px-6">
                <div className="flex items-center gap-2">
                  <div className="w-6 h-6 rounded bg-gradient-to-br from-emerald-500 to-teal-600 flex items-center justify-center">
                    <span className="text-white font-bold text-[10px]">Z</span>
                  </div>
                  <span className="font-bold text-sm">智领科技</span>
                </div>
              </div>
              {/* Blocks */}
              {currentPage.blocks.map((block) => (
                <motion.div
                  key={block.id}
                  onClick={() => setSelectedBlockId(block.id)}
                  className={`relative cursor-pointer transition-all ${
                    selectedBlockId === block.id
                      ? 'ring-2 ring-emerald-500 ring-inset'
                      : 'hover:ring-1 hover:ring-emerald-500/30 hover:ring-inset'
                  }`}
                >
                  {selectedBlockId === block.id && (
                    <div className="absolute top-2 right-2 z-20 px-2 py-1 rounded-md bg-emerald-500 text-white text-[10px] font-medium shadow">
                      {block.type}
                    </div>
                  )}
                  {renderBlock(block)}
                </motion.div>
              ))}
              {currentPage.blocks.length === 0 && (
                <div className="flex flex-col items-center justify-center py-32 text-muted-foreground">
                  <Plus className="h-12 w-12 mb-4 opacity-30" />
                  <p className="text-lg font-medium">添加你的第一个区块</p>
                  <p className="text-sm">从左侧面板选择区块类型开始设计</p>
                </div>
              )}
            </div>
          </div>
        </div>

        {/* Right sidebar - Block editor + SEO */}
        <AnimatePresence>
          {rightPanel && (
            <motion.div
              initial={{ width: 0, opacity: 0 }}
              animate={{ width: 320, opacity: 1 }}
              exit={{ width: 0, opacity: 0 }}
              transition={{ duration: 0.2 }}
              className="border-l border-border/50 bg-muted/20 flex flex-col shrink-0 overflow-hidden"
            >
              <div className="h-10 border-b border-border/50 flex items-center px-4">
                <Settings className="h-3.5 w-3.5 mr-2 text-emerald-500" />
                <span className="text-xs font-semibold">属性设置</span>
              </div>
              <BlockEditorPanel />
            </motion.div>
          )}
        </AnimatePresence>
      </div>
    </div>
  );
}
