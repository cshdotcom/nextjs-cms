'use client';

import { useEffect, useState, useCallback } from 'react';
import { useSession } from 'next-auth/react';
import { useRouter } from 'next/navigation';
import { AdminLayoutInner } from '@/components/admin/admin-layout';
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '@/components/ui/card';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Switch } from '@/components/ui/switch';
import { Separator } from '@/components/ui/separator';
import { Textarea } from '@/components/ui/textarea';
import { toast } from 'sonner';
import {
  Search, Shield, FileText, Bot, CheckCircle2, AlertTriangle, XCircle,
  Globe, Save, Loader2, ExternalLink, ArrowRight, Code, Link2,
  BarChart3, Users, ChevronRight, Zap, Map, Settings, Send,
  RefreshCw, Eye, Plus, Minus, Info, Copy, Star, Image, Share2,
} from 'lucide-react';

// ==================== Overview Tab ====================
function OverviewTab() {
  const [data, setData] = useState<any>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    fetch('/api/seo/overview')
      .then(res => res.json())
      .then(setData)
      .catch(() => toast.error('加载SEO概览失败'))
      .finally(() => setLoading(false));
  }, []);

  if (loading) return <div className="flex items-center justify-center py-20"><Loader2 className="h-6 w-6 animate-spin text-emerald-500" /></div>;
  if (!data) return <div className="text-center py-20 text-zinc-500">加载失败</div>;

  const statusIcon = (status: string) => {
    if (status === 'ok') return <CheckCircle2 className="h-5 w-5 text-emerald-400" />;
    if (status === 'warning') return <AlertTriangle className="h-5 w-5 text-amber-400" />;
    return <XCircle className="h-5 w-5 text-red-400" />;
  };

  const items = [
    { label: 'HTTPS', ...data.https },
    { label: '网站描述', ...data.siteDescription },
    { label: '站点地图', ...data.sitemap },
    { label: 'robots.txt', ...data.robots },
    { label: '抓取状态', ...data.crawling },
  ];

  return (
    <div className="space-y-6">
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
        {items.map((item) => (
          <Card key={item.label} className="bg-zinc-900 border-zinc-800">
            <CardContent className="p-4">
              <div className="flex items-start justify-between">
                <div className="flex-1">
                  <div className="flex items-center gap-2 mb-1">
                    {statusIcon(item.status)}
                    <span className="text-sm font-medium text-white">{item.label}</span>
                  </div>
                  <p className="text-xs text-zinc-400 ml-7">{item.label}</p>
                  {item.tip && <p className="text-xs text-amber-400/80 mt-1 ml-7">{item.tip}</p>}
                  {item.url && (
                    <a href={item.url} target="_blank" className="text-xs text-emerald-400 hover:underline mt-1 ml-7 inline-flex items-center gap-1">
                      查看 <ExternalLink className="h-3 w-3" />
                    </a>
                  )}
                </div>
                <Badge variant="outline" className={`text-[10px] ${
                  item.status === 'ok' ? 'border-emerald-500/30 text-emerald-400' : 'border-amber-500/30 text-amber-400'
                }`}>
                  {item.status === 'ok' ? '正常' : '需注意'}
                </Badge>
              </div>
            </CardContent>
          </Card>
        ))}
      </div>

      {/* Search Engine Verification Summary */}
      <Card className="bg-zinc-900 border-zinc-800">
        <CardHeader className="pb-3">
          <CardTitle className="text-sm text-emerald-400 flex items-center gap-2">
            <Search className="h-4 w-4" />搜索引擎验证状态
          </CardTitle>
        </CardHeader>
        <CardContent>
          <div className="flex flex-wrap gap-4">
            {['google', 'bing', 'baidu'].map((engine) => {
              const verified = data.searchEngineVerification?.[engine];
              const names: Record<string, string> = { google: 'Google', bing: 'Bing', baidu: '百度' };
              return (
                <div key={engine} className="flex items-center gap-2">
                  {verified ? (
                    <CheckCircle2 className="h-4 w-4 text-emerald-400" />
                  ) : (
                    <XCircle className="h-4 w-4 text-zinc-600" />
                  )}
                  <span className={`text-sm ${verified ? 'text-zinc-300' : 'text-zinc-500'}`}>{names[engine]}</span>
                </div>
              );
            })}
          </div>
        </CardContent>
      </Card>

      {/* Content Stats */}
      <Card className="bg-zinc-900 border-zinc-800">
        <CardHeader className="pb-3">
          <CardTitle className="text-sm text-emerald-400 flex items-center gap-2">
            <BarChart3 className="h-4 w-4" />内容统计
          </CardTitle>
        </CardHeader>
        <CardContent>
          <div className="grid grid-cols-3 gap-4 text-center">
            <div>
              <p className="text-2xl font-bold text-white">{data.contentStats?.publishedArticles || 0}</p>
              <p className="text-xs text-zinc-500">已发布文章</p>
            </div>
            <div>
              <p className="text-2xl font-bold text-white">{data.contentStats?.publishedPages || 0}</p>
              <p className="text-xs text-zinc-500">已发布页面</p>
            </div>
            <div>
              <p className="text-2xl font-bold text-emerald-400">{data.contentStats?.total || 0}</p>
              <p className="text-xs text-zinc-500">可索引总数</p>
            </div>
          </div>
        </CardContent>
      </Card>

      {/* SEO Score Estimation */}
      <Card className="bg-zinc-900 border-zinc-800">
        <CardHeader className="pb-3">
          <CardTitle className="text-sm text-emerald-400 flex items-center gap-2">
            <Star className="h-4 w-4" />SEO 评分估算
          </CardTitle>
          <CardDescription className="text-zinc-500 text-xs">
            基于当前设置的SEO健康度评估
          </CardDescription>
        </CardHeader>
        <CardContent className="space-y-4">
          {(() => {
            let score = 0;
            const checks: { label: string; pass: boolean; weight: number }[] = [];
            // HTTPS
            const hasHttps = data.https?.status === 'ok';
            checks.push({ label: 'HTTPS 已启用', pass: hasHttps, weight: 15 });
            if (hasHttps) score += 15;
            // Site description
            const hasDesc = data.siteDescription?.status === 'ok';
            checks.push({ label: '网站描述已设置', pass: hasDesc, weight: 10 });
            if (hasDesc) score += 10;
            // Sitemap
            const hasSitemap = data.sitemap?.status === 'ok';
            checks.push({ label: '站点地图可用', pass: hasSitemap, weight: 10 });
            if (hasSitemap) score += 10;
            // robots.txt
            const hasRobots = data.robots?.status === 'ok';
            checks.push({ label: 'robots.txt 已配置', pass: hasRobots, weight: 10 });
            if (hasRobots) score += 10;
            // Search engine verification
            const verified = data.searchEngineVerification || {};
            const hasGoogle = !!verified.google;
            const hasBing = !!verified.bing;
            const hasBaidu = !!verified.baidu;
            checks.push({ label: 'Google 验证', pass: hasGoogle, weight: 8 });
            if (hasGoogle) score += 8;
            checks.push({ label: 'Bing 验证', pass: hasBing, weight: 5 });
            if (hasBing) score += 5;
            checks.push({ label: '百度验证', pass: hasBaidu, weight: 5 });
            if (hasBaidu) score += 5;
            // Crawling
            const crawlOk = data.crawling?.status === 'ok';
            checks.push({ label: '搜索引擎可抓取', pass: crawlOk, weight: 12 });
            if (crawlOk) score += 12;
            // Content
            const hasContent = (data.contentStats?.total || 0) > 0;
            checks.push({ label: '有可索引内容', pass: hasContent, weight: 10 });
            if (hasContent) score += 10;
            // OG Image (assume ok if > 0 content)
            checks.push({ label: 'Open Graph 图片', pass: false, weight: 8 });
            // Structured data (assume not configured)
            checks.push({ label: '结构化数据', pass: false, weight: 7 });

            const scoreColor = score >= 80 ? 'text-emerald-400' : score >= 50 ? 'text-amber-400' : 'text-red-400';
            const scoreRing = score >= 80 ? 'border-emerald-500' : score >= 50 ? 'border-amber-500' : 'border-red-500';

            return (
              <>
                <div className="flex items-center gap-6">
                  <div className={`text-5xl font-black ${scoreColor}`}>{score}</div>
                  <div className="flex-1">
                    <div className="w-full bg-zinc-800 rounded-full h-3 mb-2">
                      <div className={`h-3 rounded-full transition-all ${score >= 80 ? 'bg-emerald-500' : score >= 50 ? 'bg-amber-500' : 'bg-red-500'}`} style={{ width: `${score}%` }} />
                    </div>
                    <p className="text-xs text-zinc-500">{score >= 80 ? '优秀 - SEO 配置良好' : score >= 50 ? '一般 - 还有优化空间' : '需改进 - SEO 配置不足'}</p>
                  </div>
                </div>
                <div className="grid grid-cols-1 md:grid-cols-2 gap-2">
                  {checks.map((check) => (
                    <div key={check.label} className="flex items-center gap-2 text-xs">
                      {check.pass ? <CheckCircle2 className="h-3.5 w-3.5 text-emerald-400 shrink-0" /> : <XCircle className="h-3.5 w-3.5 text-zinc-600 shrink-0" />}
                      <span className={check.pass ? 'text-zinc-300' : 'text-zinc-600'}>{check.label}</span>
                      <Badge variant="outline" className={`text-[8px] ml-auto ${check.pass ? 'border-emerald-500/20 text-emerald-400' : 'border-zinc-700 text-zinc-500'}`}>
                        +{check.weight}
                      </Badge>
                    </div>
                  ))}
                </div>
              </>
            );
          })()}
        </CardContent>
      </Card>

      {/* Search Engine Submission */}
      <Card className="bg-zinc-900 border-zinc-800">
        <CardHeader className="pb-3">
          <CardTitle className="text-sm text-emerald-400 flex items-center gap-2">
            <Send className="h-4 w-4" />搜索引擎提交
          </CardTitle>
          <CardDescription className="text-zinc-500 text-xs">
            将网站提交到各大搜索引擎，加速收录
          </CardDescription>
        </CardHeader>
        <CardContent>
          <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
            {[
              { name: 'Google Search Console', url: 'https://search.google.com/search-console', color: 'text-blue-400 border-blue-500/30 hover:bg-blue-500/10', desc: '提交站点地图和URL' },
              { name: 'Bing Webmaster Tools', url: 'https://www.bing.com/webmasters', color: 'text-cyan-400 border-cyan-500/30 hover:bg-cyan-500/10', desc: '提交站点到Bing' },
              { name: '百度站长平台', url: 'https://ziyuan.baidu.com', color: 'text-red-400 border-red-500/30 hover:bg-red-500/10', desc: '提交站点到百度' },
            ].map((engine) => (
              <a key={engine.name} href={engine.url} target="_blank" rel="noopener noreferrer" className="block">
                <div className={`p-4 rounded-lg border bg-zinc-800/30 transition-colors ${engine.color}`}>
                  <Globe className="h-5 w-5 mb-2" />
                  <p className="text-sm font-medium">{engine.name}</p>
                  <p className="text-[10px] text-zinc-500 mt-1">{engine.desc}</p>
                  <div className="flex items-center gap-1 mt-2 text-xs">
                    前往提交 <ExternalLink className="h-3 w-3" />
                  </div>
                </div>
              </a>
            ))}
          </div>
        </CardContent>
      </Card>
    </div>
  );
}

// ==================== IndexNow Tab ====================
function IndexNowTab() {
  const [config, setConfig] = useState<Record<string, string>>({});
  const [stats, setStats] = useState<any>(null);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [submittingAll, setSubmittingAll] = useState(false);
  const [manualUrl, setManualUrl] = useState('');
  const [manualUrls, setManualUrls] = useState<string[]>([]);
  const [submitResults, setSubmitResults] = useState<any>(null);
  const [generatingKey, setGeneratingKey] = useState(false);

  const loadData = useCallback(() => {
    setLoading(true);
    fetch('/api/seo/indexnow')
      .then(res => res.json())
      .then(data => {
        setConfig(data.config || {});
        setStats(data.stats || null);
      })
      .catch(() => toast.error('加载IndexNow配置失败'))
      .finally(() => setLoading(false));
  }, []);

  useEffect(() => { loadData(); }, [loadData]);

  const handleGenerateKey = async () => {
    setGeneratingKey(true);
    try {
      const res = await fetch('/api/seo/indexnow', { method: 'PATCH' });
      if (res.ok) {
        const data = await res.json();
        setConfig(prev => ({ ...prev, indexnow_api_key: data.key }));
        toast.success('IndexNow Key 已生成');
      } else {
        toast.error('生成失败');
      }
    } catch { toast.error('生成失败'); }
    finally { setGeneratingKey(false); }
  };

  const handleSaveConfig = async () => {
    setSaving(true);
    try {
      const res = await fetch('/api/seo/indexnow', {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          indexnow_api_key: config.indexnow_api_key,
          indexnow_auto_submit: config.indexnow_auto_submit,
        }),
      });
      if (res.ok) toast.success('IndexNow配置已保存');
      else toast.error('保存失败');
    } catch { toast.error('保存失败'); }
    finally { setSaving(false); }
  };

  const handleAddManualUrl = () => {
    if (!manualUrl.trim()) return;
    const url = manualUrl.trim();
    if (!manualUrls.includes(url)) {
      setManualUrls(prev => [...prev, url]);
    }
    setManualUrl('');
  };

  const handleRemoveManualUrl = (url: string) => {
    setManualUrls(prev => prev.filter(u => u !== url));
  };

  const handleSubmitUrls = async (urls: string[]) => {
    if (urls.length === 0) {
      toast.error('请先添加要提交的URL');
      return;
    }
    setSubmitting(true);
    setSubmitResults(null);
    try {
      const res = await fetch('/api/seo/indexnow', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ urls }),
      });
      const data = await res.json();
      if (data.success) {
        toast.success(data.message);
        setSubmitResults(data);
      } else {
        toast.error(data.error || '提交失败');
        setSubmitResults(data);
      }
    } catch { toast.error('提交失败'); }
    finally { setSubmitting(false); }
  };

  const handleSubmitAll = async () => {
    setSubmittingAll(true);
    setSubmitResults(null);
    try {
      const res = await fetch('/api/seo/indexnow', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ submitAll: true }),
      });
      const data = await res.json();
      if (data.success) {
        toast.success(data.message);
        setSubmitResults(data);
      } else {
        toast.error(data.error || '提交失败');
        setSubmitResults(data);
      }
    } catch { toast.error('提交失败'); }
    finally { setSubmittingAll(false); }
  };

  if (loading) return <div className="flex items-center justify-center py-20"><Loader2 className="h-6 w-6 animate-spin text-emerald-500" /></div>;

  const siteUrl = config.site_url?.replace(/\/$/, '') || 'https://zhiling.tech';
  const hasKey = !!config.indexnow_api_key;

  return (
    <div className="space-y-6">
      {/* API Key Configuration */}
      <Card className="bg-zinc-900 border-zinc-800">
        <CardHeader className="pb-3">
          <CardTitle className="text-sm text-emerald-400 flex items-center gap-2">
            <Zap className="h-4 w-4" />IndexNow API 密钥
          </CardTitle>
          <CardDescription className="text-zinc-500 text-xs">
            IndexNow 协议可让搜索引擎即时发现新内容，无需等待爬虫自行发现
          </CardDescription>
        </CardHeader>
        <CardContent className="space-y-4">
          <div className="flex items-end gap-3">
            <div className="flex-1">
              <Label className="text-zinc-300 text-xs">API Key</Label>
              <div className="flex items-center gap-2 mt-1">
                <Input
                  value={config.indexnow_api_key || ''}
                  onChange={(e) => setConfig(prev => ({ ...prev, indexnow_api_key: e.target.value }))}
                  placeholder="输入或自动生成 IndexNow API Key"
                  className="bg-zinc-800 border-zinc-700 text-white text-sm font-mono"
                />
                <Button
                  variant="outline"
                  size="sm"
                  onClick={() => {
                    navigator.clipboard.writeText(config.indexnow_api_key || '');
                    toast.success('已复制到剪贴板');
                  }}
                  disabled={!hasKey}
                  className="border-zinc-700 text-zinc-400 hover:text-white shrink-0"
                >
                  <Copy className="h-3.5 w-3.5" />
                </Button>
              </div>
            </div>
            <Button
              onClick={handleGenerateKey}
              disabled={generatingKey}
              variant="outline"
              className="border-emerald-500/30 text-emerald-400 hover:bg-emerald-500/10 shrink-0 gap-1.5"
            >
              {generatingKey ? <Loader2 className="h-3.5 w-3.5 animate-spin" /> : <RefreshCw className="h-3.5 w-3.5" />}
              自动生成
            </Button>
          </div>
          {hasKey && (
            <div className="p-3 rounded-lg bg-zinc-800/50 border border-zinc-700/50">
              <p className="text-xs text-zinc-400 flex items-center gap-1.5">
                <Info className="h-3.5 w-3.5 text-emerald-400" />
                密钥验证文件（IndexNow 标准）：
                <code className="text-emerald-400 bg-zinc-900 px-1.5 py-0.5 rounded text-[11px]">
                  {siteUrl}/api/indexnow/key.txt
                </code>
              </p>
              <p className="text-[10px] text-zinc-600 mt-1 ml-5">
                此端点返回纯文本格式的 API Key，符合 IndexNow 协议要求
              </p>
            </div>
          )}

          <div className="flex items-center justify-between">
            <div>
              <Label className="text-zinc-300 text-xs">自动提交</Label>
              <p className="text-[10px] text-zinc-600 mt-0.5">发布或更新内容时自动提交URL到搜索引擎</p>
            </div>
            <Switch
              checked={config.indexnow_auto_submit === 'true'}
              onCheckedChange={(checked) => setConfig(prev => ({ ...prev, indexnow_auto_submit: checked ? 'true' : 'false' }))}
            />
          </div>

          <Button onClick={handleSaveConfig} disabled={saving} className="bg-emerald-600 hover:bg-emerald-700 text-white gap-2">
            {saving ? <Loader2 className="h-4 w-4 animate-spin" /> : <Save className="h-4 w-4" />}
            保存配置
          </Button>
        </CardContent>
      </Card>

      {/* Submit Individual URLs */}
      <Card className="bg-zinc-900 border-zinc-800">
        <CardHeader className="pb-3">
          <CardTitle className="text-sm text-emerald-400 flex items-center gap-2">
            <Send className="h-4 w-4" />手动提交URL
          </CardTitle>
          <CardDescription className="text-zinc-500 text-xs">
            手动提交单个或多个URL到 IndexNow 支持的搜索引擎
          </CardDescription>
        </CardHeader>
        <CardContent className="space-y-4">
          <div className="flex items-center gap-2">
            <Input
              value={manualUrl}
              onChange={(e) => setManualUrl(e.target.value)}
              placeholder="输入URL，例如 /blog/my-article 或 https://example.com/blog/my-article"
              className="bg-zinc-800 border-zinc-700 text-white text-sm"
              onKeyDown={(e) => { if (e.key === 'Enter') handleAddManualUrl(); }}
            />
            <Button
              onClick={handleAddManualUrl}
              variant="outline"
              className="border-emerald-500/30 text-emerald-400 hover:bg-emerald-500/10 shrink-0 gap-1"
            >
              <Plus className="h-3.5 w-3.5" />添加
            </Button>
          </div>

          {manualUrls.length > 0 && (
            <div className="space-y-1.5">
              {manualUrls.map((url) => (
                <div key={url} className="flex items-center gap-2 p-2 rounded bg-zinc-800/50 border border-zinc-700/50">
                  <Link2 className="h-3.5 w-3.5 text-zinc-500 shrink-0" />
                  <span className="text-xs text-zinc-300 truncate flex-1">{url}</span>
                  <Button
                    variant="ghost"
                    size="sm"
                    onClick={() => handleRemoveManualUrl(url)}
                    className="h-6 w-6 p-0 text-zinc-500 hover:text-red-400 shrink-0"
                  >
                    <Minus className="h-3 w-3" />
                  </Button>
                </div>
              ))}
              <Button
                onClick={() => handleSubmitUrls(manualUrls)}
                disabled={submitting || !hasKey}
                className="bg-emerald-600 hover:bg-emerald-700 text-white gap-2 text-sm"
              >
                {submitting ? <Loader2 className="h-4 w-4 animate-spin" /> : <Send className="h-4 w-4" />}
                提交 {manualUrls.length} 个URL
              </Button>
            </div>
          )}

          {!hasKey && (
            <p className="text-xs text-amber-400 flex items-center gap-1.5">
              <AlertTriangle className="h-3.5 w-3.5" />
              请先设置 IndexNow API Key 才能提交
            </p>
          )}
        </CardContent>
      </Card>

      {/* Submit All URLs */}
      <Card className="bg-zinc-900 border-zinc-800">
        <CardHeader className="pb-3">
          <CardTitle className="text-sm text-emerald-400 flex items-center gap-2">
            <Globe className="h-4 w-4" />批量提交所有已发布URL
          </CardTitle>
        </CardHeader>
        <CardContent className="space-y-4">
          {stats && (
            <div className="grid grid-cols-2 md:grid-cols-4 gap-3">
              <div className="p-3 rounded-lg bg-zinc-800/50 border border-zinc-700/50 text-center">
                <p className="text-lg font-bold text-white">{stats.indexableArticles}</p>
                <p className="text-[10px] text-zinc-500">可索引文章</p>
              </div>
              <div className="p-3 rounded-lg bg-zinc-800/50 border border-zinc-700/50 text-center">
                <p className="text-lg font-bold text-white">{stats.indexablePages}</p>
                <p className="text-[10px] text-zinc-500">可索引页面</p>
              </div>
              <div className="p-3 rounded-lg bg-zinc-800/50 border border-zinc-700/50 text-center">
                <p className="text-lg font-bold text-white">{stats.categories + stats.tags}</p>
                <p className="text-[10px] text-zinc-500">分类+标签</p>
              </div>
              <div className="p-3 rounded-lg bg-zinc-800/50 border border-emerald-500/20 text-center">
                <p className="text-lg font-bold text-emerald-400">{stats.totalIndexable}</p>
                <p className="text-[10px] text-zinc-500">总计可索引</p>
              </div>
            </div>
          )}
          <Button
            onClick={handleSubmitAll}
            disabled={submittingAll || !hasKey}
            className="bg-emerald-600 hover:bg-emerald-700 text-white gap-2"
          >
            {submittingAll ? <Loader2 className="h-4 w-4 animate-spin" /> : <Globe className="h-4 w-4" />}
            提交所有已发布URL
          </Button>
        </CardContent>
      </Card>

      {/* Submission Results */}
      {submitResults && (
        <Card className="bg-zinc-900 border-zinc-800">
          <CardHeader className="pb-3">
            <CardTitle className="text-sm text-emerald-400 flex items-center gap-2">
              {submitResults.success ? <CheckCircle2 className="h-4 w-4" /> : <AlertTriangle className="h-4 w-4" />}
              提交结果
            </CardTitle>
          </CardHeader>
          <CardContent className="space-y-3">
            {submitResults.message && (
              <p className="text-sm text-zinc-300">{submitResults.message}</p>
            )}
            {submitResults.results && (
              <div className="space-y-1.5">
                {submitResults.results.map((r: any, i: number) => (
                  <div key={i} className="flex items-center gap-2 p-2 rounded bg-zinc-800/50 border border-zinc-700/50">
                    {r.success ? (
                      <CheckCircle2 className="h-3.5 w-3.5 text-emerald-400 shrink-0" />
                    ) : (
                      <XCircle className="h-3.5 w-3.5 text-red-400 shrink-0" />
                    )}
                    <span className="text-xs text-zinc-300 truncate flex-1">
                      {r.endpoint?.replace('https://', '').replace('/indexnow', '')}
                    </span>
                    {r.status && (
                      <Badge variant="outline" className="text-[9px] border-zinc-600 text-zinc-400">
                        HTTP {r.status}
                      </Badge>
                    )}
                    {r.error && (
                      <span className="text-[10px] text-red-400">{r.error}</span>
                    )}
                  </div>
                ))}
              </div>
            )}
          </CardContent>
        </Card>
      )}

      {/* Supported Search Engines */}
      <Card className="bg-zinc-900 border-zinc-800">
        <CardHeader className="pb-3">
          <CardTitle className="text-sm text-emerald-400 flex items-center gap-2">
            <Search className="h-4 w-4" />支持的搜索引擎
          </CardTitle>
        </CardHeader>
        <CardContent>
          <div className="grid grid-cols-2 md:grid-cols-4 gap-3">
            {[
              { name: 'IndexNow', url: 'api.indexnow.org' },
              { name: 'Bing', url: 'www.bing.com' },
              { name: 'Yandex', url: 'searchengines.yandex.ru' },
              { name: 'Yahoo', url: 'api.search.yahoo.com' },
            ].map((engine) => (
              <div key={engine.name} className="p-3 rounded-lg bg-zinc-800/50 border border-zinc-700/50 text-center">
                <Globe className="h-5 w-5 text-zinc-500 mx-auto mb-1.5" />
                <p className="text-sm text-white">{engine.name}</p>
                <p className="text-[9px] text-zinc-600">{engine.url}</p>
              </div>
            ))}
          </div>
        </CardContent>
      </Card>

      {/* Bing Webmaster Submit */}
      <Card className="bg-zinc-900 border-zinc-800">
        <CardHeader className="pb-3">
          <CardTitle className="text-sm text-cyan-400 flex items-center gap-2">
            <Globe className="h-4 w-4" />Bing Webmaster 提交
          </CardTitle>
          <CardDescription className="text-zinc-500 text-xs">
            直接通过 Bing Webmaster API 提交URL，加速 Bing 收录
          </CardDescription>
        </CardHeader>
        <CardContent className="space-y-4">
          {!config.seo_bing_api_key && (
            <div className="p-3 rounded-lg bg-amber-500/5 border border-amber-500/20">
              <p className="text-xs text-amber-400 flex items-center gap-1.5">
                <AlertTriangle className="h-3.5 w-3.5" />
                请先在站点设置中配置 Bing API Key (seo_bing_api_key)
              </p>
            </div>
          )}
          <div className="flex items-center gap-2">
            <Input
              value={manualUrl}
              onChange={(e) => setManualUrl(e.target.value)}
              placeholder="输入要提交到Bing的URL"
              className="bg-zinc-800 border-zinc-700 text-white text-sm"
            />
            <Button
              onClick={async () => {
                if (!manualUrl.trim()) return;
                try {
                  const res = await fetch('/api/seo/bing-submit', {
                    method: 'POST',
                    headers: { 'Content-Type': 'application/json' },
                    body: JSON.stringify({ urls: [manualUrl.trim()] }),
                  });
                  const data = await res.json();
                  if (data.success) toast.success(data.message);
                  else toast.error(data.error || '提交失败');
                } catch { toast.error('提交失败'); }
              }}
              disabled={!config.seo_bing_api_key || !manualUrl.trim()}
              variant="outline"
              className="border-cyan-500/30 text-cyan-400 hover:bg-cyan-500/10 shrink-0 gap-1"
            >
              <Send className="h-3.5 w-3.5" />提交到Bing
            </Button>
          </div>
          <Button
            onClick={async () => {
              try {
                const res = await fetch('/api/seo/bing-submit', {
                  method: 'POST',
                  headers: { 'Content-Type': 'application/json' },
                  body: JSON.stringify({ submitAll: true }),
                });
                const data = await res.json();
                if (data.success) toast.success(data.message);
                else toast.error(data.error || '提交失败');
              } catch { toast.error('提交失败'); }
            }}
            disabled={!config.seo_bing_api_key}
            className="bg-cyan-600 hover:bg-cyan-700 text-white gap-2"
          >
            <Globe className="h-4 w-4" />
            提交所有URL到Bing
          </Button>
        </CardContent>
      </Card>
    </div>
  );
}

// ==================== Sitemap Tab ====================
function SitemapTab() {
  const [data, setData] = useState<any>(null);
  const [loading, setLoading] = useState(true);
  const [config, setConfig] = useState<Record<string, string>>({});
  const [saving, setSaving] = useState(false);
  const [filter, setFilter] = useState<string>('all');

  useEffect(() => {
    Promise.all([
      fetch('/api/seo/sitemap-preview').then(r => r.json()),
      fetch('/api/seo/indexnow').then(r => r.json()),
    ]).then(([sitemapData, indexnowData]) => {
      setData(sitemapData);
      setConfig(indexnowData.config || {});
    }).catch(() => toast.error('加载站点地图数据失败'))
    .finally(() => setLoading(false));
  }, []);

  const handleSaveConfig = async () => {
    setSaving(true);
    try {
      const res = await fetch('/api/seo/indexnow', {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          sitemap_changefreq: config.sitemap_changefreq,
          sitemap_priority_articles: config.sitemap_priority_articles,
          sitemap_priority_pages: config.sitemap_priority_pages,
          sitemap_priority_categories: config.sitemap_priority_categories,
          sitemap_priority_tags: config.sitemap_priority_tags,
        }),
      });
      if (res.ok) toast.success('站点地图配置已保存');
      else toast.error('保存失败');
    } catch { toast.error('保存失败'); }
    finally { setSaving(false); }
  };

  if (loading) return <div className="flex items-center justify-center py-20"><Loader2 className="h-6 w-6 animate-spin text-emerald-500" /></div>;

  const entries = data?.entries || [];
  const stats = data?.stats || { total: 0, included: 0, excluded: 0 };
  const filteredEntries = filter === 'all' ? entries : entries.filter((e: any) => e.type === filter);

  return (
    <div className="space-y-6">
      {/* Sitemap Configuration */}
      <Card className="bg-zinc-900 border-zinc-800">
        <CardHeader className="pb-3">
          <CardTitle className="text-sm text-emerald-400 flex items-center gap-2">
            <Settings className="h-4 w-4" />站点地图配置
          </CardTitle>
        </CardHeader>
        <CardContent className="space-y-4">
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div>
              <Label className="text-zinc-300 text-xs">更新频率 (changefreq)</Label>
              <select
                value={config.sitemap_changefreq || 'monthly'}
                onChange={(e) => setConfig(prev => ({ ...prev, sitemap_changefreq: e.target.value }))}
                className="w-full rounded-md bg-zinc-800 border border-zinc-700 text-white px-3 py-2 text-sm mt-1"
              >
                <option value="always">始终 (always)</option>
                <option value="hourly">每小时 (hourly)</option>
                <option value="daily">每天 (daily)</option>
                <option value="weekly">每周 (weekly)</option>
                <option value="monthly">每月 (monthly)</option>
                <option value="yearly">每年 (yearly)</option>
                <option value="never">从不 (never)</option>
              </select>
            </div>
            <div className="grid grid-cols-2 gap-3">
              <div>
                <Label className="text-zinc-300 text-xs">文章优先级</Label>
                <Input
                  type="number"
                  step="0.1"
                  min="0"
                  max="1"
                  value={config.sitemap_priority_articles || '0.8'}
                  onChange={(e) => setConfig(prev => ({ ...prev, sitemap_priority_articles: e.target.value }))}
                  className="bg-zinc-800 border-zinc-700 text-white text-sm mt-1"
                />
              </div>
              <div>
                <Label className="text-zinc-300 text-xs">页面优先级</Label>
                <Input
                  type="number"
                  step="0.1"
                  min="0"
                  max="1"
                  value={config.sitemap_priority_pages || '0.8'}
                  onChange={(e) => setConfig(prev => ({ ...prev, sitemap_priority_pages: e.target.value }))}
                  className="bg-zinc-800 border-zinc-700 text-white text-sm mt-1"
                />
              </div>
              <div>
                <Label className="text-zinc-300 text-xs">分类优先级</Label>
                <Input
                  type="number"
                  step="0.1"
                  min="0"
                  max="1"
                  value={config.sitemap_priority_categories || '0.6'}
                  onChange={(e) => setConfig(prev => ({ ...prev, sitemap_priority_categories: e.target.value }))}
                  className="bg-zinc-800 border-zinc-700 text-white text-sm mt-1"
                />
              </div>
              <div>
                <Label className="text-zinc-300 text-xs">标签优先级</Label>
                <Input
                  type="number"
                  step="0.1"
                  min="0"
                  max="1"
                  value={config.sitemap_priority_tags || '0.5'}
                  onChange={(e) => setConfig(prev => ({ ...prev, sitemap_priority_tags: e.target.value }))}
                  className="bg-zinc-800 border-zinc-700 text-white text-sm mt-1"
                />
              </div>
            </div>
          </div>
          <Button onClick={handleSaveConfig} disabled={saving} className="bg-emerald-600 hover:bg-emerald-700 text-white gap-2">
            {saving ? <Loader2 className="h-4 w-4 animate-spin" /> : <Save className="h-4 w-4" />}
            保存配置
          </Button>
        </CardContent>
      </Card>

      {/* Sitemap Preview */}
      <Card className="bg-zinc-900 border-zinc-800">
        <CardHeader className="pb-3">
          <div className="flex items-center justify-between">
            <CardTitle className="text-sm text-emerald-400 flex items-center gap-2">
              <Map className="h-4 w-4" />站点地图预览
            </CardTitle>
            <div className="flex items-center gap-2">
              <a href="/sitemap.xml" target="_blank" className="text-xs text-emerald-400 hover:underline flex items-center gap-1">
                查看 sitemap.xml <ExternalLink className="h-3 w-3" />
              </a>
            </div>
          </div>
        </CardHeader>
        <CardContent className="space-y-4">
          {/* Stats */}
          <div className="grid grid-cols-3 gap-3">
            <div className="p-3 rounded-lg bg-zinc-800/50 border border-zinc-700/50 text-center">
              <p className="text-lg font-bold text-white">{stats.total}</p>
              <p className="text-[10px] text-zinc-500">总条目</p>
            </div>
            <div className="p-3 rounded-lg bg-zinc-800/50 border border-emerald-500/20 text-center">
              <p className="text-lg font-bold text-emerald-400">{stats.included}</p>
              <p className="text-[10px] text-zinc-500">已收录</p>
            </div>
            <div className="p-3 rounded-lg bg-zinc-800/50 border border-amber-500/20 text-center">
              <p className="text-lg font-bold text-amber-400">{stats.excluded}</p>
              <p className="text-[10px] text-zinc-500">已排除</p>
            </div>
          </div>

          {/* Filter */}
          <div className="flex flex-wrap gap-1.5">
            {[
              { key: 'all', label: '全部' },
              { key: 'static', label: '静态页面' },
              { key: 'page', label: '页面' },
              { key: 'article', label: '文章' },
              { key: 'category', label: '分类' },
              { key: 'tag', label: '标签' },
              { key: 'author', label: '作者' },
            ].map((f) => (
              <Button
                key={f.key}
                variant="ghost"
                size="sm"
                onClick={() => setFilter(f.key)}
                className={`text-xs h-7 ${filter === f.key ? 'bg-emerald-500/10 text-emerald-400' : 'text-zinc-500 hover:text-zinc-300'}`}
              >
                {f.label}
              </Button>
            ))}
          </div>

          {/* URL List */}
          <div className="max-h-96 overflow-y-auto space-y-1.5 custom-scrollbar">
            {filteredEntries.map((entry: any, i: number) => (
              <div key={i} className={`flex items-center gap-3 p-2.5 rounded-lg border ${
                entry.included ? 'bg-zinc-900 border-zinc-800' : 'bg-zinc-900/50 border-zinc-800/50 opacity-60'
              }`}>
                <Badge variant="outline" className={`text-[9px] min-w-[50px] justify-center ${
                  entry.type === 'static' ? 'border-zinc-600 text-zinc-400' :
                  entry.type === 'article' ? 'border-emerald-500/30 text-emerald-400' :
                  entry.type === 'page' ? 'border-teal-500/30 text-teal-400' :
                  entry.type === 'category' ? 'border-amber-500/30 text-amber-400' :
                  entry.type === 'tag' ? 'border-purple-500/30 text-purple-400' :
                  'border-zinc-600 text-zinc-400'
                }`}>
                  {entry.type}
                </Badge>
                <div className="flex-1 min-w-0">
                  <p className="text-xs text-zinc-300 truncate">{entry.url}</p>
                  {entry.title && <p className="text-[10px] text-zinc-600 truncate">{entry.title}</p>}
                </div>
                <div className="flex items-center gap-2 shrink-0">
                  {!entry.included && (
                    <Badge variant="outline" className="text-[9px] border-amber-500/30 text-amber-400">
                      已排除
                    </Badge>
                  )}
                  {entry.noIndex && (
                    <Badge variant="outline" className="text-[9px] border-red-500/30 text-red-400">
                      noindex
                    </Badge>
                  )}
                  {entry.published === false && (
                    <Badge variant="outline" className="text-[9px] border-zinc-600 text-zinc-500">
                      草稿
                    </Badge>
                  )}
                </div>
              </div>
            ))}
          </div>
        </CardContent>
      </Card>
    </div>
  );
}

// ==================== Robots.txt Tab ====================
function RobotsTab() {
  const [config, setConfig] = useState<Record<string, string>>({});
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [preview, setPreview] = useState('');

  useEffect(() => {
    fetch('/api/seo/indexnow')
      .then(res => res.json())
      .then(data => {
        setConfig(data.config || {});
        generatePreview(data.config || {});
      })
      .catch(() => toast.error('加载robots.txt配置失败'))
      .finally(() => setLoading(false));
  }, []);

  const generatePreview = (cfg: Record<string, string>) => {
    const siteUrl = cfg.site_url?.replace(/\/$/, '') || 'https://zhiling.tech';
    const allowCrawling = cfg.robots_allow_crawling !== 'false';
    const customDisallow = cfg.robots_custom_disallow || '';
    const customText = cfg.robots_custom_text || '';

    let content = '';
    if (customText) {
      content = customText;
    } else {
      content = 'User-agent: *\n';
      if (allowCrawling) {
        content += 'Allow: /\n';
        content += 'Disallow: /api/\n';
        content += 'Disallow: /admin/\n';
        if (customDisallow) {
          const paths = customDisallow.split(/[\n,]/).map((p: string) => p.trim()).filter((p: string) => p);
          paths.forEach((path: string) => {
            content += `Disallow: ${path}\n`;
          });
        }
      } else {
        content += 'Disallow: /\n';
      }
      content += `\nSitemap: ${siteUrl}/sitemap.xml\n`;
    }
    setPreview(content);
  };

  const handleSave = async () => {
    setSaving(true);
    try {
      const res = await fetch('/api/seo/indexnow', {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          robots_allow_crawling: config.robots_allow_crawling,
          robots_custom_disallow: config.robots_custom_disallow,
          robots_custom_text: config.robots_custom_text,
        }),
      });
      if (res.ok) toast.success('robots.txt配置已保存');
      else toast.error('保存失败');
    } catch { toast.error('保存失败'); }
    finally { setSaving(false); }
  };

  if (loading) return <div className="flex items-center justify-center py-20"><Loader2 className="h-6 w-6 animate-spin text-emerald-500" /></div>;

  return (
    <div className="space-y-6">
      <Card className="bg-zinc-900 border-zinc-800">
        <CardHeader className="pb-3">
          <CardTitle className="text-sm text-emerald-400 flex items-center gap-2">
            <FileText className="h-4 w-4" />robots.txt 配置
          </CardTitle>
          <CardDescription className="text-zinc-500 text-xs">
            控制搜索引擎爬虫对网站的访问权限
          </CardDescription>
        </CardHeader>
        <CardContent className="space-y-4">
          <div className="flex items-center justify-between">
            <div>
              <Label className="text-zinc-300 text-xs">允许搜索引擎抓取</Label>
              <p className="text-[10px] text-zinc-600 mt-0.5">关闭后所有搜索引擎将不被允许抓取网站内容</p>
            </div>
            <Switch
              checked={config.robots_allow_crawling !== 'false'}
              onCheckedChange={(checked) => {
                const newConfig = { ...config, robots_allow_crawling: checked ? 'true' : 'false' };
                setConfig(newConfig);
                generatePreview(newConfig);
              }}
            />
          </div>

          <Separator className="bg-zinc-800" />

          <div>
            <Label className="text-zinc-300 text-xs">自定义禁止抓取路径</Label>
            <p className="text-[10px] text-zinc-600 mb-2">每行一个路径，或用逗号分隔。例如: /private/, /temp/</p>
            <Textarea
              value={config.robots_custom_disallow || ''}
              onChange={(e) => {
                const newConfig = { ...config, robots_custom_disallow: e.target.value };
                setConfig(newConfig);
                generatePreview(newConfig);
              }}
              placeholder="/private/&#10;/temp/&#10;/draft/"
              rows={3}
              className="bg-zinc-800 border-zinc-700 text-white text-sm font-mono"
            />
          </div>

          <div>
            <Label className="text-zinc-300 text-xs">自定义 robots.txt 内容（高级）</Label>
            <p className="text-[10px] text-zinc-600 mb-2">如果填写此字段，将完全替换上方配置生成的内容</p>
            <Textarea
              value={config.robots_custom_text || ''}
              onChange={(e) => {
                const newConfig = { ...config, robots_custom_text: e.target.value };
                setConfig(newConfig);
                generatePreview(newConfig);
              }}
              placeholder="User-agent: *&#10;Allow: /&#10;Disallow: /admin/&#10;&#10;Sitemap: https://example.com/sitemap.xml"
              rows={6}
              className="bg-zinc-800 border-zinc-700 text-white text-sm font-mono"
            />
          </div>

          <Button onClick={handleSave} disabled={saving} className="bg-emerald-600 hover:bg-emerald-700 text-white gap-2">
            {saving ? <Loader2 className="h-4 w-4 animate-spin" /> : <Save className="h-4 w-4" />}
            保存配置
          </Button>
        </CardContent>
      </Card>

      {/* Preview */}
      <Card className="bg-zinc-900 border-zinc-800">
        <CardHeader className="pb-3">
          <div className="flex items-center justify-between">
            <CardTitle className="text-sm text-emerald-400 flex items-center gap-2">
              <Eye className="h-4 w-4" />robots.txt 预览
            </CardTitle>
            <a href="/robots.txt" target="_blank" className="text-xs text-emerald-400 hover:underline flex items-center gap-1">
              查看 robots.txt <ExternalLink className="h-3 w-3" />
            </a>
          </div>
        </CardHeader>
        <CardContent>
          <pre className="text-xs text-zinc-300 bg-zinc-950 p-4 rounded-lg overflow-x-auto font-mono whitespace-pre-wrap">
            {preview}
          </pre>
        </CardContent>
      </Card>
    </div>
  );
}

// ==================== Page Analysis Tab ====================
function PageAnalysisTab() {
  const [articles, setArticles] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    fetch('/api/articles?limit=100')
      .then(res => res.json())
      .then(data => setArticles(Array.isArray(data) ? data : data.articles || []))
      .catch(() => toast.error('加载文章列表失败'))
      .finally(() => setLoading(false));
  }, []);

  const getSeoScore = (article: any) => {
    let score = 0;
    if (article.metaTitle) score += 25;
    if (article.metaDescription) score += 25;
    if (article.metaKeywords) score += 25;
    if (article.canonicalUrl) score += 10;
    if (article.excerpt) score += 15;
    return score;
  };

  const scoreColor = (score: number) => {
    if (score >= 80) return 'text-emerald-400';
    if (score >= 50) return 'text-amber-400';
    return 'text-red-400';
  };

  if (loading) return <div className="flex items-center justify-center py-20"><Loader2 className="h-6 w-6 animate-spin text-emerald-500" /></div>;

  return (
    <div className="space-y-4">
      <div className="text-sm text-zinc-400 mb-4">
        共 {articles.length} 篇文章，以下为SEO评分分析
      </div>
      <div className="max-h-[600px] overflow-y-auto space-y-2 custom-scrollbar">
        {articles.map((article) => {
          const score = getSeoScore(article);
          return (
            <div key={article.id} className="flex items-center gap-4 p-3 rounded-lg bg-zinc-900 border border-zinc-800 hover:border-zinc-700 transition-colors">
              <div className={`text-lg font-bold w-12 text-center ${scoreColor(score)}`}>{score}</div>
              <div className="flex-1 min-w-0">
                <p className="text-sm text-white truncate">{article.title}</p>
                <div className="flex flex-wrap gap-2 mt-1">
                  {!article.metaTitle && <Badge variant="outline" className="text-[9px] border-red-500/30 text-red-400">缺少标题</Badge>}
                  {!article.metaDescription && <Badge variant="outline" className="text-[9px] border-amber-500/30 text-amber-400">缺少描述</Badge>}
                  {!article.metaKeywords && <Badge variant="outline" className="text-[9px] border-amber-500/30 text-amber-400">缺少关键词</Badge>}
                  {!article.excerpt && <Badge variant="outline" className="text-[9px] border-zinc-600 text-zinc-400">缺少摘要</Badge>}
                  {article.noIndex && <Badge variant="outline" className="text-[9px] border-red-500/30 text-red-400">noindex</Badge>}
                  {article.noFollow && <Badge variant="outline" className="text-[9px] border-red-500/30 text-red-400">nofollow</Badge>}
                </div>
              </div>
              <Badge className={`text-[10px] ${article.published ? 'bg-emerald-500/10 text-emerald-400' : 'bg-zinc-800 text-zinc-500'}`}>
                {article.published ? '已发布' : '草稿'}
              </Badge>
            </div>
          );
        })}
      </div>
    </div>
  );
}

// ==================== Crawler Records Tab ====================
function CrawlerRecordsTab() {
  const [records, setRecords] = useState<any[]>([]);
  const [engineStats, setEngineStats] = useState<Record<string, number>>({});
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    fetch('/api/seo/crawler-records')
      .then(res => res.json())
      .then(data => {
        setRecords(data.records || []);
        setEngineStats(data.engineStats || {});
      })
      .catch(() => toast.error('加载爬虫记录失败'))
      .finally(() => setLoading(false));
  }, []);

  if (loading) return <div className="flex items-center justify-center py-20"><Loader2 className="h-6 w-6 animate-spin text-emerald-500" /></div>;

  return (
    <div className="space-y-6">
      {Object.keys(engineStats).length > 0 && (
        <Card className="bg-zinc-900 border-zinc-800">
          <CardHeader className="pb-3">
            <CardTitle className="text-sm text-emerald-400 flex items-center gap-2"><Bot className="h-4 w-4" />搜索引擎访问统计</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="flex flex-wrap gap-4">
              {Object.entries(engineStats).map(([engine, count]) => (
                <div key={engine} className="text-center">
                  <p className="text-xl font-bold text-white">{count as number}</p>
                  <p className="text-xs text-zinc-500">{engine}</p>
                </div>
              ))}
            </div>
          </CardContent>
        </Card>
      )}

      {records.length === 0 ? (
        <div className="text-center py-16">
          <Bot className="h-12 w-12 text-zinc-700 mx-auto mb-3" />
          <p className="text-zinc-500">暂无爬虫访问记录</p>
          <p className="text-zinc-600 text-xs mt-1">当搜索引擎爬虫访问您的网站时，记录将自动显示在这里</p>
        </div>
      ) : (
        <div className="max-h-96 overflow-y-auto space-y-2 custom-scrollbar">
          {records.map((record) => (
            <div key={record.id} className="flex items-center gap-4 p-3 rounded-lg bg-zinc-900 border border-zinc-800">
              <Badge variant="outline" className="text-xs border-emerald-500/30 text-emerald-400 min-w-[60px] justify-center">
                {record.engine}
              </Badge>
              <div className="flex-1 min-w-0">
                <p className="text-sm text-zinc-300 truncate">{record.url}</p>
                <p className="text-[10px] text-zinc-600 truncate">{record.userAgent}</p>
              </div>
              <span className="text-xs text-zinc-500 shrink-0">{new Date(record.timestamp).toLocaleString('zh-CN')}</span>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}

// ==================== Verification Tab ====================
function VerificationTab() {
  const [data, setData] = useState<Record<string, string>>({
    seo_google_verify: '', seo_bing_verify: '', seo_baidu_verify: '',
  });
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    fetch('/api/seo/verification')
      .then(res => res.json())
      .then(setData)
      .catch(() => toast.error('加载验证信息失败'))
      .finally(() => setLoading(false));
  }, []);

  const handleSave = async () => {
    setSaving(true);
    try {
      const res = await fetch('/api/seo/verification', {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(data),
      });
      if (res.ok) toast.success('验证信息已保存，刷新页面后生效');
      else toast.error('保存失败');
    } catch { toast.error('保存失败'); }
    finally { setSaving(false); }
  };

  if (loading) return <div className="flex items-center justify-center py-20"><Loader2 className="h-6 w-6 animate-spin text-emerald-500" /></div>;

  const engines = [
    { key: 'seo_google_verify', label: 'Google 验证码', metaName: 'google-site-verification', placeholder: 'Google Search Console 中的验证码' },
    { key: 'seo_bing_verify', label: 'Bing 验证码', metaName: 'msvalidate.01', placeholder: 'Bing Webmaster Tools 中的验证码' },
    { key: 'seo_baidu_verify', label: '百度验证码', metaName: 'baidu-site-verification', placeholder: '百度站长平台中的验证码' },
  ];

  return (
    <div className="space-y-6">
      <p className="text-sm text-zinc-400">
        在搜索引擎站长平台验证网站所有权后，将验证码粘贴到下方。系统会自动将验证标签添加到网站头部。
      </p>
      {engines.map((engine) => (
        <Card key={engine.key} className="bg-zinc-900 border-zinc-800">
          <CardContent className="p-4 space-y-2">
            <Label className="text-zinc-300 text-sm">{engine.label}</Label>
            <Input
              value={data[engine.key] || ''}
              onChange={(e) => setData(prev => ({ ...prev, [engine.key]: e.target.value }))}
              placeholder={engine.placeholder}
              className="bg-zinc-800 border-zinc-700 text-white text-sm"
            />
            {data[engine.key] && (
              <div className="p-2 rounded bg-zinc-800/50 border border-zinc-700/50">
                <p className="text-[10px] text-zinc-500">生成的 meta 标签：</p>
                <code className="text-[10px] text-emerald-400">
                  &lt;meta name=&quot;{engine.metaName}&quot; content=&quot;{data[engine.key]}&quot; /&gt;
                </code>
              </div>
            )}
          </CardContent>
        </Card>
      ))}
      <Button onClick={handleSave} disabled={saving} className="bg-emerald-600 hover:bg-emerald-700 text-white gap-2">
        {saving ? <Loader2 className="h-4 w-4 animate-spin" /> : <Save className="h-4 w-4" />}
        保存验证信息
      </Button>
    </div>
  );
}

// ==================== Social Media Tab ====================
function SocialTab() {
  const [data, setData] = useState<Record<string, string>>({});
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    fetch('/api/seo/social')
      .then(res => res.json())
      .then(setData)
      .catch(() => toast.error('加载社交媒体设置失败'))
      .finally(() => setLoading(false));
  }, []);

  const handleSave = async () => {
    setSaving(true);
    try {
      const res = await fetch('/api/seo/social', {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(data),
      });
      if (res.ok) toast.success('社交媒体设置已保存');
      else toast.error('保存失败');
    } catch { toast.error('保存失败'); }
    finally { setSaving(false); }
  };

  if (loading) return <div className="flex items-center justify-center py-20"><Loader2 className="h-6 w-6 animate-spin text-emerald-500" /></div>;

  const fields = [
    { key: 'social_twitter', label: 'Twitter / X', placeholder: 'https://twitter.com/username' },
    { key: 'social_github', label: 'GitHub', placeholder: 'https://github.com/username' },
    { key: 'social_weibo', label: '微博', placeholder: 'https://weibo.com/username' },
    { key: 'social_wechat', label: '微信公众号', placeholder: '公众号名称或微信号' },
    { key: 'social_linkedin', label: 'LinkedIn', placeholder: 'https://linkedin.com/in/username' },
  ];

  const ogFields = [
    { key: 'og_default_image', label: '默认分享图片', placeholder: 'https://example.com/og-image.png' },
    { key: 'og_default_type', label: '默认OG类型', placeholder: 'website' },
  ];

  return (
    <div className="space-y-6">
      <Card className="bg-zinc-900 border-zinc-800">
        <CardHeader className="pb-3">
          <CardTitle className="text-sm text-emerald-400 flex items-center gap-2"><Users className="h-4 w-4" />社交媒体链接</CardTitle>
        </CardHeader>
        <CardContent className="space-y-4">
          {fields.map((field) => (
            <div key={field.key}>
              <Label className="text-zinc-300 text-xs">{field.label}</Label>
              <Input
                value={data[field.key] || ''}
                onChange={(e) => setData(prev => ({ ...prev, [field.key]: e.target.value }))}
                placeholder={field.placeholder}
                className="bg-zinc-800 border-zinc-700 text-white text-sm mt-1"
              />
            </div>
          ))}
        </CardContent>
      </Card>

      <Card className="bg-zinc-900 border-zinc-800">
        <CardHeader className="pb-3">
          <CardTitle className="text-sm text-emerald-400 flex items-center gap-2"><Globe className="h-4 w-4" />Open Graph 默认设置</CardTitle>
        </CardHeader>
        <CardContent className="space-y-4">
          {ogFields.map((field) => (
            <div key={field.key}>
              <Label className="text-zinc-300 text-xs">{field.label}</Label>
              <Input
                value={data[field.key] || ''}
                onChange={(e) => setData(prev => ({ ...prev, [field.key]: e.target.value }))}
                placeholder={field.placeholder}
                className="bg-zinc-800 border-zinc-700 text-white text-sm mt-1"
              />
            </div>
          ))}
        </CardContent>
      </Card>

      <Button onClick={handleSave} disabled={saving} className="bg-emerald-600 hover:bg-emerald-700 text-white gap-2">
        {saving ? <Loader2 className="h-4 w-4 animate-spin" /> : <Save className="h-4 w-4" />}
        保存社交媒体设置
      </Button>

      {/* Open Graph Preview Card */}
      <Card className="bg-zinc-900 border-zinc-800">
        <CardHeader className="pb-3">
          <CardTitle className="text-sm text-emerald-400 flex items-center gap-2">
            <Image className="h-4 w-4" alt="" />Open Graph 分享预览
          </CardTitle>
          <CardDescription className="text-zinc-500 text-xs">
            模拟网站在社交平台上分享时的显示效果
          </CardDescription>
        </CardHeader>
        <CardContent className="space-y-6">
          {/* Facebook/General OG Preview */}
          <div>
            <p className="text-xs text-zinc-500 mb-2 flex items-center gap-1.5"><Share2 className="h-3 w-3" />Facebook / 通用分享预览</p>
            <div className="rounded-lg border border-zinc-700 overflow-hidden bg-zinc-800/50 max-w-md">
              {data.og_default_image ? (
                <div className="aspect-[1.91/1] bg-zinc-700 overflow-hidden">
                  <img src={data.og_default_image} alt="OG Preview" className="w-full h-full object-cover" onError={(e) => { (e.target as HTMLImageElement).style.display = 'none'; }} />
                </div>
              ) : (
                <div className="aspect-[1.91/1] bg-zinc-700/50 flex items-center justify-center">
                  <Image className="h-8 w-8 text-zinc-600" alt="" />
                </div>
              )}
              <div className="p-3 space-y-1">
                <p className="text-[10px] text-zinc-500 uppercase">{data.org_url || 'example.com'}</p>
                <p className="text-sm font-medium text-white line-clamp-2">{data.site_name || data.org_name || '网站名称'}</p>
                <p className="text-xs text-zinc-400 line-clamp-2">{data.org_description || '网站描述将显示在这里...'}</p>
              </div>
            </div>
          </div>

          {/* Twitter Card Preview */}
          <div>
            <p className="text-xs text-zinc-500 mb-2 flex items-center gap-1.5"><Share2 className="h-3 w-3" />Twitter Card 预览</p>
            <div className="rounded-xl border border-zinc-700 overflow-hidden bg-zinc-800/50 max-w-md">
              {data.og_default_image ? (
                <div className="aspect-[2/1] bg-zinc-700 overflow-hidden">
                  <img src={data.og_default_image} alt="Twitter Preview" className="w-full h-full object-cover" onError={(e) => { (e.target as HTMLImageElement).style.display = 'none'; }} />
                </div>
              ) : (
                <div className="aspect-[2/1] bg-zinc-700/50 flex items-center justify-center">
                  <Image className="h-8 w-8 text-zinc-600" alt="" />
                </div>
              )}
              <div className="p-3 space-y-1">
                <p className="text-sm font-medium text-white line-clamp-1">{data.site_name || data.org_name || '网站名称'}</p>
                <p className="text-xs text-zinc-400 line-clamp-2">{data.org_description || '网站描述将显示在这里...'}</p>
                <p className="text-[10px] text-zinc-600">{data.org_url || 'example.com'}</p>
              </div>
            </div>
          </div>
        </CardContent>
      </Card>
    </div>
  );
}

// ==================== Structured Data Tab ====================
function StructuredDataTab() {
  const [data, setData] = useState<Record<string, string>>({});
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    fetch('/api/seo/structured-data')
      .then(res => res.json())
      .then(setData)
      .catch(() => toast.error('加载结构化数据设置失败'))
      .finally(() => setLoading(false));
  }, []);

  const handleSave = async () => {
    setSaving(true);
    try {
      const res = await fetch('/api/seo/structured-data', {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(data),
      });
      if (res.ok) toast.success('结构化数据设置已保存');
      else toast.error('保存失败');
    } catch { toast.error('保存失败'); }
    finally { setSaving(false); }
  };

  const generatePreview = () => {
    const type = data.structured_data_type || 'Organization';
    const schema: any = { '@context': 'https://schema.org', '@type': type };
    if (type === 'Organization') {
      schema.name = data.org_name || '网站名称';
      if (data.org_url) schema.url = data.org_url;
      if (data.org_logo) schema.logo = data.org_logo;
      if (data.org_description) schema.description = data.org_description;
    } else if (type === 'WebSite') {
      schema.name = data.org_name || '网站名称';
      if (data.org_url) schema.url = data.org_url;
    } else if (type === 'Person') {
      schema.name = data.org_name || '姓名';
      if (data.org_url) schema.url = data.org_url;
    }
    return JSON.stringify(schema, null, 2);
  };

  if (loading) return <div className="flex items-center justify-center py-20"><Loader2 className="h-6 w-6 animate-spin text-emerald-500" /></div>;

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <Label className="text-zinc-300 text-sm">启用结构化数据</Label>
        <Switch
          checked={data.structured_data_enabled === 'true'}
          onCheckedChange={(checked) => setData(prev => ({ ...prev, structured_data_enabled: checked ? 'true' : 'false' }))}
        />
      </div>
      <Card className="bg-zinc-900 border-zinc-800">
        <CardHeader className="pb-3">
          <CardTitle className="text-sm text-emerald-400 flex items-center gap-2"><Code className="h-4 w-4" />结构化数据配置</CardTitle>
        </CardHeader>
        <CardContent className="space-y-4">
          <div>
            <Label className="text-zinc-300 text-xs">数据类型</Label>
            <select
              value={data.structured_data_type || 'Organization'}
              onChange={(e) => setData(prev => ({ ...prev, structured_data_type: e.target.value }))}
              className="w-full rounded-md bg-zinc-800 border border-zinc-700 text-white px-3 py-2 text-sm mt-1"
            >
              <option value="Organization">组织 (Organization)</option>
              <option value="WebSite">网站 (WebSite)</option>
              <option value="Person">个人 (Person)</option>
            </select>
          </div>
          <div>
            <Label className="text-zinc-300 text-xs">名称</Label>
            <Input value={data.org_name || ''} onChange={(e) => setData(prev => ({ ...prev, org_name: e.target.value }))} placeholder="组织或网站名称" className="bg-zinc-800 border-zinc-700 text-white text-sm mt-1" />
          </div>
          <div>
            <Label className="text-zinc-300 text-xs">网站URL</Label>
            <Input value={data.org_url || ''} onChange={(e) => setData(prev => ({ ...prev, org_url: e.target.value }))} placeholder="https://example.com" className="bg-zinc-800 border-zinc-700 text-white text-sm mt-1" />
          </div>
          <div>
            <Label className="text-zinc-300 text-xs">Logo URL</Label>
            <Input value={data.org_logo || ''} onChange={(e) => setData(prev => ({ ...prev, org_logo: e.target.value }))} placeholder="https://example.com/logo.png" className="bg-zinc-800 border-zinc-700 text-white text-sm mt-1" />
          </div>
          <div>
            <Label className="text-zinc-300 text-xs">描述</Label>
            <Textarea value={data.org_description || ''} onChange={(e) => setData(prev => ({ ...prev, org_description: e.target.value }))} placeholder="组织或网站描述" rows={2} className="bg-zinc-800 border-zinc-700 text-white text-sm mt-1" />
          </div>
        </CardContent>
      </Card>
      <Card className="bg-zinc-900 border-zinc-800">
        <CardHeader className="pb-3">
          <div className="flex items-center justify-between">
            <CardTitle className="text-sm text-emerald-400">JSON-LD 预览</CardTitle>
            <Button
              variant="ghost"
              size="sm"
              onClick={() => { navigator.clipboard.writeText(generatePreview()); toast.success('已复制到剪贴板'); }}
              className="text-xs text-zinc-400 hover:text-emerald-400 gap-1"
            >
              <Copy className="h-3.5 w-3.5" />复制代码
            </Button>
          </div>
        </CardHeader>
        <CardContent>
          <pre className="text-xs text-zinc-300 bg-zinc-950 p-4 rounded-lg overflow-x-auto font-mono">{generatePreview()}</pre>
        </CardContent>
      </Card>

      {/* Structured Data Testing */}
      <Card className="bg-zinc-900 border-zinc-800">
        <CardHeader className="pb-3">
          <CardTitle className="text-sm text-emerald-400 flex items-center gap-2">
            <Code className="h-4 w-4" />结构化数据测试
          </CardTitle>
          <CardDescription className="text-zinc-500 text-xs">
            使用在线工具验证结构化数据的正确性
          </CardDescription>
        </CardHeader>
        <CardContent>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
            <a href="https://search.google.com/test/rich-results" target="_blank" rel="noopener noreferrer" className="block">
              <div className="p-4 rounded-lg border border-blue-500/30 bg-blue-500/5 hover:bg-blue-500/10 transition-colors">
                <Globe className="h-5 w-5 text-blue-400 mb-2" />
                <p className="text-sm font-medium text-blue-400">Google 富媒体结果测试</p>
                <p className="text-[10px] text-zinc-500 mt-1">测试 Google 是否能正确解析结构化数据</p>
              </div>
            </a>
            <a href="https://validator.schema.org/" target="_blank" rel="noopener noreferrer" className="block">
              <div className="p-4 rounded-lg border border-emerald-500/30 bg-emerald-500/5 hover:bg-emerald-500/10 transition-colors">
                <Code className="h-5 w-5 text-emerald-400 mb-2" />
                <p className="text-sm font-medium text-emerald-400">Schema.org 验证器</p>
                <p className="text-[10px] text-zinc-500 mt-1">验证 JSON-LD 结构化数据格式</p>
              </div>
            </a>
          </div>
        </CardContent>
      </Card>
      <Button onClick={handleSave} disabled={saving} className="bg-emerald-600 hover:bg-emerald-700 text-white gap-2">
        {saving ? <Loader2 className="h-4 w-4 animate-spin" /> : <Save className="h-4 w-4" />}
        保存结构化数据设置
      </Button>
    </div>
  );
}

// ==================== Canonical Links Tab ====================
function CanonicalTab() {
  const [articles, setArticles] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [editUrl, setEditUrl] = useState('');
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    fetch('/api/seo/canonical')
      .then(res => res.json())
      .then(data => setArticles(data.all || []))
      .catch(() => toast.error('加载规范链接失败'))
      .finally(() => setLoading(false));
  }, []);

  const handleSave = async (articleId: string) => {
    setSaving(true);
    try {
      const res = await fetch('/api/seo/canonical', {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ articleId, canonicalUrl: editUrl }),
      });
      if (res.ok) {
        toast.success('规范链接已更新');
        setArticles(prev => prev.map(a => a.id === articleId ? { ...a, canonicalUrl: editUrl || null } : a));
        setEditingId(null);
      } else toast.error('保存失败');
    } catch { toast.error('保存失败'); }
    finally { setSaving(false); }
  };

  if (loading) return <div className="flex items-center justify-center py-20"><Loader2 className="h-6 w-6 animate-spin text-emerald-500" /></div>;

  const publishedArticles = articles.filter(a => a.published);

  return (
    <div className="space-y-4">
      <p className="text-sm text-zinc-400">
        规范链接（Canonical URL）用于告诉搜索引擎页面的首选版本，避免重复内容问题。共 {publishedArticles.length} 篇已发布文章。
      </p>
      <div className="max-h-[600px] overflow-y-auto space-y-2 custom-scrollbar">
        {publishedArticles.map((article) => (
          <div key={article.id} className="flex items-center gap-3 p-3 rounded-lg bg-zinc-900 border border-zinc-800">
            <Link2 className="h-4 w-4 text-zinc-500 shrink-0" />
            <div className="flex-1 min-w-0">
              <p className="text-sm text-white truncate">{article.title}</p>
              {editingId === article.id ? (
                <div className="flex items-center gap-2 mt-2">
                  <Input value={editUrl} onChange={(e) => setEditUrl(e.target.value)} placeholder="https://example.com/article" className="bg-zinc-800 border-zinc-700 text-white text-xs h-8" />
                  <Button size="sm" onClick={() => handleSave(article.id)} disabled={saving} className="bg-emerald-600 text-white text-xs h-8">保存</Button>
                  <Button size="sm" variant="ghost" onClick={() => setEditingId(null)} className="text-zinc-400 text-xs h-8">取消</Button>
                </div>
              ) : (
                <p className="text-xs text-zinc-500 truncate mt-0.5">{article.canonicalUrl || '未设置'}</p>
              )}
            </div>
            {editingId !== article.id && (
              <Button variant="ghost" size="sm" onClick={() => { setEditingId(article.id); setEditUrl(article.canonicalUrl || ''); }} className="text-zinc-500 text-xs shrink-0">编辑</Button>
            )}
          </div>
        ))}
      </div>
    </div>
  );
}

// ==================== Main SEO Page ====================
export default function SEOToolkitPage() {
  const { data: session, status } = useSession();
  const router = useRouter();

  useEffect(() => {
    if (status === 'unauthenticated') router.push('/admin/login');
  }, [status, router]);

  if (status === 'loading') {
    return <div className="min-h-screen bg-zinc-950 flex items-center justify-center"><div className="animate-spin w-10 h-10 border-2 border-emerald-500 border-t-transparent rounded-full" /></div>;
  }

  return (
    <AdminLayoutInner activeItem="seo">
      <div className="p-4 md:p-8 space-y-6">
        {/* Header */}
        <div className="flex items-center gap-3">
          <div className="w-10 h-10 rounded-xl bg-emerald-500/10 border border-emerald-500/20 flex items-center justify-center">
            <Search className="h-5 w-5 text-emerald-400" />
          </div>
          <div>
            <h1 className="text-xl font-bold text-white">SEO 工具集</h1>
            <p className="text-sm text-zinc-500">搜索引擎优化工具，提升网站在搜索结果中的可见性</p>
          </div>
        </div>

        {/* Tabs */}
        <Tabs defaultValue="overview" className="space-y-6">
          <TabsList className="bg-zinc-900 border border-zinc-800 flex-wrap h-auto gap-1 p-1">
            <TabsTrigger value="overview" className="text-xs gap-1 data-[state=active]:bg-emerald-500/10 data-[state=active]:text-emerald-400">
              <Shield className="h-3.5 w-3.5" />概览
            </TabsTrigger>
            <TabsTrigger value="indexnow" className="text-xs gap-1 data-[state=active]:bg-emerald-500/10 data-[state=active]:text-emerald-400">
              <Zap className="h-3.5 w-3.5" />IndexNow
            </TabsTrigger>
            <TabsTrigger value="sitemap" className="text-xs gap-1 data-[state=active]:bg-emerald-500/10 data-[state=active]:text-emerald-400">
              <Map className="h-3.5 w-3.5" />站点地图
            </TabsTrigger>
            <TabsTrigger value="robots" className="text-xs gap-1 data-[state=active]:bg-emerald-500/10 data-[state=active]:text-emerald-400">
              <FileText className="h-3.5 w-3.5" />robots.txt
            </TabsTrigger>
            <TabsTrigger value="analysis" className="text-xs gap-1 data-[state=active]:bg-emerald-500/10 data-[state=active]:text-emerald-400">
              <BarChart3 className="h-3.5 w-3.5" />页面分析
            </TabsTrigger>
            <TabsTrigger value="crawler" className="text-xs gap-1 data-[state=active]:bg-emerald-500/10 data-[state=active]:text-emerald-400">
              <Bot className="h-3.5 w-3.5" />爬虫记录
            </TabsTrigger>
            <TabsTrigger value="verification" className="text-xs gap-1 data-[state=active]:bg-emerald-500/10 data-[state=active]:text-emerald-400">
              <CheckCircle2 className="h-3.5 w-3.5" />搜索引擎验证
            </TabsTrigger>
            <TabsTrigger value="social" className="text-xs gap-1 data-[state=active]:bg-emerald-500/10 data-[state=active]:text-emerald-400">
              <Users className="h-3.5 w-3.5" />社交媒体
            </TabsTrigger>
            <TabsTrigger value="structured" className="text-xs gap-1 data-[state=active]:bg-emerald-500/10 data-[state=active]:text-emerald-400">
              <Code className="h-3.5 w-3.5" />结构化数据
            </TabsTrigger>
            <TabsTrigger value="canonical" className="text-xs gap-1 data-[state=active]:bg-emerald-500/10 data-[state=active]:text-emerald-400">
              <Link2 className="h-3.5 w-3.5" />规范链接
            </TabsTrigger>
            <TabsTrigger value="redirects" className="text-xs gap-1 data-[state=active]:bg-emerald-500/10 data-[state=active]:text-emerald-400">
              <ArrowRight className="h-3.5 w-3.5" />重定向管理
            </TabsTrigger>
          </TabsList>

          <TabsContent value="overview"><OverviewTab /></TabsContent>
          <TabsContent value="indexnow"><IndexNowTab /></TabsContent>
          <TabsContent value="sitemap"><SitemapTab /></TabsContent>
          <TabsContent value="robots"><RobotsTab /></TabsContent>
          <TabsContent value="analysis"><PageAnalysisTab /></TabsContent>
          <TabsContent value="crawler"><CrawlerRecordsTab /></TabsContent>
          <TabsContent value="verification"><VerificationTab /></TabsContent>
          <TabsContent value="social"><SocialTab /></TabsContent>
          <TabsContent value="structured"><StructuredDataTab /></TabsContent>
          <TabsContent value="canonical"><CanonicalTab /></TabsContent>
          <TabsContent value="redirects">
            <div className="text-center py-16">
              <ArrowRight className="h-12 w-12 text-zinc-700 mx-auto mb-3" />
              <p className="text-zinc-400 mb-4">重定向管理已移至独立页面</p>
              <Button onClick={() => router.push('/admin/redirects')} className="bg-emerald-600 hover:bg-emerald-700 text-white gap-2">
                前往重定向管理 <ChevronRight className="h-4 w-4" />
              </Button>
            </div>
          </TabsContent>
        </Tabs>
      </div>
    </AdminLayoutInner>
  );
}
