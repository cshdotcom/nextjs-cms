'use client';

import { useState, useEffect, useCallback } from 'react';
import { useSession } from 'next-auth/react';
import { useRouter } from 'next/navigation';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Card, CardContent } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter } from '@/components/ui/dialog';
import { Textarea } from '@/components/ui/textarea';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { AdminLayoutInner } from '@/components/admin/admin-layout';
import { ThemeCustomizer } from '@/components/admin/theme-customizer';
import { motion, AnimatePresence } from 'framer-motion';
import { toast } from 'sonner';
import {
  Palette, Check, Settings, Download, Eye, Monitor,
  Loader2, Zap, Trash2, ExternalLink, Plus, Sparkles,
  BookOpen, Code2, Info, Upload,
} from 'lucide-react';

interface ThemeData {
  id: string;
  name: string;
  displayName: string;
  description: string | null;
  version: string;
  author: string | null;
  homepage: string | null;
  screenshot: string | null;
  active: boolean;
  config: string | null;
  settings: string | null;
  createdAt: string;
  updatedAt: string;
}

const DEFAULT_CONFIG = {
  primaryColor: '#10b981',
  accentColor: '#f59e0b',
  fontHeading: 'sans-serif',
  fontBody: 'sans-serif',
  sidebarPosition: 'right',
  contentWidth: '1200px',
  headerStyle: 'fixed',
  borderRadius: 8,
  darkMode: 'auto',
  customCss: '',
};

const GRADIENT_MAP: Record<string, string> = {
  'default': 'from-emerald-500 to-teal-600',
  'minimal': 'from-zinc-400 to-zinc-600',
  'magazine': 'from-orange-500 to-rose-600',
  'dark-mode': 'from-violet-600 to-indigo-800',
  'portfolio': 'from-cyan-500 to-blue-600',
  'startup': 'from-amber-400 to-orange-500',
};

function getGradient(name: string): string {
  return GRADIENT_MAP[name] || 'from-emerald-500 to-teal-600';
}

export default function AdminThemesPage() {
  const { data: session, status } = useSession();
  const router = useRouter();

  const [themes, setThemes] = useState<ThemeData[]>([]);
  const [loading, setLoading] = useState(true);
  const [showSettings, setShowSettings] = useState(false);
  const [showInstall, setShowInstall] = useState(false);
  const [showUpload, setShowUpload] = useState(false);
  const [uploadLoading, setUploadLoading] = useState(false);
  const [showPreview, setShowPreview] = useState(false);
  const [showDeleteConfirm, setShowDeleteConfirm] = useState(false);
  const [selectedTheme, setSelectedTheme] = useState<ThemeData | null>(null);
  const [installLoading, setInstallLoading] = useState(false);
  const [activatingId, setActivatingId] = useState<string | null>(null);
  const [deletingId, setDeletingId] = useState<string | null>(null);
  const [mainTab, setMainTab] = useState('themes');

  // Install form state
  const [installForm, setInstallForm] = useState({
    name: '',
    displayName: '',
    description: '',
    version: '1.0.0',
    author: '',
    homepage: '',
    screenshot: '',
  });

  const fetchThemes = useCallback(async () => {
    try {
      setLoading(true);
      const res = await fetch('/api/themes');
      if (res.ok) {
        const data = await res.json();
        setThemes(data);
      }
    } catch (error) {
      console.error('Failed to fetch themes:', error);
      toast.error('加载主题列表失败');
    } finally {
      setLoading(false);
    }
  }, []);

  // Seed default themes if none exist
  const seedThemes = useCallback(async () => {
    try {
      const res = await fetch('/api/themes');
      if (res.ok) {
        const data = await res.json();
        if (data.length === 0) {
          const defaultThemes = [
            {
              name: 'default',
              displayName: '默认主题',
              description: '现代化的企业官网主题，支持首页块编辑器、博客列表、文章详情等页面',
              version: '1.0.0',
              author: '系统内置',
              homepage: '',
              screenshot: '',
              active: true,
              config: JSON.stringify(DEFAULT_CONFIG),
              settings: JSON.stringify({
                groups: [
                  {
                    name: 'colors',
                    label: '颜色设置',
                    fields: [
                      { key: 'primaryColor', label: '主题色', type: 'color' },
                      { key: 'accentColor', label: '强调色', type: 'color' },
                    ],
                  },
                  {
                    name: 'typography',
                    label: '字体设置',
                    fields: [
                      { key: 'fontHeading', label: '标题字体', type: 'select', options: ['sans-serif', 'serif', 'monospace'] },
                      { key: 'fontBody', label: '正文字体', type: 'select', options: ['sans-serif', 'serif', 'monospace'] },
                    ],
                  },
                  {
                    name: 'layout',
                    label: '布局设置',
                    fields: [
                      { key: 'sidebarPosition', label: '侧边栏位置', type: 'select', options: ['left', 'right', 'none'] },
                      { key: 'contentWidth', label: '内容宽度', type: 'select', options: ['960px', '1080px', '1200px', '1400px'] },
                      { key: 'headerStyle', label: '头部样式', type: 'select', options: ['fixed', 'static', 'transparent'] },
                    ],
                  },
                ],
              }),
            },
            {
              name: 'minimal',
              displayName: '简约博客',
              description: '专注于内容阅读的极简博客主题，适合个人博客和文字创作者',
              version: '1.2.0',
              author: '社区贡献',
              homepage: '',
              screenshot: '',
              active: false,
              config: JSON.stringify({
                ...DEFAULT_CONFIG,
                primaryColor: '#71717a',
                accentColor: '#a1a1aa',
                fontHeading: 'serif',
                fontBody: 'serif',
                sidebarPosition: 'none',
                contentWidth: '720px',
                headerStyle: 'static',
              }),
              settings: JSON.stringify({
                groups: [
                  {
                    name: 'colors',
                    label: '颜色设置',
                    fields: [
                      { key: 'primaryColor', label: '主题色', type: 'color' },
                      { key: 'accentColor', label: '强调色', type: 'color' },
                    ],
                  },
                  {
                    name: 'typography',
                    label: '字体设置',
                    fields: [
                      { key: 'fontHeading', label: '标题字体', type: 'select', options: ['sans-serif', 'serif', 'monospace'] },
                      { key: 'fontBody', label: '正文字体', type: 'select', options: ['sans-serif', 'serif', 'monospace'] },
                    ],
                  },
                ],
              }),
            },
          ];

          for (const theme of defaultThemes) {
            await fetch('/api/themes', {
              method: 'POST',
              headers: { 'Content-Type': 'application/json' },
              body: JSON.stringify(theme),
            });
          }

          const refreshRes = await fetch('/api/themes');
          if (refreshRes.ok) {
            setThemes(await refreshRes.json());
          }
        }
      }
    } catch (error) {
      console.error('Failed to seed themes:', error);
    }
  }, []);

  useEffect(() => {
    if (status === 'authenticated') {
      seedThemes().then(() => fetchThemes());
    }
  }, [status, seedThemes, fetchThemes]);

  if (status === 'unauthenticated') {
    router.push('/admin/login');
  }

  if (status === 'loading' || loading) {
    return (
      <div className="min-h-screen bg-zinc-950 flex items-center justify-center">
        <div className="animate-spin w-8 h-8 border-2 border-emerald-500 border-t-transparent rounded-full" />
      </div>
    );
  }

  if (!session) return null;

  const activateTheme = async (themeId: string) => {
    setActivatingId(themeId);
    try {
      const res = await fetch(`/api/themes/${themeId}`, {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ active: true }),
      });
      if (res.ok) {
        const updatedTheme = await res.json();
        setThemes(prev => prev.map(t => ({
          ...t,
          active: t.id === themeId,
        })));
        // Sync theme config to site config so CSS vars are applied
        if (updatedTheme.config) {
          try {
            const config = JSON.parse(updatedTheme.config);
            await fetch('/api/site-config', {
              method: 'PUT',
              headers: { 'Content-Type': 'application/json' },
              body: JSON.stringify({
                configs: {
                  theme_primary_color: config.primaryColor || '',
                  theme_dark_mode: config.darkMode || 'auto',
                  theme_custom_css: config.customCss || '',
                  theme_font_family: config.fontBody || 'sans-serif',
                  theme_border_radius: config.borderRadius ? `${config.borderRadius / 16}rem` : '0.625rem',
                },
              }),
            });
          } catch {
            // Sync failed, but activation still worked
          }
        }
        const theme = themes.find(t => t.id === themeId);
        toast.success(`已激活主题「${theme?.displayName}」，CSS变量已应用到前端`);
      } else {
        toast.error('激活主题失败');
      }
    } catch {
      toast.error('激活主题失败');
    } finally {
      setActivatingId(null);
    }
  };

  const deleteTheme = async (themeId: string) => {
    setDeletingId(themeId);
    try {
      const res = await fetch(`/api/themes/${themeId}`, { method: 'DELETE' });
      if (res.ok) {
        setThemes(prev => prev.filter(t => t.id !== themeId));
        toast.success('主题已删除');
        setShowDeleteConfirm(false);
        setSelectedTheme(null);
      } else {
        const data = await res.json();
        toast.error(data.error || '删除主题失败');
      }
    } catch {
      toast.error('删除主题失败');
    } finally {
      setDeletingId(null);
    }
  };

  const handleInstall = async () => {
    if (!installForm.name.trim() || !installForm.displayName.trim()) {
      toast.error('请填写主题标识和显示名称');
      return;
    }
    setInstallLoading(true);
    try {
      const res = await fetch('/api/themes', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          ...installForm,
          config: JSON.stringify(DEFAULT_CONFIG),
          settings: JSON.stringify({
            groups: [
              {
                name: 'colors',
                label: '颜色设置',
                fields: [
                  { key: 'primaryColor', label: '主题色', type: 'color' },
                  { key: 'accentColor', label: '强调色', type: 'color' },
                ],
              },
              {
                name: 'typography',
                label: '字体设置',
                fields: [
                  { key: 'fontHeading', label: '标题字体', type: 'select', options: ['sans-serif', 'serif', 'monospace'] },
                  { key: 'fontBody', label: '正文字体', type: 'select', options: ['sans-serif', 'serif', 'monospace'] },
                ],
              },
            ],
          }),
        }),
      });
      if (res.ok) {
        const newTheme = await res.json();
        setThemes(prev => [newTheme, ...prev]);
        toast.success(`主题「${installForm.displayName}」安装成功`);
        setShowInstall(false);
        setInstallForm({
          name: '',
          displayName: '',
          description: '',
          version: '1.0.0',
          author: '',
          homepage: '',
          screenshot: '',
        });
      } else {
        const data = await res.json();
        toast.error(data.error || '安装主题失败');
      }
    } catch {
      toast.error('安装主题失败');
    } finally {
      setInstallLoading(false);
    }
  };

  const activeTheme = themes.find(t => t.active);

  return (
    <AdminLayoutInner activeItem="themes">
      {/* Header */}
      <div className="sticky top-0 z-30 bg-zinc-900/80 backdrop-blur-xl border-b border-zinc-800 px-4 md:px-8 py-4">
        <div className="flex items-center justify-between">
          <div>
            <h1 className="text-xl font-bold">主题管理</h1>
            <p className="text-zinc-400 text-sm hidden sm:block">选择和自定义网站外观主题</p>
          </div>
          <Button
            onClick={() => setShowInstall(true)}
            className="gap-2 bg-emerald-600 hover:bg-emerald-700 text-white text-sm"
          >
            <Plus className="h-4 w-4" />
            <span className="hidden sm:inline">安装主题</span>
            <span className="sm:hidden">安装</span>
          </Button>
          <Button
            onClick={() => setShowUpload(true)}
            className="gap-2 bg-zinc-800 hover:bg-zinc-700 text-white text-sm border border-zinc-700"
          >
            <Upload className="h-4 w-4" />
            <span className="hidden sm:inline">上传主题</span>
            <span className="sm:hidden">上传</span>
          </Button>
        </div>
      </div>

      <div className="p-4 md:p-8">
        {/* Main Tabs: Themes / Dev Docs */}
        <Tabs value={mainTab} onValueChange={setMainTab}>
          <TabsList className="bg-zinc-900 border border-zinc-800 mb-6 flex gap-1 p-1">
            <TabsTrigger value="themes" className="gap-1.5 data-[state=active]:bg-emerald-500/10 data-[state=active]:text-emerald-400 text-xs md:text-sm">
              <Palette className="h-3.5 w-3.5" /> 主题列表
            </TabsTrigger>
            <TabsTrigger value="docs" className="gap-1.5 data-[state=active]:bg-emerald-500/10 data-[state=active]:text-emerald-400 text-xs md:text-sm">
              <BookOpen className="h-3.5 w-3.5" /> 开发文档
            </TabsTrigger>
          </TabsList>

          {/* Themes Tab */}
          <TabsContent value="themes">
            {/* Active Theme Banner */}
            {activeTheme && (
              <motion.div
                initial={{ opacity: 0, y: 10 }}
                animate={{ opacity: 1, y: 0 }}
                className="mb-8"
              >
                <Card className="bg-zinc-900 border-emerald-500/20 overflow-hidden">
                  <div className={`h-2 bg-gradient-to-r ${getGradient(activeTheme.name)}`} />
                  <CardContent className="p-4 md:p-6">
                    <div className="flex items-center justify-between flex-wrap gap-3">
                      <div className="flex items-center gap-3">
                        <div className="w-10 h-10 rounded-xl bg-emerald-500/10 flex items-center justify-center">
                          <Sparkles className="h-5 w-5 text-emerald-400" />
                        </div>
                        <div>
                          <div className="flex items-center gap-2">
                            <h3 className="font-semibold">当前激活主题：{activeTheme.displayName}</h3>
                            <Badge className="text-[10px] bg-emerald-500/10 text-emerald-400 border-emerald-500/20">
                              当前使用
                            </Badge>
                          </div>
                          <p className="text-zinc-400 text-sm">{activeTheme.description}</p>
                        </div>
                      </div>
                      <Button
                        onClick={() => {
                          setSelectedTheme(activeTheme);
                          setShowSettings(true);
                        }}
                        className="gap-2 bg-emerald-600 hover:bg-emerald-700 text-white text-sm"
                      >
                        <Settings className="h-4 w-4" />
                        主题设置
                      </Button>
                    </div>
                  </CardContent>
                </Card>
              </motion.div>
            )}

            {/* Theme Grid */}
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4 md:gap-6">
              <AnimatePresence mode="popLayout">
                {themes.map((theme, idx) => (
                  <motion.div
                    key={theme.id}
                    initial={{ opacity: 0, y: 20 }}
                    animate={{ opacity: 1, y: 0 }}
                    exit={{ opacity: 0, scale: 0.95 }}
                    transition={{ delay: idx * 0.06 }}
                  >
                    <Card className={`bg-zinc-900 transition-all overflow-hidden group ${theme.active ? 'border-emerald-500/30 ring-1 ring-emerald-500/20' : 'border-zinc-800 hover:border-zinc-700'}`}>
                      {/* Screenshot */}
                      <div className={`relative h-40 md:h-48 bg-gradient-to-br ${getGradient(theme.name)} flex items-center justify-center overflow-hidden`}>
                        {theme.screenshot ? (
                          <img
                            src={theme.screenshot}
                            alt={theme.displayName}
                            className="w-full h-full object-cover"
                          />
                        ) : (
                          <div className="text-white/80">
                            <Palette className="h-12 w-12 mx-auto mb-2" />
                            <p className="text-sm font-medium">主题预览</p>
                          </div>
                        )}
                        {theme.active && (
                          <div className="absolute top-3 right-3 bg-emerald-500 text-white px-2.5 py-1 rounded-full text-xs font-medium flex items-center gap-1">
                            <Check className="h-3 w-3" />
                            当前使用
                          </div>
                        )}
                        {/* Hover overlay */}
                        <div className="absolute inset-0 bg-black/0 group-hover:bg-black/20 transition-colors flex items-center justify-center opacity-0 group-hover:opacity-100">
                          <Button
                            variant="secondary"
                            size="sm"
                            className="gap-1.5 bg-white/90 text-zinc-900 hover:bg-white"
                            onClick={() => {
                              setSelectedTheme(theme);
                              setShowPreview(true);
                            }}
                          >
                            <Eye className="h-3.5 w-3.5" />
                            预览
                          </Button>
                        </div>
                      </div>

                      <CardContent className="p-4">
                        <div className="flex items-start justify-between gap-2 mb-2">
                          <div>
                            <h3 className="font-semibold text-sm md:text-base">{theme.displayName}</h3>
                            <p className="text-xs text-zinc-500">v{theme.version}{theme.author ? ` · ${theme.author}` : ''}</p>
                          </div>
                          {theme.homepage && (
                            <a
                              href={theme.homepage}
                              target="_blank"
                              rel="noopener noreferrer"
                              className="text-zinc-500 hover:text-emerald-400 transition-colors"
                            >
                              <ExternalLink className="h-3.5 w-3.5" />
                            </a>
                          )}
                        </div>
                        <p className="text-xs md:text-sm text-zinc-400 line-clamp-2 mb-3">{theme.description || '暂无描述'}</p>

                        {/* Actions */}
                        <div className="flex items-center gap-2">
                          {!theme.active ? (
                            <>
                              <Button
                                onClick={() => activateTheme(theme.id)}
                                disabled={activatingId === theme.id}
                                className="gap-1.5 bg-emerald-600 hover:bg-emerald-700 text-white text-xs h-8"
                              >
                                {activatingId === theme.id ? (
                                  <Loader2 className="h-3.5 w-3.5 animate-spin" />
                                ) : (
                                  <Zap className="h-3.5 w-3.5" />
                                )}
                                激活
                              </Button>
                              <Button
                                variant="ghost"
                                size="sm"
                                onClick={() => { setSelectedTheme(theme); setShowPreview(true); }}
                                className="text-zinc-400 hover:text-emerald-400 text-xs h-8"
                              >
                                <Eye className="h-3.5 w-3.5 mr-1" />
                                预览
                              </Button>
                              <Button
                                variant="ghost"
                                size="sm"
                                onClick={() => { setSelectedTheme(theme); setShowDeleteConfirm(true); }}
                                className="text-zinc-500 hover:text-red-400 text-xs h-8 ml-auto"
                              >
                                <Trash2 className="h-3.5 w-3.5" />
                              </Button>
                            </>
                          ) : (
                            <>
                              <Button
                                onClick={() => {
                                  setSelectedTheme(theme);
                                  setShowSettings(true);
                                }}
                                className="gap-1.5 bg-zinc-800 hover:bg-zinc-700 text-white text-xs h-8"
                              >
                                <Settings className="h-3.5 w-3.5" />
                                设置
                              </Button>
                              <Button
                                variant="ghost"
                                size="sm"
                                onClick={() => { setSelectedTheme(theme); setShowPreview(true); }}
                                className="text-zinc-400 hover:text-emerald-400 text-xs h-8"
                              >
                                <Eye className="h-3.5 w-3.5 mr-1" />
                                预览
                              </Button>
                            </>
                          )}
                        </div>
                      </CardContent>
                    </Card>
                  </motion.div>
                ))}
              </AnimatePresence>
            </div>

            {/* Empty state */}
            {themes.length === 0 && !loading && (
              <div className="text-center py-20">
                <Palette className="h-16 w-16 mx-auto text-zinc-700 mb-4" />
                <h3 className="text-lg font-semibold text-zinc-400 mb-2">暂无主题</h3>
                <p className="text-zinc-500 text-sm mb-6">安装一个主题开始使用，或创建自定义主题</p>
                <Button
                  onClick={() => setShowInstall(true)}
                  className="gap-2 bg-emerald-600 hover:bg-emerald-700 text-white"
                >
                  <Plus className="h-4 w-4" />
                  安装主题
                </Button>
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
                      <h2 className="text-lg font-bold">主题开发文档</h2>
                      <p className="text-zinc-400 text-sm">了解如何创建和开发自定义主题</p>
                    </div>
                  </div>

                  <div className="space-y-6">
                    {/* Theme Structure */}
                    <section>
                      <h3 className="text-sm font-semibold text-emerald-400 mb-3 flex items-center gap-2">
                        <Code2 className="h-4 w-4" /> 主题配置结构
                      </h3>
                      <div className="bg-zinc-800/50 rounded-lg p-4 text-sm font-mono text-zinc-300 whitespace-pre-wrap border border-zinc-800">
{`{
  "name": "my-theme",          // 主题唯一标识
  "displayName": "我的主题",    // 显示名称
  "description": "主题描述",    // 描述
  "version": "1.0.0",          // 版本号
  "author": "作者名",           // 作者
  "screenshot": "https://...", // 预览图URL
  "config": {                  // 主题配置（CSS变量映射）
    "primaryColor": "#10b981", // 主题色
    "accentColor": "#f59e0b",  // 强调色
    "fontHeading": "sans-serif", // 标题字体
    "fontBody": "sans-serif",  // 正文字体
    "sidebarPosition": "right", // 侧边栏位置
    "contentWidth": "1200px",  // 内容宽度
    "headerStyle": "fixed",    // 头部样式
    "borderRadius": 8,         // 圆角大小
    "darkMode": "auto",        // 暗色模式
    "customCss": ""            // 自定义CSS
  },
  "settings": {                // 设置表单定义
    "groups": [{
      "name": "colors",
      "label": "颜色设置",
      "fields": [
        { "key": "primaryColor", "label": "主题色",
          "type": "color" },
        { "key": "sidebarPosition", "label": "侧边栏",
          "type": "select",
          "options": ["left", "right", "none"] }
      ]
    }]
  }
}`}
                      </div>
                    </section>

                    {/* CSS Variables */}
                    <section>
                      <h3 className="text-sm font-semibold text-emerald-400 mb-3 flex items-center gap-2">
                        <Monitor className="h-4 w-4" /> 可用 CSS 变量
                      </h3>
                      <p className="text-zinc-400 text-sm mb-3">主题激活后，以下 CSS 变量会自动注入到前端页面的 <code className="bg-zinc-800 px-1.5 py-0.5 rounded text-emerald-400 text-xs">:root</code> 中：</p>
                      <div className="bg-zinc-800/50 rounded-lg p-4 text-sm font-mono text-zinc-300 whitespace-pre-wrap border border-zinc-800">
{`:root {
  --primary-color: #10b981;      /* 主题色 */
  --accent-color: #f59e0b;       /* 强调色 */
  --font-heading: sans-serif;    /* 标题字体 */
  --font-body: sans-serif;       /* 正文字体 */
  --content-width: 1200px;       /* 内容宽度 */
  --border-radius: 8px;          /* 圆角大小 */
  --sidebar-position: right;     /* 侧边栏位置 */
  --header-style: fixed;         /* 头部样式 */
  --site-primary: #10b981;       /* 站点主色（来自site_config） */
}`}
                      </div>
                      <p className="text-zinc-500 text-xs mt-2">在自定义CSS中可以直接使用这些变量，例如：<code className="bg-zinc-800 px-1.5 py-0.5 rounded text-emerald-400">.btn {'{'} background: var(--primary-color); {'}'}</code></p>
                    </section>

                    {/* Settings Schema */}
                    <section>
                      <h3 className="text-sm font-semibold text-emerald-400 mb-3 flex items-center gap-2">
                        <Settings className="h-4 w-4" /> 设置表单 Schema
                      </h3>
                      <p className="text-zinc-400 text-sm mb-3">主题的 <code className="bg-zinc-800 px-1.5 py-0.5 rounded text-emerald-400 text-xs">settings</code> 字段定义了在管理面板中显示的配置表单：</p>
                      <div className="bg-zinc-800/50 rounded-lg p-4 text-sm text-zinc-300 border border-zinc-800 space-y-2">
                        <div><span className="text-emerald-400">color</span> — 颜色选择器，渲染为颜色输入</div>
                        <div><span className="text-emerald-400">select</span> — 下拉选择，需提供 options 数组</div>
                        <div><span className="text-emerald-400">switch</span> — 开关切换，用于布尔值设置</div>
                        <div><span className="text-emerald-400">number</span> — 数字输入</div>
                        <div><span className="text-emerald-400">text</span> — 文本输入</div>
                      </div>
                    </section>

                    {/* Theme API */}
                    <section>
                      <h3 className="text-sm font-semibold text-emerald-400 mb-3 flex items-center gap-2">
                        <Code2 className="h-4 w-4" /> 主题 API
                      </h3>
                      <div className="space-y-3">
                        <div className="bg-zinc-800/50 rounded-lg p-4 text-sm border border-zinc-800">
                          <div className="flex items-center gap-2 mb-2">
                            <Badge className="bg-emerald-500/10 text-emerald-400 text-[10px]">GET</Badge>
                            <code className="text-zinc-300">/api/themes/active</code>
                          </div>
                          <p className="text-zinc-400 text-xs">获取当前激活的主题及其配置（公开接口，前端可用）</p>
                        </div>
                        <div className="bg-zinc-800/50 rounded-lg p-4 text-sm border border-zinc-800">
                          <div className="flex items-center gap-2 mb-2">
                            <Badge className="bg-emerald-500/10 text-emerald-400 text-[10px]">GET</Badge>
                            <code className="text-zinc-300">/api/themes</code>
                          </div>
                          <p className="text-zinc-400 text-xs">获取所有主题列表（需认证）</p>
                        </div>
                        <div className="bg-zinc-800/50 rounded-lg p-4 text-sm border border-zinc-800">
                          <div className="flex items-center gap-2 mb-2">
                            <Badge className="bg-amber-500/10 text-amber-400 text-[10px]">PUT</Badge>
                            <code className="text-zinc-300">/api/themes/:id</code>
                          </div>
                          <p className="text-zinc-400 text-xs">更新主题配置、激活/停用主题（需认证）</p>
                        </div>
                      </div>
                    </section>

                    {/* Creating a Theme */}
                    <section>
                      <h3 className="text-sm font-semibold text-emerald-400 mb-3 flex items-center gap-2">
                        <Info className="h-4 w-4" /> 创建主题步骤
                      </h3>
                      <ol className="text-zinc-300 text-sm space-y-2 list-decimal list-inside">
                        <li>点击「安装主题」按钮，填写主题基本信息</li>
                        <li>系统会自动创建默认的 config 和 settings</li>
                        <li>点击「设置」按钮自定义主题的配色、字体、布局等</li>
                        <li>保存后，CSS 变量会自动应用到前端页面</li>
                        <li>使用「高级」标签中的自定义 CSS 进一步定制样式</li>
                        <li>上传主题预览图（screenshot 字段）以便识别</li>
                      </ol>
                    </section>
                  </div>
                </CardContent>
              </Card>
            </div>
          </TabsContent>
        </Tabs>
      </div>

      {/* Upload Theme Dialog */}
      <Dialog open={showUpload} onOpenChange={setShowUpload}>
        <DialogContent className="bg-zinc-900 border-zinc-800 text-white max-w-lg">
          <DialogHeader>
            <DialogTitle className="flex items-center gap-2">
              <Upload className="h-5 w-5 text-emerald-400" />
              上传主题
            </DialogTitle>
          </DialogHeader>
          <div className="space-y-4 pt-2">
            <div
              className="border-2 border-dashed border-zinc-700 hover:border-emerald-500/40 rounded-xl p-8 text-center transition-colors cursor-pointer"
              onClick={() => document.getElementById('theme-upload-input')?.click()}
              onDragOver={(e) => { e.preventDefault(); e.stopPropagation(); }}
              onDrop={(e) => {
                e.preventDefault();
                e.stopPropagation();
                const files = e.dataTransfer.files;
                if (files.length > 0) {
                  const input = document.getElementById('theme-upload-input') as HTMLInputElement;
                  const dt = new DataTransfer();
                  dt.items.add(files[0]);
                  input.files = dt.files;
                  input.dispatchEvent(new Event('change'));
                }
              }}
            >
              <Upload className="h-10 w-10 text-zinc-500 mx-auto mb-3" />
              <p className="text-sm text-zinc-300 font-medium">拖拽 .zip 文件到此处或点击上传</p>
              <p className="text-xs text-zinc-500 mt-1">主题包应包含 theme.json 清单文件</p>
              <input
                id="theme-upload-input"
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
                    const res = await fetch('/api/themes/upload', { method: 'POST', body: formData });
                    if (res.ok) {
                      const data = await res.json();
                      toast.success(`主题「${data.displayName}」上传安装成功`);
                      setShowUpload(false);
                      fetchThemes();
                    } else {
                      const err = await res.json();
                      toast.error(err.error || '上传失败');
                    }
                  } catch {
                    toast.error('上传主题失败');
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
                <span className="text-sm text-zinc-400">正在上传并安装主题...</span>
              </div>
            )}
            <div className="p-3 rounded-lg bg-zinc-800/50 border border-zinc-800">
              <p className="text-xs text-zinc-400">主题包应包含 <code className="text-emerald-400">theme.json</code> 清单文件，格式如下：</p>
              <pre className="text-[10px] text-zinc-500 mt-2 overflow-x-auto">{`{
  "name": "my-theme",
  "displayName": "我的主题",
  "version": "1.0.0",
  "description": "主题描述",
  "author": "作者"
}`}</pre>
            </div>
          </div>
          <DialogFooter className="pt-4">
            <Button variant="ghost" onClick={() => setShowUpload(false)} className="text-zinc-400">取消</Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* Theme Settings / Customizer Dialog */}
      <Dialog open={showSettings} onOpenChange={setShowSettings}>
        <DialogContent className="bg-zinc-900 border-zinc-800 text-white max-w-2xl max-h-[90vh] overflow-y-auto">
          <DialogHeader>
            <DialogTitle className="flex items-center gap-2">
              <Settings className="h-5 w-5 text-emerald-400" />
              主题设置 — {selectedTheme?.displayName}
            </DialogTitle>
          </DialogHeader>
          {selectedTheme && (
            <ThemeCustomizer
              themeId={selectedTheme.id}
              themeName={selectedTheme.name}
              initialConfig={selectedTheme.config}
              onClose={() => setShowSettings(false)}
              onSaved={() => {
                fetchThemes();
              }}
            />
          )}
        </DialogContent>
      </Dialog>

      {/* Install Theme Dialog */}
      <Dialog open={showInstall} onOpenChange={setShowInstall}>
        <DialogContent className="bg-zinc-900 border-zinc-800 text-white max-w-lg">
          <DialogHeader>
            <DialogTitle className="flex items-center gap-2">
              <Download className="h-5 w-5 text-emerald-400" />
              安装主题
            </DialogTitle>
          </DialogHeader>
          <div className="space-y-4 pt-2 max-h-[60vh] overflow-y-auto">
            <p className="text-zinc-400 text-sm">手动注册一个新主题到系统中</p>
            <div className="space-y-3">
              <div>
                <Label className="text-zinc-300 text-sm">主题标识 *</Label>
                <Input
                  value={installForm.name}
                  onChange={(e) => setInstallForm({ ...installForm, name: e.target.value.replace(/\s/g, '-').toLowerCase() })}
                  placeholder="例如: my-theme"
                  className="bg-zinc-800 border-zinc-700 text-white mt-1"
                />
                <p className="text-xs text-zinc-500 mt-1">唯一标识，仅支持小写字母、数字和连字符</p>
              </div>
              <div>
                <Label className="text-zinc-300 text-sm">显示名称 *</Label>
                <Input
                  value={installForm.displayName}
                  onChange={(e) => setInstallForm({ ...installForm, displayName: e.target.value })}
                  placeholder="例如: 我的主题"
                  className="bg-zinc-800 border-zinc-700 text-white mt-1"
                />
              </div>
              <div>
                <Label className="text-zinc-300 text-sm">描述</Label>
                <Textarea
                  value={installForm.description}
                  onChange={(e) => setInstallForm({ ...installForm, description: e.target.value })}
                  placeholder="主题描述..."
                  rows={2}
                  className="bg-zinc-800 border-zinc-700 text-white mt-1"
                />
              </div>
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <Label className="text-zinc-300 text-sm">版本</Label>
                  <Input
                    value={installForm.version}
                    onChange={(e) => setInstallForm({ ...installForm, version: e.target.value })}
                    placeholder="1.0.0"
                    className="bg-zinc-800 border-zinc-700 text-white mt-1"
                  />
                </div>
                <div>
                  <Label className="text-zinc-300 text-sm">作者</Label>
                  <Input
                    value={installForm.author}
                    onChange={(e) => setInstallForm({ ...installForm, author: e.target.value })}
                    placeholder="作者名称"
                    className="bg-zinc-800 border-zinc-700 text-white mt-1"
                  />
                </div>
              </div>
              <div>
                <Label className="text-zinc-300 text-sm">主页链接</Label>
                <Input
                  value={installForm.homepage}
                  onChange={(e) => setInstallForm({ ...installForm, homepage: e.target.value })}
                  placeholder="https://..."
                  className="bg-zinc-800 border-zinc-700 text-white mt-1"
                />
              </div>
              <div>
                <Label className="text-zinc-300 text-sm">预览图 URL</Label>
                <Input
                  value={installForm.screenshot}
                  onChange={(e) => setInstallForm({ ...installForm, screenshot: e.target.value })}
                  placeholder="https://..."
                  className="bg-zinc-800 border-zinc-700 text-white mt-1"
                />
              </div>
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

      {/* Preview Dialog */}
      <Dialog open={showPreview} onOpenChange={setShowPreview}>
        <DialogContent className="bg-zinc-900 border-zinc-800 text-white max-w-5xl max-h-[90vh] p-0 overflow-hidden">
          <DialogHeader className="px-6 pt-6 pb-3">
            <DialogTitle className="flex items-center gap-2">
              <Eye className="h-5 w-5 text-emerald-400" />
              主题预览 — {selectedTheme?.displayName}
            </DialogTitle>
          </DialogHeader>
          {selectedTheme && (() => {
            let themeConfig = DEFAULT_CONFIG;
            try {
              if (selectedTheme.config) {
                themeConfig = { ...DEFAULT_CONFIG, ...JSON.parse(selectedTheme.config) };
              }
            } catch { /* use default */ }

            const cssVars = [
              `--primary-color: ${themeConfig.primaryColor}`,
              `--accent-color: ${themeConfig.accentColor}`,
              `--font-heading: ${themeConfig.fontHeading}`,
              `--font-body: ${themeConfig.fontBody}`,
              `--content-width: ${themeConfig.contentWidth}`,
              `--border-radius: ${themeConfig.borderRadius}px`,
              `--sidebar-position: ${themeConfig.sidebarPosition}`,
              `--header-style: ${themeConfig.headerStyle}`,
              `--site-primary: ${themeConfig.primaryColor}`,
            ].join('; ');

            const customCss = themeConfig.customCss || '';

            return (
              <div className="flex flex-col h-full">
                {/* Toolbar */}
                <div className="px-6 pb-3 flex items-center gap-3 flex-wrap">
                  <div className="flex items-center gap-2">
                    <Monitor className="h-4 w-4 text-zinc-400" />
                    <span className="text-xs text-zinc-400">实时预览</span>
                  </div>
                  <div className="flex items-center gap-1.5">
                    <div className="w-4 h-4 rounded border border-zinc-600" style={{ backgroundColor: themeConfig.primaryColor }} />
                    <span className="text-[10px] text-zinc-500">{themeConfig.primaryColor}</span>
                  </div>
                  <div className="flex items-center gap-1.5">
                    <div className="w-4 h-4 rounded border border-zinc-600" style={{ backgroundColor: themeConfig.accentColor }} />
                    <span className="text-[10px] text-zinc-500">{themeConfig.accentColor}</span>
                  </div>
                  <div className="ml-auto flex items-center gap-2">
                    <span className="text-[10px] text-zinc-500">v{selectedTheme.version}</span>
                    {selectedTheme.active && (
                      <Badge className="text-[10px] bg-emerald-500/10 text-emerald-400 border-emerald-500/20">当前使用</Badge>
                    )}
                  </div>
                </div>
                {/* Iframe Preview */}
                <div className="flex-1 px-6 pb-3 min-h-0">
                  <div className="rounded-xl overflow-hidden border border-zinc-700 h-[500px] bg-zinc-800">
                    <iframe
                      src="/"
                      title="主题预览"
                      className="w-full h-full border-0"
                      onLoad={(e) => {
                        try {
                          const iframeDoc = (e.target as HTMLIFrameElement).contentDocument;
                          if (iframeDoc) {
                            // Inject theme CSS variables into the iframe
                            let styleEl = iframeDoc.getElementById('theme-preview-override');
                            if (!styleEl) {
                              styleEl = iframeDoc.createElement('style');
                              styleEl.id = 'theme-preview-override';
                              iframeDoc.head.appendChild(styleEl);
                            }
                            styleEl.textContent = `:root { ${cssVars} } ${customCss}`;
                          }
                        } catch {
                          // Cross-origin restriction - fallback to static preview handled below
                        }
                      }}
                    />
                  </div>
                </div>
                {/* Bottom actions */}
                <div className="px-6 pb-6 pt-2 flex items-center gap-3 border-t border-zinc-800">
                  {selectedTheme.description && (
                    <p className="text-xs text-zinc-400 flex-1 line-clamp-1">{selectedTheme.description}</p>
                  )}
                  {!selectedTheme.description && <div className="flex-1" />}
                  {selectedTheme.homepage && (
                    <a
                      href={selectedTheme.homepage}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="flex items-center gap-1 text-xs text-emerald-400 hover:text-emerald-300 transition-colors"
                    >
                      <ExternalLink className="h-3 w-3" />
                      主页
                    </a>
                  )}
                  {!selectedTheme.active && (
                    <Button
                      onClick={() => {
                        activateTheme(selectedTheme.id);
                        setShowPreview(false);
                      }}
                      disabled={activatingId === selectedTheme.id}
                      className="bg-emerald-600 hover:bg-emerald-700 text-white gap-2 text-sm"
                    >
                      {activatingId === selectedTheme.id ? (
                        <Loader2 className="h-4 w-4 animate-spin" />
                      ) : (
                        <Zap className="h-4 w-4" />
                      )}
                      激活此主题
                    </Button>
                  )}
                </div>
              </div>
            );
          })()}
        </DialogContent>
      </Dialog>

      {/* Delete Confirm Dialog */}
      <Dialog open={showDeleteConfirm} onOpenChange={setShowDeleteConfirm}>
        <DialogContent className="bg-zinc-900 border-zinc-800 text-white max-w-sm">
          <DialogHeader>
            <DialogTitle className="flex items-center gap-2 text-red-400">
              <Trash2 className="h-5 w-5" />
              确认删除
            </DialogTitle>
          </DialogHeader>
          <p className="text-zinc-400 text-sm">
            确定要删除主题「{selectedTheme?.displayName}」吗？此操作不可撤销。
          </p>
          <DialogFooter className="pt-4">
            <Button variant="ghost" onClick={() => setShowDeleteConfirm(false)} className="text-zinc-400">取消</Button>
            <Button
              onClick={() => selectedTheme && deleteTheme(selectedTheme.id)}
              disabled={deletingId === selectedTheme?.id}
              className="bg-red-600 hover:bg-red-700 text-white gap-2"
            >
              {deletingId === selectedTheme?.id ? (
                <Loader2 className="h-4 w-4 animate-spin" />
              ) : (
                <Trash2 className="h-4 w-4" />
              )}
              删除
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </AdminLayoutInner>
  );
}
