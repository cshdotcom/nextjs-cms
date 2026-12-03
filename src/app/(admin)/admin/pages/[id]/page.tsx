'use client';

import { useEffect, useState, useCallback, useRef, useMemo } from 'react';
import { useSession } from 'next-auth/react';
import { useRouter, useParams } from 'next/navigation';
import { useAppStore } from '@/lib/store';
import { EditorPanel } from '@/components/editor/editor-panel';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Textarea } from '@/components/ui/textarea';
import { Switch } from '@/components/ui/switch';
import { Badge } from '@/components/ui/badge';
import { Separator } from '@/components/ui/separator';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog';
import { toast } from 'sonner';
import {
  ArrowLeft, Save, Eye, Loader2, Settings,
  Clock, Check, AlertCircle, X, Globe, Layout,
  FileText, Search, ExternalLink
} from 'lucide-react';

type SaveStatus = 'idle' | 'saving' | 'saved' | 'unsaved' | 'error';

interface PageData {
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
  blocks: { id: string; type: string; content: string; order: number }[];
  children?: { id: string; title: string; slug: string }[];
  parent?: { id: string; title: string; slug: string } | null;
}

interface ParentPage {
  id: string;
  title: string;
  slug: string;
}

export default function AdminPageEditor() {
  const { data: session, status } = useSession();
  const router = useRouter();
  const params = useParams();
  const pageId = params.id as string;

  const setCurrentPage = useAppStore((s) => s.setCurrentPage);
  const setMode = useAppStore((s) => s.setMode);
  const [loading, setLoading] = useState(true);
  const [notFound, setNotFound] = useState(false);
  const [showSettings, setShowSettings] = useState(true);
  const [page, setPage] = useState<PageData | null>(null);
  const [parentPages, setParentPages] = useState<ParentPage[]>([]);
  const [dirty, setDirty] = useState(false);
  const [saveStatus, setSaveStatus] = useState<SaveStatus>('idle');
  const [lastSavedAt, setLastSavedAt] = useState<Date | null>(null);
  const [saving, setSaving] = useState(false);
  const [showPreview, setShowPreview] = useState(false);
  const autoSaveTimerRef = useRef<NodeJS.Timeout | null>(null);

  useEffect(() => {
    if (status === 'unauthenticated') {
      router.push('/admin/login');
    }
  }, [status, router]);

  useEffect(() => {
    if (status !== 'authenticated' || !pageId) return;
    loadPage();
    loadParentPages();
  }, [status, pageId]);

  const loadPage = async () => {
    try {
      const res = await fetch(`/api/pages/${pageId}`);
      if (!res.ok) {
        setNotFound(true);
        return;
      }
      const data = await res.json();
      setPage(data);
      setCurrentPage(data);
      setMode('editor');
    } catch (err) {
      console.error('Failed to load page:', err);
      setNotFound(true);
    } finally {
      setLoading(false);
    }
  };

  const loadParentPages = async () => {
    try {
      const res = await fetch('/api/pages');
      if (res.ok) {
        const data = await res.json();
        const pages = Array.isArray(data) ? data : [];
        // Filter out current page and its children to avoid circular references
        setParentPages(pages.filter((p: ParentPage) => p.id !== pageId));
      }
    } catch {}
  };

  const updateField = (field: string, value: unknown) => {
    if (!page) return;
    const updated = { ...page, [field]: value };
    setPage(updated);
    setCurrentPage(updated);
    setDirty(true);
    setSaveStatus('unsaved');
  };

  const savePage = useCallback(async () => {
    if (!page) return;
    setSaving(true);
    setSaveStatus('saving');
    try {
      const res = await fetch(`/api/pages/${page.id}`, {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          title: page.title,
          description: page.description,
          keywords: page.keywords,
          ogImage: page.ogImage,
          slug: page.slug,
          parentId: page.parentId,
          sortOrder: page.sortOrder,
          published: page.published,
          noIndex: page.noIndex,
          noFollow: page.noFollow,
          template: page.template,
          metaTitle: page.metaTitle,
          metaDescription: page.metaDescription,
          scheduledAt: page.scheduledAt,
          blocks: page.blocks.map((b) => ({
            id: b.id,
            type: b.type,
            content: b.content,
            order: b.order,
          })),
        }),
      });

      if (res.ok) {
        const data = await res.json();
        setPage(data);
        setCurrentPage(data);
        setDirty(false);
        setSaveStatus('saved');
        setLastSavedAt(new Date());
        toast.success('页面已保存');
      } else {
        const err = await res.json();
        toast.error(err.error || '保存失败');
        setSaveStatus('error');
      }
    } catch {
      toast.error('保存失败');
      setSaveStatus('error');
    } finally {
      setSaving(false);
    }
  }, [page, setCurrentPage]);

  // Auto-save every 30 seconds
  useEffect(() => {
    if (!dirty || saving) return;
    if (autoSaveTimerRef.current) {
      clearInterval(autoSaveTimerRef.current);
    }
    autoSaveTimerRef.current = setInterval(() => {
      if (dirty && !saving) {
        savePage();
      }
    }, 30000);
    return () => {
      if (autoSaveTimerRef.current) {
        clearInterval(autoSaveTimerRef.current);
      }
    };
  }, [dirty, saving, savePage]);

  // Ctrl+S shortcut
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if ((e.ctrlKey || e.metaKey) && e.key === 's') {
        e.preventDefault();
        if (dirty && !saving) {
          savePage();
        }
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [dirty, saving, savePage]);

  // Auto-generate slug from title
  const generateSlug = (title: string) => {
    return title
      .toLowerCase()
      .replace(/[^a-z0-9\u4e00-\u9fa5]+/g, '-')
      .replace(/^-|-$/g, '');
  };

  // Save status display
  const renderSaveStatus = () => {
    switch (saveStatus) {
      case 'saving':
        return (
          <span className="flex items-center gap-1 text-amber-400 text-xs">
            <Loader2 className="h-3 w-3 animate-spin" />保存中...
          </span>
        );
      case 'saved':
        return (
          <span className="flex items-center gap-1 text-emerald-400 text-xs">
            <Check className="h-3 w-3" />已保存
            {lastSavedAt && (
              <span className="text-zinc-500 ml-1">
                {lastSavedAt.toLocaleTimeString('zh-CN', { hour: '2-digit', minute: '2-digit' })}
              </span>
            )}
          </span>
        );
      case 'unsaved':
        return (
          <span className="flex items-center gap-1 text-amber-400 text-xs">
            <AlertCircle className="h-3 w-3" />未保存
          </span>
        );
      case 'error':
        return (
          <span className="flex items-center gap-1 text-red-400 text-xs">
            <AlertCircle className="h-3 w-3" />保存失败
          </span>
        );
      default:
        return null;
    }
  };

  if (status === 'loading' || loading) {
    return (
      <div className="min-h-screen bg-zinc-950 flex items-center justify-center">
        <div className="animate-spin w-8 h-8 border-2 border-emerald-500 border-t-transparent rounded-full" />
      </div>
    );
  }

  if (notFound) {
    return (
      <div className="min-h-screen bg-zinc-950 flex flex-col items-center justify-center">
        <h1 className="text-2xl font-bold mb-2 text-white">页面未找到</h1>
        <p className="text-zinc-400 mb-4">该页面不存在或已被删除</p>
        <Button
          onClick={() => router.push('/admin/pages')}
          className="bg-emerald-600 hover:bg-emerald-700 text-white"
        >
          返回页面列表
        </Button>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-zinc-950 text-white">
      {/* Top action bar */}
      <div className="sticky top-0 z-30 bg-zinc-900/80 backdrop-blur-xl border-b border-zinc-800 px-4 md:px-8 py-3 flex items-center justify-between gap-3">
        <div className="flex items-center gap-3 min-w-0">
          <Button variant="ghost" size="sm" onClick={() => router.push('/admin/pages')} className="text-zinc-400 gap-1 shrink-0">
            <ArrowLeft className="h-4 w-4" />返回
          </Button>
          <div className="min-w-0">
            <Input
              value={page?.title || ''}
              onChange={e => updateField('title', e.target.value)}
              placeholder="输入页面标题..."
              className="bg-transparent border-none text-lg font-bold text-white placeholder:text-zinc-600 focus-visible:ring-0 p-0 h-auto"
            />
          </div>
        </div>
        <div className="flex items-center gap-2 shrink-0">
          {renderSaveStatus()}
          <Button
            variant="ghost"
            size="sm"
            onClick={() => {
              const url = `/${page?.slug === 'home' ? '' : page?.slug}`;
              window.open(url, '_blank');
            }}
            className="text-zinc-400 hover:text-white gap-1"
            title="在新标签页预览"
          >
            <ExternalLink className="h-4 w-4" /><span className="hidden md:inline">预览</span>
          </Button>
          <Button onClick={() => savePage()} disabled={saving} variant="outline" className="gap-1 text-zinc-300 border-zinc-700 text-xs md:text-sm" title="Ctrl+S">
            {saving ? <Loader2 className="h-3.5 w-3.5 animate-spin" /> : <Save className="h-3.5 w-3.5" />}保存
          </Button>
          <Button
            onClick={async () => {
              if (!page?.published) {
                updateField('published', true);
                // Small delay to ensure state is updated before saving
                setTimeout(() => savePage(), 100);
              } else {
                savePage();
              }
            }}
            disabled={saving}
            className="gap-1 bg-emerald-600 hover:bg-emerald-700 text-white text-xs md:text-sm"
          >
            {saving ? <Loader2 className="h-3.5 w-3.5 animate-spin" /> : <Eye className="h-3.5 w-3.5" />}
            {page?.published ? '保存并更新' : '保存并发布'}
          </Button>
          <Button variant="ghost" size="sm" onClick={() => setShowSettings(!showSettings)} className="text-zinc-400 md:hidden">
            <Settings className="h-4 w-4" />
          </Button>
        </div>
      </div>

      <div className="flex">
        {/* Editor area - uses the existing EditorPanel */}
        <div className={`flex-1 ${showSettings ? 'lg:mr-80' : ''}`}>
          <EditorPanel />
        </div>

        {/* Settings panel */}
        {showSettings && (
          <div className="hidden lg:block fixed right-0 top-[57px] bottom-0 w-80 bg-zinc-900 border-l border-zinc-800 overflow-y-auto p-5 space-y-6">
            {/* Page status */}
            <div>
              <h3 className="text-sm font-semibold text-emerald-400 mb-3 flex items-center gap-2"><Eye className="h-4 w-4" />页面状态</h3>
              <div className="space-y-3">
                <div className="flex items-center justify-between">
                  <span className="text-sm text-zinc-300">发布状态</span>
                  <div className="flex items-center gap-2">
                    <Switch
                      checked={page?.published || false}
                      onCheckedChange={v => updateField('published', v)}
                    />
                    <Badge className={`text-[10px] ${page?.published ? 'bg-emerald-500/10 text-emerald-400' : 'bg-zinc-800 text-zinc-400'}`}>
                      {page?.published ? '已发布' : '草稿'}
                    </Badge>
                  </div>
                </div>
                {page?.scheduledAt && new Date(page.scheduledAt) > new Date() && (
                  <div className="p-2.5 rounded-lg bg-blue-500/5 border border-blue-500/20">
                    <div className="flex items-center gap-2 text-blue-400 text-xs font-medium mb-1">
                      <Clock className="h-3.5 w-3.5" />定时发布
                    </div>
                    <p className="text-xs text-zinc-400">
                      将于 <span className="text-blue-300">{new Date(page.scheduledAt).toLocaleString('zh-CN')}</span> 自动发布
                    </p>
                  </div>
                )}
              </div>
            </div>

            <Separator className="bg-zinc-800" />

            {/* Slug editor */}
            <div>
              <h3 className="text-sm font-semibold text-emerald-400 mb-3 flex items-center gap-2"><FileText className="h-4 w-4" />URL路径</h3>
              <div className="space-y-2">
                <Label className="text-zinc-300 text-xs">Slug</Label>
                <div className="flex items-center gap-2">
                  <Input
                    value={page?.slug || ''}
                    onChange={e => updateField('slug', e.target.value)}
                    placeholder="page-slug"
                    className="bg-zinc-800 border-zinc-700 text-white text-sm flex-1"
                  />
                  <Button
                    variant="ghost"
                    size="sm"
                    onClick={() => {
                      if (page?.title) {
                        updateField('slug', generateSlug(page.title));
                      }
                    }}
                    className="text-zinc-400 hover:text-white text-xs h-8 shrink-0"
                    title="从标题自动生成"
                  >
                    自动生成
                  </Button>
                </div>
                <p className="text-[10px] text-zinc-500">
                  页面URL: /{page?.slug || 'untitled'}
                </p>
              </div>
            </div>

            <Separator className="bg-zinc-800" />

            {/* Template selector */}
            <div>
              <h3 className="text-sm font-semibold text-emerald-400 mb-3 flex items-center gap-2"><Layout className="h-4 w-4" />页面模板</h3>
              <Select
                value={page?.template || 'default'}
                onValueChange={v => updateField('template', v)}
              >
                <SelectTrigger className="bg-zinc-800 border-zinc-700 text-white text-sm">
                  <SelectValue placeholder="选择模板" />
                </SelectTrigger>
                <SelectContent className="bg-zinc-800 border-zinc-700 text-white">
                  <SelectItem value="default">
                    <div className="flex items-center gap-2">
                      <Layout className="h-3.5 w-3.5" />
                      <div>
                        <p className="text-sm">默认模板</p>
                        <p className="text-[10px] text-zinc-400">标准页面布局</p>
                      </div>
                    </div>
                  </SelectItem>
                  <SelectItem value="full-width">
                    <div className="flex items-center gap-2">
                      <Layout className="h-3.5 w-3.5" />
                      <div>
                        <p className="text-sm">全宽模板</p>
                        <p className="text-[10px] text-zinc-400">无侧边栏，内容占满宽度</p>
                      </div>
                    </div>
                  </SelectItem>
                  <SelectItem value="sidebar">
                    <div className="flex items-center gap-2">
                      <Layout className="h-3.5 w-3.5" />
                      <div>
                        <p className="text-sm">侧边栏模板</p>
                        <p className="text-[10px] text-zinc-400">左侧内容 + 右侧侧边栏</p>
                      </div>
                    </div>
                  </SelectItem>
                </SelectContent>
              </Select>
            </div>

            <Separator className="bg-zinc-800" />

            {/* Parent page */}
            <div>
              <h3 className="text-sm font-semibold text-emerald-400 mb-3">父级页面</h3>
              <select
                value={page?.parentId || ''}
                onChange={e => updateField('parentId', e.target.value || null)}
                className="w-full rounded-md bg-zinc-800 border border-zinc-700 text-white px-3 py-2 text-sm"
              >
                <option value="">无父级（顶级页面）</option>
                {parentPages.map(p => (
                  <option key={p.id} value={p.id}>{p.title} (/{p.slug})</option>
                ))}
              </select>
              {page?.parent && (
                <p className="text-xs text-zinc-500 mt-1.5">
                  当前父级: <span className="text-emerald-400">{page.parent.title}</span>
                </p>
              )}
            </div>

            <Separator className="bg-zinc-800" />

            {/* SEO Settings */}
            <div>
              <h3 className="text-sm font-semibold text-emerald-400 mb-3 flex items-center gap-2"><Globe className="h-4 w-4" />SEO设置</h3>
              <div className="space-y-3">
                <div>
                  <Label className="text-zinc-300 text-xs">Meta 标题</Label>
                  <Input
                    value={page?.metaTitle || ''}
                    onChange={e => updateField('metaTitle', e.target.value)}
                    placeholder="覆盖默认页面标题"
                    className="bg-zinc-800 border-zinc-700 text-white mt-1 text-sm"
                  />
                </div>
                <div>
                  <Label className="text-zinc-300 text-xs">Meta 描述</Label>
                  <Textarea
                    value={page?.metaDescription || ''}
                    onChange={e => updateField('metaDescription', e.target.value)}
                    placeholder="SEO描述（建议不超过160字符）"
                    rows={2}
                    className="bg-zinc-800 border-zinc-700 text-white mt-1 text-sm"
                  />
                  <p className="text-[10px] text-zinc-500 mt-1">
                    {(page?.metaDescription || '').length}/160 字符
                  </p>
                </div>
                <div>
                  <Label className="text-zinc-300 text-xs">关键词</Label>
                  <Input
                    value={page?.keywords || ''}
                    onChange={e => updateField('keywords', e.target.value)}
                    placeholder="多个关键词用逗号分隔"
                    className="bg-zinc-800 border-zinc-700 text-white mt-1 text-sm"
                  />
                </div>
                <div className="flex items-center justify-between">
                  <span className="text-sm text-zinc-300">禁止索引 (noIndex)</span>
                  <Switch
                    checked={page?.noIndex || false}
                    onCheckedChange={v => updateField('noIndex', v)}
                  />
                </div>
                <div className="flex items-center justify-between">
                  <span className="text-sm text-zinc-300">禁止追踪 (noFollow)</span>
                  <Switch
                    checked={page?.noFollow || false}
                    onCheckedChange={v => updateField('noFollow', v)}
                  />
                </div>
              </div>

              {/* SEO Preview Card */}
              <div className="mt-4 p-3 bg-white rounded-lg border border-zinc-200">
                <p className="text-[10px] text-zinc-400 mb-1.5 flex items-center gap-1"><Search className="h-3 w-3" />Google 搜索预览</p>
                <p className="text-blue-700 text-sm truncate hover:underline cursor-pointer">
                  {(page?.metaTitle || page?.title || '页面标题').substring(0, 60)}
                </p>
                <p className="text-green-700 text-xs truncate">
                  {typeof window !== 'undefined' ? window.location.origin : 'https://example.com'}/{page?.slug || 'page-slug'}
                </p>
                <p className="text-zinc-600 text-xs line-clamp-2 mt-0.5">
                  {(page?.metaDescription || page?.description || '暂无描述...').substring(0, 160)}
                </p>
              </div>
            </div>

            <Separator className="bg-zinc-800" />

            {/* Schedule */}
            <div>
              <h3 className="text-sm font-semibold text-emerald-400 mb-3 flex items-center gap-2"><Clock className="h-4 w-4" />定时发布</h3>
              <Input
                type="datetime-local"
                value={page?.scheduledAt ? new Date(page.scheduledAt).toISOString().slice(0, 16) : ''}
                onChange={e => updateField('scheduledAt', e.target.value ? new Date(e.target.value).toISOString() : null)}
                className="bg-zinc-800 border-zinc-700 text-white text-sm"
              />
              {page?.scheduledAt && new Date(page.scheduledAt) > new Date() ? (
                <div className="mt-2 flex items-center justify-between">
                  <p className="text-xs text-blue-400">
                    将于 {new Date(page.scheduledAt).toLocaleDateString('zh-CN')} 发布
                  </p>
                  <Button
                    variant="ghost"
                    size="sm"
                    onClick={() => updateField('scheduledAt', null)}
                    className="text-red-400 hover:text-red-300 h-6 text-[10px] gap-1 px-0"
                  >
                    <X className="h-3 w-3" />取消
                  </Button>
                </div>
              ) : (
                <p className="text-xs text-zinc-500 mt-1.5">设置未来时间后，页面将在指定时间自动发布</p>
              )}
            </div>

            <Separator className="bg-zinc-800" />

            {/* Page info */}
            <div className="text-center text-zinc-600 text-xs space-y-1.5">
              <p>创建于 {page?.createdAt ? new Date(page.createdAt).toLocaleString('zh-CN') : '-'}</p>
              <p>更新于 {page?.updatedAt ? new Date(page.updatedAt).toLocaleString('zh-CN') : '-'}</p>
              {page?.blocks && (
                <p>{page.blocks.length} 个区块</p>
              )}
              <Separator className="bg-zinc-800 my-2" />
              <p>草稿每30秒自动保存</p>
              <p className="flex items-center justify-center gap-1">
                <kbd className="px-1.5 py-0.5 bg-zinc-800 rounded text-[10px] border border-zinc-700">Ctrl</kbd>
                <span>+</span>
                <kbd className="px-1.5 py-0.5 bg-zinc-800 rounded text-[10px] border border-zinc-700">S</kbd>
                <span className="ml-1">手动保存</span>
              </p>
            </div>
          </div>
        )}
      </div>

      {/* Unsaved warning bar */}
      {dirty && saveStatus === 'unsaved' && (
        <div className="fixed bottom-4 left-1/2 -translate-x-1/2 bg-amber-500/10 border border-amber-500/20 text-amber-400 px-4 py-2 rounded-lg text-sm flex items-center gap-2 z-50">
          <AlertCircle className="h-4 w-4" />
          <span>有未保存的更改</span>
          <Button size="sm" onClick={() => savePage()} disabled={saving} className="bg-emerald-600 hover:bg-emerald-700 text-white text-xs h-7">
            {saving ? <Loader2 className="h-3 w-3 animate-spin" /> : '保存 (Ctrl+S)'}
          </Button>
        </div>
      )}
    </div>
  );
}
