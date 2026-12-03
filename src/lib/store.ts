import { create } from 'zustand';
import type { PageData, BlockData, BlockType } from '@/types';
import { BLOCK_DEFAULTS } from '@/types';

interface AppState {
  mode: 'preview' | 'editor';
  currentPage: PageData | null;
  selectedBlockId: string | null;
  isDirty: boolean;
  isLoading: boolean;
  isSaving: boolean;

  toggleMode: () => void;
  setMode: (mode: 'preview' | 'editor') => void;
  setCurrentPage: (page: PageData) => void;
  setSelectedBlockId: (id: string | null) => void;
  setIsLoading: (loading: boolean) => void;
  setIsSaving: (saving: boolean) => void;

  addBlock: (type: BlockType) => void;
  updateBlock: (blockId: string, content: string) => void;
  deleteBlock: (blockId: string) => void;
  reorderBlocks: (blocks: BlockData[]) => void;
  duplicateBlock: (blockId: string) => void;

  updatePageSEO: (data: { title?: string; description?: string; keywords?: string; ogImage?: string; slug?: string; template?: string; metaTitle?: string; metaDescription?: string; published?: boolean; noIndex?: boolean; noFollow?: boolean; scheduledAt?: string | null }) => void;

  saveToServer: () => Promise<void>;
}

export const useAppStore = create<AppState>((set, get) => ({
  mode: 'preview',
  currentPage: null,
  selectedBlockId: null,
  isDirty: false,
  isLoading: true,
  isSaving: false,

  toggleMode: () => set((s) => ({ mode: s.mode === 'preview' ? 'editor' : 'preview' })),
  setMode: (mode) => set({ mode }),
  setCurrentPage: (page) => set({ currentPage: page, isDirty: false }),
  setSelectedBlockId: (id) => set({ selectedBlockId: id }),
  setIsLoading: (loading) => set({ isLoading: loading }),
  setIsSaving: (saving) => set({ isSaving: saving }),

  addBlock: (type) => {
    const { currentPage } = get();
    if (!currentPage) return;
    const newBlock: BlockData = {
      id: `temp_${Date.now()}_${Math.random().toString(36).slice(2, 9)}`,
      pageId: currentPage.id,
      type,
      content: BLOCK_DEFAULTS[type],
      order: currentPage.blocks.length,
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString(),
    };
    set({
      currentPage: { ...currentPage, blocks: [...currentPage.blocks, newBlock] },
      isDirty: true,
      selectedBlockId: newBlock.id,
    });
  },

  updateBlock: (blockId, content) => {
    const { currentPage } = get();
    if (!currentPage) return;
    set({
      currentPage: {
        ...currentPage,
        blocks: currentPage.blocks.map((b) =>
          b.id === blockId ? { ...b, content, updatedAt: new Date().toISOString() } : b
        ),
      },
      isDirty: true,
    });
  },

  deleteBlock: (blockId) => {
    const { currentPage, selectedBlockId } = get();
    if (!currentPage) return;
    const newBlocks = currentPage.blocks
      .filter((b) => b.id !== blockId)
      .map((b, i) => ({ ...b, order: i }));
    set({
      currentPage: { ...currentPage, blocks: newBlocks },
      isDirty: true,
      selectedBlockId: selectedBlockId === blockId ? null : selectedBlockId,
    });
  },

  reorderBlocks: (blocks) => {
    const { currentPage } = get();
    if (!currentPage) return;
    const reordered = blocks.map((b, i) => ({ ...b, order: i }));
    set({
      currentPage: { ...currentPage, blocks: reordered },
      isDirty: true,
    });
  },

  duplicateBlock: (blockId) => {
    const { currentPage } = get();
    if (!currentPage) return;
    const sourceBlock = currentPage.blocks.find((b) => b.id === blockId);
    if (!sourceBlock) return;
    const newBlock: BlockData = {
      id: `temp_${Date.now()}_${Math.random().toString(36).slice(2, 9)}`,
      pageId: sourceBlock.pageId,
      type: sourceBlock.type,
      content: sourceBlock.content,
      order: sourceBlock.order + 1,
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString(),
    };
    const newBlocks = [...currentPage.blocks];
    newBlocks.splice(sourceBlock.order + 1, 0, newBlock);
    const reordered = newBlocks.map((b, i) => ({ ...b, order: i }));
    set({
      currentPage: { ...currentPage, blocks: reordered },
      isDirty: true,
      selectedBlockId: newBlock.id,
    });
  },

  updatePageSEO: (data) => {
    const { currentPage } = get();
    if (!currentPage) return;
    set({
      currentPage: { ...currentPage, ...data },
      isDirty: true,
    });
  },

  saveToServer: async () => {
    const { currentPage } = get();
    if (!currentPage) return;
    set({ isSaving: true });
    try {
      const res = await fetch(`/api/pages/${currentPage.id}`, {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          title: currentPage.title,
          description: currentPage.description,
          keywords: currentPage.keywords,
          ogImage: currentPage.ogImage,
          slug: currentPage.slug,
          parentId: currentPage.parentId,
          sortOrder: currentPage.sortOrder,
          published: currentPage.published,
          noIndex: currentPage.noIndex,
          noFollow: currentPage.noFollow,
          template: currentPage.template,
          metaTitle: currentPage.metaTitle,
          metaDescription: currentPage.metaDescription,
          scheduledAt: currentPage.scheduledAt,
          blocks: currentPage.blocks.map((b) => ({
            id: b.id,
            type: b.type,
            content: b.content,
            order: b.order,
          })),
        }),
      });
      if (res.ok) {
        const updated = await res.json();
        set({ currentPage: updated, isDirty: false });
      }
    } catch (e) {
      console.error('Save failed:', e);
    } finally {
      set({ isSaving: false });
    }
  },
}));
