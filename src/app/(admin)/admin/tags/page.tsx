'use client';

import { useEffect, useState, useMemo } from 'react';
import { useSession } from 'next-auth/react';
import { useRouter } from 'next/navigation';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Badge } from '@/components/ui/badge';
import { Card, CardContent } from '@/components/ui/card';
import { Checkbox } from '@/components/ui/checkbox';
import { Dialog, DialogContent, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { AlertDialog, AlertDialogAction, AlertDialogCancel, AlertDialogContent, AlertDialogDescription, AlertDialogFooter, AlertDialogHeader, AlertDialogTitle } from '@/components/ui/alert-dialog';
import { AdminLayoutInner } from '@/components/admin/admin-layout';
import { motion, AnimatePresence } from 'framer-motion';
import { toast } from 'sonner';
import {
  Tags, Plus, Edit3, Trash2, Search as SearchIcon, Loader2, Hash,
  CheckSquare, X, Filter,
} from 'lucide-react';

interface TagItem {
  id: string;
  name: string;
  slug: string;
  color?: string;
  articles?: { id: string }[];
  createdAt: string;
}

export default function TagsPage() {
  const { data: session, status } = useSession();
  const router = useRouter();
  const [tags, setTags] = useState<TagItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [searchQuery, setSearchQuery] = useState('');
  const [showDialog, setShowDialog] = useState(false);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [form, setForm] = useState({ name: '', slug: '', color: '#10b981' });
  const [submitting, setSubmitting] = useState(false);

  // Bulk selection state
  const [selectedIds, setSelectedIds] = useState<Set<string>>(new Set());
  const [showBulkDeleteDialog, setShowBulkDeleteDialog] = useState(false);

  // Alphabetical filter state
  const [selectedLetter, setSelectedLetter] = useState<string>('all');

  useEffect(() => { if (status === 'unauthenticated') router.push('/admin/login'); }, [status, router]);
  useEffect(() => { if (status === 'authenticated') fetchTags(); }, [status]);

  const fetchTags = async () => {
    try {
      const res = await fetch('/api/tags');
      if (res.ok) setTags(await res.json());
    } catch { toast.error('加载标签失败'); }
    finally { setLoading(false); }
  };

  const openCreate = () => { setEditingId(null); setForm({ name: '', slug: '', color: '#10b981' }); setShowDialog(true); };
  const openEdit = (tag: TagItem) => { setEditingId(tag.id); setForm({ name: tag.name, slug: tag.slug, color: tag.color || '#10b981' }); setShowDialog(true); };

  const handleSubmit = async () => {
    if (!form.name.trim()) { toast.error('标签名称不能为空'); return; }
    setSubmitting(true);
    try {
      const slug = form.slug || form.name.toLowerCase().replace(/[^a-z0-9\u4e00-\u9fa5]+/g, '-').replace(/^-|-$/g, '');
      const url = editingId ? `/api/tags/${editingId}` : '/api/tags';
      const method = editingId ? 'PUT' : 'POST';
      const res = await fetch(url, { method, headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ ...form, slug }) });
      if (res.ok) { toast.success(editingId ? '标签已更新' : '标签已创建'); setShowDialog(false); fetchTags(); }
      else { const data = await res.json(); toast.error(data.error || '操作失败'); }
    } catch { toast.error('操作失败'); }
    finally { setSubmitting(false); }
  };

  const deleteTag = async (id: string) => {
    if (!confirm('确定删除此标签？')) return;
    try {
      const res = await fetch(`/api/tags/${id}`, { method: 'DELETE' });
      if (res.ok) { toast.success('标签已删除'); fetchTags(); }
      else toast.error('删除失败');
    } catch { toast.error('删除失败'); }
  };

  // Bulk operations
  const toggleSelect = (id: string) => {
    setSelectedIds(prev => {
      const next = new Set(prev);
      if (next.has(id)) next.delete(id); else next.add(id);
      return next;
    });
  };

  const toggleSelectAll = () => {
    if (selectedIds.size === filteredTags.length) {
      setSelectedIds(new Set());
    } else {
      setSelectedIds(new Set(filteredTags.map(t => t.id)));
    }
  };

  const executeBulkDelete = async () => {
    if (selectedIds.size === 0) return;
    try {
      const results = await Promise.allSettled(
        [...selectedIds].map(id => fetch(`/api/tags/${id}`, { method: 'DELETE' }))
      );
      const succeeded = results.filter(r => r.status === 'fulfilled').length;
      toast.success(`已删除 ${succeeded}/${selectedIds.size} 个标签`);
      setSelectedIds(new Set());
      fetchTags();
    } catch { toast.error('批量删除失败'); }
    setShowBulkDeleteDialog(false);
  };

  const filteredTags = tags.filter(t => {
    // Search filter
    if (searchQuery && !t.name.toLowerCase().includes(searchQuery.toLowerCase())) return false;
    // Alphabetical filter
    if (selectedLetter !== 'all') {
      if (selectedLetter === '0-9') {
        const first = t.name.charAt(0);
        if (!/[0-9]/.test(first)) return false;
      } else {
        const first = t.name.charAt(0).toUpperCase();
        if (first !== selectedLetter) return false;
      }
    }
    return true;
  });

  // Generate available letters from tags
  const availableLetters = useMemo(() => {
    const letters = new Set<string>();
    tags.forEach(t => {
      const first = t.name.charAt(0);
      if (/[0-9]/.test(first)) {
        letters.add('0-9');
      } else if (/[a-zA-Z]/.test(first)) {
        letters.add(first.toUpperCase());
      }
      // Chinese characters: we just skip for the letter bar
    });
    return letters;
  }, [tags]);

  if (status === 'loading' || loading) {
    return (
      <AdminLayoutInner activeItem="tags">
        <div className="p-4 md:p-8">
          <div className="flex items-center justify-between mb-6">
            <div>
              <div className="animate-pulse bg-zinc-800 rounded h-6 w-32 mb-2" />
              <div className="animate-pulse bg-zinc-800 rounded h-4 w-48" />
            </div>
          </div>
          <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-5 xl:grid-cols-6 gap-3">
            {Array.from({ length: 12 }).map((_, i) => (
              <div key={i} className="bg-zinc-900 border border-zinc-800 rounded-lg p-4 text-center">
                <div className="w-10 h-10 rounded-full mx-auto mb-2 bg-zinc-800 animate-pulse" />
                <div className="animate-pulse bg-zinc-800 rounded h-4 w-3/4 mx-auto mb-1" />
                <div className="animate-pulse bg-zinc-800 rounded h-3 w-1/2 mx-auto" />
              </div>
            ))}
          </div>
        </div>
      </AdminLayoutInner>
    );
  }

  return (
    <AdminLayoutInner activeItem="tags">
      <div className="sticky top-0 z-30 bg-zinc-900/80 backdrop-blur-xl border-b border-zinc-800 px-4 md:px-8 py-4 flex items-center justify-between">
        <div>
          <h1 className="text-xl font-bold">标签管理</h1>
          <p className="text-zinc-400 text-sm hidden sm:block">管理文章标签，用于内容筛选和推荐</p>
        </div>
        <Button onClick={openCreate} className="gap-2 bg-emerald-600 hover:bg-emerald-700 text-white text-sm">
          <Plus className="h-4 w-4" />新建标签
        </Button>
      </div>

      <div className="p-4 md:p-8">
        {/* Alphabetical Filter Bar */}
        <div className="mb-4">
          <div className="flex items-center gap-1.5 overflow-x-auto pb-2 scrollbar-none">
            <Filter className="h-3.5 w-3.5 text-zinc-500 shrink-0" />
            <button
              onClick={() => setSelectedLetter('all')}
              className={`shrink-0 px-2.5 py-1 rounded-md text-xs font-medium transition-colors ${
                selectedLetter === 'all'
                  ? 'bg-emerald-600 text-white'
                  : 'bg-zinc-800 text-zinc-400 hover:bg-zinc-700 hover:text-zinc-200'
              }`}
            >
              全部
            </button>
            <button
              onClick={() => setSelectedLetter('0-9')}
              className={`shrink-0 px-2.5 py-1 rounded-md text-xs font-medium transition-colors ${
                selectedLetter === '0-9'
                  ? 'bg-emerald-600 text-white'
                  : availableLetters.has('0-9')
                    ? 'bg-zinc-800 text-zinc-300 hover:bg-zinc-700'
                    : 'bg-zinc-900 text-zinc-600 cursor-not-allowed'
              }`}
              disabled={!availableLetters.has('0-9')}
            >
              0-9
            </button>
            {'ABCDEFGHIJKLMNOPQRSTUVWXYZ'.split('').map(letter => (
              <button
                key={letter}
                onClick={() => setSelectedLetter(letter)}
                className={`shrink-0 px-2 py-1 rounded-md text-xs font-medium transition-colors ${
                  selectedLetter === letter
                    ? 'bg-emerald-600 text-white'
                    : availableLetters.has(letter)
                      ? 'bg-zinc-800 text-zinc-300 hover:bg-zinc-700'
                      : 'bg-zinc-900 text-zinc-600 cursor-not-allowed'
                }`}
                disabled={!availableLetters.has(letter)}
              >
                {letter}
              </button>
            ))}
          </div>
        </div>

        {/* Search + Select All */}
        <div className="flex flex-wrap items-center gap-3 mb-6">
          <div className="relative flex-1 min-w-[200px] max-w-md">
            <SearchIcon className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-zinc-500" />
            <Input value={searchQuery} onChange={e => setSearchQuery(e.target.value)} placeholder="搜索标签..." className="pl-10 bg-zinc-900 border-zinc-800 text-white" />
          </div>
          {filteredTags.length > 0 && (
            <label className="flex items-center gap-2 text-sm text-zinc-400 cursor-pointer select-none">
              <Checkbox
                checked={selectedIds.size === filteredTags.length && filteredTags.length > 0}
                onCheckedChange={toggleSelectAll}
                className="border-zinc-600 data-[state=checked]:bg-emerald-600 data-[state=checked]:border-emerald-600"
              />
              {selectedIds.size === filteredTags.length ? '取消全选' : '全选'}
            </label>
          )}
        </div>

        {/* Bulk Actions Bar */}
        <AnimatePresence>
          {selectedIds.size > 0 && (
            <motion.div
              initial={{ opacity: 0, y: -10 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -10 }}
              className="mb-4 flex items-center gap-3 bg-emerald-500/10 border border-emerald-500/20 rounded-lg px-4 py-2.5"
            >
              <CheckSquare className="h-4 w-4 text-emerald-400" />
              <span className="text-sm font-medium text-emerald-400">已选择 {selectedIds.size} 个标签</span>
              <div className="flex-1" />
              <Button
                variant="ghost"
                size="sm"
                onClick={() => setShowBulkDeleteDialog(true)}
                className="gap-1.5 text-red-400 hover:text-red-300 text-xs"
              >
                <Trash2 className="h-3.5 w-3.5" />批量删除
              </Button>
              <Button
                variant="ghost"
                size="sm"
                onClick={() => setSelectedIds(new Set())}
                className="text-zinc-500 hover:text-zinc-300 text-xs"
              >
                <X className="h-3.5 w-3.5" />取消选择
              </Button>
            </motion.div>
          )}
        </AnimatePresence>

        {filteredTags.length === 0 ? (
          <div className="text-center py-16 text-zinc-500">
            <Tags className="h-12 w-12 mx-auto mb-4 opacity-30" />
            <p className="text-lg font-medium">暂无标签</p>
            <p className="text-sm">点击"新建标签"开始创建</p>
          </div>
        ) : (
          <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-5 xl:grid-cols-6 gap-3">
            {filteredTags.map((tag, idx) => (
              <motion.div key={tag.id} initial={{ opacity: 0, scale: 0.95 }} animate={{ opacity: 1, scale: 1 }} transition={{ delay: idx * 0.02 }}>
                <Card className={`bg-zinc-900 border-zinc-800 hover:border-zinc-700 transition-colors group cursor-pointer ${selectedIds.has(tag.id) ? 'ring-1 ring-emerald-500/50 border-emerald-500/30' : ''}`} onClick={() => openEdit(tag)}>
                  <CardContent className="p-4 text-center relative">
                    {/* Selection checkbox - top left */}
                    <div
                      className={`absolute top-2 left-2 transition-opacity ${selectedIds.has(tag.id) ? 'opacity-100' : 'opacity-0 group-hover:opacity-100'}`}
                      onClick={e => { e.stopPropagation(); toggleSelect(tag.id); }}
                    >
                      <Checkbox
                        checked={selectedIds.has(tag.id)}
                        onCheckedChange={() => toggleSelect(tag.id)}
                        className="border-zinc-600 data-[state=checked]:bg-emerald-600 data-[state=checked]:border-emerald-600"
                      />
                    </div>
                    <div className="w-10 h-10 rounded-full mx-auto mb-2 flex items-center justify-center" style={{ backgroundColor: (tag.color || '#10b981') + '20', color: tag.color || '#10b981' }}>
                      <Hash className="h-5 w-5" />
                    </div>
                    <h3 className="font-medium text-sm truncate">{tag.name}</h3>
                    <p className="text-xs text-zinc-500 mt-1">{tag.articles?.length || 0} 篇文章</p>
                    <div className="flex items-center justify-center gap-1 mt-2 opacity-0 group-hover:opacity-100 transition-opacity">
                      <Button variant="ghost" size="sm" onClick={e => { e.stopPropagation(); openEdit(tag); }} className="text-zinc-400 hover:text-white h-7 w-7 p-0"><Edit3 className="h-3.5 w-3.5" /></Button>
                      <Button variant="ghost" size="sm" onClick={e => { e.stopPropagation(); deleteTag(tag.id); }} className="text-zinc-400 hover:text-red-400 h-7 w-7 p-0"><Trash2 className="h-3.5 w-3.5" /></Button>
                    </div>
                  </CardContent>
                </Card>
              </motion.div>
            ))}
          </div>
        )}
      </div>

      {/* Create/Edit Dialog */}
      <Dialog open={showDialog} onOpenChange={setShowDialog}>
        <DialogContent className="bg-zinc-900 border-zinc-800 text-white">
          <DialogHeader><DialogTitle>{editingId ? '编辑标签' : '新建标签'}</DialogTitle></DialogHeader>
          <div className="space-y-4 pt-4">
            <div>
              <Label className="text-zinc-300">标签名称 *</Label>
              <Input value={form.name} onChange={e => setForm({ ...form, name: e.target.value })} placeholder="例如：JavaScript" className="bg-zinc-800 border-zinc-700 text-white mt-1.5" />
            </div>
            <div>
              <Label className="text-zinc-300">URL路径 (slug)</Label>
              <Input value={form.slug} onChange={e => setForm({ ...form, slug: e.target.value })} placeholder="自动生成或自定义" className="bg-zinc-800 border-zinc-700 text-white mt-1.5" />
            </div>
            <div>
              <Label className="text-zinc-300">标签颜色</Label>
              <div className="flex items-center gap-3 mt-1.5">
                <input type="color" value={form.color} onChange={e => setForm({ ...form, color: e.target.value })} className="w-10 h-10 rounded-lg border border-zinc-700 bg-transparent cursor-pointer" />
                <Input value={form.color} onChange={e => setForm({ ...form, color: e.target.value })} className="bg-zinc-800 border-zinc-700 text-white flex-1" />
                {/* Preset color swatches */}
                <div className="flex gap-1">
                  {['#10b981', '#3b82f6', '#8b5cf6', '#f59e0b', '#ef4444', '#ec4899'].map(color => (
                    <button
                      key={color}
                      type="button"
                      onClick={() => setForm({ ...form, color })}
                      className={`w-6 h-6 rounded-full border-2 transition-transform hover:scale-110 ${form.color === color ? 'border-white scale-110' : 'border-transparent'}`}
                      style={{ backgroundColor: color }}
                    />
                  ))}
                </div>
              </div>
            </div>
            <Button onClick={handleSubmit} disabled={submitting || !form.name.trim()} className="w-full bg-emerald-600 hover:bg-emerald-700 text-white">
              {submitting ? <Loader2 className="h-4 w-4 mr-2 animate-spin" /> : null}
              {editingId ? '保存修改' : '创建标签'}
            </Button>
          </div>
        </DialogContent>
      </Dialog>

      {/* Bulk Delete Confirmation */}
      <AlertDialog open={showBulkDeleteDialog} onOpenChange={setShowBulkDeleteDialog}>
        <AlertDialogContent className="bg-zinc-900 border-zinc-800 text-white">
          <AlertDialogHeader>
            <AlertDialogTitle>确认批量删除</AlertDialogTitle>
            <AlertDialogDescription className="text-zinc-400">
              确定要删除选中的 {selectedIds.size} 个标签吗？此操作不可撤销，标签下的文章将解除关联。
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel className="bg-zinc-800 border-zinc-700 text-white hover:bg-zinc-700">取消</AlertDialogCancel>
            <AlertDialogAction onClick={executeBulkDelete} className="bg-red-600 hover:bg-red-700 text-white">确认删除</AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </AdminLayoutInner>
  );
}
