'use client';

import { useEffect, useState, useMemo } from 'react';
import { useSession } from 'next-auth/react';
import { useRouter } from 'next/navigation';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Textarea } from '@/components/ui/textarea';
import { Badge } from '@/components/ui/badge';
import { Card, CardContent } from '@/components/ui/card';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger } from '@/components/ui/dialog';
import { AdminLayoutInner } from '@/components/admin/admin-layout';
import { motion } from 'framer-motion';
import { toast } from 'sonner';
import {
  FolderTree, Plus, Edit3, Trash2, ChevronRight, Loader2,
  FolderOpen, FileText, ArrowUp, ArrowDown, Filter
} from 'lucide-react';

interface CategoryItem {
  id: string;
  name: string;
  slug: string;
  description?: string;
  coverImage?: string;
  parentId?: string;
  sortOrder: number;
  articles?: { id: string }[];
  children?: CategoryItem[];
  createdAt: string;
}

export default function CategoriesPage() {
  const { data: session, status } = useSession();
  const router = useRouter();
  const [categories, setCategories] = useState<CategoryItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [showDialog, setShowDialog] = useState(false);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [form, setForm] = useState({ name: '', slug: '', description: '', parentId: '', sortOrder: 0 });
  const [submitting, setSubmitting] = useState(false);

  // Alphabetical filter state
  const [selectedLetter, setSelectedLetter] = useState<string>('all');

  // Flatten categories (compute before any early returns)
  const flatList = useMemo(() => {
    const flatten = (cats: CategoryItem[], level = 0): (CategoryItem & { level: number })[] => {
      return cats.flatMap(cat => [{ ...cat, level }, ...flatten(cat.children || [], level + 1)]);
    };
    return flatten(categories);
  }, [categories]);

  // Generate available letters from categories
  const availableLetters = useMemo(() => {
    const letters = new Set<string>();
    flatList.forEach(c => {
      const first = c.name.charAt(0);
      if (/[0-9]/.test(first)) {
        letters.add('0-9');
      } else if (/[a-zA-Z]/.test(first)) {
        letters.add(first.toUpperCase());
      }
    });
    return letters;
  }, [flatList]);

  // Filter flatList by selected letter
  const filteredFlatList = selectedLetter === 'all' ? flatList : flatList.filter(c => {
    if (selectedLetter === '0-9') {
      return /[0-9]/.test(c.name.charAt(0));
    }
    return c.name.charAt(0).toUpperCase() === selectedLetter;
  });

  useEffect(() => { if (status === 'unauthenticated') router.push('/admin/login'); }, [status, router]);
  useEffect(() => { if (status === 'authenticated') fetchCategories(); }, [status]);

  const fetchCategories = async () => {
    try {
      const res = await fetch('/api/categories');
      if (res.ok) setCategories(await res.json());
    } catch { toast.error('加载分类失败'); }
    finally { setLoading(false); }
  };

  const openCreate = () => {
    setEditingId(null);
    setForm({ name: '', slug: '', description: '', parentId: '', sortOrder: 0 });
    setShowDialog(true);
  };

  const openEdit = (cat: CategoryItem) => {
    setEditingId(cat.id);
    setForm({ name: cat.name, slug: cat.slug, description: cat.description || '', parentId: cat.parentId || '', sortOrder: cat.sortOrder });
    setShowDialog(true);
  };

  const handleSubmit = async () => {
    if (!form.name.trim()) { toast.error('分类名称不能为空'); return; }
    setSubmitting(true);
    try {
      const slug = form.slug || form.name.toLowerCase().replace(/[^a-z0-9\u4e00-\u9fa5]+/g, '-').replace(/^-|-$/g, '');
      const url = editingId ? `/api/categories/${editingId}` : '/api/categories';
      const method = editingId ? 'PUT' : 'POST';
      const res = await fetch(url, {
        method,
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ ...form, slug }),
      });
      if (res.ok) {
        toast.success(editingId ? '分类已更新' : '分类已创建');
        setShowDialog(false);
        fetchCategories();
      } else {
        const data = await res.json();
        toast.error(data.error || '操作失败');
      }
    } catch { toast.error('操作失败'); }
    finally { setSubmitting(false); }
  };

  const deleteCategory = async (id: string) => {
    if (!confirm('确定删除此分类？其下文章将变为未分类。')) return;
    try {
      const res = await fetch(`/api/categories/${id}`, { method: 'DELETE' });
      if (res.ok) { toast.success('分类已删除'); fetchCategories(); }
      else toast.error('删除失败');
    } catch { toast.error('删除失败'); }
  };

  if (status === 'loading' || loading) {
    return (
      <AdminLayoutInner activeItem="categories">
        <div className="p-4 md:p-8">
          <div className="flex items-center justify-between mb-6">
            <div>
              <div className="animate-pulse bg-zinc-800 rounded h-6 w-32 mb-2" />
              <div className="animate-pulse bg-zinc-800 rounded h-4 w-48" />
            </div>
          </div>
          <div className="space-y-2">
            {Array.from({ length: 5 }).map((_, i) => (
              <div key={i} className="bg-zinc-900 border border-zinc-800 rounded-lg p-4">
                <div className="flex items-center gap-3">
                  <div className="animate-pulse bg-zinc-800 rounded h-4 w-4" />
                  <div className="animate-pulse bg-zinc-800 rounded h-4 w-24" />
                  <div className="animate-pulse bg-zinc-800 rounded-full h-5 w-16" />
                  <div className="animate-pulse bg-zinc-800 rounded-full h-5 w-12" />
                </div>
              </div>
            ))}
          </div>
        </div>
      </AdminLayoutInner>
    );
  }

  return (
    <AdminLayoutInner activeItem="categories">
      <div className="sticky top-0 z-30 bg-zinc-900/80 backdrop-blur-xl border-b border-zinc-800 px-4 md:px-8 py-4 flex items-center justify-between">
        <div>
          <h1 className="text-xl font-bold">分类管理</h1>
          <p className="text-zinc-400 text-sm hidden sm:block">管理文章分类，支持无限级嵌套</p>
        </div>
        <Button onClick={openCreate} className="gap-2 bg-emerald-600 hover:bg-emerald-700 text-white text-sm">
          <Plus className="h-4 w-4" />新建分类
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

        {flatList.length === 0 ? (
          <div className="text-center py-16 text-zinc-500">
            <FolderOpen className="h-12 w-12 mx-auto mb-4 opacity-30" />
            <p className="text-lg font-medium">暂无分类</p>
            <p className="text-sm">点击"新建分类"开始创建</p>
          </div>
        ) : (
          <div className="space-y-2">
            {filteredFlatList.map((cat, idx) => (
              <motion.div key={cat.id} initial={{ opacity: 0, y: 5 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: idx * 0.03 }}>
                <Card className="bg-zinc-900 border-zinc-800 hover:border-zinc-700 transition-colors">
                  <CardContent className="p-3 md:p-4">
                    <div className="flex items-center justify-between gap-3" style={{ paddingLeft: `${cat.level * 24}px` }}>
                      <div className="flex items-center gap-2 md:gap-3 min-w-0 flex-1">
                        {cat.level > 0 && <ChevronRight className="h-4 w-4 text-zinc-600 shrink-0" />}
                        <FolderTree className="h-4 w-4 text-emerald-400 shrink-0" />
                        <div className="min-w-0">
                          <div className="flex items-center gap-2">
                            <span className="font-medium text-sm truncate">{cat.name}</span>
                            <Badge variant="outline" className="text-[10px] border-zinc-700 text-zinc-500">/{cat.slug}</Badge>
                            <Badge className="text-[10px] bg-zinc-800 text-zinc-400">
                              <FileText className="h-2.5 w-2.5 mr-0.5" />{cat.articles?.length || 0}
                            </Badge>
                          </div>
                          {cat.description && <p className="text-xs text-zinc-500 truncate mt-0.5">{cat.description}</p>}
                        </div>
                      </div>
                      <div className="flex items-center gap-1 shrink-0">
                        <Button variant="ghost" size="sm" onClick={() => openEdit(cat)} className="text-zinc-400 hover:text-white h-8 w-8 p-0"><Edit3 className="h-4 w-4" /></Button>
                        <Button variant="ghost" size="sm" onClick={() => deleteCategory(cat.id)} className="text-zinc-400 hover:text-red-400 h-8 w-8 p-0"><Trash2 className="h-4 w-4" /></Button>
                      </div>
                    </div>
                  </CardContent>
                </Card>
              </motion.div>
            ))}
          </div>
        )}
      </div>

      <Dialog open={showDialog} onOpenChange={setShowDialog}>
        <DialogContent className="bg-zinc-900 border-zinc-800 text-white">
          <DialogHeader><DialogTitle>{editingId ? '编辑分类' : '新建分类'}</DialogTitle></DialogHeader>
          <div className="space-y-4 pt-4">
            <div>
              <Label className="text-zinc-300">分类名称 *</Label>
              <Input value={form.name} onChange={e => setForm({ ...form, name: e.target.value })} placeholder="例如：技术分享" className="bg-zinc-800 border-zinc-700 text-white mt-1.5" />
            </div>
            <div>
              <Label className="text-zinc-300">URL路径 (slug)</Label>
              <Input value={form.slug} onChange={e => setForm({ ...form, slug: e.target.value })} placeholder="自动生成或自定义" className="bg-zinc-800 border-zinc-700 text-white mt-1.5" />
            </div>
            <div>
              <Label className="text-zinc-300">描述</Label>
              <Textarea value={form.description} onChange={e => setForm({ ...form, description: e.target.value })} placeholder="分类描述..." rows={2} className="bg-zinc-800 border-zinc-700 text-white mt-1.5" />
            </div>
            <div>
              <Label className="text-zinc-300">父分类</Label>
              <select value={form.parentId} onChange={e => setForm({ ...form, parentId: e.target.value })} className="w-full rounded-md bg-zinc-800 border border-zinc-700 text-white px-3 py-2 text-sm mt-1.5">
                <option value="">无（顶级分类）</option>
                {categories.filter(c => c.id !== editingId).map(c => <option key={c.id} value={c.id}>{c.name}</option>)}
              </select>
            </div>
            <div>
              <Label className="text-zinc-300">排序</Label>
              <Input type="number" value={form.sortOrder} onChange={e => setForm({ ...form, sortOrder: parseInt(e.target.value) || 0 })} className="bg-zinc-800 border-zinc-700 text-white mt-1.5" />
            </div>
            <Button onClick={handleSubmit} disabled={submitting || !form.name.trim()} className="w-full bg-emerald-600 hover:bg-emerald-700 text-white">
              {submitting ? <Loader2 className="h-4 w-4 mr-2 animate-spin" /> : null}
              {editingId ? '保存修改' : '创建分类'}
            </Button>
          </div>
        </DialogContent>
      </Dialog>
    </AdminLayoutInner>
  );
}
