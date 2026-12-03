'use client';

import { useState, useEffect } from 'react';
import { useSession } from 'next-auth/react';
import { useRouter } from 'next/navigation';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Textarea } from '@/components/ui/textarea';
import { Card, CardContent } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter, DialogDescription } from '@/components/ui/dialog';
import { AlertDialog, AlertDialogAction, AlertDialogCancel, AlertDialogContent, AlertDialogDescription, AlertDialogFooter, AlertDialogHeader, AlertDialogTitle } from '@/components/ui/alert-dialog';
import { Switch } from '@/components/ui/switch';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { AdminLayoutInner } from '@/components/admin/admin-layout';
import { motion, AnimatePresence } from 'framer-motion';
import { toast } from 'sonner';
import { apiGet, apiPost, apiPut, apiDelete } from '@/lib/api-client';
import {
  Puzzle, Plus, Settings, Info, Power, Package, Code,
  BarChart3, Database, Download, Search, Loader2, Shield,
  FileCode2, Calculator, ExternalLink, Trash2, Sparkles,
  Filter, ArrowUpDown, CheckCircle2, XCircle, Globe,
  BookOpen, Code2, Zap, Upload,
} from 'lucide-react';

// ========== Icon Mapping ==========
const iconMap: Record<string, React.ComponentType<{ className?: string }>> = {
  FileCode2,
  Calculator,
  BarChart3,
  Code,
  Search,
  Shield,
  Sparkles,
  Database,
  Download,
  Puzzle,
  Globe,
  Package,
};

// ========== Types ==========
interface PluginData {
  id: string;
  name: string;
  displayName: string;
  description: string | null;
  version: string;
  author: string | null;
  homepage: string | null;
  icon: string | null;
  enabled: boolean;
  sortOrder: number;
  config: string | null;
  settings: string | null;
  createdAt: string;
  updatedAt: string;
}

interface SettingField {
  key: string;
  label: string;
  type: 'switch' | 'number' | 'text' | 'select';
  value: string;
  options?: { label: string; value: string }[];
}

// ========== Default plugins to seed ==========
const DEFAULT_PLUGINS: Omit<PluginData, 'id' | 'createdAt' | 'updatedAt'>[] = [
  {
    name: 'markdown-enhance',
    displayName: 'Markdown增强',
    description: '增强Markdown渲染功能，支持GFM、脚注、任务列表等扩展语法',
    version: '1.2.0',
    author: '系统内置',
    homepage: null,
    icon: 'FileCode2',
    enabled: true,
    sortOrder: 0,
    config: JSON.stringify({ gfm: true, footnotes: true, taskLists: true }),
    settings: JSON.stringify([
      { key: 'gfm', label: 'GFM语法支持', type: 'switch', value: 'true' },
      { key: 'footnotes', label: '脚注支持', type: 'switch', value: 'true' },
      { key: 'taskLists', label: '任务列表', type: 'switch', value: 'true' },
    ]),
  },
  {
    name: 'katex-math',
    displayName: 'KaTeX数学公式',
    description: '基于KaTeX的数学公式渲染，支持LaTeX语法，行内和块级公式显示',
    version: '1.1.0',
    author: '系统内置',
    homepage: null,
    icon: 'Calculator',
    enabled: true,
    sortOrder: 1,
    config: JSON.stringify({ engine: 'katex', lineNumbers: false }),
    settings: JSON.stringify([
      { key: 'engine', label: '渲染引擎', type: 'select', value: 'katex', options: [{ label: 'KaTeX', value: 'katex' }, { label: 'MathJax', value: 'mathjax' }] },
      { key: 'lineNumbers', label: '显示行号', type: 'switch', value: 'false' },
    ]),
  },
  {
    name: 'mermaid-chart',
    displayName: 'Mermaid图表',
    description: '集成Mermaid图表渲染，支持流程图、时序图、甘特图等多种图表类型',
    version: '1.3.0',
    author: '系统内置',
    homepage: null,
    icon: 'BarChart3',
    enabled: true,
    sortOrder: 2,
    config: JSON.stringify({ theme: 'default' }),
    settings: JSON.stringify([
      { key: 'theme', label: '图表主题', type: 'select', value: 'default', options: [{ label: '默认', value: 'default' }, { label: '暗色', value: 'dark' }, { label: '森林', value: 'forest' }] },
    ]),
  },
  {
    name: 'code-highlight',
    displayName: '代码高亮增强',
    description: '基于highlight.js的代码语法高亮，支持200+编程语言和多种主题风格',
    version: '2.0.1',
    author: '系统内置',
    homepage: null,
    icon: 'Code',
    enabled: true,
    sortOrder: 3,
    config: JSON.stringify({ theme: 'tomorrow', lineNumbers: true }),
    settings: JSON.stringify([
      { key: 'theme', label: '高亮主题', type: 'select', value: 'tomorrow', options: [{ label: 'Tomorrow', value: 'tomorrow' }, { label: 'Monokai', value: 'monokai' }, { label: 'GitHub', value: 'github' }] },
      { key: 'lineNumbers', label: '显示行号', type: 'switch', value: 'true' },
    ]),
  },
  {
    name: 'seo-tools',
    displayName: 'SEO工具集',
    description: '搜索引擎优化工具集，包括sitemap生成、meta标签管理、结构化数据支持等',
    version: '1.2.0',
    author: '系统内置',
    homepage: null,
    icon: 'Search',
    enabled: true,
    sortOrder: 4,
    config: JSON.stringify({ autoSitemap: true, seoAnalysis: true }),
    settings: JSON.stringify([
      { key: 'autoSitemap', label: '自动生成Sitemap', type: 'switch', value: 'true' },
      { key: 'seoAnalysis', label: 'SEO分析', type: 'switch', value: 'true' },
    ]),
  },
  {
    name: 'anti-spam',
    displayName: '评论反垃圾',
    description: '智能评论反垃圾系统，支持关键词过滤、IP黑名单、垃圾评分自动标记',
    version: '1.0.0',
    author: '系统内置',
    homepage: null,
    icon: 'Shield',
    enabled: true,
    sortOrder: 5,
    config: JSON.stringify({ threshold: 7, autoBlock: true }),
    settings: JSON.stringify([
      { key: 'threshold', label: '垃圾评分阈值', type: 'number', value: '7' },
      { key: 'autoBlock', label: '自动标记垃圾', type: 'switch', value: 'true' },
    ]),
  },
  {
    name: 'ai-assistant',
    displayName: 'AI助手',
    description: 'AI智能助手，支持内容生成、智能摘要、SEO建议等AI驱动功能',
    version: '1.0.0',
    author: '系统内置',
    homepage: null,
    icon: 'Sparkles',
    enabled: true,
    sortOrder: 6,
    config: JSON.stringify({ autoSummary: true, seoSuggest: true }),
    settings: JSON.stringify([
      { key: 'autoSummary', label: '自动摘要生成', type: 'switch', value: 'true' },
      { key: 'seoSuggest', label: 'SEO建议', type: 'switch', value: 'true' },
    ]),
  },
];

export default function AdminPluginsPage() {
  const { data: session, status } = useSession();
  const router = useRouter();

  const [plugins, setPlugins] = useState<PluginData[]>([]);
  const [loading, setLoading] = useState(true);
  const [searchQuery, setSearchQuery] = useState('');
  const [filterStatus, setFilterStatus] = useState<'all' | 'enabled' | 'disabled'>('all');
  const [sortBy, setSortBy] = useState<'name' | 'status' | 'sortOrder'>('sortOrder');
  const [mainTab, setMainTab] = useState('plugins');

  // Dialogs
  const [showInstall, setShowInstall] = useState(false);
  const [showUpload, setShowUpload] = useState(false);
  const [uploadLoading, setUploadLoading] = useState(false);
  const [showDetail, setShowDetail] = useState(false);
  const [showSettings, setShowSettings] = useState(false);
  const [showDeleteConfirm, setShowDeleteConfirm] = useState(false);
  const [selectedPlugin, setSelectedPlugin] = useState<PluginData | null>(null);

  // Install form
  const [installForm, setInstallForm] = useState({
    name: '',
    displayName: '',
    description: '',
    version: '1.0.0',
    author: '',
    homepage: '',
    icon: 'Puzzle',
  });
  const [installLoading, setInstallLoading] = useState(false);

  // Settings state
  const [editingSettings, setEditingSettings] = useState<SettingField[]>([]);
  const [togglingId, setTogglingId] = useState<string | null>(null);

  // Refresh plugin list
  const fetchPlugins = async () => {
    const result = await apiGet<PluginData[]>('/api/plugins');
    if (result.ok && result.data) {
      setPlugins(result.data);
    }
  };

  // Initialize: seed defaults if empty, then fetch plugins
  useEffect(() => {
    if (status !== 'authenticated') return;

    let cancelled = false;

    async function init() {
      setLoading(true);
      const checkResult = await apiGet<PluginData[]>('/api/plugins');
      if (cancelled) return;

      if (checkResult.ok && checkResult.data && checkResult.data.length === 0) {
        for (const plugin of DEFAULT_PLUGINS) {
          await apiPost('/api/plugins', plugin);
          if (cancelled) return;
        }
      }

      const result = await apiGet<PluginData[]>('/api/plugins');
      if (cancelled) return;

      if (result.ok && result.data) {
        setPlugins(result.data);
      }
      setLoading(false);
    }

    init();
    return () => { cancelled = true; };
  }, [status]);

  // Auth guards
  if (status === 'unauthenticated') {
    router.push('/admin/login');
  }
  if (status === 'loading' || !session) {
    return (
      <div className="min-h-screen bg-zinc-950 flex items-center justify-center">
        <div className="animate-spin w-8 h-8 border-2 border-emerald-500 border-t-transparent rounded-full" />
      </div>
    );
  }

  // ========== Handlers ==========

  const togglePlugin = async (plugin: PluginData) => {
    const newEnabled = !plugin.enabled;
    setTogglingId(plugin.id);
    const result = await apiPut(`/api/plugins/${plugin.id}`, { enabled: newEnabled });
    setTogglingId(null);
    if (result.ok) {
      setPlugins(prev => prev.map(p => p.id === plugin.id ? { ...p, enabled: newEnabled } : p));
      toast.success(newEnabled ? `已启用「${plugin.displayName}」— 操作已记录到系统日志` : `已禁用「${plugin.displayName}」— 操作已记录到系统日志`);
    } else {
      toast.error(result.error || '操作失败');
    }
  };

  const handleInstall = async () => {
    if (!installForm.name.trim() || !installForm.displayName.trim()) {
      toast.error('插件标识和显示名称为必填项');
      return;
    }
    setInstallLoading(true);
    const result = await apiPost('/api/plugins', {
      name: installForm.name,
      displayName: installForm.displayName,
      description: installForm.description || null,
      version: installForm.version || '1.0.0',
      author: installForm.author || null,
      homepage: installForm.homepage || null,
      icon: installForm.icon || null,
      enabled: false,
    });
    setInstallLoading(false);
    if (result.ok) {
      toast.success('插件安装成功');
      setShowInstall(false);
      setInstallForm({ name: '', displayName: '', description: '', version: '1.0.0', author: '', homepage: '', icon: 'Puzzle' });
      fetchPlugins();
    } else {
      toast.error(result.error || '安装失败');
    }
  };

  const handleDelete = async () => {
    if (!selectedPlugin) return;
    const result = await apiDelete(`/api/plugins/${selectedPlugin.id}`);
    if (result.ok) {
      toast.success(`已卸载「${selectedPlugin.displayName}」— 操作已记录到系统日志`);
      setShowDeleteConfirm(false);
      setSelectedPlugin(null);
      setShowDetail(false);
      fetchPlugins();
    } else {
      toast.error(result.error || '卸载失败');
    }
  };

  const parseSettings = (settingsJson: string | null): SettingField[] => {
    if (!settingsJson) return [];
    try {
      return JSON.parse(settingsJson);
    } catch {
      return [];
    }
  };

  const parseConfig = (configJson: string | null): Record<string, unknown> => {
    if (!configJson) return {};
    try {
      return JSON.parse(configJson);
    } catch {
      return {};
    }
  };

  const openSettings = (plugin: PluginData) => {
    setSelectedPlugin(plugin);
    const schema = parseSettings(plugin.settings);
    const config = parseConfig(plugin.config);
    const merged: SettingField[] = schema.map((field: SettingField) => ({
      ...field,
      value: config[field.key] !== undefined ? String(config[field.key]) : field.value,
    }));
    setEditingSettings(merged);
    setShowSettings(true);
  };

  const saveSettings = async () => {
    if (!selectedPlugin) return;
    const configObj: Record<string, unknown> = {};
    for (const field of editingSettings) {
      if (field.type === 'switch') {
        configObj[field.key] = field.value === 'true';
      } else if (field.type === 'number') {
        configObj[field.key] = Number(field.value);
      } else {
        configObj[field.key] = field.value;
      }
    }
    const result = await apiPut(`/api/plugins/${selectedPlugin.id}`, { config: configObj });
    if (result.ok) {
      toast.success('插件设置已保存');
      setShowSettings(false);
      fetchPlugins();
    } else {
      toast.error(result.error || '保存失败');
    }
  };

  // ========== Filtering & Sorting ==========

  const filteredPlugins = plugins
    .filter(p => {
      if (filterStatus === 'enabled' && !p.enabled) return false;
      if (filterStatus === 'disabled' && p.enabled) return false;
      if (searchQuery) {
        const q = searchQuery.toLowerCase();
        return (
          p.name.toLowerCase().includes(q) ||
          p.displayName.toLowerCase().includes(q) ||
          (p.description || '').toLowerCase().includes(q) ||
          (p.author || '').toLowerCase().includes(q)
        );
      }
      return true;
    })
    .sort((a, b) => {
      if (sortBy === 'name') return a.displayName.localeCompare(b.displayName, 'zh');
      if (sortBy === 'status') return (a.enabled === b.enabled) ? 0 : a.enabled ? -1 : 1;
      return a.sortOrder - b.sortOrder;
    });

  const enabledCount = plugins.filter(p => p.enabled).length;
  const disabledCount = plugins.filter(p => !p.enabled).length;

  // ========== Render ==========

  const renderPluginCard = (plugin: PluginData, idx: number) => {
    const IconComp = (plugin.icon && iconMap[plugin.icon]) || Puzzle;
    const isBuiltIn = plugin.author === '系统内置';
    const hasSettings = !!plugin.settings;

    return (
      <motion.div
        key={plugin.id}
        initial={{ opacity: 0, y: 10 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ delay: idx * 0.04 }}
      >
        <Card className={`bg-zinc-900 border-zinc-800 transition-all hover:border-zinc-700 ${!plugin.enabled ? 'opacity-60' : 'hover:border-emerald-500/30'}`}>
          <CardContent className="p-4 md:p-5">
            <div className="flex items-start gap-3 md:gap-4">
              {/* Icon with status indicator */}
              <div className="relative">
                <div className={`w-10 h-10 md:w-12 md:h-12 rounded-xl flex items-center justify-center shrink-0 transition-colors ${
                  plugin.enabled
                    ? 'bg-emerald-500/10 text-emerald-400'
                    : 'bg-zinc-800 text-zinc-500'
                }`}>
                  <IconComp className="h-5 w-5 md:h-6 md:w-6" />
                </div>
                {/* Status dot */}
                <div className={`absolute -top-1 -right-1 w-3.5 h-3.5 rounded-full border-2 border-zinc-900 ${
                  plugin.enabled ? 'bg-emerald-500' : 'bg-zinc-600'
                }`} title={plugin.enabled ? '已启用' : '已禁用'}>
                  {togglingId === plugin.id && (
                    <Loader2 className="h-2 w-2 absolute inset-0.5 animate-spin text-white" />
                  )}
                </div>
              </div>

              {/* Info */}
              <div className="flex-1 min-w-0">
                <div className="flex items-center gap-2 flex-wrap">
                  <h3 className="font-semibold text-sm md:text-base text-white">{plugin.displayName}</h3>
                  <Badge variant="outline" className="text-[10px] border-zinc-700 text-zinc-400">
                    v{plugin.version}
                  </Badge>
                  {isBuiltIn && (
                    <Badge variant="outline" className="text-[10px] border-amber-500/20 text-amber-400">
                      <Shield className="h-2.5 w-2.5 mr-0.5" />
                      内置
                    </Badge>
                  )}
                  {plugin.enabled ? (
                    <Badge variant="outline" className="text-[10px] border-emerald-500/20 text-emerald-400">
                      <CheckCircle2 className="h-2.5 w-2.5 mr-0.5" />
                      已启用
                    </Badge>
                  ) : (
                    <Badge variant="outline" className="text-[10px] border-zinc-700 text-zinc-500">
                      <XCircle className="h-2.5 w-2.5 mr-0.5" />
                      已禁用
                    </Badge>
                  )}
                </div>
                <p className="text-xs md:text-sm text-zinc-400 mt-1 line-clamp-2">{plugin.description || '暂无描述'}</p>
                <p className="text-xs text-zinc-600 mt-1.5">
                  {plugin.author && `作者：${plugin.author}`}
                  {plugin.author && plugin.homepage && ' · '}
                  {plugin.homepage && (
                    <a href={plugin.homepage} target="_blank" rel="noopener noreferrer" className="text-emerald-500 hover:underline inline-flex items-center gap-0.5">
                      主页 <ExternalLink className="h-2.5 w-2.5" />
                    </a>
                  )}
                </p>
              </div>

              {/* Actions */}
              <div className="flex items-center gap-1.5 md:gap-2 shrink-0">
                <Button
                  variant="ghost"
                  size="sm"
                  onClick={() => { setSelectedPlugin(plugin); setShowDetail(true); }}
                  className="text-zinc-400 hover:text-emerald-400 h-8 w-8 p-0"
                  title="详情"
                >
                  <Info className="h-4 w-4" />
                </Button>
                {hasSettings && (
                  <Button
                    variant="ghost"
                    size="sm"
                    onClick={() => openSettings(plugin)}
                    className="text-zinc-400 hover:text-emerald-400 h-8 w-8 p-0"
                    title="设置"
                  >
                    <Settings className="h-4 w-4" />
                  </Button>
                )}
                <Switch
                  checked={plugin.enabled}
                  onCheckedChange={() => togglePlugin(plugin)}
                  disabled={togglingId === plugin.id}
                  className="data-[state=checked]:bg-emerald-600"
                />
              </div>
            </div>
          </CardContent>
        </Card>
      </motion.div>
    );
  };

  return (
    <AdminLayoutInner activeItem="plugins">
      {/* Header */}
      <div className="sticky top-0 z-30 bg-zinc-900/80 backdrop-blur-xl border-b border-zinc-800 px-4 md:px-8 py-4">
        <div className="flex items-center justify-between">
          <div>
            <h1 className="text-xl font-bold text-white">插件管理</h1>
            <p className="text-zinc-400 text-sm hidden sm:block">管理和配置系统插件，扩展网站功能</p>
          </div>
          <Button
            onClick={() => setShowInstall(true)}
            className="gap-2 bg-emerald-600 hover:bg-emerald-700 text-white text-sm"
          >
            <Plus className="h-4 w-4" />
            <span className="hidden sm:inline">安装插件</span>
            <span className="sm:hidden">安装</span>
          </Button>
          <Button
            onClick={() => setShowUpload(true)}
            className="gap-2 bg-zinc-800 hover:bg-zinc-700 text-white text-sm border border-zinc-700"
          >
            <Upload className="h-4 w-4" />
            <span className="hidden sm:inline">上传插件</span>
            <span className="sm:hidden">上传</span>
          </Button>
        </div>
      </div>

      <div className="p-4 md:p-8">
        {/* Main Tabs: Plugins / Dev Docs */}
        <Tabs value={mainTab} onValueChange={setMainTab}>
          <TabsList className="bg-zinc-900 border border-zinc-800 mb-6 flex gap-1 p-1">
            <TabsTrigger value="plugins" className="gap-1.5 data-[state=active]:bg-emerald-500/10 data-[state=active]:text-emerald-400 text-xs md:text-sm">
              <Puzzle className="h-3.5 w-3.5" /> 插件列表
            </TabsTrigger>
            <TabsTrigger value="docs" className="gap-1.5 data-[state=active]:bg-emerald-500/10 data-[state=active]:text-emerald-400 text-xs md:text-sm">
              <BookOpen className="h-3.5 w-3.5" /> 开发文档
            </TabsTrigger>
          </TabsList>

          {/* Plugins List Tab */}
          <TabsContent value="plugins">
            {/* Stats Bar */}
            <div className="grid grid-cols-3 gap-3 mb-6">
              <Card className="bg-zinc-900 border-zinc-800">
                <CardContent className="p-3 md:p-4 text-center">
                  <p className="text-2xl font-bold text-white">{plugins.length}</p>
                  <p className="text-xs text-zinc-500">全部插件</p>
                </CardContent>
              </Card>
              <Card className="bg-zinc-900 border-zinc-800">
                <CardContent className="p-3 md:p-4 text-center">
                  <p className="text-2xl font-bold text-emerald-400">{enabledCount}</p>
                  <p className="text-xs text-zinc-500">已启用</p>
                </CardContent>
              </Card>
              <Card className="bg-zinc-900 border-zinc-800">
                <CardContent className="p-3 md:p-4 text-center">
                  <p className="text-2xl font-bold text-zinc-500">{disabledCount}</p>
                  <p className="text-xs text-zinc-500">已禁用</p>
                </CardContent>
              </Card>
            </div>

            {/* Filters */}
            <div className="flex flex-col sm:flex-row gap-3 mb-6">
              <div className="relative flex-1 max-w-md">
                <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-zinc-500" />
                <Input
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  placeholder="搜索插件..."
                  className="bg-zinc-900 border-zinc-800 text-white pl-9"
                />
              </div>
              <div className="flex gap-2">
                <Select value={filterStatus} onValueChange={(v) => setFilterStatus(v as 'all' | 'enabled' | 'disabled')}>
                  <SelectTrigger className="w-28 bg-zinc-900 border-zinc-800 text-white text-sm">
                    <Filter className="h-3.5 w-3.5 mr-1.5 text-zinc-400" />
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent className="bg-zinc-900 border-zinc-800">
                    <SelectItem value="all">全部</SelectItem>
                    <SelectItem value="enabled">已启用</SelectItem>
                    <SelectItem value="disabled">已禁用</SelectItem>
                  </SelectContent>
                </Select>
                <Select value={sortBy} onValueChange={(v) => setSortBy(v as 'name' | 'status' | 'sortOrder')}>
                  <SelectTrigger className="w-28 bg-zinc-900 border-zinc-800 text-white text-sm">
                    <ArrowUpDown className="h-3.5 w-3.5 mr-1.5 text-zinc-400" />
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent className="bg-zinc-900 border-zinc-800">
                    <SelectItem value="sortOrder">默认排序</SelectItem>
                    <SelectItem value="name">按名称</SelectItem>
                    <SelectItem value="status">按状态</SelectItem>
                  </SelectContent>
                </Select>
              </div>
            </div>

            {/* Plugin List */}
            {loading ? (
              <div className="flex items-center justify-center py-20">
                <Loader2 className="h-8 w-8 text-emerald-500 animate-spin" />
              </div>
            ) : filteredPlugins.length === 0 ? (
              <Card className="bg-zinc-900 border-zinc-800">
                <CardContent className="p-12 text-center">
                  <Puzzle className="h-12 w-12 text-zinc-600 mx-auto mb-3" />
                  <p className="text-zinc-400 mb-1">
                    {searchQuery ? '没有找到匹配的插件' : '暂无已安装的插件'}
                  </p>
                  <p className="text-xs text-zinc-600">
                    {searchQuery ? '尝试其他关键词搜索' : '点击"安装插件"按钮添加新插件'}
                  </p>
                </CardContent>
              </Card>
            ) : (
              <div className="space-y-3">
                <AnimatePresence mode="popLayout">
                  {filteredPlugins.map((p, i) => renderPluginCard(p, i))}
                </AnimatePresence>
              </div>
            )}
          </TabsContent>

          {/* Dev Docs Tab */}
          <TabsContent value="docs">
            <div className="max-w-4xl space-y-6">
              <Card className="bg-zinc-900 border-zinc-800">
                <CardContent className="p-6">
                  <div className="flex items-center gap-3 mb-6">
                    <div className="w-10 h-10 rounded-xl bg-emerald-500/10 flex items-center justify-center">
                      <BookOpen className="h-5 w-5 text-emerald-400" />
                    </div>
                    <div>
                      <h2 className="text-lg font-bold">插件开发文档</h2>
                      <p className="text-zinc-400 text-sm">了解如何创建和开发自定义插件</p>
                    </div>
                  </div>

                  <div className="space-y-6">
                    {/* Plugin Data Model */}
                    <section>
                      <h3 className="text-sm font-semibold text-emerald-400 mb-3 flex items-center gap-2">
                        <Database className="h-4 w-4" /> 插件数据模型
                      </h3>
                      <div className="bg-zinc-800/50 rounded-lg p-4 text-sm font-mono text-zinc-300 whitespace-pre-wrap border border-zinc-800">
{`{
  "name": "my-plugin",          // 插件唯一标识（英文、连字符）
  "displayName": "我的插件",     // 显示名称
  "description": "插件描述",     // 功能描述
  "version": "1.0.0",           // 版本号（语义化版本）
  "author": "作者名",            // 作者
  "homepage": "https://...",    // 主页链接
  "icon": "Puzzle",             // 图标（使用Lucide图标名）
  "enabled": false,             // 是否启用
  "sortOrder": 0,               // 排序权重
  "config": {                   // 插件配置（JSON对象）
    "key": "value"
  },
  "settings": [                 // 设置表单Schema
    {
      "key": "optionKey",
      "label": "选项名称",
      "type": "switch|number|text|select",
      "value": "默认值",
      "options": []              // select类型的选项
    }
  ]
}`}
                      </div>
                    </section>

                    {/* Settings Schema */}
                    <section>
                      <h3 className="text-sm font-semibold text-emerald-400 mb-3 flex items-center gap-2">
                        <Settings className="h-4 w-4" /> 设置表单 Schema
                      </h3>
                      <p className="text-zinc-400 text-sm mb-3">插件的 <code className="bg-zinc-800 px-1.5 py-0.5 rounded text-emerald-400 text-xs">settings</code> 字段定义了管理面板中渲染的配置表单：</p>
                      <div className="bg-zinc-800/50 rounded-lg p-4 text-sm text-zinc-300 border border-zinc-800 space-y-3">
                        <div>
                          <span className="text-emerald-400 font-semibold">switch</span> — 布尔开关
                          <pre className="text-xs text-zinc-400 mt-1">{`{ "key": "enabled", "label": "启用", "type": "switch", "value": "true" }`}</pre>
                        </div>
                        <div>
                          <span className="text-emerald-400 font-semibold">number</span> — 数字输入
                          <pre className="text-xs text-zinc-400 mt-1">{`{ "key": "threshold", "label": "阈值", "type": "number", "value": "7" }`}</pre>
                        </div>
                        <div>
                          <span className="text-emerald-400 font-semibold">text</span> — 文本输入
                          <pre className="text-xs text-zinc-400 mt-1">{`{ "key": "apiKey", "label": "API密钥", "type": "text", "value": "" }`}</pre>
                        </div>
                        <div>
                          <span className="text-emerald-400 font-semibold">select</span> — 下拉选择
                          <pre className="text-xs text-zinc-400 mt-1">{`{ "key": "theme", "label": "主题", "type": "select", "value": "default",
  "options": [{ "label": "默认", "value": "default" }] }`}</pre>
                        </div>
                      </div>
                    </section>

                    {/* Plugin API */}
                    <section>
                      <h3 className="text-sm font-semibold text-emerald-400 mb-3 flex items-center gap-2">
                        <Code2 className="h-4 w-4" /> 插件 API
                      </h3>
                      <div className="space-y-3">
                        <div className="bg-zinc-800/50 rounded-lg p-4 text-sm border border-zinc-800">
                          <div className="flex items-center gap-2 mb-2">
                            <Badge className="bg-emerald-500/10 text-emerald-400 text-[10px]">GET</Badge>
                            <code className="text-zinc-300">/api/plugins</code>
                          </div>
                          <p className="text-zinc-400 text-xs">获取插件列表，支持 filter 和 search 查询参数</p>
                        </div>
                        <div className="bg-zinc-800/50 rounded-lg p-4 text-sm border border-zinc-800">
                          <div className="flex items-center gap-2 mb-2">
                            <Badge className="bg-blue-500/10 text-blue-400 text-[10px]">POST</Badge>
                            <code className="text-zinc-300">/api/plugins</code>
                          </div>
                          <p className="text-zinc-400 text-xs">安装新插件（需认证），操作自动记录到系统日志</p>
                        </div>
                        <div className="bg-zinc-800/50 rounded-lg p-4 text-sm border border-zinc-800">
                          <div className="flex items-center gap-2 mb-2">
                            <Badge className="bg-amber-500/10 text-amber-400 text-[10px]">PUT</Badge>
                            <code className="text-zinc-300">/api/plugins/:id</code>
                          </div>
                          <p className="text-zinc-400 text-xs">更新插件配置、启用/禁用（需认证），启用/禁用操作自动记录到系统日志</p>
                        </div>
                        <div className="bg-zinc-800/50 rounded-lg p-4 text-sm border border-zinc-800">
                          <div className="flex items-center gap-2 mb-2">
                            <Badge className="bg-red-500/10 text-red-400 text-[10px]">DELETE</Badge>
                            <code className="text-zinc-300">/api/plugins/:id</code>
                          </div>
                          <p className="text-zinc-400 text-xs">卸载插件（需认证），操作自动记录到系统日志</p>
                        </div>
                      </div>
                    </section>

                    {/* Available Icons */}
                    <section>
                      <h3 className="text-sm font-semibold text-emerald-400 mb-3 flex items-center gap-2">
                        <Zap className="h-4 w-4" /> 可用图标
                      </h3>
                      <p className="text-zinc-400 text-sm mb-3">安装插件时可选择以下图标：</p>
                      <div className="grid grid-cols-4 sm:grid-cols-6 gap-2">
                        {Object.entries(iconMap).map(([name, Ic]) => (
                          <div key={name} className="flex flex-col items-center gap-1.5 p-2 rounded-lg bg-zinc-800/50 border border-zinc-800">
                            <Ic className="h-5 w-5 text-zinc-400" />
                            <span className="text-[9px] text-zinc-500 text-center truncate w-full">{name}</span>
                          </div>
                        ))}
                      </div>
                    </section>

                    {/* How Enable/Disable Works */}
                    <section>
                      <h3 className="text-sm font-semibold text-emerald-400 mb-3 flex items-center gap-2">
                        <Power className="h-4 w-4" /> 启用/禁用机制
                      </h3>
                      <div className="bg-zinc-800/50 rounded-lg p-4 text-sm text-zinc-300 border border-zinc-800 space-y-2">
                        <p>1. 切换插件的启用/禁用开关时，系统会：</p>
                        <ul className="list-disc list-inside text-zinc-400 space-y-1 ml-4">
                          <li>更新数据库中的 <code className="text-emerald-400">enabled</code> 字段</li>
                          <li>自动记录操作到系统日志（module: plugin, action: enable/disable）</li>
                          <li>在管理面板显示状态变化（状态点、标签）</li>
                        </ul>
                        <p className="mt-3">2. 插件配置（config）保存时：</p>
                        <ul className="list-disc list-inside text-zinc-400 space-y-1 ml-4">
                          <li>settings schema 定义表单结构</li>
                          <li>config 存储用户填写的实际值</li>
                          <li>打开设置面板时，config 值会合并到 schema 中</li>
                        </ul>
                      </div>
                    </section>
                  </div>
                </CardContent>
              </Card>
            </div>
          </TabsContent>
        </Tabs>
      </div>

      {/* ========== Upload Plugin Dialog ========== */}
      <Dialog open={showUpload} onOpenChange={setShowUpload}>
        <DialogContent className="bg-zinc-900 border-zinc-800 text-white max-w-lg">
          <DialogHeader>
            <DialogTitle className="flex items-center gap-2">
              <Upload className="h-5 w-5 text-emerald-400" />
              上传插件
            </DialogTitle>
            <DialogDescription className="text-zinc-400 text-sm">
              上传 .zip 格式的插件包，系统将自动解析 plugin.json 并安装
            </DialogDescription>
          </DialogHeader>
          <div className="space-y-4 pt-2">
            <div
              className="border-2 border-dashed border-zinc-700 hover:border-emerald-500/40 rounded-xl p-8 text-center transition-colors cursor-pointer"
              onClick={() => document.getElementById('plugin-upload-input')?.click()}
              onDragOver={(e) => { e.preventDefault(); e.stopPropagation(); }}
              onDrop={(e) => {
                e.preventDefault();
                e.stopPropagation();
                const files = e.dataTransfer.files;
                if (files.length > 0) {
                  const input = document.getElementById('plugin-upload-input') as HTMLInputElement;
                  const dt = new DataTransfer();
                  dt.items.add(files[0]);
                  input.files = dt.files;
                  input.dispatchEvent(new Event('change'));
                }
              }}
            >
              <Upload className="h-10 w-10 text-zinc-500 mx-auto mb-3" />
              <p className="text-sm text-zinc-300 font-medium">拖拽 .zip 文件到此处或点击上传</p>
              <p className="text-xs text-zinc-500 mt-1">插件包应包含 plugin.json 清单文件</p>
              <input
                id="plugin-upload-input"
                type="file"
                accept=".zip"
                className="hidden"
                onChange={async (e) => {
                  const file = e.target.files?.[0];
                  if (!file) return;
                  if (!file.name.endsWith('.zip')) {
                    toast.error('请上传 .zip 格式的文件');
                    return;
                  }
                  setUploadLoading(true);
                  try {
                    const formData = new FormData();
                    formData.append('file', file);
                    const res = await fetch('/api/plugins/upload', { method: 'POST', body: formData });
                    if (res.ok) {
                      const data = await res.json();
                      toast.success(`插件「${data.displayName}」上传安装成功`);
                      setShowUpload(false);
                      fetchPlugins();
                    } else {
                      const err = await res.json();
                      toast.error(err.error || '上传失败');
                    }
                  } catch {
                    toast.error('上传插件失败');
                  } finally {
                    setUploadLoading(false);
                    e.target.value = '';
                  }
                }}
              />
            </div>
            {uploadLoading && (
              <div className="flex items-center justify-center gap-2 py-4">
                <Loader2 className="h-5 w-5 text-emerald-500 animate-spin" />
                <span className="text-sm text-zinc-400">正在上传并安装插件...</span>
              </div>
            )}
            <div className="p-3 rounded-lg bg-zinc-800/50 border border-zinc-800">
              <p className="text-xs text-zinc-400">插件包应包含 <code className="text-emerald-400">plugin.json</code> 清单文件，格式如下：</p>
              <pre className="text-[10px] text-zinc-500 mt-2 overflow-x-auto">{`{
  "name": "my-plugin",
  "displayName": "我的插件",
  "version": "1.0.0",
  "description": "插件描述",
  "author": "作者"
}`}</pre>
            </div>
          </div>
          <DialogFooter className="pt-4">
            <Button variant="ghost" onClick={() => setShowUpload(false)} className="text-zinc-400">取消</Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* ========== Install Plugin Dialog ========== */}
      <Dialog open={showInstall} onOpenChange={setShowInstall}>
        <DialogContent className="bg-zinc-900 border-zinc-800 text-white max-w-lg max-h-[85vh] overflow-y-auto">
          <DialogHeader>
            <DialogTitle className="flex items-center gap-2">
              <Plus className="h-5 w-5 text-emerald-400" />
              安装插件
            </DialogTitle>
            <DialogDescription className="text-zinc-400 text-sm">
              手动注册一个新的插件到系统中
            </DialogDescription>
          </DialogHeader>
          <div className="space-y-4 pt-2">
            <div className="grid grid-cols-2 gap-3">
              <div>
                <Label className="text-zinc-300 text-sm">插件标识 *</Label>
                <Input
                  value={installForm.name}
                  onChange={(e) => setInstallForm(f => ({ ...f, name: e.target.value }))}
                  placeholder="如: my-plugin"
                  className="bg-zinc-800 border-zinc-700 text-white mt-1.5 text-sm"
                />
                <p className="text-[10px] text-zinc-600 mt-1">唯一标识，不可重复</p>
              </div>
              <div>
                <Label className="text-zinc-300 text-sm">显示名称 *</Label>
                <Input
                  value={installForm.displayName}
                  onChange={(e) => setInstallForm(f => ({ ...f, displayName: e.target.value }))}
                  placeholder="如: 我的插件"
                  className="bg-zinc-800 border-zinc-700 text-white mt-1.5 text-sm"
                />
              </div>
            </div>
            <div>
              <Label className="text-zinc-300 text-sm">描述</Label>
              <Textarea
                value={installForm.description}
                onChange={(e) => setInstallForm(f => ({ ...f, description: e.target.value }))}
                placeholder="插件功能描述..."
                className="bg-zinc-800 border-zinc-700 text-white mt-1.5 text-sm resize-none"
                rows={2}
              />
            </div>
            <div className="grid grid-cols-2 gap-3">
              <div>
                <Label className="text-zinc-300 text-sm">版本</Label>
                <Input
                  value={installForm.version}
                  onChange={(e) => setInstallForm(f => ({ ...f, version: e.target.value }))}
                  className="bg-zinc-800 border-zinc-700 text-white mt-1.5 text-sm"
                />
              </div>
              <div>
                <Label className="text-zinc-300 text-sm">作者</Label>
                <Input
                  value={installForm.author}
                  onChange={(e) => setInstallForm(f => ({ ...f, author: e.target.value }))}
                  placeholder="作者名称"
                  className="bg-zinc-800 border-zinc-700 text-white mt-1.5 text-sm"
                />
              </div>
            </div>
            <div>
              <Label className="text-zinc-300 text-sm">主页</Label>
              <Input
                value={installForm.homepage}
                onChange={(e) => setInstallForm(f => ({ ...f, homepage: e.target.value }))}
                placeholder="https://..."
                className="bg-zinc-800 border-zinc-700 text-white mt-1.5 text-sm"
              />
            </div>
            <div>
              <Label className="text-zinc-300 text-sm">图标</Label>
              <Select value={installForm.icon} onValueChange={(v) => setInstallForm(f => ({ ...f, icon: v }))}>
                <SelectTrigger className="bg-zinc-800 border-zinc-700 text-white mt-1.5 text-sm">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent className="bg-zinc-900 border-zinc-800">
                  {Object.keys(iconMap).map(name => {
                    const Ic = iconMap[name];
                    return (
                      <SelectItem key={name} value={name}>
                        <span className="flex items-center gap-2">
                          <Ic className="h-4 w-4" />
                          {name}
                        </span>
                      </SelectItem>
                    );
                  })}
                </SelectContent>
              </Select>
            </div>
            <div className="p-3 rounded-lg bg-zinc-800/50 border border-zinc-800">
              <p className="text-xs text-zinc-400 flex items-center gap-1.5">
                <ExternalLink className="h-3.5 w-3.5" />
                当前为手动注册模式，正式版将支持上传插件包和从插件市场安装
              </p>
            </div>
          </div>
          <DialogFooter className="pt-4">
            <Button variant="ghost" onClick={() => setShowInstall(false)} className="text-zinc-400">取消</Button>
            <Button
              onClick={handleInstall}
              disabled={installLoading || !installForm.name.trim() || !installForm.displayName.trim()}
              className="bg-emerald-600 hover:bg-emerald-700 text-white gap-2"
            >
              {installLoading ? <Loader2 className="h-4 w-4 animate-spin" /> : <Download className="h-4 w-4" />}
              安装
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* ========== Plugin Detail Dialog ========== */}
      <Dialog open={showDetail} onOpenChange={setShowDetail}>
        <DialogContent className="bg-zinc-900 border-zinc-800 text-white max-w-md">
          <DialogHeader>
            <DialogTitle className="flex items-center gap-2">
              {selectedPlugin && (() => {
                const Ic = (selectedPlugin.icon && iconMap[selectedPlugin.icon]) || Puzzle;
                return <Ic className="h-5 w-5 text-emerald-400" />;
              })()}
              {selectedPlugin?.displayName}
            </DialogTitle>
          </DialogHeader>
          {selectedPlugin && (
            <div className="space-y-4 pt-2">
              <p className="text-zinc-300 text-sm">{selectedPlugin.description || '暂无描述'}</p>
              <div className="grid grid-cols-2 gap-3">
                <div className="p-3 rounded-lg bg-zinc-800/50">
                  <p className="text-xs text-zinc-500">版本</p>
                  <p className="text-sm font-medium">{selectedPlugin.version}</p>
                </div>
                <div className="p-3 rounded-lg bg-zinc-800/50">
                  <p className="text-xs text-zinc-500">作者</p>
                  <p className="text-sm font-medium">{selectedPlugin.author || '未知'}</p>
                </div>
                <div className="p-3 rounded-lg bg-zinc-800/50">
                  <p className="text-xs text-zinc-500">标识</p>
                  <p className="text-sm font-medium font-mono text-zinc-300">{selectedPlugin.name}</p>
                </div>
                <div className="p-3 rounded-lg bg-zinc-800/50">
                  <p className="text-xs text-zinc-500">状态</p>
                  <p className={`text-sm font-medium ${selectedPlugin.enabled ? 'text-emerald-400' : 'text-zinc-500'}`}>
                    {selectedPlugin.enabled ? '已启用' : '已禁用'}
                  </p>
                </div>
              </div>
              {/* Config preview */}
              {selectedPlugin.config && (
                <div className="p-3 rounded-lg bg-zinc-800/50">
                  <p className="text-xs text-zinc-500 mb-2">当前配置</p>
                  <div className="flex flex-wrap gap-2">
                    {(() => {
                      try {
                        const cfg = JSON.parse(selectedPlugin.config);
                        return Object.entries(cfg).map(([k, v]) => (
                          <Badge key={k} variant="outline" className="text-[10px] border-zinc-700 text-zinc-300">
                            {k}: {String(v)}
                          </Badge>
                        ));
                      } catch {
                        return <span className="text-xs text-zinc-500">无法解析</span>;
                      }
                    })()}
                  </div>
                </div>
              )}
              {selectedPlugin.homepage && (
                <div className="p-3 rounded-lg bg-zinc-800/50 flex items-center gap-2">
                  <Globe className="h-4 w-4 text-zinc-400" />
                  <a href={selectedPlugin.homepage} target="_blank" rel="noopener noreferrer" className="text-sm text-emerald-400 hover:underline">
                    {selectedPlugin.homepage}
                  </a>
                </div>
              )}
              <div className="flex items-center gap-3 pt-2">
                <Button
                  onClick={() => {
                    togglePlugin(selectedPlugin);
                    setSelectedPlugin({ ...selectedPlugin, enabled: !selectedPlugin.enabled });
                  }}
                  className={`gap-2 ${selectedPlugin.enabled ? 'bg-zinc-700 hover:bg-zinc-600 text-white' : 'bg-emerald-600 hover:bg-emerald-700 text-white'}`}
                >
                  <Power className="h-4 w-4" />
                  {selectedPlugin.enabled ? '禁用插件' : '启用插件'}
                </Button>
                {selectedPlugin.settings && (
                  <Button
                    variant="outline"
                    onClick={() => {
                      setShowDetail(false);
                      openSettings(selectedPlugin);
                    }}
                    className="gap-2 border-zinc-700 text-zinc-300 hover:bg-zinc-800"
                  >
                    <Settings className="h-4 w-4" />
                    设置
                  </Button>
                )}
                <Button
                  variant="ghost"
                  onClick={() => setShowDeleteConfirm(true)}
                  className="gap-2 text-red-400 hover:text-red-300 hover:bg-red-500/10 ml-auto"
                >
                  <Trash2 className="h-4 w-4" />
                  卸载
                </Button>
              </div>
            </div>
          )}
        </DialogContent>
      </Dialog>

      {/* ========== Plugin Settings Dialog ========== */}
      <Dialog open={showSettings} onOpenChange={setShowSettings}>
        <DialogContent className="bg-zinc-900 border-zinc-800 text-white max-w-md">
          <DialogHeader>
            <DialogTitle className="flex items-center gap-2">
              <Settings className="h-5 w-5 text-emerald-400" />
              {selectedPlugin?.displayName} 设置
            </DialogTitle>
          </DialogHeader>
          {editingSettings.length > 0 && (
            <div className="space-y-4 pt-2">
              {editingSettings.map((setting, idx) => (
                <div key={setting.key} className="flex items-center justify-between gap-4 p-3 rounded-lg bg-zinc-800/50">
                  <Label className="text-zinc-300 text-sm">{setting.label}</Label>
                  {setting.type === 'switch' ? (
                    <Switch
                      checked={setting.value === 'true'}
                      onCheckedChange={(checked) => {
                        setEditingSettings(prev => prev.map((s, i) => i === idx ? { ...s, value: String(checked) } : s));
                      }}
                      className="data-[state=checked]:bg-emerald-600"
                    />
                  ) : setting.type === 'number' ? (
                    <Input
                      type="number"
                      value={setting.value}
                      onChange={(e) => {
                        setEditingSettings(prev => prev.map((s, i) => i === idx ? { ...s, value: e.target.value } : s));
                      }}
                      className="bg-zinc-800 border-zinc-700 text-white w-20 text-sm"
                    />
                  ) : setting.type === 'select' && setting.options ? (
                    <Select
                      value={setting.value}
                      onValueChange={(v) => {
                        setEditingSettings(prev => prev.map((s, i) => i === idx ? { ...s, value: v } : s));
                      }}
                    >
                      <SelectTrigger className="bg-zinc-800 border-zinc-700 text-white w-32 text-sm">
                        <SelectValue />
                      </SelectTrigger>
                      <SelectContent className="bg-zinc-900 border-zinc-800">
                        {setting.options.map(opt => (
                          <SelectItem key={opt.value} value={opt.value}>{opt.label}</SelectItem>
                        ))}
                      </SelectContent>
                    </Select>
                  ) : (
                    <Input
                      value={setting.value}
                      onChange={(e) => {
                        setEditingSettings(prev => prev.map((s, i) => i === idx ? { ...s, value: e.target.value } : s));
                      }}
                      className="bg-zinc-800 border-zinc-700 text-white w-32 text-sm"
                    />
                  )}
                </div>
              ))}
            </div>
          )}
          {editingSettings.length === 0 && (
            <div className="py-8 text-center text-zinc-500 text-sm">
              该插件没有可配置的设置项
            </div>
          )}
          <DialogFooter className="pt-4">
            <Button variant="ghost" onClick={() => setShowSettings(false)} className="text-zinc-400">取消</Button>
            <Button
              onClick={saveSettings}
              className="bg-emerald-600 hover:bg-emerald-700 text-white"
            >
              保存设置
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* ========== Delete Confirmation ========== */}
      <AlertDialog open={showDeleteConfirm} onOpenChange={setShowDeleteConfirm}>
        <AlertDialogContent className="bg-zinc-900 border-zinc-800 text-white">
          <AlertDialogHeader>
            <AlertDialogTitle>确认卸载插件</AlertDialogTitle>
            <AlertDialogDescription className="text-zinc-400">
              确定要卸载插件「{selectedPlugin?.displayName}」吗？此操作不可撤销，插件的所有配置将被删除。
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel className="bg-zinc-800 border-zinc-700 text-zinc-300 hover:bg-zinc-700">取消</AlertDialogCancel>
            <AlertDialogAction onClick={handleDelete} className="bg-red-600 hover:bg-red-700 text-white">
              确认卸载
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </AdminLayoutInner>
  );
}
