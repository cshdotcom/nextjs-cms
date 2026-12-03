'use client';

import { useEffect, useState } from 'react';
import { useSession } from 'next-auth/react';
import { useRouter } from 'next/navigation';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Badge } from '@/components/ui/badge';
import { Card, CardContent } from '@/components/ui/card';
import { Checkbox } from '@/components/ui/checkbox';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger } from '@/components/ui/dialog';
import { AdminLayoutInner } from '@/components/admin/admin-layout';
import { motion, AnimatePresence } from 'framer-motion';
import { toast } from 'sonner';
import {
  FileText, Plus, Eye, EyeOff, Trash2, Edit3, Search as SearchIcon,
  Loader2, Copy, Layout, Clock, FolderOpen, X, ChevronRight,
  Layers, ArrowUpDown, Globe
} from 'lucide-react';

interface PageItem {
  id: string;
  slug: string;
  title: string;
  description?: string;
  keywords?: string;
  ogImage?: string;
  published: boolean;
  noIndex?: boolean;
  noFollow?: boolean;
  parentId?: string | null;
  sortOrder: number;
  template?: string;
  metaTitle?: string;
  metaDescription?: string;
  scheduledAt?: string | null;
  createdAt: string;
  updatedAt: string;
  blocks: { id: string; type: string }[];
  children?: PageItem[];
  parent?: { id: string; title: string; slug: string } | null;
}

export default function PagesManagementPage() {
  const { data: session, status } = useSession();
  const router = useRouter();
  const [pages, setPages] = useState<PageItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [searchQuery, setSearchQuery] = useState('');
  const [statusFilter, setStatusFilter] = useState<string>('all');
  const [sortBy, setSortBy] = useState<string>('newest');
  const [showNewPage, setShowNewPage] = useState(false);
  const [newPage, setNewPage] = useState({ title: '', slug: '' });
  const [creating, setCreating] = useState(false);
  const [selectedIds, setSelectedIds] = useState<Set<string>>(new Set());
  const [bulkAction, setBulkAction] = useState<string>('');

  useEffect(() => {
    if (status === 'unauthenticated') router.push('/admin/login');
  }, [status, router]);

  useEffect(() => {
    if (status !== 'authenticated') return;
    fetchPages();
  }, [status, searchQuery, statusFilter, sortBy]);

  const fetchPages = async () => {
    try {
      const params = new URLSearchParams();
      if (searchQuery) params.set('search', searchQuery);
      if (statusFilter !== 'all') params.set('status', statusFilter);
      if (sortBy) params.set('sort', sortBy);

      const res = await fetch(`/api/pages?${params.toString()}`);
      if (res.ok) {
        const data = await res.json();
        setPages(Array.isArray(data) ? data : []);
      }
    } catch {
      toast.error('加载页面列表失败');
    } finally {
      setLoading(false);
    }
  };

  const createPage = async () => {
    if (!newPage.title.trim()) {
      toast.error('页面标题不能为空');
      return;
    }
    setCreating(true);
    try {
      const slug = newPage.slug || newPage.title.toLowerCase()
        .replace(/[^a-z0-9\u4e00-\u9fa5]+/g, '-')
        .replace(/^-|-$/g, '');
      const res = await fetch('/api/pages', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ title: newPage.title, slug }),
      });
      if (res.ok) {
        const data = await res.json();
        toast.success('页面创建成功');
        setShowNewPage(false);
        setNewPage({ title: '', slug: '' });
        router.push(`/admin/pages/${data.id}`);
      } else {
        const err = await res.json();
        toast.error(err.error || '创建失败');
      }
    } catch {
      toast.error('创建失败');
    } finally {
      setCreating(false);
    }
  };

  const deletePage = async (id: string) => {
    if (!confirm('确定要删除此页面吗？此操作不可撤销。')) return;
    try {
      const res = await fetch(`/api/pages/${id}`, { method: 'DELETE' });
      if (res.ok) { toast.success('页面已删除'); fetchPages(); }
      else toast.error('删除失败');
    } catch { toast.error('删除失败'); }
  };

  const duplicatePage = async (id: string) => {
    try {
      const res = await fetch(`/api/pages/${id}/duplicate`, { method: 'POST' });
      if (res.ok) { toast.success('页面已复制'); fetchPages(); }
      else toast.error('复制失败');
    } catch { toast.error('复制失败'); }
  };

  const togglePublish = async (page: PageItem) => {
    try {
      const res = await fetch(`/api/pages/${page.id}`, {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ published: !page.published }),
      });
      if (res.ok) { toast.success(page.published ? '已取消发布' : '已发布'); fetchPages(); }
      else toast.error('操作失败');
    } catch { toast.error('操作失败'); }
  };

  // Bulk actions
  const toggleSelectAll = () => {
    if (selectedIds.size === pages.length) {
      setSelectedIds(new Set());
    } else {
      setSelectedIds(new Set(pages.map(p => p.id)));
    }
  };

  const toggleSelect = (id: string) => {
    const next = new Set(selectedIds);
    if (next.has(id)) next.delete(id); else next.add(id);
    setSelectedIds(next);
  };

  const executeBulkAction = async () => {
    if (!bulkAction || selectedIds.size === 0) return;
    const count = selectedIds.size;
    const actionLabel = bulkAction === 'delete' ? '删除' : bulkAction === 'publish' ? '发布' : '取消发布';

    if (bulkAction === 'delete' && !confirm(`确定要删除选中的 ${count} 个页面吗？此操作不可撤销。`)) return;

    try {
      const results = await Promise.allSettled(
        [...selectedIds].map(id => {
          if (bulkAction === 'delete') {
            return fetch(`/api/pages/${id}`, { method: 'DELETE' });
          }
          return fetch(`/api/pages/${id}`, {
            method: 'PUT',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({
              published: bulkAction === 'publish' ? true : false,
            }),
          });
        })
      );
      const succeeded = results.filter(r => r.status === 'fulfilled').length;
      toast.success(`已${actionLabel} ${succeeded}/${count} 个页面`);
      setSelectedIds(new Set());
      setBulkAction('');
      fetchPages();
    } catch {
      toast.error('批量操作失败');
    }
  };

  const getTemplateLabel = (template?: string) => {
    switch (template) {
      case 'full-width': return '全宽';
      case 'sidebar': return '侧边栏';
      default: return '默认';
    }
  };

  const getPageStatus = (page: PageItem) => {
    if (page.published && page.scheduledAt && new Date(page.scheduledAt) > new Date()) {
      return 'scheduled';
    }
    return page.published ? 'published' : 'draft';
  };

  const getStatusBadge = (page: PageItem) => {
    const pageStatus = getPageStatus(page);
    switch (pageStatus) {
      case 'scheduled':
        return <Badge className="text-[10px] bg-blue-500/10 text-blue-400"><Clock className="h-3 w-3 mr-0.5" />定时</Badge>;
      case 'published':
        return <Badge className="text-[10px] bg-emerald-500/10 text-emerald-400">已发布</Badge>;
      default:
        return <Badge className="text-[10px] bg-zinc-800 text-zinc-400">草稿</Badge>;
    }
  };

  if (status === 'loading' || loading) {
    return (
      <div className="min-h-screen bg-zinc-950 flex items-center justify-center">
        <div className="animate-spin w-10 h-10 border-2 border-emerald-500 border-t-transparent rounded-full" />
      </div>
    );
  }

  const published = pages.filter(p => p.published).length;
  const draft = pages.filter(p => !p.published).length;
  const scheduled = pages.filter(p => getPageStatus(p) === 'scheduled').length;

  return (
    <AdminLayoutInner activeItem="pages">
      {/* Header */}
      <div className="sticky top-0 z-30 bg-zinc-900/80 backdrop-blur-xl border-b border-zinc-800 px-4 md:px-8 py-4 flex items-center justify-between">
        <div>
          <h1 className="text-xl font-bold">页面管理</h1>
          <p className="text-zinc-400 text-sm hidden sm:block">管理网站的所有页面</p>
        </div>
        <Dialog open={showNewPage} onOpenChange={setShowNewPage}>
          <DialogTrigger asChild>
            <Button className="gap-2 bg-emerald-600 hover:bg-emerald-700 text-white text-sm">
              <Plus className="h-4 w-4" />
              <span className="hidden sm:inline">新建页面</span><span className="sm:hidden">新建</span>
            </Button>
          </DialogTrigger>
          <DialogContent className="bg-zinc-900 border-zinc-800 text-white">
            <DialogHeader><DialogTitle>创建新页面</DialogTitle></DialogHeader>
            <div className="space-y-4 pt-4">
              <div>
                <label className="text-zinc-300 text-sm">页面标题 *</label>
                <Input
                  value={newPage.title}
                  onChange={e => setNewPage({
                    ...newPage,
                    title: e.target.value,
                    slug: newPage.slug || e.target.value.toLowerCase().replace(/[^a-z0-9\u4e00-\u9fa5]+/g, '-').replace(/^-|-$/g, ''),
                  })}
                  placeholder="输入页面标题"
                  className="bg-zinc-800 border-zinc-700 text-white mt-1.5"
                />
              </div>
              <div>
                <label className="text-zinc-300 text-sm">URL路径 (slug)</label>
                <Input
                  value={newPage.slug}
                  onChange={e => setNewPage({ ...newPage, slug: e.target.value })}
                  placeholder="自动生成或自定义"
                  className="bg-zinc-800 border-zinc-700 text-white mt-1.5"
                />
              </div>
              <Button
                onClick={createPage}
                disabled={creating || !newPage.title.trim()}
                className="w-full bg-emerald-600 hover:bg-emerald-700 text-white"
              >
                {creating ? <><Loader2 className="h-4 w-4 mr-2 animate-spin" />创建中...</> : '创建页面'}
              </Button>
            </div>
          </DialogContent>
        </Dialog>
      </div>

      <div className="p-4 md:p-8">
        {/* Stats */}
        <div className="grid grid-cols-2 md:grid-cols-4 gap-3 md:gap-4 mb-6">
          {[
            { label: '总页面', count: pages.length, icon: Layers, color: 'emerald' },
            { label: '已发布', count: published, icon: Eye, color: 'teal' },
            { label: '草稿', count: draft, icon: EyeOff, color: 'amber' },
            { label: '定时', count: scheduled, icon: Clock, color: 'blue' },
          ].map(stat => (
            <Card key={stat.label} className="bg-zinc-900 border-zinc-800">
              <CardContent className="p-3 md:p-5 flex items-center gap-3">
                <div className={`w-10 h-10 rounded-xl bg-${stat.color}-500/10 text-${stat.color}-400 flex items-center justify-center shrink-0`}>
                  <stat.icon className="h-5 w-5" />
                </div>
                <div>
                  <p className="text-xl md:text-2xl font-bold">{stat.count}</p>
                  <p className="text-zinc-400 text-xs">{stat.label}</p>
                </div>
              </CardContent>
            </Card>
          ))}
        </div>

        {/* Search & Filters */}
        <div className="flex flex-wrap gap-3 mb-4">
          <div className="relative flex-1 min-w-[200px] max-w-md">
            <SearchIcon className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-zinc-500" />
            <Input
              value={searchQuery}
              onChange={e => setSearchQuery(e.target.value)}
              placeholder="搜索页面..."
              className="pl-10 bg-zinc-900 border-zinc-800 text-white"
            />
          </div>
          <select
            value={statusFilter}
            onChange={e => setStatusFilter(e.target.value)}
            className="rounded-md bg-zinc-900 border border-zinc-800 text-white px-3 py-2 text-sm"
          >
            <option value="all">全部状态</option>
            <option value="published">已发布</option>
            <option value="draft">草稿</option>
          </select>
          <select
            value={sortBy}
            onChange={e => setSortBy(e.target.value)}
            className="rounded-md bg-zinc-900 border border-zinc-800 text-white px-3 py-2 text-sm"
          >
            <option value="newest">最新创建</option>
            <option value="oldest">最早创建</option>
            <option value="updated">最近更新</option>
            <option value="title">按标题</option>
          </select>
        </div>

        {/* Bulk Actions Bar */}
        <AnimatePresence>
          {selectedIds.size > 0 && (
            <motion.div
              initial={{ opacity: 0, height: 0 }}
              animate={{ opacity: 1, height: 'auto' }}
              exit={{ opacity: 0, height: 0 }}
              className="overflow-hidden"
            >
              <div className="flex items-center gap-3 mb-4 p-3 bg-emerald-500/5 border border-emerald-500/20 rounded-lg">
                <span className="text-sm text-emerald-400 font-medium">已选择 {selectedIds.size} 个页面</span>
                <Button variant="ghost" size="sm" onClick={() => setSelectedIds(new Set())} className="text-zinc-400 h-7 text-xs gap-1">
                  <X className="h-3 w-3" />取消选择
                </Button>
                <div className="flex-1" />
                <select
                  value={bulkAction}
                  onChange={e => setBulkAction(e.target.value)}
                  className="rounded-md bg-zinc-800 border border-zinc-700 text-white px-3 py-1.5 text-xs"
                >
                  <option value="">批量操作</option>
                  <option value="publish">批量发布</option>
                  <option value="unpublish">批量取消发布</option>
                  <option value="delete">批量删除</option>
                </select>
                <Button
                  size="sm"
                  onClick={executeBulkAction}
                  disabled={!bulkAction}
                  className="bg-emerald-600 hover:bg-emerald-700 text-white text-xs h-8"
                >
                  执行
                </Button>
              </div>
            </motion.div>
          )}
        </AnimatePresence>

        {/* Select All Checkbox */}
        {pages.length > 0 && (
          <div className="flex items-center gap-3 mb-3 px-1">
            <Checkbox
              checked={selectedIds.size === pages.length && pages.length > 0}
              onCheckedChange={toggleSelectAll}
              className="border-zinc-600"
            />
            <span className="text-xs text-zinc-500">
              {selectedIds.size === pages.length ? '取消全选' : '全选'}
            </span>
          </div>
        )}

        {/* Pages Grid */}
        <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-4">
          <AnimatePresence mode="popLayout">
            {pages.length === 0 ? (
              <motion.div
                initial={{ opacity: 0 }}
                animate={{ opacity: 1 }}
                className="col-span-full"
              >
                <div className="text-center py-20">
                  <div className="w-20 h-20 rounded-full bg-zinc-800/50 flex items-center justify-center mx-auto mb-4">
                    <FolderOpen className="h-10 w-10 text-zinc-600" />
                  </div>
                  <p className="text-lg font-medium text-zinc-400">暂无页面</p>
                  <p className="text-sm text-zinc-500 mb-6">点击"新建页面"开始创建您的第一个页面</p>
                  <Button
                    onClick={() => setShowNewPage(true)}
                    className="gap-2 bg-emerald-600 hover:bg-emerald-700 text-white"
                  >
                    <Plus className="h-4 w-4" />新建页面
                  </Button>
                </div>
              </motion.div>
            ) : pages.map((page, idx) => (
              <motion.div
                key={page.id}
                initial={{ opacity: 0, y: 10 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, scale: 0.95 }}
                transition={{ delay: idx * 0.03 }}
                layout
              >
                <Card className={`bg-zinc-900 border-zinc-800 hover:border-zinc-700 transition-all group ${selectedIds.has(page.id) ? 'ring-1 ring-emerald-500/50 border-emerald-500/30' : ''}`}>
                  <CardContent className="p-4 md:p-5">
                    {/* Card header with checkbox and status */}
                    <div className="flex items-start gap-3 mb-3">
                      <div className="pt-0.5 shrink-0">
                        <Checkbox
                          checked={selectedIds.has(page.id)}
                          onCheckedChange={() => toggleSelect(page.id)}
                          className="border-zinc-600"
                        />
                      </div>
                      <div className="flex-1 min-w-0">
                        <div className="flex items-center gap-2 flex-wrap mb-1">
                          {/* Parent page indicator */}
                          {page.parent && (
                            <span className="flex items-center gap-1 text-[10px] text-zinc-500 bg-zinc-800 px-1.5 py-0.5 rounded">
                              <ChevronRight className="h-2.5 w-2.5" />
                              {page.parent.title}
                            </span>
                          )}
                          {getStatusBadge(page)}
                          {page.template && page.template !== 'default' && (
                            <Badge className="text-[10px] bg-purple-500/10 text-purple-400">
                              <Layout className="h-3 w-3 mr-0.5" />{getTemplateLabel(page.template)}
                            </Badge>
                          )}
                        </div>
                        <h3
                          className="font-semibold text-sm md:text-base cursor-pointer hover:text-emerald-400 transition-colors truncate"
                          onClick={() => router.push(`/admin/pages/${page.id}`)}
                        >
                          {page.title}
                        </h3>
                        <p className="text-xs text-zinc-500 truncate mt-0.5">/{page.slug}</p>
                      </div>
                    </div>

                    {/* Description preview */}
                    {page.description && (
                      <p className="text-xs text-zinc-400 line-clamp-2 mb-3 pl-8">
                        {page.description}
                      </p>
                    )}

                    {/* Meta info */}
                    <div className="flex items-center gap-3 text-xs text-zinc-500 pl-8 mb-3">
                      <span className="flex items-center gap-1">
                        <FileText className="h-3 w-3" />{page.blocks?.length || 0} 个区块
                      </span>
                      {page.scheduledAt && new Date(page.scheduledAt) > new Date() && (
                        <span className="flex items-center gap-1 text-blue-400">
                          <Clock className="h-3 w-3" />
                          {new Date(page.scheduledAt).toLocaleDateString('zh-CN')}
                        </span>
                      )}
                      <span className="text-zinc-600">
                        更新于 {new Date(page.updatedAt).toLocaleDateString('zh-CN')}
                      </span>
                    </div>

                    {/* Children pages indicator */}
                    {page.children && page.children.length > 0 && (
                      <div className="pl-8 mb-3">
                        <div className="flex items-center gap-1 text-xs text-zinc-500">
                          <Layers className="h-3 w-3" />
                          <span>{page.children.length} 个子页面</span>
                          <div className="flex gap-1 ml-1">
                            {page.children.slice(0, 3).map(child => (
                              <Badge key={child.id} className="text-[9px] bg-zinc-800 text-zinc-400 px-1.5 py-0">
                                {child.title}
                              </Badge>
                            ))}
                            {page.children.length > 3 && (
                              <span className="text-zinc-600">+{page.children.length - 3}</span>
                            )}
                          </div>
                        </div>
                      </div>
                    )}

                    {/* Actions */}
                    <div className="flex items-center gap-1 pl-8 pt-2 border-t border-zinc-800/50">
                      <Button
                        variant="ghost"
                        size="sm"
                        onClick={() => router.push(`/admin/pages/${page.id}`)}
                        className="gap-1 bg-emerald-600 hover:bg-emerald-700 text-white text-xs h-7"
                      >
                        <Edit3 className="h-3 w-3" />编辑
                      </Button>
                      <Button
                        variant="ghost"
                        size="sm"
                        onClick={() => {
                          const url = `/${page.slug === 'home' ? '' : page.slug}`;
                          window.open(url, '_blank');
                        }}
                        className="text-zinc-400 hover:text-white h-7 w-7 p-0"
                        title="预览"
                      >
                        <Eye className="h-3.5 w-3.5" />
                      </Button>
                      <Button
                        variant="ghost"
                        size="sm"
                        onClick={() => togglePublish(page)}
                        className="text-zinc-400 hover:text-white h-7 w-7 p-0"
                        title={page.published ? '取消发布' : '发布'}
                      >
                        {page.published ? <EyeOff className="h-3.5 w-3.5" /> : <Eye className="h-3.5 w-3.5" />}
                      </Button>
                      <Button
                        variant="ghost"
                        size="sm"
                        onClick={() => duplicatePage(page.id)}
                        className="text-zinc-400 hover:text-white h-7 w-7 p-0"
                        title="复制页面"
                      >
                        <Copy className="h-3.5 w-3.5" />
                      </Button>
                      <div className="flex-1" />
                      <Button
                        variant="ghost"
                        size="sm"
                        onClick={() => deletePage(page.id)}
                        className="text-zinc-400 hover:text-red-400 h-7 w-7 p-0"
                        title="删除"
                      >
                        <Trash2 className="h-3.5 w-3.5" />
                      </Button>
                    </div>
                  </CardContent>
                </Card>
              </motion.div>
            ))}
          </AnimatePresence>
        </div>
      </div>
    </AdminLayoutInner>
  );
}
