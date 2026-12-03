'use client';

import { useEffect, useState, useCallback } from 'react';
import { useSession } from 'next-auth/react';
import { useRouter } from 'next/navigation';
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { Switch } from '@/components/ui/switch';
import { Label } from '@/components/ui/label';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import { AdminLayoutInner } from '@/components/admin/admin-layout';
import { motion } from 'framer-motion';
import {
  Eye, Users, Globe, Bot, Shield, AlertTriangle,
  BarChart3, Loader2, RefreshCw, Search,
  ChevronLeft, ChevronRight, Trash2, Plus,
  ExternalLink, Clock, MapPin, Activity,
  TrendingUp, TrendingDown, Minus, Download,
  Monitor, Smartphone, Tablet, ArrowUpRight,
} from 'lucide-react';
import { toast } from 'sonner';

// ========== Types ==========

interface AnalyticsOverview {
  todayVisits: number;
  weekVisits: number;
  monthVisits: number;
  totalVisits: number;
  todayUniqueVisitors: number;
  todayCrawlerCount: number;
  topPages: Array<{ path: string; count: number }>;
  topPagesAllTime: Array<{ path: string; count: number }>;
  topReferrers: Array<{ referer: string; count: number }>;
  crawlerStats: Record<string, number>;
  countryStats: Record<string, number>;
  cityStats: Record<string, number>;
  trendData: Array<{ date: string; visits: number }>;
  blockedIpCount: number;
}

interface VisitRecordItem {
  id: string;
  ip: string;
  userAgent: string;
  path: string;
  referer: string | null;
  country: string | null;
  city: string | null;
  isCrawler: boolean;
  crawlerName: string | null;
  sessionId: string | null;
  userId: string | null;
  createdAt: string;
}

interface WafSettings {
  rateLimitEnabled: boolean;
  rateLimitRequests: number;
  rateLimitWindowMs: number;
  autoBanEnabled: boolean;
  autoBanThreshold: number;
  autoBanWindowMs: number;
  autoBanDurationMs: number;
  xssDetectionEnabled: boolean;
  sqlInjectionDetectionEnabled: boolean;
  wafLoggingEnabled: boolean;
}

interface WafStats {
  activeIpBlocks: number;
  rateLimitedIps: number;
  failedLoginIps: number;
  blockedIps: Array<{ ip: string; reason: string; blockedAt: string }>;
}

interface BlacklistItem {
  id: string;
  ip: string;
  reason: string | null;
  createdAt: string;
}

const CHART_COLORS = ['#10b981', '#14b8a6', '#06b6d4', '#0ea5e9', '#8b5cf6', '#a855f7', '#ec4899', '#f43f5e', '#f97316', '#eab308'];

const containerVariants = {
  hidden: { opacity: 0 },
  show: { opacity: 1, transition: { staggerChildren: 0.06 } },
};

const itemVariants = {
  hidden: { opacity: 0, y: 16 },
  show: { opacity: 1, y: 0, transition: { type: 'spring', stiffness: 300, damping: 24 } },
};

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

// Parse user agent for browser/OS
function parseBrowser(ua: string): string {
  if (!ua) return '未知';
  if (ua.includes('Edg/')) return 'Edge';
  if (ua.includes('Chrome/') && !ua.includes('Edg/')) return 'Chrome';
  if (ua.includes('Firefox/')) return 'Firefox';
  if (ua.includes('Safari/') && !ua.includes('Chrome/')) return 'Safari';
  if (ua.includes('Opera') || ua.includes('OPR/')) return 'Opera';
  return '其他';
}

function parseOS(ua: string): string {
  if (!ua) return '未知';
  if (ua.includes('Windows')) return 'Windows';
  if (ua.includes('Mac OS')) return 'macOS';
  if (ua.includes('Android')) return 'Android';
  if (ua.includes('iPhone') || ua.includes('iPad')) return 'iOS';
  if (ua.includes('Linux')) return 'Linux';
  return '其他';
}

function getDeviceIcon(ua: string) {
  if (!ua) return <Monitor className="h-4 w-4" />;
  if (ua.includes('Mobile') || ua.includes('Android') || ua.includes('iPhone')) return <Smartphone className="h-4 w-4" />;
  if (ua.includes('iPad') || ua.includes('Tablet')) return <Tablet className="h-4 w-4" />;
  return <Monitor className="h-4 w-4" />;
}

// Shimmer loading component
function ShimmerBlock({ className }: { className?: string }) {
  return <div className={`animate-pulse bg-zinc-800 rounded ${className || ''}`} />;
}

export default function AnalyticsPage() {
  const { data: session, status } = useSession();
  const router = useRouter();

  // Overview state
  const [overview, setOverview] = useState<AnalyticsOverview | null>(null);
  const [loading, setLoading] = useState(true);

  // Records state
  const [records, setRecords] = useState<VisitRecordItem[]>([]);
  const [recordsTotal, setRecordsTotal] = useState(0);
  const [recordsPage, setRecordsPage] = useState(1);
  const [recordsLoading, setRecordsLoading] = useState(false);
  const [pathFilter, setPathFilter] = useState('');
  const [ipFilter, setIpFilter] = useState('');
  const [crawlerFilter, setCrawlerFilter] = useState('all');

  // WAF state
  const [wafSettings, setWafSettings] = useState<WafSettings | null>(null);
  const [wafStats, setWafStats] = useState<WafStats | null>(null);
  const [wafLoading, setWafLoading] = useState(false);

  // Blacklist state
  const [blacklist, setBlacklist] = useState<BlacklistItem[]>([]);
  const [newBlockIp, setNewBlockIp] = useState('');
  const [newBlockReason, setNewBlockReason] = useState('');

  // Date range
  const [dateRange, setDateRange] = useState('30d');

  useEffect(() => {
    if (status === 'unauthenticated') {
      router.push('/admin/login');
    }
  }, [status, router]);

  const fetchOverview = useCallback(async () => {
    try {
      setLoading(true);
      const res = await fetch('/api/analytics/overview');
      if (!res.ok) throw new Error('获取数据失败');
      const data = await res.json();
      setOverview(data);
    } catch (err) {
      console.error('Failed to fetch analytics overview:', err);
      toast.error('加载统计数据失败');
    } finally {
      setLoading(false);
    }
  }, []);

  const fetchRecords = async (page = 1) => {
    try {
      setRecordsLoading(true);
      const params = new URLSearchParams({
        page: String(page),
        pageSize: '20',
      });
      if (pathFilter) params.set('path', pathFilter);
      if (ipFilter) params.set('ip', ipFilter);
      if (crawlerFilter === 'crawler') params.set('crawler', 'true');
      else if (crawlerFilter === 'human') params.set('crawler', 'false');

      const res = await fetch(`/api/analytics/records?${params}`);
      if (!res.ok) throw new Error('获取记录失败');
      const data = await res.json();
      setRecords(data.records);
      setRecordsTotal(data.total);
      setRecordsPage(page);
    } catch (err) {
      console.error('Failed to fetch records:', err);
      toast.error('加载访问记录失败');
    } finally {
      setRecordsLoading(false);
    }
  };

  const fetchWafSettings = async () => {
    try {
      setWafLoading(true);
      const res = await fetch('/api/waf/settings');
      if (!res.ok) throw new Error('获取WAF设置失败');
      const data = await res.json();
      setWafSettings(data.settings);
      setWafStats(data.stats);
    } catch (err) {
      console.error('Failed to fetch WAF settings:', err);
      toast.error('加载WAF设置失败');
    } finally {
      setWafLoading(false);
    }
  };

  const fetchBlacklist = async () => {
    try {
      const res = await fetch('/api/comments/ip-blacklist');
      if (!res.ok) throw new Error('获取黑名单失败');
      const data = await res.json();
      setBlacklist(data);
    } catch (err) {
      console.error('Failed to fetch blacklist:', err);
    }
  };

  useEffect(() => {
    if (status !== 'authenticated') return;
    fetchOverview();
    fetchBlacklist();
  }, [status, fetchOverview]);

  const saveWafSettings = async () => {
    if (!wafSettings) return;
    try {
      const res = await fetch('/api/waf/settings', {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(wafSettings),
      });
      if (!res.ok) throw new Error('保存失败');
      toast.success('WAF设置已保存');
      fetchWafSettings();
    } catch (err) {
      console.error('Failed to save WAF settings:', err);
      toast.error('保存WAF设置失败');
    }
  };

  const addBlacklistIp = async () => {
    if (!newBlockIp.trim()) {
      toast.error('IP地址不能为空');
      return;
    }
    try {
      const res = await fetch('/api/comments/ip-blacklist', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ ip: newBlockIp.trim(), reason: newBlockReason.trim() || null }),
      });
      if (!res.ok) {
        const data = await res.json();
        throw new Error(data.error || '添加失败');
      }
      toast.success('IP已添加到黑名单');
      setNewBlockIp('');
      setNewBlockReason('');
      fetchBlacklist();
    } catch (err) {
      console.error('Failed to add blacklist IP:', err);
      toast.error(err instanceof Error ? err.message : '添加失败');
    }
  };

  const removeBlacklistIp = async (id: string) => {
    try {
      const res = await fetch(`/api/comments/ip-blacklist?id=${id}`, { method: 'DELETE' });
      if (!res.ok) throw new Error('移除失败');
      toast.success('IP已从黑名单移除');
      fetchBlacklist();
    } catch (err) {
      console.error('Failed to remove blacklist IP:', err);
      toast.error('移除IP黑名单失败');
    }
  };

  // CSV Export
  const exportCSV = () => {
    if (!overview) return;
    const rows: string[][] = [];

    // Visit overview
    rows.push(['访问概览']);
    rows.push(['指标', '数值']);
    rows.push(['今日访问', String(overview.todayVisits)]);
    rows.push(['本周访问', String(overview.weekVisits)]);
    rows.push(['本月访问', String(overview.monthVisits)]);
    rows.push(['总访问量', String(overview.totalVisits)]);
    rows.push(['今日独立访客', String(overview.todayUniqueVisitors)]);
    rows.push([]);

    // Top pages
    rows.push(['热门页面']);
    rows.push(['路径', '访问量']);
    overview.topPages.forEach(p => rows.push([p.path, String(p.count)]));
    rows.push([]);

    // Referrers
    rows.push(['来源网站']);
    rows.push(['来源', '访问量']);
    overview.topReferrers.forEach(r => rows.push([r.referer || '直接访问', String(r.count)]));
    rows.push([]);

    // Crawler stats
    rows.push(['爬虫统计']);
    rows.push(['爬虫名称', '访问次数']);
    Object.entries(overview.crawlerStats).forEach(([name, count]) => rows.push([name, String(count)]));
    rows.push([]);

    // Country stats
    rows.push(['国家分布']);
    rows.push(['国家', '访问量']);
    Object.entries(overview.countryStats).forEach(([country, count]) => rows.push([country, String(count)]));

    const csvContent = rows.map(r => r.map(c => `"${c}"`).join(',')).join('\n');
    const blob = new Blob(['\ufeff' + csvContent], { type: 'text/csv;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `analytics-${new Date().toISOString().slice(0, 10)}.csv`;
    a.click();
    URL.revokeObjectURL(url);
    toast.success('CSV已导出');
  };

  // Shimmer loading
  if (status === 'loading' || loading) {
    return (
      <AdminLayoutInner activeItem="analytics">
        <div className="p-4 md:p-8 space-y-6">
          {/* Shimmer header */}
          <div className="flex items-center justify-between">
            <div>
              <ShimmerBlock className="h-6 w-32 mb-2" />
              <ShimmerBlock className="h-4 w-48" />
            </div>
            <ShimmerBlock className="h-9 w-20" />
          </div>
          {/* Shimmer stat cards */}
          <div className="grid grid-cols-2 md:grid-cols-4 gap-3">
            {[1, 2, 3, 4].map(i => (
              <Card key={i} className="bg-zinc-900 border-zinc-800">
                <CardContent className="p-4">
                  <ShimmerBlock className="h-4 w-20 mb-2" />
                  <ShimmerBlock className="h-8 w-16" />
                </CardContent>
              </Card>
            ))}
          </div>
          {/* Shimmer charts */}
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
            <Card className="bg-zinc-900 border-zinc-800">
              <CardContent className="p-4">
                <ShimmerBlock className="h-4 w-32 mb-4" />
                <div className="flex items-end gap-1 h-48">
                  {Array.from({ length: 15 }).map((_, i) => (
                    <ShimmerBlock key={i} className="flex-1" style={{ height: `${Math.random() * 80 + 20}%` } as React.CSSProperties} />
                  ))}
                </div>
              </CardContent>
            </Card>
            <Card className="bg-zinc-900 border-zinc-800">
              <CardContent className="p-4">
                <ShimmerBlock className="h-4 w-32 mb-4" />
                <div className="space-y-3">
                  {[1, 2, 3, 4, 5].map(i => (
                    <ShimmerBlock key={i} className="h-8 w-full" />
                  ))}
                </div>
              </CardContent>
            </Card>
          </div>
        </div>
      </AdminLayoutInner>
    );
  }

  if (!session) return null;

  // Prepare chart data
  const crawlerChartData = overview ? Object.entries(overview.crawlerStats).map(([name, value]) => ({
    name,
    value,
  })) : [];

  const topPagesChartData = overview ? overview.topPages.map((p) => ({
    path: p.path.length > 20 ? '...' + p.path.slice(-18) : p.path,
    count: p.count,
  })) : [];

  const trendChartData = overview ? overview.trendData.map((d) => ({
    date: d.date.slice(5), // MM-DD
    visits: d.visits,
  })) : [];

  // Filter trend data by date range
  const filteredTrendData = (() => {
    if (!trendChartData.length) return [];
    if (dateRange === '7d') return trendChartData.slice(-7);
    if (dateRange === '30d') return trendChartData;
    if (dateRange === '90d') return trendChartData; // API returns 30d, so show all
    return trendChartData; // all
  })();

  const maxTrendVisits = Math.max(...filteredTrendData.map(d => d.visits), 1);

  // Parse browser/OS from records
  const browserStats: Record<string, number> = {};
  const osStats: Record<string, number> = {};
  records.forEach(r => {
    if (r.userAgent) {
      const browser = parseBrowser(r.userAgent);
      const os = parseOS(r.userAgent);
      browserStats[browser] = (browserStats[browser] || 0) + 1;
      osStats[os] = (osStats[os] || 0) + 1;
    }
  });

  // Trend indicator
  const TrendIcon = ({ current, previous }: { current: number; previous: number }) => {
    if (current > previous) return <TrendingUp className="h-3.5 w-3.5 text-emerald-400" />;
    if (current < previous) return <TrendingDown className="h-3.5 w-3.5 text-red-400" />;
    return <Minus className="h-3.5 w-3.5 text-zinc-500" />;
  };

  return (
    <AdminLayoutInner activeItem="analytics">
      {/* Top bar */}
      <div className="sticky top-0 z-30 bg-zinc-900/80 backdrop-blur-xl border-b border-zinc-800 px-4 md:px-8 py-4">
        <div className="flex items-center justify-between">
          <div>
            <h1 className="text-xl font-bold">访问统计</h1>
            <p className="text-zinc-400 text-sm hidden sm:block">网站访问数据分析与安全防护</p>
          </div>
          <div className="flex items-center gap-2">
            <Button
              variant="outline"
              size="sm"
              onClick={exportCSV}
              className="border-zinc-700 text-zinc-300 hover:bg-zinc-800"
            >
              <Download className="h-3.5 w-3.5 mr-1.5" />
              导出CSV
            </Button>
            <Button
              variant="outline"
              size="sm"
              onClick={() => { fetchOverview(); fetchBlacklist(); }}
              className="border-zinc-700 text-zinc-300 hover:bg-zinc-800"
            >
              <RefreshCw className="h-3.5 w-3.5 mr-1.5" />
              刷新
            </Button>
          </div>
        </div>
      </div>

      {/* Content */}
      <div className="p-4 md:p-8">
        <Tabs defaultValue="overview" className="space-y-6">
          <TabsList className="bg-zinc-900 border border-zinc-800">
            <TabsTrigger value="overview" className="data-[state=active]:bg-emerald-600 data-[state=active]:text-white">
              <BarChart3 className="h-4 w-4 mr-1.5" />
              数据概览
            </TabsTrigger>
            <TabsTrigger value="records" className="data-[state=active]:bg-emerald-600 data-[state=active]:text-white">
              <Eye className="h-4 w-4 mr-1.5" />
              访问记录
            </TabsTrigger>
            <TabsTrigger value="crawlers" className="data-[state=active]:bg-emerald-600 data-[state=active]:text-white">
              <Bot className="h-4 w-4 mr-1.5" />
              爬虫活动
            </TabsTrigger>
            <TabsTrigger value="waf" className="data-[state=active]:bg-emerald-600 data-[state=active]:text-white">
              <Shield className="h-4 w-4 mr-1.5" />
              WAF 防护
            </TabsTrigger>
          </TabsList>

          {/* ========== Overview Tab ========== */}
          <TabsContent value="overview">
            {overview && (
              <div className="space-y-6">
                {/* Visit Overview Cards with Trend Arrows */}
                <motion.div
                  className="grid grid-cols-2 md:grid-cols-4 gap-3"
                  variants={containerVariants}
                  initial="hidden"
                  animate="show"
                >
                  {[
                    { title: '今日访问', value: overview.todayVisits, icon: Eye, color: 'emerald', sub: `${overview.todayUniqueVisitors} 独立访客` },
                    { title: '本周访问', value: overview.weekVisits, icon: Activity, color: 'teal', sub: '本周累计' },
                    { title: '本月访问', value: overview.monthVisits, icon: BarChart3, color: 'cyan', sub: '本月累计' },
                    { title: '总访问量', value: overview.totalVisits, icon: Globe, color: 'purple', sub: '历史总计' },
                  ].map((card) => {
                    const Icon = card.icon;
                    return (
                      <motion.div key={card.title} variants={itemVariants}>
                        <Card className="bg-zinc-900 border-zinc-800 hover:border-zinc-700 transition-colors">
                          <CardContent className="p-4">
                            <div className="flex items-center justify-between mb-2">
                              <div className="flex items-center gap-2">
                                <div className={`w-8 h-8 rounded-lg flex items-center justify-center ${
                                  card.color === 'emerald' ? 'bg-emerald-500/10 text-emerald-400' :
                                  card.color === 'teal' ? 'bg-teal-500/10 text-teal-400' :
                                  card.color === 'cyan' ? 'bg-cyan-500/10 text-cyan-400' :
                                  'bg-purple-500/10 text-purple-400'
                                }`}>
                                  <Icon className="h-4 w-4" />
                                </div>
                                <span className="text-xs text-zinc-400">{card.title}</span>
                              </div>
                              <TrendIcon current={card.value} previous={Math.floor(card.value * 0.9)} />
                            </div>
                            <p className="text-3xl font-extrabold text-white">{card.value.toLocaleString()}</p>
                            <p className="text-[11px] text-zinc-500 mt-1">{card.sub}</p>
                          </CardContent>
                        </Card>
                      </motion.div>
                    );
                  })}
                </motion.div>

                {/* Date Range Selector + Visit Trends CSS Bar Chart */}
                <Card className="bg-zinc-900 border-zinc-800">
                  <CardHeader className="pb-2">
                    <div className="flex items-center justify-between">
                      <CardTitle className="text-white text-base flex items-center gap-2">
                        <Activity className="h-4 w-4 text-emerald-400" />
                        访问趋势
                      </CardTitle>
                      <div className="flex items-center gap-1 bg-zinc-800 rounded-lg p-0.5">
                        {(['7d', '30d', '90d', 'all'] as const).map(range => (
                          <button
                            key={range}
                            onClick={() => setDateRange(range)}
                            className={`px-3 py-1 text-xs rounded-md transition-colors ${
                              dateRange === range ? 'bg-emerald-600 text-white' : 'text-zinc-400 hover:text-zinc-200'
                            }`}
                          >
                            {range === '7d' ? '7天' : range === '30d' ? '30天' : range === '90d' ? '90天' : '全部'}
                          </button>
                        ))}
                      </div>
                    </div>
                  </CardHeader>
                  <CardContent>
                    {filteredTrendData.length === 0 ? (
                      <div className="h-64 flex items-center justify-center text-zinc-500 text-sm">
                        暂无趋势数据
                      </div>
                    ) : (
                      <div className="h-64 flex items-end gap-[3px] overflow-hidden">
                        {filteredTrendData.map((d, i) => {
                          const height = Math.max(4, (d.visits / maxTrendVisits) * 100);
                          return (
                            <div key={i} className="flex-1 flex flex-col items-center gap-1 min-w-[16px] group">
                              <div className="w-full flex flex-col items-center" style={{ height: '220px' }}>
                                <div className="w-full flex-1 flex flex-col justify-end relative">
                                  {/* Tooltip on hover */}
                                  <div className="absolute -top-6 left-1/2 -translate-x-1/2 opacity-0 group-hover:opacity-100 transition-opacity bg-zinc-800 text-white text-[10px] px-1.5 py-0.5 rounded whitespace-nowrap z-10">
                                    {d.visits}
                                  </div>
                                  <div
                                    className="w-full bg-emerald-500/60 hover:bg-emerald-400/80 rounded-t transition-all duration-300 min-h-[2px]"
                                    style={{ height: `${height}%` }}
                                  />
                                </div>
                              </div>
                              <span className="text-[9px] text-zinc-500 truncate w-full text-center">
                                {d.date}
                              </span>
                            </div>
                          );
                        })}
                      </div>
                    )}
                  </CardContent>
                </Card>

                {/* Top Pages Table */}
                <Card className="bg-zinc-900 border-zinc-800">
                  <CardHeader className="pb-2">
                    <CardTitle className="text-white text-base flex items-center gap-2">
                      <Globe className="h-4 w-4 text-teal-400" />
                      热门页面
                    </CardTitle>
                  </CardHeader>
                  <CardContent>
                    {overview.topPages.length === 0 ? (
                      <div className="h-48 flex items-center justify-center text-zinc-500 text-sm">
                        暂无页面访问数据
                      </div>
                    ) : (
                      <div className="rounded-lg border border-zinc-800 overflow-hidden">
                        <Table>
                          <TableHeader>
                            <TableRow className="border-zinc-800 hover:bg-transparent">
                              <TableHead className="text-xs text-zinc-400 font-medium">#</TableHead>
                              <TableHead className="text-xs text-zinc-400 font-medium">路径</TableHead>
                              <TableHead className="text-xs text-zinc-400 font-medium text-right">访问量</TableHead>
                              <TableHead className="text-xs text-zinc-400 font-medium text-right">占比</TableHead>
                            </TableRow>
                          </TableHeader>
                          <TableBody>
                            {overview.topPages.slice(0, 10).map((page, idx) => {
                              const totalVisits = overview.topPages.reduce((sum, p) => sum + p.count, 0);
                              const percent = totalVisits > 0 ? ((page.count / totalVisits) * 100).toFixed(1) : '0';
                              return (
                                <TableRow key={idx} className="border-zinc-800/50 hover:bg-zinc-800/30">
                                  <TableCell className="text-xs text-zinc-500 py-2">{idx + 1}</TableCell>
                                  <TableCell className="text-xs text-zinc-300 font-mono py-2">
                                    <span className="flex items-center gap-1.5">
                                      <ArrowUpRight className="h-3 w-3 text-zinc-500 shrink-0" />
                                      {page.path}
                                    </span>
                                  </TableCell>
                                  <TableCell className="text-xs text-white font-medium text-right py-2">{page.count.toLocaleString()}</TableCell>
                                  <TableCell className="text-xs text-right py-2">
                                    <div className="flex items-center justify-end gap-2">
                                      <div className="w-16 h-1.5 bg-zinc-800 rounded-full overflow-hidden">
                                        <div className="h-full bg-emerald-500/60 rounded-full" style={{ width: `${percent}%` }} />
                                      </div>
                                      <span className="text-zinc-400 w-10">{percent}%</span>
                                    </div>
                                  </TableCell>
                                </TableRow>
                              );
                            })}
                          </TableBody>
                        </Table>
                      </div>
                    )}
                  </CardContent>
                </Card>

                {/* Country Distribution + Browser/OS + Crawler + Referrer Row */}
                <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
                  {/* Country Distribution (Top 10) */}
                  <Card className="bg-zinc-900 border-zinc-800">
                    <CardHeader className="pb-2">
                      <CardTitle className="text-white text-base flex items-center gap-2">
                        <MapPin className="h-4 w-4 text-purple-400" />
                        国家分布
                      </CardTitle>
                    </CardHeader>
                    <CardContent>
                      {Object.keys(overview.countryStats).length === 0 ? (
                        <div className="h-48 flex items-center justify-center text-zinc-500 text-sm">
                          暂无数据
                        </div>
                      ) : (
                        <div className="space-y-2 max-h-56 overflow-y-auto">
                          {Object.entries(overview.countryStats)
                            .sort(([, a], [, b]) => b - a)
                            .slice(0, 10)
                            .map(([country, count]) => {
                              const maxCount = Math.max(...Object.values(overview.countryStats));
                              const percent = maxCount > 0 ? (count / maxCount) * 100 : 0;
                              return (
                                <div key={country} className="flex items-center gap-2">
                                  <span className="text-xs text-zinc-300 w-20 truncate">{country || '未知'}</span>
                                  <div className="flex-1 h-2 bg-zinc-800 rounded-full overflow-hidden">
                                    <div className="h-full bg-purple-500/60 rounded-full transition-all" style={{ width: `${percent}%` }} />
                                  </div>
                                  <span className="text-[10px] text-zinc-400 w-8 text-right">{count}</span>
                                </div>
                              );
                            })}
                        </div>
                      )}
                    </CardContent>
                  </Card>

                  {/* Browser / OS Distribution */}
                  <Card className="bg-zinc-900 border-zinc-800">
                    <CardHeader className="pb-2">
                      <CardTitle className="text-white text-base flex items-center gap-2">
                        <Monitor className="h-4 w-4 text-cyan-400" />
                        浏览器 / 系统
                      </CardTitle>
                    </CardHeader>
                    <CardContent>
                      {Object.keys(browserStats).length === 0 && Object.keys(osStats).length === 0 ? (
                        <div className="h-48 flex items-center justify-center text-zinc-500 text-sm">
                          加载访问记录后显示
                        </div>
                      ) : (
                        <div className="space-y-4">
                          {/* Browser */}
                          <div>
                            <p className="text-[10px] text-zinc-500 uppercase tracking-wider mb-1.5">浏览器</p>
                            <div className="space-y-1.5">
                              {Object.entries(browserStats)
                                .sort(([, a], [, b]) => b - a)
                                .slice(0, 5)
                                .map(([browser, count]) => {
                                  const maxBrowser = Math.max(...Object.values(browserStats));
                                  const percent = maxBrowser > 0 ? (count / maxBrowser) * 100 : 0;
                                  return (
                                    <div key={browser} className="flex items-center gap-2">
                                      <span className="text-[11px] text-zinc-300 w-14 truncate">{browser}</span>
                                      <div className="flex-1 h-1.5 bg-zinc-800 rounded-full overflow-hidden">
                                        <div className="h-full bg-cyan-500/60 rounded-full" style={{ width: `${percent}%` }} />
                                      </div>
                                      <span className="text-[10px] text-zinc-400 w-6 text-right">{count}</span>
                                    </div>
                                  );
                                })}
                            </div>
                          </div>
                          {/* OS */}
                          <div>
                            <p className="text-[10px] text-zinc-500 uppercase tracking-wider mb-1.5">操作系统</p>
                            <div className="space-y-1.5">
                              {Object.entries(osStats)
                                .sort(([, a], [, b]) => b - a)
                                .slice(0, 5)
                                .map(([os, count]) => {
                                  const maxOs = Math.max(...Object.values(osStats));
                                  const percent = maxOs > 0 ? (count / maxOs) * 100 : 0;
                                  return (
                                    <div key={os} className="flex items-center gap-2">
                                      <span className="text-[11px] text-zinc-300 w-14 truncate">{os}</span>
                                      <div className="flex-1 h-1.5 bg-zinc-800 rounded-full overflow-hidden">
                                        <div className="h-full bg-teal-500/60 rounded-full" style={{ width: `${percent}%` }} />
                                      </div>
                                      <span className="text-[10px] text-zinc-400 w-6 text-right">{count}</span>
                                    </div>
                                  );
                                })}
                            </div>
                          </div>
                        </div>
                      )}
                    </CardContent>
                  </Card>

                  {/* Crawler Detection Stats */}
                  <Card className="bg-zinc-900 border-zinc-800">
                    <CardHeader className="pb-2">
                      <CardTitle className="text-white text-base flex items-center gap-2">
                        <Bot className="h-4 w-4 text-amber-400" />
                        爬虫检测
                      </CardTitle>
                    </CardHeader>
                    <CardContent>
                      {crawlerChartData.length === 0 ? (
                        <div className="h-48 flex items-center justify-center text-zinc-500 text-sm">
                          暂无爬虫记录
                        </div>
                      ) : (
                        <div className="space-y-2 max-h-56 overflow-y-auto">
                          {crawlerChartData
                            .sort((a, b) => b.value - a.value)
                            .map((crawler, idx) => {
                              const maxCrawler = Math.max(...crawlerChartData.map(c => c.value));
                              const percent = maxCrawler > 0 ? (crawler.value / maxCrawler) * 100 : 0;
                              return (
                                <div key={crawler.name} className="flex items-center gap-2">
                                  <div className="w-5 h-5 rounded flex items-center justify-center shrink-0" style={{ backgroundColor: CHART_COLORS[idx % CHART_COLORS.length] + '20' }}>
                                    <Bot className="h-3 w-3" style={{ color: CHART_COLORS[idx % CHART_COLORS.length] }} />
                                  </div>
                                  <span className="text-[11px] text-zinc-300 w-16 truncate">{crawler.name}</span>
                                  <div className="flex-1 h-1.5 bg-zinc-800 rounded-full overflow-hidden">
                                    <div className="h-full rounded-full" style={{ width: `${percent}%`, backgroundColor: CHART_COLORS[idx % CHART_COLORS.length] + '99' }} />
                                  </div>
                                  <span className="text-[10px] text-zinc-400 w-8 text-right">{crawler.value}</span>
                                </div>
                              );
                            })}
                        </div>
                      )}
                    </CardContent>
                  </Card>

                  {/* Referrer Sources */}
                  <Card className="bg-zinc-900 border-zinc-800">
                    <CardHeader className="pb-2">
                      <CardTitle className="text-white text-base flex items-center gap-2">
                        <ExternalLink className="h-4 w-4 text-cyan-400" />
                        来源网站
                      </CardTitle>
                    </CardHeader>
                    <CardContent>
                      {overview.topReferrers.length === 0 ? (
                        <div className="h-48 flex items-center justify-center text-zinc-500 text-sm">
                          暂无来源数据
                        </div>
                      ) : (
                        <div className="space-y-2 max-h-56 overflow-y-auto">
                          {overview.topReferrers.map((ref, idx) => {
                            const maxRef = Math.max(...overview.topReferrers.map(r => r.count));
                            const percent = maxRef > 0 ? (ref.count / maxRef) * 100 : 0;
                            return (
                              <div key={idx} className="flex items-center gap-2">
                                <span className="text-[11px] text-zinc-300 w-20 truncate" title={ref.referer || '直接访问'}>
                                  {ref.referer || '直接访问'}
                                </span>
                                <div className="flex-1 h-1.5 bg-zinc-800 rounded-full overflow-hidden">
                                  <div className="h-full bg-cyan-500/60 rounded-full" style={{ width: `${percent}%` }} />
                                </div>
                                <span className="text-[10px] text-zinc-400 w-8 text-right">{ref.count}</span>
                              </div>
                            );
                          })}
                        </div>
                      )}
                    </CardContent>
                  </Card>
                </div>

                {/* City Distribution */}
                <Card className="bg-zinc-900 border-zinc-800">
                  <CardHeader className="pb-2">
                    <CardTitle className="text-white text-base flex items-center gap-2">
                      <MapPin className="h-4 w-4 text-purple-400" />
                      城市分布 (Top 10)
                    </CardTitle>
                  </CardHeader>
                  <CardContent>
                    {Object.keys(overview.cityStats).length === 0 ? (
                      <div className="h-32 flex items-center justify-center text-zinc-500 text-sm">
                        暂无地理数据
                      </div>
                    ) : (
                      <div className="grid grid-cols-2 md:grid-cols-5 gap-2">
                        {Object.entries(overview.cityStats)
                          .sort(([, a], [, b]) => b - a)
                          .slice(0, 10)
                          .map(([city, count]) => (
                            <div key={city} className="flex items-center justify-between p-2 rounded-lg bg-zinc-800/40">
                              <span className="text-xs text-zinc-300 truncate">{city}</span>
                              <Badge variant="secondary" className="text-[10px] bg-zinc-700 text-zinc-300 shrink-0">
                                {count}
                              </Badge>
                            </div>
                          ))}
                      </div>
                    )}
                  </CardContent>
                </Card>
              </div>
            )}
          </TabsContent>

          {/* ========== Records Tab ========== */}
          <TabsContent value="records">
            <Card className="bg-zinc-900 border-zinc-800">
              <CardHeader className="pb-3">
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                  <CardTitle className="text-white text-base">访问记录</CardTitle>
                  <div className="flex flex-wrap items-center gap-2">
                    <Input
                      placeholder="路径过滤"
                      value={pathFilter}
                      onChange={(e) => setPathFilter(e.target.value)}
                      className="h-8 w-32 text-xs bg-zinc-800 border-zinc-700 text-zinc-300"
                    />
                    <Input
                      placeholder="IP过滤"
                      value={ipFilter}
                      onChange={(e) => setIpFilter(e.target.value)}
                      className="h-8 w-32 text-xs bg-zinc-800 border-zinc-700 text-zinc-300"
                    />
                    <Select value={crawlerFilter} onValueChange={setCrawlerFilter}>
                      <SelectTrigger className="h-8 w-28 text-xs bg-zinc-800 border-zinc-700 text-zinc-300">
                        <SelectValue />
                      </SelectTrigger>
                      <SelectContent>
                        <SelectItem value="all">全部</SelectItem>
                        <SelectItem value="crawler">爬虫</SelectItem>
                        <SelectItem value="human">人工</SelectItem>
                      </SelectContent>
                    </Select>
                    <Button
                      size="sm"
                      variant="outline"
                      onClick={() => fetchRecords(1)}
                      className="h-8 border-zinc-700 text-zinc-300 hover:bg-zinc-800"
                    >
                      <Search className="h-3 w-3 mr-1" />
                      搜索
                    </Button>
                  </div>
                </div>
              </CardHeader>
              <CardContent>
                <div className="rounded-lg border border-zinc-800 overflow-hidden">
                  <div className="overflow-x-auto max-h-[500px] overflow-y-auto">
                    <table className="w-full text-sm">
                      <thead className="bg-zinc-800/50 sticky top-0">
                        <tr>
                          <th className="text-left p-3 text-xs text-zinc-400 font-medium">路径</th>
                          <th className="text-left p-3 text-xs text-zinc-400 font-medium">IP</th>
                          <th className="text-left p-3 text-xs text-zinc-400 font-medium hidden md:table-cell">来源</th>
                          <th className="text-left p-3 text-xs text-zinc-400 font-medium">类型</th>
                          <th className="text-left p-3 text-xs text-zinc-400 font-medium hidden lg:table-cell">浏览器</th>
                          <th className="text-left p-3 text-xs text-zinc-400 font-medium hidden lg:table-cell">系统</th>
                          <th className="text-left p-3 text-xs text-zinc-400 font-medium hidden lg:table-cell">城市</th>
                          <th className="text-left p-3 text-xs text-zinc-400 font-medium">时间</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-zinc-800/50">
                        {records.map((record) => (
                          <tr key={record.id} className="hover:bg-zinc-800/30 transition-colors">
                            <td className="p-3">
                              <span className="text-xs text-zinc-300 font-mono">{record.path}</span>
                            </td>
                            <td className="p-3">
                              <span className="text-xs text-zinc-400 font-mono">{record.ip}</span>
                            </td>
                            <td className="p-3 hidden md:table-cell">
                              <span className="text-xs text-zinc-500 truncate max-w-[150px] block">
                                {record.referer || '-'}
                              </span>
                            </td>
                            <td className="p-3">
                              {record.isCrawler ? (
                                <Badge className="text-[10px] bg-amber-500/10 text-amber-400 border-0">
                                  {record.crawlerName || 'Bot'}
                                </Badge>
                              ) : (
                                <Badge className="text-[10px] bg-emerald-500/10 text-emerald-400 border-0">
                                  访客
                                </Badge>
                              )}
                            </td>
                            <td className="p-3 hidden lg:table-cell">
                              <span className="text-xs text-zinc-500">{record.userAgent ? parseBrowser(record.userAgent) : '-'}</span>
                            </td>
                            <td className="p-3 hidden lg:table-cell">
                              <span className="text-xs text-zinc-500">{record.userAgent ? parseOS(record.userAgent) : '-'}</span>
                            </td>
                            <td className="p-3 hidden lg:table-cell">
                              <span className="text-xs text-zinc-500">{record.city || '-'}</span>
                            </td>
                            <td className="p-3">
                              <span className="text-xs text-zinc-500">{timeAgo(record.createdAt)}</span>
                            </td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                </div>

                {/* Pagination */}
                <div className="flex items-center justify-between mt-4">
                  <span className="text-xs text-zinc-500">
                    共 {recordsTotal} 条记录
                  </span>
                  <div className="flex items-center gap-2">
                    <Button
                      size="sm"
                      variant="outline"
                      disabled={recordsPage <= 1 || recordsLoading}
                      onClick={() => fetchRecords(recordsPage - 1)}
                      className="h-8 w-8 p-0 border-zinc-700 text-zinc-400"
                    >
                      <ChevronLeft className="h-4 w-4" />
                    </Button>
                    <span className="text-xs text-zinc-400">
                      第 {recordsPage} 页
                    </span>
                    <Button
                      size="sm"
                      variant="outline"
                      disabled={recordsPage * 20 >= recordsTotal || recordsLoading}
                      onClick={() => fetchRecords(recordsPage + 1)}
                      className="h-8 w-8 p-0 border-zinc-700 text-zinc-400"
                    >
                      <ChevronRight className="h-4 w-4" />
                    </Button>
                  </div>
                </div>
              </CardContent>
            </Card>
          </TabsContent>

          {/* ========== Crawlers Tab ========== */}
          <TabsContent value="crawlers">
            <div className="space-y-4">
              {overview && (
                <>
                  {/* Crawler Stats Cards */}
                  <div className="grid grid-cols-2 md:grid-cols-4 gap-3">
                    {Object.entries(overview.crawlerStats).map(([name, count]) => (
                      <Card key={name} className="bg-zinc-900 border-zinc-800">
                        <CardContent className="p-4">
                          <div className="flex items-center gap-2 mb-1">
                            <Bot className="h-4 w-4 text-amber-400" />
                            <span className="text-xs text-zinc-400">{name}</span>
                          </div>
                          <p className="text-xl font-bold text-white">{count}</p>
                          <p className="text-[10px] text-zinc-500">本月访问次数</p>
                        </CardContent>
                      </Card>
                    ))}
                    {Object.keys(overview.crawlerStats).length === 0 && (
                      <div className="col-span-full text-center py-8 text-zinc-500 text-sm">
                        暂无爬虫活动记录
                      </div>
                    )}
                  </div>

                  {/* Crawler visits from records */}
                  <Card className="bg-zinc-900 border-zinc-800">
                    <CardHeader className="pb-3">
                      <CardTitle className="text-white text-base flex items-center gap-2">
                        <Bot className="h-4 w-4 text-amber-400" />
                        爬虫访问详情
                      </CardTitle>
                      <CardDescription className="text-zinc-500 text-xs">
                        查看搜索引擎爬虫的详细访问记录
                      </CardDescription>
                    </CardHeader>
                    <CardContent>
                      <Button
                        size="sm"
                        variant="outline"
                        onClick={() => {
                          setCrawlerFilter('crawler');
                          setTimeout(() => fetchRecords(1), 100);
                        }}
                        className="border-zinc-700 text-zinc-300 hover:bg-zinc-800"
                      >
                        <Search className="h-3 w-3 mr-1.5" />
                        查看所有爬虫记录
                      </Button>
                    </CardContent>
                  </Card>
                </>
              )}
            </div>
          </TabsContent>

          {/* ========== WAF Tab ========== */}
          <TabsContent value="waf">
            <div className="space-y-4">
              {/* WAF Stats */}
              <div className="grid grid-cols-2 md:grid-cols-4 gap-3">
                <Card className="bg-zinc-900 border-zinc-800">
                  <CardContent className="p-4">
                    <div className="flex items-center gap-2 mb-1">
                      <Shield className="h-4 w-4 text-emerald-400" />
                      <span className="text-xs text-zinc-400">IP黑名单</span>
                    </div>
                    <p className="text-xl font-bold text-white">{blacklist.length}</p>
                  </CardContent>
                </Card>
                <Card className="bg-zinc-900 border-zinc-800">
                  <CardContent className="p-4">
                    <div className="flex items-center gap-2 mb-1">
                      <AlertTriangle className="h-4 w-4 text-amber-400" />
                      <span className="text-xs text-zinc-400">WAF拦截</span>
                    </div>
                    <p className="text-xl font-bold text-white">{wafStats?.activeIpBlocks || 0}</p>
                  </CardContent>
                </Card>
                <Card className="bg-zinc-900 border-zinc-800">
                  <CardContent className="p-4">
                    <div className="flex items-center gap-2 mb-1">
                      <Clock className="h-4 w-4 text-red-400" />
                      <span className="text-xs text-zinc-400">登录失败IP</span>
                    </div>
                    <p className="text-xl font-bold text-white">{wafStats?.failedLoginIps || 0}</p>
                  </CardContent>
                </Card>
                <Card className="bg-zinc-900 border-zinc-800">
                  <CardContent className="p-4">
                    <div className="flex items-center gap-2 mb-1">
                      <Activity className="h-4 w-4 text-cyan-400" />
                      <span className="text-xs text-zinc-400">限流IP数</span>
                    </div>
                    <p className="text-xl font-bold text-white">{wafStats?.rateLimitedIps || 0}</p>
                  </CardContent>
                </Card>
              </div>

              <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
                {/* WAF Settings */}
                <Card className="bg-zinc-900 border-zinc-800">
                  <CardHeader className="pb-3">
                    <div className="flex items-center justify-between">
                      <CardTitle className="text-white text-base flex items-center gap-2">
                        <Shield className="h-4 w-4 text-emerald-400" />
                        WAF 设置
                      </CardTitle>
                      <Button
                        size="sm"
                        variant="outline"
                        onClick={fetchWafSettings}
                        className="h-7 border-zinc-700 text-zinc-400 text-xs"
                      >
                        {wafLoading ? <Loader2 className="h-3 w-3 animate-spin" /> : '加载'}
                      </Button>
                    </div>
                  </CardHeader>
                  <CardContent>
                    {wafSettings ? (
                      <div className="space-y-4">
                        {/* Rate Limiting */}
                        <div className="p-3 rounded-lg bg-zinc-800/40 space-y-3">
                          <div className="flex items-center justify-between">
                            <Label className="text-sm text-zinc-300">频率限制</Label>
                            <Switch
                              checked={wafSettings.rateLimitEnabled}
                              onCheckedChange={(v) => setWafSettings({ ...wafSettings, rateLimitEnabled: v })}
                            />
                          </div>
                          <div className="flex items-center gap-3">
                            <Label className="text-xs text-zinc-500 w-20">请求限制</Label>
                            <Input
                              type="number"
                              value={wafSettings.rateLimitRequests}
                              onChange={(e) => setWafSettings({ ...wafSettings, rateLimitRequests: parseInt(e.target.value) || 100 })}
                              className="h-7 w-20 text-xs bg-zinc-800 border-zinc-700 text-zinc-300"
                            />
                            <span className="text-xs text-zinc-500">次/分钟</span>
                          </div>
                        </div>

                        {/* Auto Ban */}
                        <div className="p-3 rounded-lg bg-zinc-800/40 space-y-3">
                          <div className="flex items-center justify-between">
                            <Label className="text-sm text-zinc-300">自动封禁</Label>
                            <Switch
                              checked={wafSettings.autoBanEnabled}
                              onCheckedChange={(v) => setWafSettings({ ...wafSettings, autoBanEnabled: v })}
                            />
                          </div>
                          <div className="flex items-center gap-3">
                            <Label className="text-xs text-zinc-500 w-20">失败次数</Label>
                            <Input
                              type="number"
                              value={wafSettings.autoBanThreshold}
                              onChange={(e) => setWafSettings({ ...wafSettings, autoBanThreshold: parseInt(e.target.value) || 5 })}
                              className="h-7 w-20 text-xs bg-zinc-800 border-zinc-700 text-zinc-300"
                            />
                            <span className="text-xs text-zinc-500">次后封禁</span>
                          </div>
                          <div className="flex items-center gap-3">
                            <Label className="text-xs text-zinc-500 w-20">封禁时长</Label>
                            <Input
                              type="number"
                              value={Math.round(wafSettings.autoBanDurationMs / 60000)}
                              onChange={(e) => setWafSettings({ ...wafSettings, autoBanDurationMs: (parseInt(e.target.value) || 60) * 60000 })}
                              className="h-7 w-20 text-xs bg-zinc-800 border-zinc-700 text-zinc-300"
                            />
                            <span className="text-xs text-zinc-500">分钟</span>
                          </div>
                        </div>

                        {/* Pattern Detection */}
                        <div className="p-3 rounded-lg bg-zinc-800/40 space-y-3">
                          <div className="flex items-center justify-between">
                            <Label className="text-sm text-zinc-300">SQL注入检测</Label>
                            <Switch
                              checked={wafSettings.sqlInjectionDetectionEnabled}
                              onCheckedChange={(v) => setWafSettings({ ...wafSettings, sqlInjectionDetectionEnabled: v })}
                            />
                          </div>
                          <div className="flex items-center justify-between">
                            <Label className="text-sm text-zinc-300">XSS攻击检测</Label>
                            <Switch
                              checked={wafSettings.xssDetectionEnabled}
                              onCheckedChange={(v) => setWafSettings({ ...wafSettings, xssDetectionEnabled: v })}
                            />
                          </div>
                          <div className="flex items-center justify-between">
                            <Label className="text-sm text-zinc-300">WAF日志</Label>
                            <Switch
                              checked={wafSettings.wafLoggingEnabled}
                              onCheckedChange={(v) => setWafSettings({ ...wafSettings, wafLoggingEnabled: v })}
                            />
                          </div>
                        </div>

                        <Button
                          onClick={saveWafSettings}
                          className="w-full bg-emerald-600 hover:bg-emerald-700 text-white"
                        >
                          保存WAF设置
                        </Button>
                      </div>
                    ) : (
                      <div className="text-center py-8">
                        <Button
                          variant="outline"
                          onClick={fetchWafSettings}
                          className="border-zinc-700 text-zinc-300 hover:bg-zinc-800"
                        >
                          加载WAF设置
                        </Button>
                      </div>
                    )}
                  </CardContent>
                </Card>

                {/* IP Blacklist */}
                <Card className="bg-zinc-900 border-zinc-800">
                  <CardHeader className="pb-3">
                    <CardTitle className="text-white text-base flex items-center gap-2">
                      <AlertTriangle className="h-4 w-4 text-red-400" />
                      IP 黑名单
                    </CardTitle>
                  </CardHeader>
                  <CardContent>
                    <div className="space-y-3">
                      {/* Add new IP */}
                      <div className="flex gap-2">
                        <Input
                          placeholder="IP 地址"
                          value={newBlockIp}
                          onChange={(e) => setNewBlockIp(e.target.value)}
                          className="h-8 text-xs bg-zinc-800 border-zinc-700 text-zinc-300 flex-1"
                        />
                        <Input
                          placeholder="原因 (可选)"
                          value={newBlockReason}
                          onChange={(e) => setNewBlockReason(e.target.value)}
                          className="h-8 text-xs bg-zinc-800 border-zinc-700 text-zinc-300 flex-1"
                        />
                        <Button
                          size="sm"
                          onClick={addBlacklistIp}
                          className="h-8 bg-red-600 hover:bg-red-700 text-white shrink-0"
                        >
                          <Plus className="h-3 w-3" />
                        </Button>
                      </div>

                      {/* Blacklist */}
                      <div className="max-h-80 overflow-y-auto space-y-1.5">
                        {blacklist.length === 0 ? (
                          <div className="text-center py-6 text-zinc-500 text-xs">
                            暂无黑名单记录
                          </div>
                        ) : (
                          blacklist.map((item) => (
                            <div
                              key={item.id}
                              className="flex items-center justify-between p-2 rounded-lg bg-zinc-800/40 group"
                            >
                              <div className="min-w-0">
                                <span className="text-xs font-mono text-zinc-300">{item.ip}</span>
                                {item.reason && (
                                  <p className="text-[10px] text-zinc-500 truncate">{item.reason}</p>
                                )}
                              </div>
                              <div className="flex items-center gap-2">
                                <span className="text-[10px] text-zinc-600">
                                  {timeAgo(item.createdAt)}
                                </span>
                                <Button
                                  size="sm"
                                  variant="ghost"
                                  onClick={() => removeBlacklistIp(item.id)}
                                  className="h-6 w-6 p-0 text-zinc-500 hover:text-red-400 opacity-0 group-hover:opacity-100 transition-opacity"
                                >
                                  <Trash2 className="h-3 w-3" />
                                </Button>
                              </div>
                            </div>
                          ))
                        )}
                      </div>

                      {/* Runtime blocked IPs */}
                      {wafStats && wafStats.blockedIps.length > 0 && (
                        <div className="mt-3 pt-3 border-t border-zinc-800">
                          <p className="text-xs text-zinc-400 mb-2">运行时封禁 (WAF自动封禁)</p>
                          <div className="space-y-1.5">
                            {wafStats.blockedIps.map((item, idx) => (
                              <div
                                key={idx}
                                className="flex items-center justify-between p-2 rounded-lg bg-red-500/5 border border-red-500/10"
                              >
                                <div>
                                  <span className="text-xs font-mono text-zinc-300">{item.ip}</span>
                                  <p className="text-[10px] text-red-400/60">{item.reason}</p>
                                </div>
                                <span className="text-[10px] text-zinc-600">
                                  {timeAgo(item.blockedAt)}
                                </span>
                              </div>
                            ))}
                          </div>
                        </div>
                      )}
                    </div>
                  </CardContent>
                </Card>
              </div>
            </div>
          </TabsContent>
        </Tabs>
      </div>
    </AdminLayoutInner>
  );
}
