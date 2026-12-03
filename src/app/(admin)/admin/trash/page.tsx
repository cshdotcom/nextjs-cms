'use client';

import { useEffect, useState } from 'react';
import { useSession } from 'next-auth/react';
import { useRouter } from 'next/navigation';
import { AdminLayoutInner } from '@/components/admin/admin-layout';
import { Card, CardContent } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Input } from '@/components/ui/input';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import {
  AlertDialog, AlertDialogAction, AlertDialogCancel, AlertDialogContent,
  AlertDialogDescription, AlertDialogFooter, AlertDialogHeader, AlertDialogTitle,
} from '@/components/ui/alert-dialog';
import { motion, AnimatePresence } from 'framer-motion';
import { toast } from 'sonner';
import {
  Trash2, RotateCcw, XCircle, FileText, Clock, AlertTriangle,
  Search, LayoutGrid, List, Archive, Info, ArrowUpRight, BookOpen,
  Loader2,
} from 'lucide-react';

interface TrashedArticle {
  id: string;
  title: string;
  slug: string;
  excerpt?: string;
  deletedAt: string;
  createdAt: string;
  author?: { name?: string; username: string };
  category?: { name: string } | null;
  coverImage?: string | null;
}

function timeAgo(dateStr: string): string {
  const now = new Date();
  const date = new Date(dateStr);
  const diff = now.getTime() - date.getTime();
  const minutes = Math.floor(diff / 60000);
  const hours = Math.floor(diff / 3600000);
  const days = Math.floor(diff / 86400000);
  if (minutes < 1) return '刚刚';
  if (minutes < 60) return `${minutes}分钟前`;
  if (hours < 24) return `${hours}小时前`;
  if (days < 30) return `${days}天前`;
  return date.toLocaleDateString('zh-CN');
}

export default function TrashPage() {
  const { data: session, status } = useSession();
  const router = useRouter();
  const [articles, setArticles] = useState<TrashedArticle[]>([]);
  const [loading, setLoading] = useState(true);
  const [searchQuery, setSearchQuery] = useState('');
  const [typeFilter, setTypeFilter] = useState('all');
  const [viewMode, setViewMode] = useState<'card' | 'list'>('card');

  // Delete confirmation dialog
  const [deleteTarget, setDeleteTarget] = useState<TrashedArticle | null>(null);
  const [emptyTrashConfirm, setEmptyTrashConfirm] = useState(false);
  const [restoreAllConfirm, setRestoreAllConfirm] = useState(false);
  const [actionLoading, setActionLoading] = useState<string | null>(null);

  useEffect(() => {
    if (status === 'unauthenticated') router.push('/admin/login');
  }, [status, router]);

  useEffect(() => {
    if (status !== 'authenticated') return;
    fetchTrash();
  }, [status]);

  const fetchTrash = async () => {
    try {
      const res = await fetch('/api/articles/trash');
      if (res.ok) setArticles(await res.json());
    } catch {
      toast.error('加载回收站失败');
    } finally {
      setLoading(false);
    }
  };

  const restoreArticle = async (id: string) => {
    setActionLoading(id);
    try {
      const res = await fetch(`/api/articles/${id}`, {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ restore: true }),
      });
      if (res.ok) {
        toast.success('文章已恢复');
        fetchTrash();
      } else {
        toast.error('恢复失败');
      }
    } catch {
      toast.error('恢复失败');
    } finally {
      setActionLoading(null);
    }
  };

  const restoreAll = async () => {
    try {
      const results = await Promise.allSettled(
        articles.map(a =>
          fetch(`/api/articles/${a.id}`, {
            method: 'PUT',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ restore: true }),
          })
        )
      );
      const succeeded = results.filter(r => r.status === 'fulfilled').length;
      toast.success(`已恢复 ${succeeded} 篇文章`);
      fetchTrash();
    } catch {
      toast.error('批量恢复失败');
    }
    setRestoreAllConfirm(false);
  };

  const permanentDelete = async (article: TrashedArticle) => {
    try {
      const res = await fetch(`/api/articles/${article.id}?permanent=true`, { method: 'DELETE' });
      if (res.ok) {
        toast.success(`"${article.title}" 已永久删除`);
        fetchTrash();
      } else {
        toast.error('删除失败');
      }
    } catch {
      toast.error('删除失败');
    }
    setDeleteTarget(null);
  };

  const emptyTrash = async () => {
    try {
      for (const article of articles) {
        await fetch(`/api/articles/${article.id}?permanent=true`, { method: 'DELETE' });
      }
      toast.success('回收站已清空');
      setArticles([]);
    } catch {
      toast.error('清空失败');
    }
    setEmptyTrashConfirm(false);
  };

  // Filter articles
  const filteredArticles = articles.filter(a => {
    const matchesSearch = !searchQuery ||
      a.title.toLowerCase().includes(searchQuery.toLowerCase()) ||
      a.slug.toLowerCase().includes(searchQuery.toLowerCase()) ||
      (a.author?.name || '').toLowerCase().includes(searchQuery.toLowerCase());
    // Type filter is for future use when pages are also in trash
    return matchesSearch;
  });

  // Auto-purge stats
  const expiringItems = articles.filter(a => {
    const daysLeft = 30 - Math.floor((Date.now() - new Date(a.deletedAt).getTime()) / 86400000);
    return daysLeft <= 7;
  });

  if (status === 'loading' || loading) {
    return (
      <AdminLayoutInner activeItem="trash">
        <div className="min-h-[80vh] flex items-center justify-center">
          <div className="flex flex-col items-center gap-4">
            <Loader2 className="h-8 w-8 animate-spin text-emerald-500" />
            <p className="text-zinc-400 text-sm">加载回收站...</p>
          </div>
        </div>
      </AdminLayoutInner>
    );
  }

  return (
    <AdminLayoutInner activeItem="trash">
      {/* Header */}
      <div className="sticky top-0 z-30 bg-zinc-900/80 backdrop-blur-xl border-b border-zinc-800 px-4 md:px-8 py-4">
        <div className="flex items-center justify-between">
          <div>
            <h1 className="text-xl font-bold flex items-center gap-2">
              <Trash2 className="h-5 w-5 text-amber-400" /> 回收站
            </h1>
            <p className="text-zinc-400 text-sm hidden sm:block">已删除的文章，30天后自动清理</p>
          </div>
          {articles.length > 0 && (
            <div className="flex items-center gap-2">
              <Button
                variant="outline"
                size="sm"
                onClick={() => setRestoreAllConfirm(true)}
                className="gap-1.5 border-emerald-500/30 text-emerald-400 hover:bg-emerald-500/10"
              >
                <RotateCcw className="h-4 w-4" /> 全部恢复
              </Button>
              <Button
                variant="destructive"
                size="sm"
                onClick={() => setEmptyTrashConfirm(true)}
                className="gap-1.5"
              >
                <XCircle className="h-4 w-4" /> 清空回收站
              </Button>
            </div>
          )}
        </div>
      </div>

      <div className="p-4 md:p-8">
        {/* Auto-purge notification */}
        {expiringItems.length > 0 && (
          <motion.div
            initial={{ opacity: 0, y: -10 }}
            animate={{ opacity: 1, y: 0 }}
            className="mb-6 p-4 rounded-xl bg-amber-500/5 border border-amber-500/20 flex items-start gap-3"
          >
            <AlertTriangle className="h-5 w-5 text-amber-400 shrink-0 mt-0.5" />
            <div>
              <p className="text-sm font-medium text-amber-300">
                {expiringItems.length} 篇文章即将被永久删除
              </p>
              <p className="text-xs text-zinc-400 mt-0.5">
                回收站中的项目将在 30 天后自动永久删除。以下项目已接近过期时限，如需保留请及时恢复。
              </p>
            </div>
            <Info className="h-4 w-4 text-amber-400/50 shrink-0" />
          </motion.div>
        )}

        {/* Stats */}
        {articles.length > 0 && (
          <div className="grid grid-cols-2 md:grid-cols-4 gap-3 mb-6">
            <Card className="bg-zinc-900 border-zinc-800">
              <CardContent className="p-3 flex items-center gap-3">
                <div className="w-8 h-8 rounded-lg bg-amber-500/10 text-amber-400 flex items-center justify-center">
                  <Archive className="h-4 w-4" />
                </div>
                <div>
                  <p className="text-lg font-bold">{articles.length}</p>
                  <p className="text-zinc-500 text-[11px]">回收站项目</p>
                </div>
              </CardContent>
            </Card>
            <Card className="bg-zinc-900 border-zinc-800">
              <CardContent className="p-3 flex items-center gap-3">
                <div className="w-8 h-8 rounded-lg bg-emerald-500/10 text-emerald-400 flex items-center justify-center">
                  <FileText className="h-4 w-4" />
                </div>
                <div>
                  <p className="text-lg font-bold">{articles.length}</p>
                  <p className="text-zinc-500 text-[11px]">文章</p>
                </div>
              </CardContent>
            </Card>
            <Card className="bg-zinc-900 border-zinc-800">
              <CardContent className="p-3 flex items-center gap-3">
                <div className="w-8 h-8 rounded-lg bg-red-500/10 text-red-400 flex items-center justify-center">
                  <AlertTriangle className="h-4 w-4" />
                </div>
                <div>
                  <p className="text-lg font-bold text-red-400">{expiringItems.length}</p>
                  <p className="text-zinc-500 text-[11px]">即将过期</p>
                </div>
              </CardContent>
            </Card>
            <Card className="bg-zinc-900 border-zinc-800">
              <CardContent className="p-3 flex items-center gap-3">
                <div className="w-8 h-8 rounded-lg bg-cyan-500/10 text-cyan-400 flex items-center justify-center">
                  <Clock className="h-4 w-4" />
                </div>
                <div>
                  <p className="text-lg font-bold">30</p>
                  <p className="text-zinc-500 text-[11px]">天保留期</p>
                </div>
              </CardContent>
            </Card>
          </div>
        )}

        {/* Search and filters */}
        {articles.length > 0 && (
          <div className="flex flex-wrap gap-3 mb-6">
            <div className="relative flex-1 min-w-[200px] max-w-md">
              <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-zinc-500" />
              <Input
                value={searchQuery}
                onChange={e => setSearchQuery(e.target.value)}
                placeholder="搜索标题、slug、作者..."
                className="pl-10 bg-zinc-900 border-zinc-800 text-white"
              />
            </div>
            <Tabs value={typeFilter} onValueChange={setTypeFilter}>
              <TabsList className="bg-zinc-900 border border-zinc-800 h-9">
                <TabsTrigger value="all" className="text-xs h-7 data-[state=active]:bg-emerald-600 data-[state=active]:text-white">全部</TabsTrigger>
                <TabsTrigger value="article" className="text-xs h-7 data-[state=active]:bg-emerald-600 data-[state=active]:text-white">文章</TabsTrigger>
                <TabsTrigger value="page" className="text-xs h-7 data-[state=active]:bg-emerald-600 data-[state=active]:text-white">页面</TabsTrigger>
              </TabsList>
            </Tabs>
            <div className="flex border border-zinc-800 rounded-md overflow-hidden">
              <button
                onClick={() => setViewMode('card')}
                className={`p-2 transition-colors ${viewMode === 'card' ? 'bg-zinc-800 text-white' : 'text-zinc-400 hover:text-zinc-200'}`}
              >
                <LayoutGrid className="h-4 w-4" />
              </button>
              <button
                onClick={() => setViewMode('list')}
                className={`p-2 transition-colors ${viewMode === 'list' ? 'bg-zinc-800 text-white' : 'text-zinc-400 hover:text-zinc-200'}`}
              >
                <List className="h-4 w-4" />
              </button>
            </div>
          </div>
        )}

        {/* Empty state */}
        {filteredArticles.length === 0 && articles.length === 0 ? (
          <div className="text-center py-20">
            <div className="w-20 h-20 rounded-full bg-zinc-800/50 flex items-center justify-center mx-auto mb-6">
              <Trash2 className="h-10 w-10 text-zinc-600" />
            </div>
            <p className="text-lg font-medium text-zinc-400">回收站为空</p>
            <p className="text-sm text-zinc-500 mt-1">删除的文章会暂时保留在这里</p>
            <p className="text-xs text-zinc-600 mt-4 flex items-center justify-center gap-1.5">
              <Info className="h-3 w-3" />
              30天后将自动永久删除
            </p>
          </div>
        ) : filteredArticles.length === 0 ? (
          <div className="text-center py-16 text-zinc-500">
            <Search className="h-10 w-10 mx-auto mb-4 opacity-30" />
            <p className="text-lg font-medium">未找到匹配的项目</p>
            <p className="text-sm mt-1">尝试不同的搜索关键词</p>
          </div>
        ) : viewMode === 'card' ? (
          /* Card layout */
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
            <AnimatePresence mode="popLayout">
              {filteredArticles.map((article, idx) => {
                const daysLeft = 30 - Math.floor((Date.now() - new Date(article.deletedAt).getTime()) / 86400000);
                const isExpiring = daysLeft <= 7;
                return (
                  <motion.div
                    key={article.id}
                    initial={{ opacity: 0, y: 20 }}
                    animate={{ opacity: 1, y: 0 }}
                    exit={{ opacity: 0, scale: 0.95 }}
                    transition={{ delay: idx * 0.03 }}
                    layout
                  >
                    <Card className={`bg-zinc-900 border-zinc-800 hover:border-zinc-700 transition-all group ${
                      isExpiring ? 'border-l-2 border-l-amber-500/50' : ''
                    }`}>
                      <CardContent className="p-4">
                        {/* Cover image */}
                        {article.coverImage && (
                          <div className="w-full h-32 rounded-lg bg-zinc-800 overflow-hidden mb-3">
                            <img
                              src={article.coverImage}
                              alt=""
                              className="w-full h-full object-cover opacity-60 group-hover:opacity-80 transition-opacity"
                            />
                          </div>
                        )}

                        {/* Title */}
                        <div className="flex items-start gap-2 mb-2">
                          <div className={`w-8 h-8 rounded-lg flex items-center justify-center shrink-0 ${
                            isExpiring ? 'bg-amber-500/10 text-amber-400' : 'bg-zinc-800 text-zinc-400'
                          }`}>
                            <FileText className="h-4 w-4" />
                          </div>
                          <div className="flex-1 min-w-0">
                            <h3 className="font-semibold text-sm truncate leading-tight">{article.title}</h3>
                            <p className="text-[11px] text-zinc-500 truncate">/{article.slug}</p>
                          </div>
                        </div>

                        {/* Excerpt */}
                        {article.excerpt && (
                          <p className="text-xs text-zinc-500 line-clamp-2 mb-3 leading-relaxed">
                            {article.excerpt}
                          </p>
                        )}

                        {/* Meta */}
                        <div className="flex items-center gap-2 text-[11px] text-zinc-500 mb-3 flex-wrap">
                          {article.category && (
                            <Badge variant="outline" className="text-[10px] border-zinc-700 text-emerald-400/70 py-0">
                              {article.category.name}
                            </Badge>
                          )}
                          <span>{article.author?.name || '未知作者'}</span>
                          <span>·</span>
                          <span>{timeAgo(article.deletedAt)}删除</span>
                        </div>

                        {/* Days left badge */}
                        <div className="flex items-center gap-2 mb-3">
                          {isExpiring ? (
                            <Badge className="bg-amber-500/10 text-amber-400 text-[10px] border-0">
                              <AlertTriangle className="h-3 w-3 mr-1" />{daysLeft}天后永久删除
                            </Badge>
                          ) : (
                            <Badge variant="outline" className="text-[10px] text-zinc-400 border-zinc-700 py-0">
                              <Clock className="h-3 w-3 mr-1" />剩余{daysLeft}天
                            </Badge>
                          )}
                          <Badge variant="outline" className="text-[10px] text-zinc-500 border-zinc-700 py-0">
                            <BookOpen className="h-3 w-3 mr-1" />文章
                          </Badge>
                        </div>

                        {/* Actions */}
                        <div className="flex items-center gap-2 pt-2 border-t border-zinc-800">
                          <Button
                            size="sm"
                            variant="outline"
                            onClick={() => restoreArticle(article.id)}
                            disabled={actionLoading === article.id}
                            className="flex-1 gap-1 text-emerald-400 border-emerald-500/30 hover:bg-emerald-500/10 text-xs h-8"
                          >
                            {actionLoading === article.id ? (
                              <Loader2 className="h-3 w-3 animate-spin" />
                            ) : (
                              <RotateCcw className="h-3.5 w-3.5" />
                            )}
                            恢复
                          </Button>
                          <Button
                            size="sm"
                            variant="ghost"
                            onClick={() => setDeleteTarget(article)}
                            className="flex-1 gap-1 text-red-400 hover:text-red-300 hover:bg-red-500/10 text-xs h-8"
                          >
                            <XCircle className="h-3.5 w-3.5" />
                            永久删除
                          </Button>
                        </div>
                      </CardContent>
                    </Card>
                  </motion.div>
                );
              })}
            </AnimatePresence>
          </div>
        ) : (
          /* List layout */
          <div className="space-y-2">
            <AnimatePresence mode="popLayout">
              {filteredArticles.map((article) => {
                const daysLeft = 30 - Math.floor((Date.now() - new Date(article.deletedAt).getTime()) / 86400000);
                const isExpiring = daysLeft <= 7;
                return (
                  <motion.div
                    key={article.id}
                    initial={{ opacity: 0, x: -10 }}
                    animate={{ opacity: 1, x: 0 }}
                    exit={{ opacity: 0, x: 10 }}
                    layout
                  >
                    <Card className={`bg-zinc-900 border-zinc-800 hover:border-zinc-700 transition-colors ${
                      isExpiring ? 'border-l-2 border-l-amber-500/50' : ''
                    }`}>
                      <CardContent className="p-3 flex items-center gap-4">
                        <div className={`w-10 h-10 rounded-lg flex items-center justify-center shrink-0 ${
                          isExpiring ? 'bg-amber-500/10 text-amber-400' : 'bg-zinc-800 text-zinc-400'
                        }`}>
                          <FileText className="h-5 w-5" />
                        </div>
                        <div className="flex-1 min-w-0">
                          <h3 className="font-semibold text-sm truncate">{article.title}</h3>
                          <div className="flex items-center gap-2 text-xs text-zinc-500 mt-0.5">
                            {article.category && <span className="text-emerald-500/80">{article.category.name}</span>}
                            {article.category && <span>·</span>}
                            <span>{article.author?.name || '未知作者'}</span>
                            <span>·</span>
                            <span>删除于 {new Date(article.deletedAt).toLocaleDateString('zh-CN')}</span>
                          </div>
                        </div>
                        <div className="flex items-center gap-2 shrink-0">
                          {isExpiring && (
                            <Badge className="bg-amber-500/10 text-amber-400 text-[10px] border-0">
                              <AlertTriangle className="h-3 w-3 mr-1" />{daysLeft}天后清理
                            </Badge>
                          )}
                          <Badge variant="outline" className="text-[10px] text-zinc-400 border-zinc-700">
                            <Clock className="h-3 w-3 mr-1" />剩余{daysLeft}天
                          </Badge>
                          <Button
                            size="sm"
                            variant="outline"
                            onClick={() => restoreArticle(article.id)}
                            disabled={actionLoading === article.id}
                            className="gap-1 text-emerald-400 border-emerald-500/30 hover:bg-emerald-500/10 h-8"
                          >
                            {actionLoading === article.id ? (
                              <Loader2 className="h-3 w-3 animate-spin" />
                            ) : (
                              <RotateCcw className="h-3.5 w-3.5" />
                            )}
                            恢复
                          </Button>
                          <Button
                            size="sm"
                            variant="ghost"
                            onClick={() => setDeleteTarget(article)}
                            className="text-red-400 hover:text-red-300 hover:bg-red-500/10 h-8 w-8 p-0"
                          >
                            <XCircle className="h-4 w-4" />
                          </Button>
                        </div>
                      </CardContent>
                    </Card>
                  </motion.div>
                );
              })}
            </AnimatePresence>
          </div>
        )}
      </div>

      {/* Permanent Delete Confirmation Dialog */}
      <AlertDialog open={!!deleteTarget} onOpenChange={(open) => !open && setDeleteTarget(null)}>
        <AlertDialogContent className="bg-zinc-900 border-zinc-800">
          <AlertDialogHeader>
            <AlertDialogTitle className="flex items-center gap-2 text-red-400">
              <AlertTriangle className="h-5 w-5" />
              确认永久删除
            </AlertDialogTitle>
            <AlertDialogDescription className="text-zinc-400">
              <span className="text-white font-medium">"{deleteTarget?.title}"</span>
              <br />
              此操作不可撤销，文章将被永久删除且无法恢复。所有相关数据（评论、标签关联等）也将一并删除。
            </AlertDialogDescription>
          </AlertDialogHeader>
          {deleteTarget && (
            <div className="p-3 rounded-lg bg-zinc-800/50 border border-zinc-700 text-sm">
              <div className="flex items-center gap-2 text-zinc-400">
                <FileText className="h-4 w-4" />
                <span className="font-medium text-white">{deleteTarget.title}</span>
              </div>
              {deleteTarget.category && (
                <span className="text-xs text-emerald-400/70 ml-6">{deleteTarget.category.name}</span>
              )}
              {deleteTarget.author?.name && (
                <span className="text-xs text-zinc-500 ml-2">· {deleteTarget.author.name}</span>
              )}
            </div>
          )}
          <AlertDialogFooter>
            <AlertDialogCancel className="border-zinc-700 text-zinc-300 hover:bg-zinc-800">取消</AlertDialogCancel>
            <AlertDialogAction
              onClick={() => deleteTarget && permanentDelete(deleteTarget)}
              className="bg-red-600 hover:bg-red-700 text-white"
            >
              确认永久删除
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>

      {/* Empty Trash Confirmation Dialog */}
      <AlertDialog open={emptyTrashConfirm} onOpenChange={setEmptyTrashConfirm}>
        <AlertDialogContent className="bg-zinc-900 border-zinc-800">
          <AlertDialogHeader>
            <AlertDialogTitle className="flex items-center gap-2 text-red-400">
              <XCircle className="h-5 w-5" />
              确认清空回收站
            </AlertDialogTitle>
            <AlertDialogDescription className="text-zinc-400">
              将永久删除回收站中的 <span className="text-white font-bold">{articles.length}</span> 篇文章。
              <br />
              此操作不可撤销，所有文章将无法恢复！
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel className="border-zinc-700 text-zinc-300 hover:bg-zinc-800">取消</AlertDialogCancel>
            <AlertDialogAction
              onClick={emptyTrash}
              className="bg-red-600 hover:bg-red-700 text-white"
            >
              确认清空回收站
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>

      {/* Restore All Confirmation Dialog */}
      <AlertDialog open={restoreAllConfirm} onOpenChange={setRestoreAllConfirm}>
        <AlertDialogContent className="bg-zinc-900 border-zinc-800">
          <AlertDialogHeader>
            <AlertDialogTitle className="flex items-center gap-2 text-emerald-400">
              <RotateCcw className="h-5 w-5" />
              确认全部恢复
            </AlertDialogTitle>
            <AlertDialogDescription className="text-zinc-400">
              将恢复回收站中的 <span className="text-white font-bold">{articles.length}</span> 篇文章到草稿状态。
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel className="border-zinc-700 text-zinc-300 hover:bg-zinc-800">取消</AlertDialogCancel>
            <AlertDialogAction
              onClick={restoreAll}
              className="bg-emerald-600 hover:bg-emerald-700 text-white"
            >
              确认全部恢复
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </AdminLayoutInner>
  );
}
