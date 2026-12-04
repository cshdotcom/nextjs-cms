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
import { HoverCard, HoverCardContent, HoverCardTrigger } from '@/components/ui/hover-card';
import { AdminLayoutInner } from '@/components/admin/admin-layout';
import { motion } from 'framer-motion';
import { toast } from 'sonner';
import {
  FileText, Plus, Eye, EyeOff, Trash2, Edit3, Search as SearchIcon,
  Loader2, Filter, ArrowUpDown, Star, StarOff, FolderOpen,
  CheckSquare, Square, MessageSquare, MousePointerClick, X, Calendar,
} from 'lucide-react';

interface ArticleItem {
  id: string;
  slug: string;
  title: string;
  subtitle?: string;
  excerpt?: string;
  coverImage?: string;
  published: boolean;
  featured: boolean;
  views: number;
  commentCount?: number;
  createdAt: string;
  updatedAt: string;
  author?: { name?: string; username: string; avatar?: string };
  category?: { id: string; name: string; slug: string } | null;
  tags?: { id: string; name: string; slug: string; color?: string }[];
}

interface CategoryItem {
  id: string;
  name: string;
  slug: string;
}

// Alphabet letters for filtering
const ALPHABET = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ'.split('');

export default function ArticlesPage() {
  const { data: session, status } = useSession();
  const router = useRouter();
  const [articles, setArticles] = useState<ArticleItem[]>([]);
  const [categories, setCategories] = useState<CategoryItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [searchQuery, setSearchQuery] = useState('');
  const [statusFilter, setStatusFilter] = useState<string>('all');
  const [categoryFilter, setCategoryFilter] = useState<string>('all');
  const [authorFilter, setAuthorFilter] = useState<string>('all');
  const [authors, setAuthors] = useState<{ id: string; name: string | null; username: string }[]>([]);
  const [sortBy, setSortBy] = useState<string>('newest');
  const [showNewArticle, setShowNewArticle] = useState(false);
  const [newArticle, setNewArticle] = useState({ title: '', slug: '', categoryId: '' });
  const [creating, setCreating] = useState(false);
  const [selectedIds, setSelectedIds] = useState<Set<string>>(new Set());
  const [bulkAction, setBulkAction] = useState<string>('');
  const [previewArticle, setPreviewArticle] = useState<ArticleItem | null>(null);
  const [previewTimeout, setPreviewTimeout] = useState<NodeJS.Timeout | null>(null);

  // Alphabet and date range filters
  const [alphaFilter, setAlphaFilter] = useState<string>('');
  const [dateFrom, setDateFrom] = useState<string>('');
  const [dateTo, setDateTo] = useState<string>('');

  useEffect(() => {
    if (status === 'unauthenticated') router.push('/admin/login');
  }, [status, router]);

  useEffect(() => {
    if (status !== 'authenticated') return;
    fetchArticles();
    fetchCategories();
    fetchAuthors();
  }, [status, searchQuery, statusFilter, categoryFilter, authorFilter, sortBy]);

  const fetchArticles = async () => {
    try {
      const params = new URLSearchParams();
      if (searchQuery) params.set('search', searchQuery);
      if (statusFilter !== 'all') params.set('status', statusFilter);
      if (categoryFilter !== 'all') params.set('categoryId', categoryFilter);
      if (authorFilter !== 'all') params.set('authorId', authorFilter);
      if (sortBy) params.set('sort', sortBy === 'newest' ? 'createdAt' : sortBy === 'oldest' ? 'createdAt' : 'views');
      if (sortBy === 'oldest') params.set('order', 'asc');
      if (dateFrom) params.set('dateFrom', dateFrom);
      if (dateTo) params.set('dateTo', dateTo);

      const res = await fetch(`/api/articles?${params.toString()}`);
      if (res.ok) {
        const data = await res.json();
        setArticles(Array.isArray(data) ? data : data.data || []);
      }
    } catch (err) {
      console.error('Failed to fetch articles:', err);
      toast.error('加载文章列表失败');
    } finally {
      setLoading(false);
    }
  };

  const fetchCategories = async () => {
    try {
      const res = await fetch('/api/categories');
      if (res.ok) setCategories(await res.json());
    } catch {}
  };

  const fetchAuthors = async () => {
    try {
      const res = await fetch('/api/admin');
      if (res.ok) setAuthors(await res.json());
    } catch {}
  };

  const createArticle = async () => {
    if (!newArticle.title.trim()) {
      toast.error('文章标题不能为空');
      return;
    }
    setCreating(true);
    try {
      const slug = newArticle.slug || newArticle.title.toLowerCase().replace(/[^a-z0-9\u4e00-\u9fa5]+/g, '-').replace(/^-|-$/g, '');
      const res = await fetch('/api/articles', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ title: newArticle.title, slug, categoryId: newArticle.categoryId || undefined }),
      });
      if (res.ok) {
        const data = await res.json();
        toast.success('文章创建成功');
        setShowNewArticle(false);
        setNewArticle({ title: '', slug: '', categoryId: '' });
        router.push(`/admin/articles/${data.id}`);
      } else {
        const data = await res.json();
        toast.error(data.error || '创建失败');
      }
    } catch {
      toast.error('创建失败');
    } finally {
      setCreating(false);
    }
  };

  const deleteArticle = async (id: string) => {
    if (!confirm('确定要删除此文章吗？')) return;
    try {
      const res = await fetch(`/api/articles/${id}`, { method: 'DELETE' });
      if (res.ok) { toast.success('文章已删除'); fetchArticles(); }
      else toast.error('删除失败');
    } catch { toast.error('删除失败'); }
  };

  const togglePublish = async (article: ArticleItem) => {
    try {
      const res = await fetch(`/api/articles/${article.id}`, {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ published: !article.published }),
      });
      if (res.ok) { toast.success(article.published ? '已取消发布' : '已发布'); fetchArticles(); }
      else toast.error('操作失败');
    } catch { toast.error('操作失败'); }
  };

  const toggleFeatured = async (article: ArticleItem) => {
    try {
      const res = await fetch(`/api/articles/${article.id}`, {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ featured: !article.featured }),
      });
      if (res.ok) { toast.success(article.featured ? '已取消置顶' : '已置顶'); fetchArticles(); }
      else toast.error('操作失败');
    } catch { toast.error('操作失败'); }
  };

  // Bulk actions
  const toggleSelectAll = () => {
    if (selectedIds.size === filteredArticles.length) {
      setSelectedIds(new Set());
    } else {
      setSelectedIds(new Set(filteredArticles.map(a => a.id)));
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

    if (bulkAction === 'delete' && !confirm(`确定要删除选中的 ${count} 篇文章吗？此操作不可撤销。`)) return;

    try {
      const results = await Promise.allSettled(
        [...selectedIds].map(id =>
          fetch(`/api/articles/${id}`, {
            method: 'PUT',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({
              ...(bulkAction === 'delete' ? {} : {}),
              published: bulkAction === 'publish' ? true : bulkAction === 'unpublish' ? false : undefined,
            }),
          }).then(res => {
            if (bulkAction === 'delete') {
              return fetch(`/api/articles/${id}`, { method: 'DELETE' });
            }
            return res;
          })
        )
      );

      const succeeded = results.filter(r => r.status === 'fulfilled').length;
      toast.success(`已${actionLabel} ${succeeded}/${count} 篇文章`);
      setSelectedIds(new Set());
      setBulkAction('');
      fetchArticles();
    } catch {
      toast.error('批量操作失败');
    }
  };

  // Preview on hover
  const handleMouseEnter = (article: ArticleItem) => {
    const timeout = setTimeout(() => setPreviewArticle(article), 400);
    setPreviewTimeout(timeout);
  };

  const handleMouseLeave = () => {
    if (previewTimeout) clearTimeout(previewTimeout);
    setPreviewArticle(null);
  };

  // Client-side filtering for alphabet and date range
  const filteredArticles = articles.filter((article) => {
    // Alphabet filter
    if (alphaFilter) {
      const firstChar = article.title.charAt(0).toUpperCase();
      if (alphaFilter === '#') {
        // Non-letter characters
        if (/[A-Z]/.test(firstChar)) return false;
      } else {
        if (firstChar !== alphaFilter) return false;
      }
    }

    // Date range filter
    if (dateFrom) {
      const articleDate = new Date(article.createdAt);
      const from = new Date(dateFrom);
      from.setHours(0, 0, 0, 0);
      if (articleDate < from) return false;
    }
    if (dateTo) {
      const articleDate = new Date(article.createdAt);
      const to = new Date(dateTo);
      to.setHours(23, 59, 59, 999);
      if (articleDate > to) return false;
    }

    return true;
  });

  // Clear all filters
  const clearAllFilters = () => {
    setAlphaFilter('');
    setDateFrom('');
    setDateTo('');
    setSearchQuery('');
    setStatusFilter('all');
    setCategoryFilter('all');
    setAuthorFilter('all');
    setSortBy('newest');
  };

  const hasActiveFilters = alphaFilter || dateFrom || dateTo || searchQuery || statusFilter !== 'all' || categoryFilter !== 'all' || authorFilter !== 'all';

  if (status === 'loading' || loading) {
    return (
      <div className="min-h-screen bg-zinc-950 flex items-center justify-center">
        <div className="animate-spin w-10 h-10 border-2 border-emerald-500 border-t-transparent rounded-full" />
      </div>
    );
  }

  const published = articles.filter(a => a.published).length;
  const draft = articles.filter(a => !a.published).length;
  const featured = articles.filter(a => a.featured).length;

  return (
    <AdminLayoutInner activeItem="articles">
      <div className="sticky top-0 z-30 bg-zinc-900/80 backdrop-blur-xl border-b border-zinc-800 px-4 md:px-8 py-4 flex items-center justify-between">
        <div>
          <h1 className="text-xl font-bold">文章管理</h1>
          <p className="text-zinc-400 text-sm hidden sm:block">管理网站的所有文章内容</p>
        </div>
        <Dialog open={showNewArticle} onOpenChange={setShowNewArticle}>
          <DialogTrigger asChild>
            <Button className="gap-2 bg-emerald-600 hover:bg-emerald-700 text-white text-sm">
              <Plus className="h-4 w-4" />
              <span className="hidden sm:inline">新建文章</span><span className="sm:hidden">新建</span>
            </Button>
          </DialogTrigger>
          <DialogContent className="bg-zinc-900 border-zinc-800 text-white">
            <DialogHeader><DialogTitle>创建新文章</DialogTitle></DialogHeader>
            <div className="space-y-4 pt-4">
              <div>
                <label className="text-zinc-300 text-sm">文章标题 *</label>
                <Input value={newArticle.title} onChange={e => setNewArticle({ ...newArticle, title: e.target.value })} placeholder="输入文章标题" className="bg-zinc-800 border-zinc-700 text-white mt-1.5" />
              </div>
              <div>
                <label className="text-zinc-300 text-sm">URL路径 (slug)</label>
                <Input value={newArticle.slug} onChange={e => setNewArticle({ ...newArticle, slug: e.target.value })} placeholder="自动生成或自定义" className="bg-zinc-800 border-zinc-700 text-white mt-1.5" />
              </div>
              <div>
                <label className="text-zinc-300 text-sm">分类</label>
                <select value={newArticle.categoryId} onChange={e => setNewArticle({ ...newArticle, categoryId: e.target.value })} className="w-full rounded-md bg-zinc-800 border border-zinc-700 text-white px-3 py-2 text-sm mt-1.5">
                  <option value="">无分类</option>
                  {categories.map(c => <option key={c.id} value={c.id}>{c.name}</option>)}
                </select>
              </div>
              <Button onClick={createArticle} disabled={creating || !newArticle.title.trim()} className="w-full bg-emerald-600 hover:bg-emerald-700 text-white">
                {creating ? <><Loader2 className="h-4 w-4 mr-2 animate-spin" />创建中...</> : '创建文章'}
              </Button>
            </div>
          </DialogContent>
        </Dialog>
      </div>

      <div className="p-4 md:p-8">
        {/* Stats */}
        <div className="grid grid-cols-2 md:grid-cols-4 gap-3 md:gap-4 mb-6">
          {[
            { label: '总文章', count: articles.length, icon: FileText, color: 'emerald' },
            { label: '已发布', count: published, icon: Eye, color: 'teal' },
            { label: '草稿', count: draft, icon: EyeOff, color: 'amber' },
            { label: '置顶', count: featured, icon: Star, color: 'rose' },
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
            <Input value={searchQuery} onChange={e => setSearchQuery(e.target.value)} placeholder="搜索文章..." className="pl-10 bg-zinc-900 border-zinc-800 text-white" />
          </div>
          <select value={statusFilter} onChange={e => setStatusFilter(e.target.value)} className="rounded-md bg-zinc-900 border border-zinc-800 text-white px-3 py-2 text-sm">
            <option value="all">全部状态</option>
            <option value="published">已发布</option>
            <option value="draft">草稿</option>
          </select>
          <select value={categoryFilter} onChange={e => setCategoryFilter(e.target.value)} className="rounded-md bg-zinc-900 border border-zinc-800 text-white px-3 py-2 text-sm">
            <option value="all">全部分类</option>
            {categories.map(c => <option key={c.id} value={c.id}>{c.name}</option>)}
          </select>
          <select value={authorFilter} onChange={e => setAuthorFilter(e.target.value)} className="rounded-md bg-zinc-900 border border-zinc-800 text-white px-3 py-2 text-sm">
            <option value="all">全部作者</option>
            {authors.map(a => <option key={a.id} value={a.id}>{a.name || a.username}</option>)}
          </select>
          <select value={sortBy} onChange={e => setSortBy(e.target.value)} className="rounded-md bg-zinc-900 border border-zinc-800 text-white px-3 py-2 text-sm">
            <option value="newest">最新发布</option>
            <option value="oldest">最早发布</option>
            <option value="views">浏览量</option>
          </select>
        </div>

        {/* Date Range Filter */}
        <div className="flex flex-wrap items-center gap-3 mb-4">
          <div className="flex items-center gap-2">
            <Calendar className="h-4 w-4 text-zinc-500" />
            <span className="text-xs text-zinc-400 shrink-0">日期范围:</span>
            <Input
              type="date"
              value={dateFrom}
              onChange={e => setDateFrom(e.target.value)}
              className="bg-zinc-900 border-zinc-800 text-white h-8 text-xs w-[140px]"
            />
            <span className="text-zinc-600 text-xs">至</span>
            <Input
              type="date"
              value={dateTo}
              onChange={e => setDateTo(e.target.value)}
              className="bg-zinc-900 border-zinc-800 text-white h-8 text-xs w-[140px]"
            />
          </div>
          {hasActiveFilters && (
            <Button variant="ghost" size="sm" onClick={clearAllFilters} className="text-zinc-400 hover:text-white text-xs h-7 gap-1">
              <X className="h-3 w-3" />清除所有筛选
            </Button>
          )}
        </div>

        {/* Alphabet Filter Bar */}
        <div className="flex flex-wrap items-center gap-1 mb-4 p-2 bg-zinc-900/50 rounded-lg border border-zinc-800/50">
          <Button
            variant={alphaFilter === '' ? 'default' : 'ghost'}
            size="sm"
            onClick={() => setAlphaFilter('')}
            className={`h-7 px-2.5 text-xs ${alphaFilter === '' ? 'bg-emerald-600 hover:bg-emerald-700 text-white' : 'text-zinc-400 hover:text-white hover:bg-zinc-800'}`}
          >
            全部
          </Button>
          {ALPHABET.map(letter => (
            <Button
              key={letter}
              variant={alphaFilter === letter ? 'default' : 'ghost'}
              size="sm"
              onClick={() => setAlphaFilter(alphaFilter === letter ? '' : letter)}
              className={`h-7 w-7 p-0 text-xs ${alphaFilter === letter ? 'bg-emerald-600 hover:bg-emerald-700 text-white' : 'text-zinc-500 hover:text-white hover:bg-zinc-800'}`}
            >
              {letter}
            </Button>
          ))}
          <Button
            variant={alphaFilter === '#' ? 'default' : 'ghost'}
            size="sm"
            onClick={() => setAlphaFilter(alphaFilter === '#' ? '' : '#')}
            className={`h-7 px-2.5 text-xs ${alphaFilter === '#' ? 'bg-emerald-600 hover:bg-emerald-700 text-white' : 'text-zinc-500 hover:text-white hover:bg-zinc-800'}`}
          >
            #
          </Button>
        </div>

        {/* Bulk Actions Bar */}
        {selectedIds.size > 0 && (
          <div className="flex items-center gap-3 mb-4 p-3 bg-emerald-500/5 border border-emerald-500/20 rounded-lg">
            <span className="text-sm text-emerald-400 font-medium">已选择 {selectedIds.size} 篇文章</span>
            <Button variant="ghost" size="sm" onClick={() => setSelectedIds(new Set())} className="text-zinc-400 h-7 text-xs gap-1">
              <X className="h-3 w-3" />取消选择
            </Button>
            <div className="flex-1" />
            <select value={bulkAction} onChange={e => setBulkAction(e.target.value)} className="rounded-md bg-zinc-800 border border-zinc-700 text-white px-3 py-1.5 text-xs">
              <option value="">批量操作</option>
              <option value="publish">批量发布</option>
              <option value="unpublish">批量取消发布</option>
              <option value="delete">批量删除</option>
            </select>
            <Button size="sm" onClick={executeBulkAction} disabled={!bulkAction} className="bg-emerald-600 hover:bg-emerald-700 text-white text-xs h-8">
              执行
            </Button>
          </div>
        )}

        {/* Select All Checkbox */}
        {filteredArticles.length > 0 && (
          <div className="flex items-center gap-3 mb-3 px-1">
            <Checkbox
              checked={selectedIds.size === filteredArticles.length && filteredArticles.length > 0}
              onCheckedChange={toggleSelectAll}
              className="border-zinc-600"
            />
            <span className="text-xs text-zinc-500">
              {selectedIds.size === filteredArticles.length ? '取消全选' : '全选'}
            </span>
            {alphaFilter && (
              <Badge variant="outline" className="text-[10px] border-emerald-500/30 text-emerald-400">
                {alphaFilter === '#' ? '非字母开头' : `${alphaFilter} 开头`} · {filteredArticles.length} 篇
              </Badge>
            )}
          </div>
        )}

        {/* Articles List */}
        <div className="space-y-3">
          {filteredArticles.length === 0 ? (
            <div className="text-center py-16 text-zinc-500">
              <FolderOpen className="h-12 w-12 mx-auto mb-4 opacity-30" />
              <p className="text-lg font-medium">暂无文章</p>
              <p className="text-sm">
                {hasActiveFilters ? '没有匹配筛选条件的文章' : '点击"新建文章"开始创作'}
              </p>
              {hasActiveFilters && (
                <Button variant="outline" size="sm" onClick={clearAllFilters} className="mt-3 text-xs gap-1">
                  <X className="h-3 w-3" />清除筛选
                </Button>
              )}
            </div>
          ) : filteredArticles.map((article, idx) => (
            <motion.div key={article.id} initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: idx * 0.03 }}>
              <Card className={`bg-zinc-900 border-zinc-800 hover:border-zinc-700 transition-all group ${selectedIds.has(article.id) ? 'ring-1 ring-emerald-500/50 border-emerald-500/30' : ''}`}>
                <CardContent className="p-4 md:p-5">
                  <div className="flex items-start gap-3 md:gap-4">
                    {/* Selection Checkbox */}
                    <div className="pt-1 shrink-0">
                      <Checkbox
                        checked={selectedIds.has(article.id)}
                        onCheckedChange={() => toggleSelect(article.id)}
                        className="border-zinc-600"
                      />
                    </div>

                    {/* Cover thumbnail */}
                    <div
                      className="w-24 h-16 md:w-32 md:h-20 rounded-lg bg-zinc-800 flex items-center justify-center text-zinc-600 shrink-0 overflow-hidden relative cursor-pointer"
                      onMouseEnter={() => handleMouseEnter(article)}
                      onMouseLeave={handleMouseLeave}
                      onClick={() => router.push(`/admin/articles/${article.id}`)}
                    >
                      {article.coverImage ? (
                        <img src={article.coverImage} alt="" className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-300" />
                      ) : (
                        <div className="flex flex-col items-center gap-1">
                          <FileText className="h-5 w-5" />
                          <span className="text-[9px]">无封面</span>
                        </div>
                      )}
                    </div>

                    <div className="flex-1 min-w-0">
                      <div className="flex items-center gap-2 flex-wrap mb-1">
                        <h3 className="font-semibold truncate text-sm md:text-base cursor-pointer hover:text-emerald-400" onClick={() => router.push(`/admin/articles/${article.id}`)}>
                          {article.title}
                        </h3>
                        <Badge className={`text-[10px] ${article.published ? 'bg-emerald-500/10 text-emerald-400' : 'bg-zinc-800 text-zinc-400'}`}>
                          {article.published ? '已发布' : '草稿'}
                        </Badge>
                        {article.featured && (
                          <Badge className="text-[10px] bg-amber-500/10 text-amber-400"><Star className="h-3 w-3 mr-0.5" />置顶</Badge>
                        )}
                      </div>
                      {article.excerpt && (
                        <p className="text-xs md:text-sm text-zinc-500 line-clamp-2 mb-1.5">{article.excerpt}</p>
                      )}
                      <div className="flex items-center gap-2 flex-wrap text-xs text-zinc-500">
                        {article.category && <span className="text-emerald-500/80">{article.category.name}</span>}
                        {article.tags?.slice(0, 3).map(tag => (
                          <span key={tag.id} className="px-1.5 py-0.5 rounded bg-zinc-800 text-zinc-400" style={tag.color ? { backgroundColor: tag.color + '20', color: tag.color } : {}}>
                            {tag.name}
                          </span>
                        ))}
                        {article.tags && article.tags.length > 3 && (
                          <span className="text-zinc-600">+{article.tags.length - 3}</span>
                        )}
                        <span>·</span>
                        <span>{article.author?.name || article.author?.username || '未知'}</span>
                        <span>·</span>
                        <span>{new Date(article.createdAt).toLocaleDateString('zh-CN')}</span>
                      </div>
                      {/* Inline stats */}
                      <div className="flex items-center gap-3 mt-1.5 text-xs text-zinc-600">
                        <span className="flex items-center gap-1"><Eye className="h-3 w-3" />{article.views || 0}</span>
                        <span className="flex items-center gap-1"><MessageSquare className="h-3 w-3" />{article.commentCount ?? 0}</span>
                      </div>
                    </div>
                    <div className="flex items-center gap-1 shrink-0">
                      <Button variant="ghost" size="sm" onClick={() => toggleFeatured(article)} className="text-zinc-400 hover:text-amber-400 h-8 w-8 p-0" title={article.featured ? '取消置顶' : '置顶'}>
                        {article.featured ? <Star className="h-4 w-4 fill-amber-400" /> : <StarOff className="h-4 w-4" />}
                      </Button>
                      <Button variant="ghost" size="sm" onClick={() => togglePublish(article)} className="text-zinc-400 hover:text-white h-8 w-8 p-0" title={article.published ? '取消发布' : '发布'}>
                        {article.published ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
                      </Button>
                      <Button onClick={() => router.push(`/admin/articles/${article.id}`)} size="sm" className="gap-1 bg-emerald-600 hover:bg-emerald-700 text-white text-xs">
                        <Edit3 className="h-3.5 w-3.5" /><span className="hidden sm:inline">编辑</span>
                      </Button>
                      <Button variant="ghost" size="sm" onClick={() => deleteArticle(article.id)} className="text-zinc-400 hover:text-red-400 h-8 w-8 p-0">
                        <Trash2 className="h-4 w-4" />
                      </Button>
                    </div>
                  </div>
                </CardContent>
              </Card>
            </motion.div>
          ))}
        </div>
      </div>

      {/* Article Preview Tooltip */}
      {previewArticle && (
        <div className="fixed z-50 pointer-events-none" style={{ top: '50%', left: '50%', transform: 'translate(-50%, -50%)' }}>
          <Card className="w-80 bg-zinc-800 border-zinc-700 shadow-2xl pointer-events-auto">
            {previewArticle.coverImage && (
              <div className="aspect-video overflow-hidden rounded-t-lg">
                <img src={previewArticle.coverImage} alt="" className="w-full h-full object-cover" />
              </div>
            )}
            <CardContent className="p-4">
              <h4 className="font-semibold text-sm text-white mb-1 line-clamp-2">{previewArticle.title}</h4>
              {previewArticle.excerpt && (
                <p className="text-xs text-zinc-400 line-clamp-3 mb-2">{previewArticle.excerpt}</p>
              )}
              <div className="flex items-center gap-2 text-xs text-zinc-500">
                <Badge className={`text-[9px] ${previewArticle.published ? 'bg-emerald-500/10 text-emerald-400' : 'bg-zinc-700 text-zinc-400'}`}>
                  {previewArticle.published ? '已发布' : '草稿'}
                </Badge>
                <span className="flex items-center gap-0.5"><Eye className="h-3 w-3" />{previewArticle.views}</span>
                <span>{new Date(previewArticle.createdAt).toLocaleDateString('zh-CN')}</span>
              </div>
              <Button
                size="sm"
                onClick={() => router.push(`/admin/articles/${previewArticle.id}`)}
                className="w-full mt-3 bg-emerald-600 hover:bg-emerald-700 text-white text-xs"
              >
                编辑文章
              </Button>
            </CardContent>
          </Card>
        </div>
      )}
    </AdminLayoutInner>
  );
}
