'use client';

import { useEffect, useState, useCallback } from 'react';
import { useSession } from 'next-auth/react';
import { useRouter } from 'next/navigation';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Textarea } from '@/components/ui/textarea';
import { Badge } from '@/components/ui/badge';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { Separator } from '@/components/ui/separator';
import { AdminLayoutInner } from '@/components/admin/admin-layout';
import { motion, AnimatePresence } from 'framer-motion';
import { toast } from 'sonner';
import {
  MessageSquare, Check, X, AlertTriangle, Reply, Trash2, Search as SearchIcon,
  Loader2, Clock, User, ChevronRight, Filter, Shield, Ban,
  ChevronDown, ChevronUp, ExternalLink, Copy, Settings, Plus, ShieldOff,
  BarChart3, TrendingUp, Zap, Layers, RotateCcw, Minus, Maximize2, Minimize2,
} from 'lucide-react';

interface CommentItem {
  id: string;
  content: string;
  authorName: string;
  authorEmail: string;
  authorUrl?: string;
  authorIp?: string;
  authorAgent?: string;
  spamScore: number;
  status: string;
  parentId?: string;
  articleId?: string;
  article?: { id: string; title: string; slug: string } | null;
  admin?: { id: string; name: string; username: string } | null;
  replies?: CommentItem[];
  _count?: { replies: number };
  createdAt: string;
}

interface SpamKeyword {
  id: string;
  keyword: string;
  score: number;
}

interface IpBlacklistEntry {
  id: string;
  ip: string;
  reason?: string;
  createdAt: string;
}

interface CommentStats {
  dailyTrend: { date: string; total: number; spam: number; approved: number }[];
  spamDetectionRate: number;
  totalComments: number;
  spamComments: number;
  avgResponseHours: number;
}

// Gravatar URL helper
function getGravatarUrl(email: string, size = 40) {
  const trimmed = email.trim().toLowerCase();
  return `https://www.gravatar.com/avatar/${btoa(trimmed)}?d=identicon&s=${size}`;
}

// Parse user agent into readable info
function parseUserAgent(ua: string): string {
  if (!ua) return '未知';
  const browser = ua.match(/(Chrome|Firefox|Safari|Edge|Opera)\/[\d.]+/)?.[1] || '未知浏览器';
  const os = ua.match(/(Windows|Mac OS|Linux|Android|iOS|iPhone)/)?.[1] || '未知系统';
  return `${browser} / ${os}`;
}

// Depth color for thread lines
const depthColors = [
  'border-emerald-500/40',
  'border-teal-500/40',
  'border-cyan-500/40',
  'border-amber-500/40',
  'border-orange-500/40',
  'border-rose-500/40',
];

export default function CommentsPage() {
  const { data: session, status } = useSession();
  const router = useRouter();
  const [comments, setComments] = useState<CommentItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [activeTab, setActiveTab] = useState('all');
  const [searchQuery, setSearchQuery] = useState('');
  const [replyTo, setReplyTo] = useState<string | null>(null);
  const [replyContent, setReplyContent] = useState('');
  const [replying, setReplying] = useState(false);
  const [selectedIds, setSelectedIds] = useState<Set<string>>(new Set());
  const [expandedReplies, setExpandedReplies] = useState<Set<string>>(new Set());
  const [allExpanded, setAllExpanded] = useState(false);
  const [page, setPage] = useState(1);
  const [totalPages, setTotalPages] = useState(1);

  // Anti-spam panel state
  const [showSpamPanel, setShowSpamPanel] = useState(false);
  const [spamKeywords, setSpamKeywords] = useState<SpamKeyword[]>([]);
  const [newKeyword, setNewKeyword] = useState('');
  const [newKeywordScore, setNewKeywordScore] = useState(5);
  const [ipBlacklist, setIpBlacklist] = useState<IpBlacklistEntry[]>([]);
  const [newIp, setNewIp] = useState('');
  const [newIpReason, setNewIpReason] = useState('');
  const [batchAnalyzing, setBatchAnalyzing] = useState(false);

  // Statistics
  const [stats, setStats] = useState<CommentStats | null>(null);
  const [statsLoading, setStatsLoading] = useState(true);

  useEffect(() => { if (status === 'unauthenticated') router.push('/admin/login'); }, [status, router]);

  const fetchComments = useCallback(async () => {
    if (status !== 'authenticated') return;
    try {
      const params = new URLSearchParams();
      if (activeTab !== 'all') params.set('status', activeTab);
      if (searchQuery) params.set('search', searchQuery);
      params.set('page', page.toString());
      params.set('pageSize', '20');
      params.set('threaded', 'true');
      const res = await fetch(`/api/comments?${params.toString()}`);
      if (res.ok) {
        const data = await res.json();
        setComments(data.data || []);
        setTotalPages(data.pagination?.totalPages || 1);
      }
    } catch { toast.error('加载评论失败'); }
    finally { setLoading(false); }
  }, [status, activeTab, searchQuery, page]);

  const fetchStats = useCallback(async () => {
    try {
      const res = await fetch('/api/comments/stats');
      if (res.ok) {
        const data = await res.json();
        setStats(data);
      }
    } catch { /* ignore */ }
    finally { setStatsLoading(false); }
  }, []);

  useEffect(() => { fetchComments(); }, [fetchComments]);
  useEffect(() => { fetchStats(); }, [fetchStats]);

  const fetchSpamKeywords = async () => {
    try {
      const res = await fetch('/api/comments/spam-keywords');
      if (res.ok) setSpamKeywords(await res.json());
    } catch { /* ignore */ }
  };

  const fetchIpBlacklist = async () => {
    try {
      const res = await fetch('/api/comments/ip-blacklist');
      if (res.ok) setIpBlacklist(await res.json());
    } catch { /* ignore */ }
  };

  // Load spam data when panel opens
  useEffect(() => {
    if (showSpamPanel) {
      fetchSpamKeywords();
      fetchIpBlacklist();
    }
  }, [showSpamPanel]);

  const updateStatus = async (id: string, newStatus: string) => {
    try {
      const res = await fetch(`/api/comments/${id}`, {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ status: newStatus }),
      });
      if (res.ok) { toast.success('状态已更新'); fetchComments(); }
      else toast.error('操作失败');
    } catch { toast.error('操作失败'); }
  };

  const deleteComment = async (id: string) => {
    if (!confirm('确定删除此评论？子评论也会一并删除。')) return;
    try {
      const res = await fetch(`/api/comments/${id}`, { method: 'DELETE' });
      if (res.ok) { toast.success('评论已删除'); fetchComments(); fetchStats(); }
      else toast.error('删除失败');
    } catch { toast.error('删除失败'); }
  };

  const submitReply = async (parentId: string) => {
    if (!replyContent.trim()) return;
    setReplying(true);
    try {
      const comment = comments.find(c => c.id === parentId);
      const res = await fetch('/api/comments', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          content: replyContent,
          authorName: session?.user?.name || '管理员',
          authorEmail: (session?.user as { email?: string })?.email || 'admin@cms.local',
          articleId: comment?.articleId,
          parentId,
        }),
      });
      if (res.ok) { toast.success('回复已发送'); setReplyTo(null); setReplyContent(''); fetchComments(); fetchStats(); }
      else toast.error('回复失败');
    } catch { toast.error('回复失败'); }
    finally { setReplying(false); }
  };

  const batchAction = async (action: string) => {
    if (selectedIds.size === 0) { toast.error('请先选择评论'); return; }
    const confirmMsg = action === 'trash'
      ? `确定要删除 ${selectedIds.size} 条评论吗？`
      : `确定要批量处理 ${selectedIds.size} 条评论吗？`;
    if (!confirm(confirmMsg)) return;
    try {
      await Promise.all([...selectedIds].map(id =>
        action === 'trash'
          ? fetch(`/api/comments/${id}`, { method: 'DELETE' })
          : updateStatus(id, action)
      ));
      setSelectedIds(new Set());
      toast.success(`已批量处理 ${selectedIds.size} 条评论`);
      fetchComments();
      fetchStats();
    } catch { toast.error('批量操作失败'); }
  };

  const toggleSelect = (id: string) => {
    setSelectedIds(prev => {
      const next = new Set(prev);
      if (next.has(id)) next.delete(id); else next.add(id);
      return next;
    });
  };

  const toggleReplies = (id: string) => {
    setExpandedReplies(prev => {
      const next = new Set(prev);
      if (next.has(id)) next.delete(id); else next.add(id);
      return next;
    });
  };

  const toggleAllReplies = () => {
    if (allExpanded) {
      setExpandedReplies(new Set());
      setAllExpanded(false);
    } else {
      const allIds = new Set<string>();
      const collectIds = (items: CommentItem[]) => {
        items.forEach(c => {
          if (c.replies && c.replies.length > 0) {
            allIds.add(c.id);
            collectIds(c.replies);
          }
        });
      };
      collectIds(comments);
      setExpandedReplies(allIds);
      setAllExpanded(true);
    }
  };

  const blockIp = async (ip: string) => {
    if (!confirm(`确定要封禁 IP: ${ip} 吗？`)) return;
    try {
      const res = await fetch('/api/comments/ip-blacklist', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ ip, reason: '从评论管理封禁' }),
      });
      if (res.ok) {
        toast.success(`已封禁 IP: ${ip}`);
        fetchIpBlacklist();
      } else toast.error('封禁失败');
    } catch { toast.error('封禁失败'); }
  };

  // Spam keyword management
  const addSpamKeyword = async () => {
    if (!newKeyword.trim()) return;
    try {
      const res = await fetch('/api/comments/spam-keywords', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ keyword: newKeyword, score: newKeywordScore }),
      });
      if (res.ok) {
        toast.success('关键词已添加');
        setNewKeyword('');
        fetchSpamKeywords();
      } else {
        const data = await res.json();
        toast.error(data.error || '添加失败');
      }
    } catch { toast.error('添加失败'); }
  };

  const deleteSpamKeyword = async (id: string) => {
    try {
      const res = await fetch(`/api/comments/spam-keywords?id=${id}`, { method: 'DELETE' });
      if (res.ok) { toast.success('已删除'); fetchSpamKeywords(); }
    } catch { toast.error('删除失败'); }
  };

  const addIpToBlacklist = async () => {
    if (!newIp.trim()) return;
    try {
      const res = await fetch('/api/comments/ip-blacklist', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ ip: newIp, reason: newIpReason }),
      });
      if (res.ok) {
        toast.success('IP已加入黑名单');
        setNewIp('');
        setNewIpReason('');
        fetchIpBlacklist();
      } else {
        const data = await res.json();
        toast.error(data.error || '添加失败');
      }
    } catch { toast.error('添加失败'); }
  };

  const removeIpFromBlacklist = async (id: string) => {
    try {
      const res = await fetch(`/api/comments/ip-blacklist?id=${id}`, { method: 'DELETE' });
      if (res.ok) { toast.success('已移除'); fetchIpBlacklist(); }
    } catch { toast.error('移除失败'); }
  };

  const handleBatchSpamAnalysis = async () => {
    setBatchAnalyzing(true);
    try {
      const res = await fetch('/api/comments/batch-spam', { method: 'POST' });
      if (res.ok) {
        const data = await res.json();
        toast.success(data.message);
        fetchComments();
        fetchStats();
      } else {
        toast.error('分析失败');
      }
    } catch { toast.error('分析失败'); }
    finally { setBatchAnalyzing(false); }
  };

  const statusBadge = (s: string) => {
    switch (s) {
      case 'approved': return <Badge className="text-[10px] bg-emerald-500/10 text-emerald-400 border-emerald-500/20"><Check className="h-3 w-3 mr-0.5" />已通过</Badge>;
      case 'pending': return <Badge className="text-[10px] bg-amber-500/10 text-amber-400 border-amber-500/20"><Clock className="h-3 w-3 mr-0.5" />待审核</Badge>;
      case 'spam': return <Badge className="text-[10px] bg-red-500/10 text-red-400 border-red-500/20"><AlertTriangle className="h-3 w-3 mr-0.5" />垃圾</Badge>;
      case 'trash': return <Badge className="text-[10px] bg-zinc-700 text-zinc-400"><Trash2 className="h-3 w-3 mr-0.5" />回收站</Badge>;
      default: return <Badge className="text-[10px] bg-zinc-800 text-zinc-400">{s}</Badge>;
    }
  };

  // Time ago formatting
  const commentTimeAgo = (dateStr: string): string => {
    const now = new Date();
    const date = new Date(dateStr);
    const diff = now.getTime() - date.getTime();
    const seconds = Math.floor(diff / 1000);
    const minutes = Math.floor(seconds / 60);
    const hours = Math.floor(minutes / 60);
    const days = Math.floor(hours / 24);
    if (seconds < 60) return '刚刚';
    if (minutes < 60) return `${minutes}分钟前`;
    if (hours < 24) return `${hours}小时前`;
    if (days < 7) return `${days}天前`;
    if (days < 30) return `${Math.floor(days / 7)}周前`;
    return date.toLocaleDateString('zh-CN');
  };

  const spamScoreColor = (score: number) => {
    if (score >= 7) return 'text-red-400';
    if (score >= 4) return 'text-amber-400';
    return 'text-emerald-400';
  };

  if (status === 'loading' || loading) {
    return <div className="min-h-screen bg-zinc-950 flex items-center justify-center"><div className="animate-spin w-10 h-10 border-2 border-emerald-500 border-t-transparent rounded-full" /></div>;
  }

  const pendingCount = comments.filter(c => c.status === 'pending').length;
  const maxDailyCount = stats ? Math.max(...stats.dailyTrend.map(d => d.total), 1) : 1;

  const renderComment = (comment: CommentItem, depth = 0) => (
    <div key={comment.id}>
      <div className={depth > 0 ? `ml-4 md:ml-8 pl-4 border-l-2 ${depthColors[(depth - 1) % depthColors.length]}` : ''}>
        <motion.div
          initial={{ opacity: 0, y: 5 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: depth * 0.03 }}
        >
          <Card className={`bg-zinc-900 border-zinc-800 ${selectedIds.has(comment.id) ? 'border-emerald-500/50' : ''} ${comment.admin ? 'border-l-2 border-l-emerald-500/60' : ''} ${depth > 0 ? 'mt-2' : 'mb-3'} transition-colors`}>
            <CardContent className="p-4">
              <div className="flex items-start gap-3">
                {depth === 0 && (
                  <input
                    type="checkbox"
                    checked={selectedIds.has(comment.id)}
                    onChange={() => toggleSelect(comment.id)}
                    className="mt-1.5 shrink-0 accent-emerald-500"
                  />
                )}
                {/* Avatar */}
                <div className={`w-9 h-9 rounded-full flex items-center justify-center text-sm font-bold shrink-0 overflow-hidden ${comment.admin ? 'bg-emerald-500/20 text-emerald-400 ring-1 ring-emerald-500/30' : 'bg-zinc-800 text-zinc-400'}`}>
                  {comment.admin ? (
                    <Shield className="h-4 w-4" />
                  ) : (
                    <img
                      src={getGravatarUrl(comment.authorEmail)}
                      alt=""
                      className="w-full h-full object-cover rounded-full"
                      onError={(e) => { (e.target as HTMLImageElement).style.display = 'none'; }}
                    />
                  )}
                </div>

                <div className="flex-1 min-w-0">
                  {/* Header */}
                  <div className="flex items-center gap-2 flex-wrap mb-1">
                    <span className="font-medium text-sm">
                      {comment.admin ? (
                        <span className="text-emerald-400 flex items-center gap-1">
                          {comment.admin.name || comment.admin.username}
                          <Badge className="text-[9px] bg-emerald-500/10 text-emerald-400 border-emerald-500/20 flex items-center gap-0.5">
                            <Shield className="h-2.5 w-2.5" />管理员
                          </Badge>
                        </span>
                      ) : comment.authorName}
                    </span>
                    {comment.authorUrl && (
                      <a href={comment.authorUrl} target="_blank" rel="noopener noreferrer" className="text-xs text-zinc-500 hover:text-emerald-400">
                        <ExternalLink className="h-3 w-3" />
                      </a>
                    )}
                    {statusBadge(comment.status)}
                    {comment.spamScore > 0 && (
                      <Badge className={`text-[10px] ${comment.spamScore >= 7 ? 'bg-red-500/10 text-red-400' : 'bg-amber-500/10 text-amber-400'} border-0`}>
                        垃圾分: <span className={spamScoreColor(comment.spamScore)}>{comment.spamScore}</span>
                      </Badge>
                    )}
                    {comment.article && (
                      <a
                        href={`/blog/${comment.article.slug}`}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="text-[10px] text-emerald-400/70 hover:text-emerald-400 truncate max-w-[120px] inline-flex items-center gap-0.5"
                        onClick={e => e.stopPropagation()}
                      >
                        <ChevronRight className="h-2.5 w-2.5 shrink-0" />{comment.article.title}
                      </a>
                    )}
                    <span className="text-xs text-zinc-600" title={new Date(comment.createdAt).toLocaleString('zh-CN')}>{commentTimeAgo(comment.createdAt)}</span>
                    {depth > 0 && (
                      <Badge variant="outline" className="text-[9px] border-zinc-700 text-zinc-500">
                        <Layers className="h-2.5 w-2.5 mr-0.5" />L{depth}
                      </Badge>
                    )}
                  </div>

                  {/* Content */}
                  <p className={`text-sm leading-relaxed whitespace-pre-wrap ${comment.admin ? 'text-emerald-200/90' : 'text-zinc-300'}`}>
                    {comment.content}
                  </p>

                  {/* IP and Agent info */}
                  <div className="flex items-center gap-3 mt-1.5 text-xs text-zinc-600">
                    {comment.authorIp && (
                      <span className="flex items-center gap-1">
                        IP: {comment.authorIp}
                        <button onClick={() => { navigator.clipboard.writeText(comment.authorIp!); toast.success('IP已复制'); }} className="text-zinc-500 hover:text-zinc-300"><Copy className="h-3 w-3" /></button>
                        <button onClick={() => blockIp(comment.authorIp!)} className="text-zinc-500 hover:text-red-400" title="封禁此IP"><Ban className="h-3 w-3" /></button>
                      </span>
                    )}
                    {comment.authorAgent && (
                      <span className="hidden md:inline">{parseUserAgent(comment.authorAgent)}</span>
                    )}
                  </div>

                  {/* Reply form */}
                  {replyTo === comment.id && (
                    <div className="mt-3 flex gap-2">
                      <Textarea
                        value={replyContent}
                        onChange={e => setReplyContent(e.target.value)}
                        placeholder="输入回复内容..."
                        rows={2}
                        className="bg-zinc-800 border-zinc-700 text-white text-sm flex-1"
                      />
                      <div className="flex flex-col gap-1">
                        <Button size="sm" onClick={() => submitReply(comment.id)} disabled={replying || !replyContent.trim()} className="bg-emerald-600 hover:bg-emerald-700 text-white text-xs">
                          {replying ? <Loader2 className="h-3 w-3 animate-spin" /> : '回复'}
                        </Button>
                        <Button size="sm" variant="ghost" onClick={() => { setReplyTo(null); setReplyContent(''); }} className="text-xs text-zinc-400">取消</Button>
                      </div>
                    </div>
                  )}

                  {/* Actions */}
                  <div className="flex items-center gap-1 mt-2">
                    {comment.status !== 'approved' && (
                      <Button variant="ghost" size="sm" onClick={() => updateStatus(comment.id, 'approved')} className="text-emerald-400 hover:text-emerald-300 h-7 text-xs gap-1">
                        <Check className="h-3 w-3" />通过
                      </Button>
                    )}
                    {comment.status !== 'spam' && (
                      <Button variant="ghost" size="sm" onClick={() => updateStatus(comment.id, 'spam')} className="text-red-400 hover:text-red-300 h-7 text-xs gap-1">
                        <AlertTriangle className="h-3 w-3" />垃圾
                      </Button>
                    )}
                    <Button variant="ghost" size="sm" onClick={() => setReplyTo(replyTo === comment.id ? null : comment.id)} className="text-zinc-400 hover:text-white h-7 text-xs gap-1">
                      <Reply className="h-3 w-3" />{replyTo === comment.id ? '收起' : '快速回复'}
                    </Button>
                    <Button variant="ghost" size="sm" onClick={() => deleteComment(comment.id)} className="text-zinc-400 hover:text-red-400 h-7 text-xs gap-1">
                      <Trash2 className="h-3 w-3" />删除
                    </Button>
                  </div>

                  {/* Nested replies toggle */}
                  {comment.replies && comment.replies.length > 0 && (
                    <div className="mt-2">
                      <button
                        onClick={() => toggleReplies(comment.id)}
                        className="flex items-center gap-1 text-xs text-zinc-500 hover:text-emerald-400 transition-colors"
                      >
                        {expandedReplies.has(comment.id) ? (
                          <><ChevronUp className="h-3 w-3" />隐藏 {comment.replies.length} 条回复</>
                        ) : (
                          <><ChevronDown className="h-3 w-3" />显示 {comment.replies.length} 条回复</>
                        )}
                      </button>
                    </div>
                  )}
                </div>
              </div>
            </CardContent>
          </Card>
        </motion.div>
      </div>

      {/* Render nested replies */}
      <AnimatePresence>
        {expandedReplies.has(comment.id) && comment.replies && comment.replies.length > 0 && (
          <motion.div
            initial={{ opacity: 0, height: 0 }}
            animate={{ opacity: 1, height: 'auto' }}
            exit={{ opacity: 0, height: 0 }}
            transition={{ duration: 0.2 }}
          >
            {comment.replies.map(reply => renderComment(reply, depth + 1))}
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );

  return (
    <AdminLayoutInner activeItem="comments">
      <div className="sticky top-0 z-30 bg-zinc-900/80 backdrop-blur-xl border-b border-zinc-800 px-4 md:px-8 py-4">
        <div className="flex items-center justify-between">
          <div>
            <h1 className="text-xl font-bold">评论管理</h1>
            <p className="text-zinc-400 text-sm hidden sm:block">审核和管理网站评论</p>
          </div>
          <div className="flex items-center gap-2">
            <Button
              variant="outline"
              size="sm"
              onClick={toggleAllReplies}
              className="border-zinc-700 text-zinc-300 hover:text-white gap-1"
            >
              {allExpanded ? <Minimize2 className="h-3.5 w-3.5" /> : <Maximize2 className="h-3.5 w-3.5" />}
              {allExpanded ? '收起全部' : '展开全部'}
            </Button>
            <Button
              variant="outline"
              size="sm"
              onClick={() => setShowSpamPanel(!showSpamPanel)}
              className={`border-zinc-700 text-zinc-300 hover:text-white gap-1 ${showSpamPanel ? 'border-emerald-500/50 text-emerald-400' : ''}`}
            >
              <Shield className="h-3.5 w-3.5" />反垃圾
            </Button>
          </div>
        </div>
      </div>

      <div className="p-4 md:p-8">
        {/* Statistics Dashboard */}
        <div className="mb-6">
          <div className="grid grid-cols-2 md:grid-cols-5 gap-3 mb-4">
            {[
              { label: '全部', count: stats?.totalComments ?? comments.length, color: 'zinc', icon: MessageSquare },
              { label: '待审核', count: pendingCount, color: 'amber', icon: Clock },
              { label: '已通过', count: comments.filter(c => c.status === 'approved').length, color: 'emerald', icon: Check },
              { label: '垃圾', count: stats?.spamComments ?? comments.filter(c => c.status === 'spam').length, color: 'red', icon: AlertTriangle },
              { label: '垃圾检测率', count: `${stats?.spamDetectionRate ?? 0}%`, color: 'orange', icon: Zap },
            ].map(s => (
              <Card key={s.label} className="bg-zinc-900 border-zinc-800">
                <CardContent className="p-3 flex items-center gap-3">
                  <div className={`w-8 h-8 rounded-lg flex items-center justify-center ${
                    s.color === 'emerald' ? 'bg-emerald-500/10 text-emerald-400' :
                    s.color === 'amber' ? 'bg-amber-500/10 text-amber-400' :
                    s.color === 'red' ? 'bg-red-500/10 text-red-400' :
                    s.color === 'orange' ? 'bg-orange-500/10 text-orange-400' :
                    'bg-zinc-800 text-zinc-400'
                  }`}>
                    <s.icon className="h-4 w-4" />
                  </div>
                  <div>
                    <p className="text-lg md:text-xl font-bold">{s.count}</p>
                    <p className="text-zinc-500 text-[11px]">{s.label}</p>
                  </div>
                </CardContent>
              </Card>
            ))}
          </div>

          {/* Daily Trend Bar Chart + Avg Response Time */}
          <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
            {/* Bar Chart */}
            <Card className="bg-zinc-900 border-zinc-800 md:col-span-2">
              <CardHeader className="pb-2 pt-4 px-4">
                <CardTitle className="text-sm font-medium text-zinc-300 flex items-center gap-2">
                  <BarChart3 className="h-4 w-4 text-emerald-400" />近7日评论趋势
                </CardTitle>
              </CardHeader>
              <CardContent className="px-4 pb-4">
                {statsLoading ? (
                  <div className="h-36 flex items-center justify-center"><Loader2 className="h-5 w-5 animate-spin text-zinc-500" /></div>
                ) : (
                  <div className="flex items-end gap-2 h-36">
                    {stats?.dailyTrend.map((day, i) => {
                      const totalHeight = Math.max(4, (day.total / maxDailyCount) * 100);
                      const spamHeight = Math.max(0, (day.spam / maxDailyCount) * 100);
                      const approvedHeight = Math.max(0, (day.approved / maxDailyCount) * 100);
                      return (
                        <div key={i} className="flex-1 flex flex-col items-center gap-1">
                          <div className="w-full flex flex-col items-center" style={{ height: '120px' }}>
                            <div className="w-full flex-1 flex flex-col justify-end">
                              <div
                                className="w-full bg-emerald-500/30 rounded-t-sm transition-all duration-300 min-h-[2px]"
                                style={{ height: `${approvedHeight}%` }}
                              />
                              <div
                                className="w-full bg-red-500/40 rounded-b-sm transition-all duration-300 min-h-[2px]"
                                style={{ height: `${spamHeight}%` }}
                              />
                            </div>
                          </div>
                          <span className="text-[10px] text-zinc-500 mt-1">
                            {day.date.slice(5)}
                          </span>
                          <span className="text-[10px] text-zinc-400 font-medium">{day.total}</span>
                        </div>
                      );
                    })}
                  </div>
                )}
                <div className="flex items-center gap-4 mt-2 text-[10px] text-zinc-500">
                  <span className="flex items-center gap-1"><span className="w-2.5 h-2.5 rounded-sm bg-emerald-500/30" />已通过</span>
                  <span className="flex items-center gap-1"><span className="w-2.5 h-2.5 rounded-sm bg-red-500/40" />垃圾</span>
                </div>
              </CardContent>
            </Card>

            {/* Avg Response Time + Quick Stats */}
            <Card className="bg-zinc-900 border-zinc-800">
              <CardHeader className="pb-2 pt-4 px-4">
                <CardTitle className="text-sm font-medium text-zinc-300 flex items-center gap-2">
                  <TrendingUp className="h-4 w-4 text-emerald-400" />快捷统计
                </CardTitle>
              </CardHeader>
              <CardContent className="px-4 pb-4 space-y-4">
                <div>
                  <p className="text-zinc-500 text-xs mb-1">平均回复时间</p>
                  <p className="text-2xl font-bold text-emerald-400">
                    {stats?.avgResponseHours ?? '-'}
                    <span className="text-sm font-normal text-zinc-500 ml-1">小时</span>
                  </p>
                </div>
                <Separator className="bg-zinc-800" />
                <div className="grid grid-cols-2 gap-3">
                  <div>
                    <p className="text-zinc-500 text-[11px]">总评论</p>
                    <p className="text-lg font-bold">{stats?.totalComments ?? 0}</p>
                  </div>
                  <div>
                    <p className="text-zinc-500 text-[11px]">垃圾评论</p>
                    <p className="text-lg font-bold text-red-400">{stats?.spamComments ?? 0}</p>
                  </div>
                </div>
                <Separator className="bg-zinc-800" />
                <div>
                  <p className="text-zinc-500 text-[11px]">自动标记阈值</p>
                  <p className="text-sm font-medium text-zinc-300 flex items-center gap-1">
                    垃圾分 <span className="text-amber-400 font-bold">≥7</span> 自动标记为垃圾
                  </p>
                </div>
              </CardContent>
            </Card>
          </div>
        </div>

        {/* Anti-Spam Panel (inline, collapsible) */}
        <AnimatePresence>
          {showSpamPanel && (
            <motion.div
              initial={{ opacity: 0, height: 0 }}
              animate={{ opacity: 1, height: 'auto' }}
              exit={{ opacity: 0, height: 0 }}
              transition={{ duration: 0.3 }}
              className="mb-6 overflow-hidden"
            >
              <Card className="bg-zinc-900 border-zinc-800 border-l-2 border-l-emerald-500/40">
                <CardHeader className="pb-3 pt-4 px-4">
                  <div className="flex items-center justify-between">
                    <CardTitle className="text-sm font-medium text-zinc-300 flex items-center gap-2">
                      <Shield className="h-4 w-4 text-emerald-400" />垃圾评论规则
                    </CardTitle>
                    <Button
                      variant="outline"
                      size="sm"
                      onClick={handleBatchSpamAnalysis}
                      disabled={batchAnalyzing}
                      className="border-amber-500/30 text-amber-400 hover:text-amber-300 gap-1 text-xs"
                    >
                      {batchAnalyzing ? <Loader2 className="h-3 w-3 animate-spin" /> : <RotateCcw className="h-3 w-3" />}
                      重新分析待审核
                    </Button>
                  </div>
                </CardHeader>
                <CardContent className="px-4 pb-4">
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                    {/* Spam Keywords */}
                    <div>
                      <h4 className="text-xs font-medium text-zinc-400 mb-2 flex items-center gap-1.5">
                        <AlertTriangle className="h-3 w-3 text-amber-400" />活跃关键词
                      </h4>
                      {/* Inline add keyword */}
                      <div className="flex gap-2 mb-3">
                        <Input
                          value={newKeyword}
                          onChange={e => setNewKeyword(e.target.value)}
                          placeholder="输入关键词..."
                          className="flex-1 h-8 bg-zinc-800 border-zinc-700 text-white text-xs"
                          onKeyDown={e => e.key === 'Enter' && addSpamKeyword()}
                        />
                        <select
                          value={newKeywordScore}
                          onChange={e => setNewKeywordScore(parseInt(e.target.value))}
                          className="rounded-md bg-zinc-800 border border-zinc-700 text-white px-1.5 py-1 text-xs h-8"
                        >
                          {[1,2,3,4,5,6,7,8,9,10].map(n => (
                            <option key={n} value={n}>{n}分</option>
                          ))}
                        </select>
                        <Button onClick={addSpamKeyword} size="sm" className="bg-emerald-600 hover:bg-emerald-700 text-white gap-1 h-8 text-xs">
                          <Plus className="h-3 w-3" />添加
                        </Button>
                      </div>
                      {/* Keyword list */}
                      <div className="max-h-48 overflow-y-auto space-y-1.5 custom-scrollbar">
                        {spamKeywords.length === 0 ? (
                          <p className="text-center text-zinc-600 text-xs py-3">暂无关键词</p>
                        ) : spamKeywords.map(kw => (
                          <div key={kw.id} className="flex items-center gap-2 bg-zinc-800/60 rounded-lg px-3 py-1.5">
                            <span className="flex-1 text-xs">{kw.keyword}</span>
                            <Badge className={`text-[9px] ${kw.score >= 7 ? 'bg-red-500/10 text-red-400' : kw.score >= 4 ? 'bg-amber-500/10 text-amber-400' : 'bg-emerald-500/10 text-emerald-400'}`}>
                              {kw.score}分
                            </Badge>
                            <Button variant="ghost" size="sm" onClick={() => deleteSpamKeyword(kw.id)} className="h-5 w-5 p-0 text-zinc-500 hover:text-red-400">
                              <X className="h-3 w-3" />
                            </Button>
                          </div>
                        ))}
                      </div>
                    </div>

                    {/* IP Blacklist */}
                    <div>
                      <h4 className="text-xs font-medium text-zinc-400 mb-2 flex items-center gap-1.5">
                        <ShieldOff className="h-3 w-3 text-red-400" />IP黑名单
                      </h4>
                      {/* Inline add IP */}
                      <div className="flex gap-2 mb-2">
                        <Input
                          value={newIp}
                          onChange={e => setNewIp(e.target.value)}
                          placeholder="IP地址..."
                          className="flex-1 h-8 bg-zinc-800 border-zinc-700 text-white text-xs"
                        />
                        <Input
                          value={newIpReason}
                          onChange={e => setNewIpReason(e.target.value)}
                          placeholder="原因(可选)"
                          className="flex-1 h-8 bg-zinc-800 border-zinc-700 text-white text-xs"
                        />
                        <Button onClick={addIpToBlacklist} size="sm" className="bg-red-600 hover:bg-red-700 text-white gap-1 h-8 text-xs">
                          <Ban className="h-3 w-3" />封禁
                        </Button>
                      </div>
                      {/* Blacklist */}
                      <div className="max-h-48 overflow-y-auto space-y-1.5 custom-scrollbar">
                        {ipBlacklist.length === 0 ? (
                          <p className="text-center text-zinc-600 text-xs py-3">暂无封禁IP</p>
                        ) : ipBlacklist.map(entry => (
                          <div key={entry.id} className="flex items-center gap-2 bg-zinc-800/60 rounded-lg px-3 py-1.5">
                            <Ban className="h-3 w-3 text-red-400 shrink-0" />
                            <span className="flex-1 text-xs font-mono">{entry.ip}</span>
                            {entry.reason && <span className="text-[10px] text-zinc-500 truncate max-w-[100px]">{entry.reason}</span>}
                            <Button variant="ghost" size="sm" onClick={() => removeIpFromBlacklist(entry.id)} className="h-5 w-5 p-0 text-zinc-500 hover:text-emerald-400">
                              <X className="h-3 w-3" />
                            </Button>
                          </div>
                        ))}
                      </div>
                    </div>
                  </div>

                  {/* Threshold info */}
                  <div className="mt-3 pt-3 border-t border-zinc-800">
                    <div className="flex items-center gap-4 text-[11px] text-zinc-500">
                      <span className="flex items-center gap-1"><Zap className="h-3 w-3 text-amber-400" />自动垃圾阈值: 垃圾分 ≥ 7</span>
                      <span>•</span>
                      <span>关键词: {spamKeywords.length} 条</span>
                      <span>•</span>
                      <span>封禁IP: {ipBlacklist.length} 个</span>
                    </div>
                  </div>
                </CardContent>
              </Card>
            </motion.div>
          )}
        </AnimatePresence>

        {/* Tabs */}
        <Tabs value={activeTab} onValueChange={(v) => { setActiveTab(v); setPage(1); }} className="mb-6">
          <TabsList className="bg-zinc-900 border border-zinc-800">
            <TabsTrigger value="all">全部</TabsTrigger>
            <TabsTrigger value="pending" className="gap-1">
              待审核 {pendingCount > 0 && <Badge className="bg-amber-500 text-white text-[10px] h-4 min-w-[16px] px-1">{pendingCount}</Badge>}
            </TabsTrigger>
            <TabsTrigger value="approved">已通过</TabsTrigger>
            <TabsTrigger value="spam">垃圾</TabsTrigger>
          </TabsList>
        </Tabs>

        {/* Search & Batch actions */}
        <div className="flex flex-wrap gap-3 mb-6">
          <div className="relative flex-1 min-w-[200px] max-w-md">
            <SearchIcon className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-zinc-500" />
            <Input value={searchQuery} onChange={e => setSearchQuery(e.target.value)} placeholder="搜索评论内容、作者..." className="pl-10 bg-zinc-900 border-zinc-800 text-white" />
          </div>
          {selectedIds.size > 0 && (
            <div className="flex gap-2 items-center flex-wrap">
              <span className="text-xs text-zinc-400">已选 {selectedIds.size} 条</span>
              <Button size="sm" onClick={() => batchAction('approved')} className="bg-emerald-600 hover:bg-emerald-700 text-white text-xs gap-1">
                <Check className="h-3 w-3" />批量通过
              </Button>
              <Button size="sm" onClick={() => batchAction('spam')} className="bg-red-600 hover:bg-red-700 text-white text-xs gap-1">
                <AlertTriangle className="h-3 w-3" />标记垃圾
              </Button>
              <Button size="sm" onClick={() => batchAction('trash')} className="bg-zinc-700 hover:bg-zinc-600 text-white text-xs gap-1">
                <Trash2 className="h-3 w-3" />批量删除
              </Button>
              <Button size="sm" variant="outline" onClick={() => setSelectedIds(new Set())} className="text-xs border-zinc-700">取消选择</Button>
            </div>
          )}
        </div>

        {/* Comments List with nested threading */}
        <div className="space-y-1">
          {comments.length === 0 ? (
            <div className="text-center py-16 text-zinc-500">
              <MessageSquare className="h-12 w-12 mx-auto mb-4 opacity-30" />
              <p className="text-lg font-medium">暂无评论</p>
              <p className="text-sm">当访客发表评论时，将显示在此处</p>
            </div>
          ) : comments.map(comment => renderComment(comment))}
        </div>

        {/* Pagination */}
        {totalPages > 1 && (
          <div className="flex items-center justify-center gap-2 mt-6">
            <Button variant="outline" size="sm" disabled={page <= 1} onClick={() => setPage(p => p - 1)} className="border-zinc-700 text-zinc-300">上一页</Button>
            <span className="text-sm text-zinc-400">{page} / {totalPages}</span>
            <Button variant="outline" size="sm" disabled={page >= totalPages} onClick={() => setPage(p => p + 1)} className="border-zinc-700 text-zinc-300">下一页</Button>
          </div>
        )}
      </div>

      <style jsx global>{`
        .custom-scrollbar::-webkit-scrollbar { width: 4px; }
        .custom-scrollbar::-webkit-scrollbar-track { background: transparent; }
        .custom-scrollbar::-webkit-scrollbar-thumb { background: #3f3f46; border-radius: 4px; }
        .custom-scrollbar::-webkit-scrollbar-thumb:hover { background: #52525b; }
      `}</style>
    </AdminLayoutInner>
  );
}
