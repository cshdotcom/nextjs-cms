'use client';

import { useEffect, useState, useCallback } from 'react';
import { useSession } from 'next-auth/react';
import { useRouter } from 'next/navigation';
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Textarea } from '@/components/ui/textarea';
import { Input } from '@/components/ui/input';
import { AdminLayoutInner } from '@/components/admin/admin-layout';
import { motion, AnimatePresence } from 'framer-motion';
import { toast } from 'sonner';
import {
  FileText, Image, MessageSquare, Eye,
  Plus, ExternalLink, Globe,
  Cpu, HardDrive, Clock, MemoryStick,
  Loader2, ArrowRight, TrendingUp, TrendingDown,
  CheckCircle2, AlertCircle, XCircle,
  PenLine, Save, Calendar, Sun, Moon, Sunrise,
  Database, Server, Activity, BarChart3,
  FileImage, Hash, Sparkles,
  Bell, Upload, SearchCheck, Download, Users,
  AlertTriangle, Zap, ShieldCheck, Monitor
} from 'lucide-react';

// ============ Types ============

interface DashboardStats {
  totalArticles: number;
  totalPages: number;
  totalComments: number;
  totalMedia: number;
  publishedArticles: number;
  draftArticles: number;
  pendingComments: number;
  approvedComments: number;
  spamComments: number;
}

interface RecentArticle {
  id: string;
  title: string;
  slug: string;
  published: boolean;
  createdAt: string;
  views: number;
  category?: { name: string; slug: string };
  author?: { name: string };
}

interface RecentComment {
  id: string;
  content: string;
  authorName: string;
  status: string;
  createdAt: string;
  article?: { title: string; slug: string };
}

interface SystemInfo {
  nodeVersion: string;
  platform: string;
  dbSize: number;
  uptime: number;
  memoryUsage: {
    rss: number;
    heapTotal: number;
    heapUsed: number;
    external: number;
  };
  env: string;
}

interface DashboardData {
  stats: DashboardStats;
  recentArticles: RecentArticle[];
  recentComments: RecentComment[];
  systemInfo: SystemInfo;
}

interface StatsData {
  visitTrends: { date: string; visits: number }[];
  totalVisits: number;
  todayVisits: number;
  categoryDistribution: { name: string; count: number }[];
  articlesThisMonth: number;
  pagesThisMonth: number;
  commentsThisMonth: number;
  pendingComments: number;
}

interface Notification {
  id: string;
  type: 'comment' | 'scheduled' | 'system' | 'warning';
  message: string;
  time: string;
  read: boolean;
  href?: string;
}

interface RecentVisitor {
  id: string;
  ip: string;
  path: string;
  country?: string;
  visitedAt: string;
}

// ============ Helpers ============

function formatBytes(bytes: number): string {
  if (bytes === 0) return '0 B';
  const k = 1024;
  const sizes = ['B', 'KB', 'MB', 'GB'];
  const i = Math.floor(Math.log(bytes) / Math.log(k));
  return parseFloat((bytes / Math.pow(k, i)).toFixed(1)) + ' ' + sizes[i];
}

function formatUptime(seconds: number): string {
  const days = Math.floor(seconds / 86400);
  const hours = Math.floor((seconds % 86400) / 3600);
  const minutes = Math.floor((seconds % 3600) / 60);
  if (days > 0) return `${days}天 ${hours}小时`;
  if (hours > 0) return `${hours}小时 ${minutes}分钟`;
  return `${minutes}分钟`;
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

function getGreeting(): { text: string; icon: React.ReactNode } {
  const hour = new Date().getHours();
  if (hour >= 5 && hour < 12) {
    return { text: '早上好', icon: <Sunrise className="h-5 w-5 text-amber-400" /> };
  } else if (hour >= 12 && hour < 18) {
    return { text: '下午好', icon: <Sun className="h-5 w-5 text-orange-400" /> };
  } else {
    return { text: '晚上好', icon: <Moon className="h-5 w-5 text-indigo-400" /> };
  }
}

// ============ Animation Variants ============

const containerVariants = {
  hidden: { opacity: 0 },
  show: {
    opacity: 1,
    transition: { staggerChildren: 0.06 },
  },
};

const itemVariants = {
  hidden: { opacity: 0, y: 16 },
  show: { opacity: 1, y: 0, transition: { type: 'spring' as const, stiffness: 300, damping: 24 } },
};

// ============ Sparkline Component ============

function MiniSparkline({ data, color = 'emerald' }: { data: number[]; color?: string }) {
  if (data.length < 2) return null;
  const max = Math.max(...data, 1);
  const min = Math.min(...data, 0);
  const range = max - min || 1;
  const width = 80;
  const height = 28;
  const points = data
    .map((val, i) => {
      const x = (i / (data.length - 1)) * width;
      const y = height - ((val - min) / range) * (height - 4) - 2;
      return `${x},${y}`;
    })
    .join(' ');

  const areaPoints = `0,${height} ${points} ${width},${height}`;

  const colorMap: Record<string, { stroke: string; fill: string }> = {
    emerald: { stroke: '#10b981', fill: 'rgba(16,185,129,0.1)' },
    teal: { stroke: '#14b8a6', fill: 'rgba(20,184,166,0.1)' },
    amber: { stroke: '#f59e0b', fill: 'rgba(245,158,11,0.1)' },
    purple: { stroke: '#a855f7', fill: 'rgba(168,85,247,0.1)' },
  };

  const c = colorMap[color] || colorMap.emerald;

  return (
    <svg width={width} height={height} className="overflow-visible">
      <polygon points={areaPoints} fill={c.fill} />
      <polyline points={points} fill="none" stroke={c.stroke} strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" />
      {data.length > 0 && (
        <circle
          cx={(data.length - 1) / (data.length - 1) * width}
          cy={height - ((data[data.length - 1] - min) / range) * (height - 4) - 2}
          r="2.5"
          fill={c.stroke}
        />
      )}
    </svg>
  );
}

// ============ CSS Bar Chart Component ============

function VisitTrendChart({ data }: { data: { date: string; visits: number }[] }) {
  const maxVisits = Math.max(...data.map((d) => d.visits), 1);

  return (
    <div className="flex items-end gap-2 h-40 w-full">
      {data.map((item, index) => {
        const heightPercent = (item.visits / maxVisits) * 100;
        const isToday = index === data.length - 1;
        return (
          <div key={item.date} className="flex-1 flex flex-col items-center gap-1.5">
            <span className="text-[10px] text-zinc-500 font-medium tabular-nums">
              {item.visits > 0 ? item.visits : '-'}
            </span>
            <div className="w-full relative group">
              <div
                className={`w-full rounded-t-sm transition-all duration-500 ${
                  isToday
                    ? 'bg-gradient-to-t from-emerald-600 to-emerald-400'
                    : 'bg-gradient-to-t from-emerald-600/60 to-emerald-400/60 group-hover:from-emerald-600/80 group-hover:to-emerald-400/80'
                }`}
                style={{
                  height: `${Math.max(heightPercent, 4)}%`,
                  minHeight: item.visits > 0 ? '4px' : '2px',
                  transition: `height 0.5s ease ${index * 0.05}s`,
                }}
              />
            </div>
            <span className="text-[10px] text-zinc-500 truncate max-w-full">{item.date}</span>
          </div>
        );
      })}
    </div>
  );
}

// ============ CSS Donut Chart Component ============

function CategoryDonutChart({ data }: { data: { name: string; count: number }[] }) {
  const total = data.reduce((sum, d) => sum + d.count, 0);
  if (total === 0) {
    return (
      <div className="flex items-center justify-center h-40 text-zinc-500 text-sm">
        暂无分类数据
      </div>
    );
  }

  const colors = [
    '#10b981', '#14b8a6', '#06b6d4', '#0ea5e9',
    '#f59e0b', '#ef4444', '#8b5cf6', '#ec4899',
    '#84cc16', '#f97316',
  ];

  // Build conic gradient using reduce to avoid reassignment
  const gradientStops = data.reduce<string[]>((acc, item, index) => {
    const prevEnd = index > 0
      ? (data.slice(0, index).reduce((sum, d) => sum + (d.count / total) * 100, 0))
      : 0;
    const percent = (item.count / total) * 100;
    const color = colors[index % colors.length];
    acc.push(`${color} ${prevEnd}% ${prevEnd + percent}%`);
    return acc;
  }, []);

  const conicGradient = `conic-gradient(${gradientStops.join(', ')})`;

  return (
    <div className="flex items-center gap-4">
      <div className="relative w-28 h-28 shrink-0">
        <div
          className="w-full h-full rounded-full"
          style={{ background: conicGradient }}
        />
        {/* Inner circle for donut */}
        <div className="absolute inset-4 rounded-full bg-zinc-900 flex items-center justify-center">
          <div className="text-center">
            <p className="text-lg font-bold text-white">{total}</p>
            <p className="text-[9px] text-zinc-400">总计</p>
          </div>
        </div>
      </div>
      <div className="flex-1 min-w-0 space-y-1.5 max-h-36 overflow-y-auto">
        {data.slice(0, 6).map((item, index) => (
          <div key={item.name} className="flex items-center gap-2">
            <div
              className="w-2.5 h-2.5 rounded-sm shrink-0"
              style={{ backgroundColor: colors[index % colors.length] }}
            />
            <span className="text-xs text-zinc-300 truncate flex-1">{item.name}</span>
            <span className="text-xs text-zinc-500 tabular-nums shrink-0">{item.count}</span>
          </div>
        ))}
        {data.length > 6 && (
          <p className="text-[10px] text-zinc-500">+{data.length - 6} 更多</p>
        )}
      </div>
    </div>
  );
}

// ============ Monthly Content Bar Chart ============

function MonthlyContentChart({ statsData }: { statsData: StatsData | null }) {
  // Generate monthly data from the last 6 months
  const months: Array<{ label: string; articles: number; pages: number }> = [];
  const now = new Date();
  for (let i = 5; i >= 0; i--) {
    const d = new Date(now.getFullYear(), now.getMonth() - i, 1);
    months.push({
      label: d.toLocaleDateString('zh-CN', { month: 'short' }),
      articles: i === 0 ? (statsData?.articlesThisMonth ?? 0) : 0,
      pages: i === 0 ? (statsData?.pagesThisMonth ?? 0) : 0,
    });
  }
  const maxVal = Math.max(...months.map((m) => m.articles + m.pages), 1);

  return (
    <div className="space-y-3">
      <div className="flex items-end gap-3 h-36">
        {months.map((month, idx) => {
          const articleHeight = (month.articles / maxVal) * 100;
          const pageHeight = (month.pages / maxVal) * 100;
          const isCurrent = idx === months.length - 1;
          return (
            <div key={month.label} className="flex-1 flex flex-col items-center gap-1.5">
              <div className="flex gap-0.5 items-end w-full" style={{ height: '120px' }}>
                <div className="flex-1 flex flex-col justify-end">
                  <div
                    className={`w-full rounded-t-sm transition-all duration-500 ${isCurrent ? 'bg-emerald-500' : 'bg-emerald-500/50'}`}
                    style={{ height: `${Math.max(articleHeight, 3)}%`, transitionDelay: `${idx * 80}ms` }}
                  />
                </div>
                <div className="flex-1 flex flex-col justify-end">
                  <div
                    className={`w-full rounded-t-sm transition-all duration-500 ${isCurrent ? 'bg-cyan-500' : 'bg-cyan-500/50'}`}
                    style={{ height: `${Math.max(pageHeight, 2)}%`, transitionDelay: `${idx * 80 + 40}ms` }}
                  />
                </div>
              </div>
              <span className="text-[10px] text-zinc-500">{month.label}</span>
            </div>
          );
        })}
      </div>
      <div className="flex items-center gap-4 justify-center">
        <div className="flex items-center gap-1.5">
          <div className="w-2.5 h-2.5 rounded-sm bg-emerald-500" />
          <span className="text-[10px] text-zinc-400">文章</span>
        </div>
        <div className="flex items-center gap-1.5">
          <div className="w-2.5 h-2.5 rounded-sm bg-cyan-500" />
          <span className="text-[10px] text-zinc-400">页面</span>
        </div>
      </div>
    </div>
  );
}

// ============ Main Dashboard Page ============

export default function DashboardPage() {
  const { data: session, status } = useSession();
  const router = useRouter();
  const [data, setData] = useState<DashboardData | null>(null);
  const [statsData, setStatsData] = useState<StatsData | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [draftContent, setDraftContent] = useState('');
  const [draftTitle, setDraftTitle] = useState('');
  const [savingDraft, setSavingDraft] = useState(false);
  const [notifications, setNotifications] = useState<Notification[]>([]);
  const [recentVisitors, setRecentVisitors] = useState<RecentVisitor[]>([]);

  useEffect(() => {
    if (status === 'unauthenticated') {
      router.push('/admin/login');
    }
  }, [status, router]);

  const fetchDashboard = useCallback(async () => {
    try {
      setLoading(true);
      setError(null);
      const [dashRes, statsRes] = await Promise.all([
        fetch('/api/dashboard'),
        fetch('/api/dashboard/stats'),
      ]);
      if (!dashRes.ok) throw new Error('获取数据失败');
      const dashJson = await dashRes.json();
      setData(dashJson);

      if (statsRes.ok) {
        const statsJson = await statsRes.json();
        setStatsData(statsJson);
      }

      // Build notifications from dashboard data
      const notifs: Notification[] = [];
      if (dashJson?.stats?.pendingComments > 0) {
        notifs.push({
          id: 'pending-comments',
          type: 'comment',
          message: `${dashJson.stats.pendingComments} 条评论待审核`,
          time: '刚刚',
          read: false,
          href: '/admin/comments',
        });
      }
      if (dashJson?.recentArticles) {
        const scheduled = dashJson.recentArticles.filter((a: RecentArticle) => a.published && new Date(a.createdAt) > new Date());
        if (scheduled.length > 0) {
          notifs.push({
            id: 'scheduled',
            type: 'scheduled',
            message: `${scheduled.length} 篇定时发布文章`,
            time: '刚刚',
            read: false,
            href: '/admin/articles',
          });
        }
      }
      const memPercent = dashJson?.systemInfo?.memoryUsage
        ? (dashJson.systemInfo.memoryUsage.heapUsed / dashJson.systemInfo.memoryUsage.heapTotal) * 100
        : 0;
      if (memPercent > 80) {
        notifs.push({
          id: 'memory-warning',
          type: 'warning',
          message: '内存使用率过高，请关注系统状态',
          time: '刚刚',
          read: false,
        });
      }
      notifs.push({
        id: 'system-ok',
        type: 'system',
        message: '系统运行正常',
        time: '刚刚',
        read: true,
      });
      setNotifications(notifs);

      // Fetch recent visitors
      try {
        const visitorsRes = await fetch('/api/analytics/visitors?limit=5');
        if (visitorsRes.ok) {
          const visitorsData = await visitorsRes.json();
          if (Array.isArray(visitorsData?.data)) {
            setRecentVisitors(visitorsData.data.slice(0, 5));
          }
        }
      } catch {
        // Visitors endpoint may not exist
        setRecentVisitors([]);
      }
    } catch (err) {
      console.error('Failed to fetch dashboard:', err);
      setError('加载仪表盘数据失败，请刷新页面重试');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    if (status !== 'authenticated') return;
    fetchDashboard();
  }, [status, fetchDashboard]);

  const handleQuickDraft = async () => {
    if (!draftContent.trim()) {
      toast.error('请输入草稿内容');
      return;
    }
    try {
      setSavingDraft(true);
      const res = await fetch('/api/dashboard/quick-draft', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ content: draftContent, title: draftTitle }),
      });
      if (!res.ok) throw new Error('保存失败');
      toast.success('草稿已保存', { description: '可在文章管理中查看和编辑' });
      setDraftContent('');
      setDraftTitle('');
    } catch {
      toast.error('保存草稿失败');
    } finally {
      setSavingDraft(false);
    }
  };

  // ============ Loading State ============

  if (status === 'loading' || loading) {
    return (
      <AdminLayoutInner activeItem="dashboard">
        <div className="min-h-[80vh] flex items-center justify-center">
          <div className="flex flex-col items-center gap-4">
            <div className="animate-spin w-10 h-10 border-2 border-emerald-500 border-t-transparent rounded-full" />
            <p className="text-zinc-400 text-sm">加载中...</p>
          </div>
        </div>
      </AdminLayoutInner>
    );
  }

  if (!session) return null;

  // ============ Error State ============

  if (error || !data) {
    return (
      <AdminLayoutInner activeItem="dashboard">
        <div className="min-h-[80vh] flex items-center justify-center">
          <div className="flex flex-col items-center gap-4 text-center">
            <AlertCircle className="h-12 w-12 text-zinc-600" />
            <p className="text-zinc-400">{error || '暂无数据'}</p>
            <Button onClick={fetchDashboard} variant="outline" className="border-zinc-700 text-zinc-300 hover:bg-zinc-800">
              重新加载
            </Button>
          </div>
        </div>
      </AdminLayoutInner>
    );
  }

  const { stats, recentArticles, recentComments, systemInfo } = data;
  const greeting = getGreeting();

  // ============ Stat Cards Config ============

  const statCards = [
    {
      title: '文章总数',
      value: stats.totalArticles,
      icon: FileText,
      gradient: 'from-emerald-500/20 to-teal-500/10',
      iconBg: 'bg-emerald-500/15',
      iconColor: 'text-emerald-400',
      sub: statsData
        ? `+${statsData.articlesThisMonth} 本月新增`
        : `${stats.publishedArticles} 已发布 · ${stats.draftArticles} 草稿`,
      trend: statsData?.articlesThisMonth,
      sparkData: statsData?.visitTrends.map((v) => v.visits).slice(0, 7) || [],
      sparkColor: 'emerald' as const,
    },
    {
      title: '页面总数',
      value: stats.totalPages,
      icon: FileImage,
      gradient: 'from-teal-500/20 to-cyan-500/10',
      iconBg: 'bg-teal-500/15',
      iconColor: 'text-teal-400',
      sub: statsData ? `+${statsData.pagesThisMonth} 本月新增` : '网站页面',
      trend: statsData?.pagesThisMonth,
      sparkData: statsData?.visitTrends.map((v) => v.visits).slice(0, 7) || [stats.totalPages],
      sparkColor: 'teal' as const,
    },
    {
      title: '评论总数',
      value: stats.totalComments,
      icon: MessageSquare,
      gradient: 'from-amber-500/20 to-orange-500/10',
      iconBg: 'bg-amber-500/15',
      iconColor: 'text-amber-400',
      sub: statsData
        ? `${statsData.pendingComments} 待审核 · +${statsData.commentsThisMonth} 本月`
        : `${stats.pendingComments} 待审核 · ${stats.approvedComments} 已通过`,
      trend: statsData?.commentsThisMonth,
      sparkData: statsData?.visitTrends.map((v) => v.visits).slice(0, 7) || [stats.totalComments],
      sparkColor: 'amber' as const,
    },
    {
      title: '访问量',
      value: statsData?.totalVisits ?? 0,
      icon: Eye,
      gradient: 'from-purple-500/20 to-pink-500/10',
      iconBg: 'bg-purple-500/15',
      iconColor: 'text-purple-400',
      sub: statsData
        ? `今日 ${statsData.todayVisits}`
        : '总访问量',
      trend: statsData?.todayVisits,
      sparkData: statsData?.visitTrends.map((v) => v.visits) || [],
      sparkColor: 'purple' as const,
    },
  ];

  const quickActions = [
    { label: '写文章', icon: Plus, href: '/admin/articles', color: 'bg-emerald-600 hover:bg-emerald-700' },
    { label: '新页面', icon: FileText, href: '/admin', color: 'bg-teal-600 hover:bg-teal-700' },
    { label: '上传附件', icon: Upload, href: '/admin/media', color: 'bg-cyan-600 hover:bg-cyan-700' },
    { label: '查看站点', icon: Globe, href: '/', external: true, color: 'bg-blue-600 hover:bg-blue-700' },
    { label: 'SEO 检查', icon: SearchCheck, href: '/admin/seo', color: 'bg-amber-600 hover:bg-amber-700' },
    { label: '导出数据', icon: Download, href: '/admin/import-export', color: 'bg-purple-600 hover:bg-purple-700' },
  ];

  const commentStatusIcon = (status: string) => {
    switch (status) {
      case 'approved': return <CheckCircle2 className="h-3.5 w-3.5 text-emerald-400" />;
      case 'pending': return <Clock className="h-3.5 w-3.5 text-amber-400" />;
      case 'spam': return <XCircle className="h-3.5 w-3.5 text-red-400" />;
      default: return <AlertCircle className="h-3.5 w-3.5 text-zinc-400" />;
    }
  };

  const commentStatusText = (status: string) => {
    switch (status) {
      case 'approved': return '已通过';
      case 'pending': return '待审核';
      case 'spam': return '垃圾';
      case 'trash': return '回收站';
      default: return status;
    }
  };

  const articleStatusBadge = (article: RecentArticle) => {
    if (article.published) {
      return (
        <Badge variant="secondary" className="text-[10px] bg-emerald-500/10 text-emerald-400 border-0 shrink-0">
          已发布
        </Badge>
      );
    }
    return (
      <Badge variant="secondary" className="text-[10px] bg-zinc-700 text-zinc-400 border-0 shrink-0">
        草稿
      </Badge>
    );
  };

  // ============ Render Dashboard ============

  return (
    <AdminLayoutInner activeItem="dashboard">
      <div className="p-4 md:p-6 lg:p-8 space-y-6">
        {/* ===== Welcome Section ===== */}
        <motion.div
          initial={{ opacity: 0, y: -10 }}
          animate={{ opacity: 1, y: 0 }}
          className="relative overflow-hidden rounded-2xl bg-gradient-to-r from-emerald-600/20 via-teal-600/15 to-cyan-600/10 border border-emerald-500/20 p-5 md:p-6"
        >
          <div className="absolute top-0 right-0 w-64 h-64 bg-gradient-to-bl from-emerald-500/10 to-transparent rounded-full -translate-y-1/2 translate-x-1/3" />
          <div className="absolute bottom-0 left-1/2 w-48 h-48 bg-gradient-to-t from-teal-500/10 to-transparent rounded-full translate-y-1/2" />
          <div className="relative flex flex-col md:flex-row md:items-center md:justify-between gap-4">
            <div className="flex items-start gap-4">
              <div className="w-12 h-12 rounded-2xl bg-gradient-to-br from-emerald-500 to-teal-600 flex items-center justify-center shadow-lg shadow-emerald-500/20 shrink-0">
                <Sparkles className="h-6 w-6 text-white" />
              </div>
              <div>
                <div className="flex items-center gap-2 mb-1">
                  {greeting.icon}
                  <h1 className="text-xl md:text-2xl font-bold text-white">
                    {greeting.text}，{session?.user?.name || '管理员'}
                  </h1>
                </div>
                <div className="flex items-center gap-2 text-zinc-400 text-sm">
                  <Calendar className="h-3.5 w-3.5" />
                  <span>
                    {new Date().toLocaleDateString('zh-CN', {
                      year: 'numeric',
                      month: 'long',
                      day: 'numeric',
                      weekday: 'long',
                    })}
                  </span>
                </div>
              </div>
            </div>
            <div className="flex items-center gap-2 flex-wrap">
              {quickActions.slice(0, 3).map((action) => {
                const Icon = action.icon;
                return (
                  <Button
                    key={action.label}
                    size="sm"
                    onClick={() => {
                      if (action.external) {
                        window.open(action.href, '_blank');
                      } else {
                        router.push(action.href);
                      }
                    }}
                    className={`${action.color} text-white gap-1.5 h-9 text-xs`}
                  >
                    <Icon className="h-3.5 w-3.5" />
                    {action.label}
                  </Button>
                );
              })}
            </div>
          </div>
        </motion.div>

        {/* ===== Notifications / Alerts ===== */}
        {notifications.length > 0 && (
          <motion.div
            initial={{ opacity: 0, y: -8 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 0.1 }}
            className="space-y-2"
          >
            {notifications.map((notif) => {
              const notifConfig: Record<string, { icon: React.ReactNode; bg: string; border: string; text: string }> = {
                comment: { icon: <MessageSquare className="h-4 w-4" />, bg: 'bg-amber-500/10', border: 'border-amber-500/20', text: 'text-amber-400' },
                scheduled: { icon: <Clock className="h-4 w-4" />, bg: 'bg-blue-500/10', border: 'border-blue-500/20', text: 'text-blue-400' },
                warning: { icon: <AlertTriangle className="h-4 w-4" />, bg: 'bg-red-500/10', border: 'border-red-500/20', text: 'text-red-400' },
                system: { icon: <ShieldCheck className="h-4 w-4" />, bg: 'bg-emerald-500/10', border: 'border-emerald-500/20', text: 'text-emerald-400' },
              };
              const config = notifConfig[notif.type] || notifConfig.system;
              return (
                <div
                  key={notif.id}
                  onClick={() => notif.href && router.push(notif.href)}
                  className={`flex items-center gap-3 px-4 py-3 rounded-xl border ${config.border} ${config.bg} ${notif.href ? 'cursor-pointer hover:opacity-80 transition-opacity' : ''}`}
                >
                  <div className={`${config.text} shrink-0`}>{config.icon}</div>
                  <span className={`text-sm flex-1 ${notif.read ? 'text-zinc-400' : 'text-zinc-200'}`}>{notif.message}</span>
                  {!notif.read && <span className="w-2 h-2 rounded-full bg-emerald-400 animate-pulse shrink-0" />}
                </div>
              );
            })}
          </motion.div>
        )}

        {/* ===== Quick Actions Grid ===== */}
        <motion.div
          initial={{ opacity: 0, y: 12 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.15 }}
        >
          <Card className="bg-zinc-900 border-zinc-800">
            <CardHeader className="pb-3">
              <CardTitle className="text-white text-base flex items-center gap-2">
                <Zap className="h-4 w-4 text-emerald-400" />
                快捷操作
              </CardTitle>
            </CardHeader>
            <CardContent className="pt-0">
              <div className="grid grid-cols-3 md:grid-cols-6 gap-3">
                {quickActions.map((action) => {
                  const Icon = action.icon;
                  return (
                    <button
                      key={action.label}
                      onClick={() => {
                        if (action.external) {
                          window.open(action.href, '_blank');
                        } else {
                          router.push(action.href);
                        }
                      }}
                      className="flex flex-col items-center gap-2 p-3 md:p-4 rounded-xl bg-zinc-800/50 hover:bg-zinc-800 border border-zinc-700/50 hover:border-zinc-600 transition-all group"
                    >
                      <div className={`w-10 h-10 rounded-xl ${action.color} flex items-center justify-center shadow-lg transition-transform group-hover:scale-110`}>
                        <Icon className="h-5 w-5 text-white" />
                      </div>
                      <span className="text-xs text-zinc-400 group-hover:text-zinc-200 transition-colors">{action.label}</span>
                    </button>
                  );
                })}
              </div>
            </CardContent>
          </Card>
        </motion.div>

        {/* ===== Statistics Cards ===== */}
        <motion.div
          className="grid grid-cols-2 lg:grid-cols-4 gap-3 md:gap-4"
          variants={containerVariants}
          initial="hidden"
          animate="show"
        >
          {statCards.map((card) => {
            const Icon = card.icon;
            return (
              <motion.div key={card.title} variants={itemVariants}>
                <Card className="bg-zinc-900 border-zinc-800 overflow-hidden relative hover:border-zinc-700 transition-all hover:shadow-lg hover:shadow-black/20">
                  <div className={`absolute inset-0 bg-gradient-to-br ${card.gradient} pointer-events-none`} />
                  <CardContent className="p-4 md:p-5 relative">
                    <div className="flex items-start justify-between mb-3">
                      <div className={`w-10 h-10 md:w-12 md:h-12 rounded-xl ${card.iconBg} flex items-center justify-center ring-1 ring-white/5`}>
                        <Icon className={`h-5 w-5 md:h-6 md:w-6 ${card.iconColor}`} />
                      </div>
                      <div className="hidden md:block">
                        <MiniSparkline data={card.sparkData} color={card.sparkColor} />
                      </div>
                    </div>
                    <p className="text-3xl md:text-4xl font-extrabold text-white tabular-nums tracking-tight">{card.value.toLocaleString()}</p>
                    <p className="text-xs md:text-sm text-zinc-400 mt-0.5">{card.title}</p>
                    <div className="flex items-center gap-1.5 mt-1.5">
                      {(card.trend ?? 0) > 0 ? (
                        <TrendingUp className="h-3 w-3 text-emerald-400" />
                      ) : (
                        <TrendingDown className="h-3 w-3 text-zinc-500" />
                      )}
                      <p className="text-[11px] text-zinc-500">{card.sub}</p>
                    </div>
                  </CardContent>
                </Card>
              </motion.div>
            );
          })}
        </motion.div>

        {/* ===== Charts Section ===== */}
        <motion.div
          className="grid grid-cols-1 lg:grid-cols-2 gap-4 md:gap-6"
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.3 }}
        >
          {/* Visit Trend Chart */}
          <Card className="bg-zinc-900 border-zinc-800">
            <CardHeader className="pb-2">
              <div className="flex items-center justify-between">
                <div>
                  <CardTitle className="text-white text-base flex items-center gap-2">
                    <BarChart3 className="h-4 w-4 text-emerald-400" />
                    访问趋势
                  </CardTitle>
                  <CardDescription className="text-zinc-500 text-xs mt-1">最近 7 天访问量</CardDescription>
                </div>
                <Badge variant="outline" className="text-[10px] border-zinc-700 text-zinc-400">
                  今日 {statsData?.todayVisits ?? 0}
                </Badge>
              </div>
            </CardHeader>
            <CardContent className="pt-2">
              {statsData?.visitTrends ? (
                <VisitTrendChart data={statsData.visitTrends} />
              ) : (
                <div className="h-40 flex items-center justify-center text-zinc-500 text-sm">
                  暂无访问数据
                </div>
              )}
            </CardContent>
          </Card>

          {/* Category Distribution Chart */}
          <Card className="bg-zinc-900 border-zinc-800">
            <CardHeader className="pb-2">
              <div className="flex items-center justify-between">
                <div>
                  <CardTitle className="text-white text-base flex items-center gap-2">
                    <Hash className="h-4 w-4 text-teal-400" />
                    内容分布
                  </CardTitle>
                  <CardDescription className="text-zinc-500 text-xs mt-1">文章按分类统计</CardDescription>
                </div>
                <Badge variant="outline" className="text-[10px] border-zinc-700 text-zinc-400">
                  {statsData?.categoryDistribution.length ?? 0} 个分类
                </Badge>
              </div>
            </CardHeader>
            <CardContent className="pt-2">
              {statsData?.categoryDistribution ? (
                <CategoryDonutChart data={statsData.categoryDistribution} />
              ) : (
                <div className="h-40 flex items-center justify-center text-zinc-500 text-sm">
                  暂无分类数据
                </div>
              )}
            </CardContent>
          </Card>
        </motion.div>

        {/* ===== Content Overview (Articles by Month) ===== */}
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.35 }}
        >
          <Card className="bg-zinc-900 border-zinc-800">
            <CardHeader className="pb-2">
              <div className="flex items-center justify-between">
                <div>
                  <CardTitle className="text-white text-base flex items-center gap-2">
                    <BarChart3 className="h-4 w-4 text-cyan-400" />
                    内容总览
                  </CardTitle>
                  <CardDescription className="text-zinc-500 text-xs mt-1">月度发布统计</CardDescription>
                </div>
              </div>
            </CardHeader>
            <CardContent className="pt-2">
              <MonthlyContentChart statsData={statsData} />
            </CardContent>
          </Card>
        </motion.div>

        {/* ===== Recent Activity + Quick Draft ===== */}
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-4 md:gap-6">
          {/* Left: Recent Articles */}
          <motion.div
            className="lg:col-span-2"
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 0.4 }}
          >
            <Card className="bg-zinc-900 border-zinc-800">
              <CardHeader className="pb-3">
                <div className="flex items-center justify-between">
                  <div>
                    <CardTitle className="text-white text-base flex items-center gap-2">
                      <FileText className="h-4 w-4 text-emerald-400" />
                      最近文章
                    </CardTitle>
                    <CardDescription className="text-zinc-500 text-xs mt-1">最新创建的 5 篇文章</CardDescription>
                  </div>
                  <Button
                    variant="ghost"
                    size="sm"
                    onClick={() => router.push('/admin/articles')}
                    className="text-zinc-400 hover:text-emerald-400 text-xs gap-1"
                  >
                    查看全部 <ArrowRight className="h-3 w-3" />
                  </Button>
                </div>
              </CardHeader>
              <CardContent className="pt-0">
                {recentArticles.length === 0 ? (
                  <div className="text-center py-8 text-zinc-500">
                    <FileText className="h-8 w-8 mx-auto mb-2 opacity-30" />
                    <p className="text-sm">暂无文章</p>
                  </div>
                ) : (
                  <div className="space-y-2">
                    {recentArticles.map((article) => (
                      <div
                        key={article.id}
                        onClick={() => router.push(`/admin/articles/${article.id}`)}
                        className="flex items-center justify-between gap-3 p-3 rounded-lg bg-zinc-800/40 hover:bg-zinc-800/70 transition-colors group cursor-pointer"
                      >
                        <div className="min-w-0 flex-1">
                          <div className="flex items-center gap-2 mb-1">
                            <h4 className="text-sm font-medium truncate">{article.title}</h4>
                            {articleStatusBadge(article)}
                          </div>
                          <div className="flex items-center gap-3 text-xs text-zinc-500">
                            {article.category && (
                              <span className="text-zinc-400 flex items-center gap-1">
                                <Hash className="h-3 w-3" />
                                {article.category.name}
                              </span>
                            )}
                            <span className="flex items-center gap-1">
                              <Eye className="h-3 w-3" />
                              {article.views}
                            </span>
                            <span>{timeAgo(article.createdAt)}</span>
                          </div>
                        </div>
                        <ArrowRight className="h-4 w-4 text-zinc-600 group-hover:text-zinc-400 transition-colors shrink-0" />
                      </div>
                    ))}
                  </div>
                )}
              </CardContent>
            </Card>
          </motion.div>

          {/* Right: Quick Draft */}
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 0.5 }}
          >
            <Card className="bg-zinc-900 border-zinc-800">
              <CardHeader className="pb-3">
                <CardTitle className="text-white text-base flex items-center gap-2">
                  <PenLine className="h-4 w-4 text-emerald-400" />
                  快速草稿
                </CardTitle>
                <CardDescription className="text-zinc-500 text-xs mt-1">快速记录灵感，保存为草稿</CardDescription>
              </CardHeader>
              <CardContent className="pt-0 space-y-3">
                <Input
                  placeholder="标题（可选）"
                  value={draftTitle}
                  onChange={(e) => setDraftTitle(e.target.value)}
                  className="bg-zinc-800/50 border-zinc-700 text-white placeholder:text-zinc-500 text-sm h-9"
                />
                <Textarea
                  placeholder="写下你的想法..."
                  value={draftContent}
                  onChange={(e) => setDraftContent(e.target.value)}
                  className="bg-zinc-800/50 border-zinc-700 text-white placeholder:text-zinc-500 text-sm min-h-[120px] resize-none"
                />
                <div className="flex items-center justify-between">
                  <span className="text-[10px] text-zinc-500">
                    {draftContent.length} 字
                  </span>
                  <Button
                    size="sm"
                    onClick={handleQuickDraft}
                    disabled={savingDraft || !draftContent.trim()}
                    className="bg-emerald-600 hover:bg-emerald-700 text-white gap-1.5 h-8 text-xs"
                  >
                    {savingDraft ? (
                      <Loader2 className="h-3.5 w-3.5 animate-spin" />
                    ) : (
                      <Save className="h-3.5 w-3.5" />
                    )}
                    保存草稿
                  </Button>
                </div>
              </CardContent>
            </Card>
          </motion.div>
        </div>

        {/* ===== Recent Comments + System Status ===== */}
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-4 md:gap-6">
          {/* Recent Comments */}
          <motion.div
            className="lg:col-span-2"
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 0.6 }}
          >
            <Card className="bg-zinc-900 border-zinc-800">
              <CardHeader className="pb-3">
                <div className="flex items-center justify-between">
                  <div>
                    <CardTitle className="text-white text-base flex items-center gap-2">
                      <MessageSquare className="h-4 w-4 text-amber-400" />
                      最近评论
                    </CardTitle>
                    <CardDescription className="text-zinc-500 text-xs mt-1">
                      {stats.pendingComments > 0 ? (
                        <span className="text-amber-400">{stats.pendingComments} 条待审核</span>
                      ) : (
                        '没有待审核的评论'
                      )}
                    </CardDescription>
                  </div>
                  <Button
                    variant="ghost"
                    size="sm"
                    onClick={() => router.push('/admin/comments')}
                    className="text-zinc-400 hover:text-emerald-400 text-xs gap-1"
                  >
                    查看全部 <ArrowRight className="h-3 w-3" />
                  </Button>
                </div>
              </CardHeader>
              <CardContent className="pt-0">
                {recentComments.length === 0 ? (
                  <div className="text-center py-8 text-zinc-500">
                    <MessageSquare className="h-8 w-8 mx-auto mb-2 opacity-30" />
                    <p className="text-sm">暂无评论</p>
                  </div>
                ) : (
                  <div className="space-y-2">
                    {recentComments.map((comment) => (
                      <div
                        key={comment.id}
                        className="flex items-start gap-3 p-3 rounded-lg bg-zinc-800/40 hover:bg-zinc-800/70 transition-colors"
                      >
                        <div className="w-8 h-8 rounded-full bg-gradient-to-br from-amber-500/20 to-orange-500/20 flex items-center justify-center text-xs font-bold text-amber-400 shrink-0 mt-0.5">
                          {comment.authorName?.[0] || '?'}
                        </div>
                        <div className="min-w-0 flex-1">
                          <div className="flex items-center gap-2 mb-1">
                            <span className="text-sm font-medium truncate">{comment.authorName}</span>
                            <div className="flex items-center gap-1">
                              {commentStatusIcon(comment.status)}
                              <span className="text-[10px] text-zinc-500">{commentStatusText(comment.status)}</span>
                            </div>
                          </div>
                          <p className="text-xs text-zinc-400 line-clamp-2">{comment.content}</p>
                          <div className="flex items-center gap-2 mt-1 text-[11px] text-zinc-500">
                            {comment.article && (
                              <span className="truncate flex items-center gap-1">
                                <FileText className="h-3 w-3" />
                                {comment.article.title}
                              </span>
                            )}
                            <span className="shrink-0">{timeAgo(comment.createdAt)}</span>
                          </div>
                        </div>
                      </div>
                    ))}
                  </div>
                )}
              </CardContent>
            </Card>
          </motion.div>

          {/* System Status */}
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 0.7 }}
          >
            <Card className="bg-zinc-900 border-zinc-800">
              <CardHeader className="pb-3">
                <div className="flex items-center justify-between">
                  <CardTitle className="text-white text-base flex items-center gap-2">
                    <Activity className="h-4 w-4 text-emerald-400" />
                    系统状态
                  </CardTitle>
                  {/* System Health Indicator */}
                  {(() => {
                    const memPercent = (systemInfo.memoryUsage.heapUsed / systemInfo.memoryUsage.heapTotal) * 100;
                    const healthStatus = memPercent > 85 ? 'red' : memPercent > 60 ? 'yellow' : 'green';
                    const healthLabel = memPercent > 85 ? '负载过高' : memPercent > 60 ? '负载中等' : '运行良好';
                    const healthColor = healthStatus === 'green' ? 'bg-emerald-500' : healthStatus === 'yellow' ? 'bg-amber-500' : 'bg-red-500';
                    const healthTextColor = healthStatus === 'green' ? 'text-emerald-400' : healthStatus === 'yellow' ? 'text-amber-400' : 'text-red-400';
                    return (
                      <div className="flex items-center gap-1.5">
                        <span className={`w-2 h-2 rounded-full ${healthColor} ${healthStatus !== 'green' ? 'animate-pulse' : ''}`} />
                        <span className={`text-[11px] ${healthTextColor}`}>{healthLabel}</span>
                      </div>
                    );
                  })()}
                </div>
              </CardHeader>
              <CardContent className="pt-0">
                <div className="space-y-2.5">
                  <div className="flex items-center justify-between p-2.5 rounded-lg bg-zinc-800/40">
                    <div className="flex items-center gap-2.5">
                      <Server className="h-4 w-4 text-zinc-500" />
                      <span className="text-xs text-zinc-400">运行时间</span>
                    </div>
                    <span className="text-xs font-mono text-emerald-400">{formatUptime(systemInfo.uptime)}</span>
                  </div>
                  <div className="flex items-center justify-between p-2.5 rounded-lg bg-zinc-800/40">
                    <div className="flex items-center gap-2.5">
                      <Database className="h-4 w-4 text-zinc-500" />
                      <span className="text-xs text-zinc-400">数据库大小</span>
                    </div>
                    <span className="text-xs font-mono text-zinc-300">{formatBytes(systemInfo.dbSize)}</span>
                  </div>
                  <div className="flex items-center justify-between p-2.5 rounded-lg bg-zinc-800/40">
                    <div className="flex items-center gap-2.5">
                      <Cpu className="h-4 w-4 text-zinc-500" />
                      <span className="text-xs text-zinc-400">Node 版本</span>
                    </div>
                    <span className="text-xs font-mono text-zinc-300">{systemInfo.nodeVersion}</span>
                  </div>
                  <div className="flex items-center justify-between p-2.5 rounded-lg bg-zinc-800/40">
                    <div className="flex items-center gap-2.5">
                      <HardDrive className="h-4 w-4 text-zinc-500" />
                      <span className="text-xs text-zinc-400">最新备份</span>
                    </div>
                    <span className="text-xs text-zinc-400">暂无备份</span>
                  </div>
                  <div className="flex items-center justify-between p-2.5 rounded-lg bg-zinc-800/40">
                    <div className="flex items-center gap-2.5">
                      <Globe className="h-4 w-4 text-zinc-500" />
                      <span className="text-xs text-zinc-400">运行环境</span>
                    </div>
                    <Badge variant="outline" className="text-[10px] border-zinc-700 text-zinc-400">
                      {systemInfo.env === 'production' ? '生产环境' : '开发环境'}
                    </Badge>
                  </div>

                  {/* Memory bar */}
                  <div className="mt-2 pt-2 border-t border-zinc-800">
                    <div className="flex items-center justify-between mb-1.5">
                      <span className="text-[11px] text-zinc-500 flex items-center gap-1">
                        <MemoryStick className="h-3 w-3" />
                        内存使用
                      </span>
                      <span className="text-[11px] text-zinc-400">
                        {((systemInfo.memoryUsage.heapUsed / systemInfo.memoryUsage.heapTotal) * 100).toFixed(1)}%
                      </span>
                    </div>
                    <div className="h-1.5 bg-zinc-800 rounded-full overflow-hidden">
                      <div
                        className="h-full rounded-full bg-gradient-to-r from-emerald-500 to-teal-500 transition-all"
                        style={{
                          width: `${Math.min(
                            (systemInfo.memoryUsage.heapUsed / systemInfo.memoryUsage.heapTotal) * 100,
                            100
                          )}%`,
                        }}
                      />
                    </div>
                    <div className="flex items-center justify-between mt-1">
                      <span className="text-[10px] text-zinc-600">{formatBytes(systemInfo.memoryUsage.heapUsed)}</span>
                      <span className="text-[10px] text-zinc-600">/ {formatBytes(systemInfo.memoryUsage.heapTotal)}</span>
                    </div>
                  </div>
                </div>
              </CardContent>
            </Card>
          </motion.div>
        </div>

        {/* ===== Recent Visitors ===== */}
        {recentVisitors.length > 0 && (
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 0.8 }}
          >
            <Card className="bg-zinc-900 border-zinc-800">
              <CardHeader className="pb-3">
                <div className="flex items-center justify-between">
                  <div>
                    <CardTitle className="text-white text-base flex items-center gap-2">
                      <Users className="h-4 w-4 text-purple-400" />
                      最近访客
                    </CardTitle>
                    <CardDescription className="text-zinc-500 text-xs mt-1">最近访问站点的用户</CardDescription>
                  </div>
                  <Button
                    variant="ghost"
                    size="sm"
                    onClick={() => router.push('/admin/analytics')}
                    className="text-zinc-400 hover:text-emerald-400 text-xs gap-1"
                  >
                    查看详情 <ArrowRight className="h-3 w-3" />
                  </Button>
                </div>
              </CardHeader>
              <CardContent className="pt-0">
                <div className="space-y-2">
                  {recentVisitors.map((visitor) => (
                    <div
                      key={visitor.id}
                      className="flex items-center justify-between p-3 rounded-lg bg-zinc-800/40 hover:bg-zinc-800/70 transition-colors"
                    >
                      <div className="flex items-center gap-3">
                        <div className="w-8 h-8 rounded-full bg-gradient-to-br from-purple-500/20 to-pink-500/20 flex items-center justify-center shrink-0">
                          <Monitor className="h-4 w-4 text-purple-400" />
                        </div>
                        <div>
                          <div className="flex items-center gap-2">
                            <span className="text-sm font-mono text-zinc-300">{visitor.ip}</span>
                            {visitor.country && (
                              <Badge variant="outline" className="text-[9px] border-zinc-700 text-zinc-500 h-4 px-1">
                                {visitor.country}
                              </Badge>
                            )}
                          </div>
                          <span className="text-xs text-zinc-500">{visitor.path}</span>
                        </div>
                      </div>
                      <span className="text-[11px] text-zinc-500 shrink-0">{timeAgo(visitor.visitedAt)}</span>
                    </div>
                  ))}
                </div>
              </CardContent>
            </Card>
          </motion.div>
        )}
      </div>
    </AdminLayoutInner>
  );
}
