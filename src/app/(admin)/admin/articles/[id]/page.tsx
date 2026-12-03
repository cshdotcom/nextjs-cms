'use client';

import { useEffect, useState, useCallback, useRef, useMemo } from 'react';
import { useSession } from 'next-auth/react';
import { useRouter, useParams } from 'next/navigation';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Textarea } from '@/components/ui/textarea';
import { Switch } from '@/components/ui/switch';
import { Badge } from '@/components/ui/badge';
import { Separator } from '@/components/ui/separator';
import { Tabs, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { AdminLayoutInner } from '@/components/admin/admin-layout';
import { TiptapEditor } from '@/components/editor/tiptap-editor';
import { MarkdownRenderer } from '@/components/markdown/markdown-renderer';
import { toast } from 'sonner';
import {
  ArrowLeft, Save, Eye, Send, Loader2, Settings,
  Image as ImageIcon, Star, Lock, Globe, Tag,
  History, RotateCcw, Check, AlertCircle, Clock,
  FileText, Keyboard, Upload, X, List, Search
} from 'lucide-react';

interface ArticleData {
  id: string;
  title: string;
  subtitle?: string;
  slug: string;
  content: string;
  excerpt?: string;
  coverImage?: string;
  published: boolean;
  featured: boolean;
  allowComment: boolean;
  password?: string;
  metaTitle?: string;
  metaDescription?: string;
  metaKeywords?: string;
  canonicalUrl?: string;
  categoryId?: string;
  tags?: { id: string; name: string; color?: string }[];
  author?: { name?: string; username: string };
  status?: string;
  scheduledAt?: string;
  versions?: VersionData[];
  aiSummary?: string;
  aiSummaryAt?: string;
}

interface VersionData {
  id: string;
  version: number;
  title: string;
  content?: string;
  excerpt?: string;
  changeNote?: string;
  createdAt: string;
}

interface CategoryItem { id: string; name: string }
interface TagItem { id: string; name: string; color?: string }

type SaveStatus = 'idle' | 'saving' | 'saved' | 'unsaved' | 'error';
type EditorView = 'edit' | 'preview' | 'split';

export default function ArticleEditorPage() {
  const { data: session, status } = useSession();
  const router = useRouter();
  const params = useParams();
  const articleId = params.id as string;
  const isNew = articleId === 'new';

  const [article, setArticle] = useState<Partial<ArticleData>>({
    title: '', slug: '', content: '', published: false, featured: false, allowComment: true,
  });
  const [categories, setCategories] = useState<CategoryItem[]>([]);
  const [allTags, setAllTags] = useState<TagItem[]>([]);
  const [selectedTagIds, setSelectedTagIds] = useState<Set<string>>(new Set());
  const [loading, setLoading] = useState(!isNew);
  const [saving, setSaving] = useState(false);
  const [showSettings, setShowSettings] = useState(true);
  const [editorMode, setEditorMode] = useState<'rich' | 'markdown'>('rich');
  const [dirty, setDirty] = useState(false);
  const [versions, setVersions] = useState<VersionData[]>([]);
  const [showVersions, setShowVersions] = useState(false);
  const [previewVersion, setPreviewVersion] = useState<VersionData | null>(null);
  const [saveStatus, setSaveStatus] = useState<SaveStatus>('idle');
  const [lastSavedAt, setLastSavedAt] = useState<Date | null>(null);
  const [editorView, setEditorView] = useState<EditorView>('edit');
  const [coverDragOver, setCoverDragOver] = useState(false);
  const [showShortcuts, setShowShortcuts] = useState(false);
  const [aiSummaryLoading, setAiSummaryLoading] = useState(false);
  const autoSaveTimerRef = useRef<NodeJS.Timeout | null>(null);
  const coverInputRef = useRef<HTMLInputElement>(null);

  // Compute article status for display
  const articleStatus = useMemo(() => {
    if (article.published && article.scheduledAt && new Date(article.scheduledAt) > new Date()) {
      return 'scheduled';
    }
    if (article.published) return 'published';
    return 'draft';
  }, [article.published, article.scheduledAt]);

  const isScheduled = articleStatus === 'scheduled';

  // Word count and reading time
  const contentStats = useMemo(() => {
    const text = article.content?.replace(/<[^>]*>/g, '') || '';
    const charCount = text.length;
    const wordCount = text.trim() ? text.trim().split(/\s+/).length : 0;
    const readingTime = Math.max(1, Math.ceil(charCount / 500));
    return { charCount, wordCount, readingTime };
  }, [article.content]);

  // Auto-generated TOC from headings
  const editorToc = useMemo(() => {
    if (!article.content) return [];
    const headingRegex = /<h([1-4])[^>]*>(.*?)<\/h[1-4]>/g;
    const items: { id: string; text: string; level: number }[] = [];
    let match;
    while ((match = headingRegex.exec(article.content)) !== null) {
      const level = parseInt(match[1]);
      const text = match[2].replace(/<[^>]*>/g, '').trim();
      if (text) {
        const id = text.toLowerCase().replace(/[^\w\u4e00-\u9fa5]+/g, '-').replace(/^-+|-+$/g, '');
        items.push({ id, text, level });
      }
    }
    return items;
  }, [article.content]);

  useEffect(() => { if (status === 'unauthenticated') router.push('/admin/login'); }, [status, router]);
  useEffect(() => {
    if (status !== 'authenticated') return;
    fetchCategories();
    fetchTags();
    if (!isNew) fetchArticle();
    else setLoading(false);
  }, [status, articleId]);

  const fetchArticle = async () => {
    try {
      const res = await fetch(`/api/articles/${articleId}`);
      if (res.ok) {
        const data = await res.json();
        setArticle(data);
        setSelectedTagIds(new Set(data.tags?.map((t: TagItem) => t.id) || []));
        setVersions(data.versions || []);
      } else toast.error('文章不存在');
    } catch { toast.error('加载失败'); }
    finally { setLoading(false); }
  };

  const fetchCategories = async () => {
    try { const res = await fetch('/api/categories'); if (res.ok) setCategories(await res.json()); } catch {}
  };

  const fetchTags = async () => {
    try { const res = await fetch('/api/tags'); if (res.ok) setAllTags(await res.json()); } catch {}
  };

  const updateField = (field: string, value: unknown) => {
    setArticle(prev => ({ ...prev, [field]: value }));
    setDirty(true);
    setSaveStatus('unsaved');
  };

  const saveArticle = useCallback(async (publish?: boolean) => {
    if (!article.title?.trim()) { toast.error('标题不能为空'); return; }
    setSaving(true);
    setSaveStatus('saving');
    try {
      const slug = article.slug || article.title!.toLowerCase().replace(/[^a-z0-9\u4e00-\u9fa5]+/g, '-').replace(/^-|-$/g, '');
      const payload = {
        ...article,
        slug,
        published: publish !== undefined ? publish : article.published,
        tagIds: [...selectedTagIds],
      };

      const url = isNew ? '/api/articles' : `/api/articles/${articleId}`;
      const method = isNew ? 'POST' : 'PUT';
      const res = await fetch(url, { method, headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(payload) });

      if (res.ok) {
        const data = await res.json();
        if (publish) {
          toast.success('文章已发布');
        } else {
          toast.success('草稿已保存');
        }
        setDirty(false);
        setSaveStatus('saved');
        setLastSavedAt(new Date());
        if (isNew) router.replace(`/admin/articles/${data.id}`);
      } else {
        const err = await res.json();
        toast.error(err.error || '保存失败');
        setSaveStatus('error');
      }
    } catch {
      toast.error('保存失败');
      setSaveStatus('error');
    }
    finally { setSaving(false); }
  }, [article, isNew, articleId, selectedTagIds, router]);

  // Auto-save every 30 seconds when there are changes
  useEffect(() => {
    if (!dirty || isNew || saving) return;

    if (autoSaveTimerRef.current) {
      clearInterval(autoSaveTimerRef.current);
    }

    autoSaveTimerRef.current = setInterval(() => {
      if (dirty && !saving) {
        saveArticle();
      }
    }, 30000);

    return () => {
      if (autoSaveTimerRef.current) {
        clearInterval(autoSaveTimerRef.current);
      }
    };
  }, [dirty, isNew, saving, saveArticle]);

  // Ctrl+S keyboard shortcut
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if ((e.ctrlKey || e.metaKey) && e.key === 's') {
        e.preventDefault();
        if (dirty && !saving) {
          saveArticle();
        }
      }
    };

    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [dirty, saving, saveArticle]);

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
    return <div className="min-h-screen bg-zinc-950 flex items-center justify-center"><div className="animate-spin w-10 h-10 border-2 border-emerald-500 border-t-transparent rounded-full" /></div>;
  }

  return (
    <AdminLayoutInner activeItem="articles">
      {/* Top action bar */}
      <div className="sticky top-0 z-30 bg-zinc-900/80 backdrop-blur-xl border-b border-zinc-800 px-4 md:px-8 py-3 flex items-center justify-between gap-3">
        <div className="flex items-center gap-3 min-w-0">
          <Button variant="ghost" size="sm" onClick={() => router.push('/admin/articles')} className="text-zinc-400 gap-1 shrink-0">
            <ArrowLeft className="h-4 w-4" />返回
          </Button>
          <div className="min-w-0">
            <Input
              value={article.title || ''}
              onChange={e => updateField('title', e.target.value)}
              placeholder="输入文章标题..."
              className="bg-transparent border-none text-lg font-bold text-white placeholder:text-zinc-600 focus-visible:ring-0 p-0 h-auto"
            />
          </div>
        </div>
        <div className="flex items-center gap-2 shrink-0">
          {/* Word count & reading time */}
          <div className="hidden md:flex items-center gap-3 text-xs text-zinc-500 mr-2">
            <span className="flex items-center gap-1" title="字符数"><FileText className="h-3 w-3" />{contentStats.charCount}</span>
            <span className="flex items-center gap-1" title="预计阅读时间"><Clock className="h-3 w-3" />{contentStats.readingTime}分钟</span>
          </div>

          {/* Save status indicator */}
          {renderSaveStatus()}

          {/* Editor view toggle */}
          <div className="hidden md:flex items-center border border-zinc-700 rounded-md overflow-hidden">
            <button onClick={() => setEditorView('edit')} className={`px-2 py-1 text-[10px] ${editorView === 'edit' ? 'bg-zinc-700 text-white' : 'text-zinc-400 hover:text-zinc-200'}`} title="编辑模式">编辑</button>
            <button onClick={() => setEditorView('split')} className={`px-2 py-1 text-[10px] ${editorView === 'split' ? 'bg-zinc-700 text-white' : 'text-zinc-400 hover:text-zinc-200'}`} title="分屏预览">分屏</button>
            <button onClick={() => setEditorView('preview')} className={`px-2 py-1 text-[10px] ${editorView === 'preview' ? 'bg-zinc-700 text-white' : 'text-zinc-400 hover:text-zinc-200'}`} title="预览模式">预览</button>
          </div>

          <Button onClick={() => saveArticle(false)} disabled={saving} variant="outline" className="gap-1 text-zinc-300 border-zinc-700 text-xs md:text-sm" title="Ctrl+S">
            {saving ? <Loader2 className="h-3.5 w-3.5 animate-spin" /> : <Save className="h-3.5 w-3.5" />}保存草稿
          </Button>
          <Button onClick={() => saveArticle(true)} disabled={saving} className="gap-1 bg-emerald-600 hover:bg-emerald-700 text-white text-xs md:text-sm">
            {saving ? <Loader2 className="h-3.5 w-3.5 animate-spin" /> : isScheduled ? <Clock className="h-3.5 w-3.5" /> : <Send className="h-3.5 w-3.5" />}
            {isScheduled ? '定时发布' : article.published ? '保存并更新' : '保存并发布'}
          </Button>
          {!isNew && (
            <Button variant="ghost" size="sm" onClick={() => setShowVersions(!showVersions)} className={`text-zinc-400 gap-1 ${showVersions ? 'text-emerald-400' : ''}`}>
              <History className="h-4 w-4" /><span className="hidden md:inline">版本</span>
            </Button>
          )}
          <Button variant="ghost" size="sm" onClick={() => setShowShortcuts(!showShortcuts)} className="text-zinc-400 gap-1" title="快捷键">
            <Keyboard className="h-4 w-4" />
          </Button>
          <Button variant="ghost" size="sm" onClick={() => setShowSettings(!showSettings)} className="text-zinc-400 md:hidden">
            <Settings className="h-4 w-4" />
          </Button>
        </div>
      </div>

      <div className="flex">
        {/* Editor area */}
        <div className={`flex-1 p-4 md:p-8 ${showSettings ? 'lg:mr-80' : ''} ${editorView === 'split' ? 'max-w-[50%]' : ''}`}>
          {/* Subtitle */}
          {editorView !== 'preview' && (
            <Input
              value={article.subtitle || ''}
              onChange={e => updateField('subtitle', e.target.value)}
              placeholder="副标题（可选）"
              className="bg-transparent border-none text-zinc-400 placeholder:text-zinc-700 focus-visible:ring-0 p-0 mb-6 h-auto text-sm"
            />
          )}

          {/* Content editor / preview */}
          {editorView === 'preview' ? (
            <div className="border border-zinc-800 rounded-lg bg-white p-8 min-h-[500px] overflow-y-auto">
              {article.coverImage && <img src={article.coverImage} alt="" className="w-full aspect-video object-cover rounded-lg mb-6" />}
              <h1 className="text-3xl font-bold text-zinc-900 mb-2">{article.title || '无标题'}</h1>
              {article.subtitle && <p className="text-lg text-zinc-500 mb-4">{article.subtitle}</p>}
              <div className="flex items-center gap-3 text-sm text-zinc-500 mb-6 pb-6 border-b border-zinc-200">
                {article.author && <span>{article.author.name || article.author.username}</span>}
                <span>·</span>
                <span>{new Date().toLocaleDateString('zh-CN')}</span>
                <span>·</span>
                <span>{contentStats.readingTime} 分钟阅读</span>
              </div>
              {editorToc.length > 0 && (
                <div className="mb-6 p-4 bg-zinc-50 rounded-lg border border-zinc-200">
                  <h4 className="text-sm font-semibold text-zinc-700 mb-2 flex items-center gap-1.5"><List className="h-3.5 w-3.5" />目录</h4>
                  <nav className="space-y-1 text-sm">
                    {editorToc.map(item => (
                      <div key={item.id} className={`${item.level === 2 ? 'pl-0 font-medium' : item.level === 3 ? 'pl-3' : 'pl-6 text-xs'} text-zinc-600`}>{item.text}</div>
                    ))}
                  </nav>
                </div>
              )}
              <MarkdownRenderer content={article.content || ''} className="text-base" />
            </div>
          ) : (
            <TiptapEditor
              content={article.content || ''}
              onChange={(content) => updateField('content', content)}
              mode={editorMode}
              onModeChange={setEditorMode}
              placeholder="在此输入内容...\n\n支持标题、加粗、代码块、表格、图片等，按 / 打开命令菜单"
            />
          )}

          {/* Excerpt */}
          {editorView !== 'preview' && (
            <div className="mt-6">
              <div className="flex items-center justify-between mb-1.5">
                <Label className="text-zinc-300 text-sm">摘要</Label>
                {!isNew && (
                  <Button
                    variant="ghost"
                    size="sm"
                    disabled={aiSummaryLoading || !article.content}
                    onClick={async () => {
                      setAiSummaryLoading(true);
                      try {
                        const res = await fetch('/api/ai/summary', {
                          method: 'POST',
                          headers: { 'Content-Type': 'application/json' },
                          body: JSON.stringify({ articleId }),
                        });
                        if (res.ok) {
                          const data = await res.json();
                          updateField('excerpt', data.summary);
                          toast.success('AI摘要已生成并填入摘要字段');
                        } else {
                          const data = await res.json();
                          toast.error(data.error || 'AI摘要生成失败');
                        }
                      } catch {
                        toast.error('AI摘要生成失败');
                      } finally {
                        setAiSummaryLoading(false);
                      }
                    }}
                    className="h-6 text-[10px] gap-1 text-emerald-400 hover:text-emerald-300 px-2"
                  >
                    {aiSummaryLoading ? <Loader2 className="h-3 w-3 animate-spin" /> : <Star className="h-3 w-3" />}
                    AI生成摘要
                  </Button>
                )}
              </div>
              <Textarea
                value={article.excerpt || ''}
                onChange={e => updateField('excerpt', e.target.value)}
                placeholder="文章摘要（留空将自动从内容提取，也可点击AI生成）"
                rows={2}
                className="bg-zinc-900 border-zinc-800 text-white text-sm"
              />
              {article.aiSummary && (
                <p className="text-[10px] text-zinc-600 mt-1">
                  AI摘要生成于 {article.aiSummaryAt ? new Date(article.aiSummaryAt).toLocaleString('zh-CN') : '未知'}
                </p>
              )}
            </div>
          )}
        </div>

        {/* Split preview panel */}
        {editorView === 'split' && (
          <div className="w-1/2 p-4 md:p-8 border-l border-zinc-800 overflow-y-auto">
            <div className="mb-4 flex items-center gap-2">
              <Eye className="h-4 w-4 text-emerald-400" />
              <span className="text-sm text-zinc-400 font-medium">预览</span>
            </div>
            <div className="border border-zinc-800 rounded-lg bg-white p-6 min-h-[500px]">
              {article.coverImage && <img src={article.coverImage} alt="" className="w-full aspect-video object-cover rounded-lg mb-4" />}
              <h1 className="text-2xl font-bold text-zinc-900 mb-2">{article.title || '无标题'}</h1>
              {article.subtitle && <p className="text-zinc-500 mb-3">{article.subtitle}</p>}
              <div className="flex items-center gap-2 text-xs text-zinc-500 mb-4 pb-4 border-b border-zinc-200">
                <span>{contentStats.readingTime} 分钟阅读</span>
              </div>
              <MarkdownRenderer content={article.content || ''} className="text-sm" />
            </div>
          </div>
        )}

        {/* Settings panel */}
        {showSettings && (
          <div className="hidden lg:block fixed right-0 top-[57px] bottom-0 w-80 bg-zinc-900 border-l border-zinc-800 overflow-y-auto p-5 space-y-6">
            {/* Publish settings */}
            <div>
              <h3 className="text-sm font-semibold text-emerald-400 mb-3 flex items-center gap-2"><Eye className="h-4 w-4" />发布设置</h3>
              <div className="space-y-3">
                {/* Status badge with color coding */}
                <div className="flex items-center justify-between">
                  <span className="text-sm text-zinc-300">当前状态</span>
                  <div className="flex items-center gap-2">
                    {articleStatus === 'scheduled' ? (
                      <Badge className="text-[10px] bg-blue-500/10 text-blue-400 flex items-center gap-1">
                        <Clock className="h-3 w-3" />定时发布
                      </Badge>
                    ) : articleStatus === 'published' ? (
                      <Badge className="text-[10px] bg-emerald-500/10 text-emerald-400">已发布</Badge>
                    ) : (
                      <Badge className="text-[10px] bg-zinc-800 text-zinc-400">草稿</Badge>
                    )}
                  </div>
                </div>
                <div className="flex items-center justify-between">
                  <span className="text-sm text-zinc-300">发布状态</span>
                  <div className="flex items-center gap-2">
                    <Switch checked={article.published || false} onCheckedChange={v => updateField('published', v)} />
                    <Badge className={`text-[10px] ${article.published ? 'bg-emerald-500/10 text-emerald-400' : 'bg-zinc-800 text-zinc-400'}`}>
                      {article.published ? '已发布' : '草稿'}
                    </Badge>
                  </div>
                </div>
                <div className="flex items-center justify-between">
                  <span className="text-sm text-zinc-300 flex items-center gap-1"><Star className="h-3 w-3 text-amber-400" />置顶</span>
                  <Switch checked={article.featured || false} onCheckedChange={v => updateField('featured', v)} />
                </div>
                <div className="flex items-center justify-between">
                  <span className="text-sm text-zinc-300">允许评论</span>
                  <Switch checked={article.allowComment !== false} onCheckedChange={v => updateField('allowComment', v)} />
                </div>
                <div>
                  <Label className="text-zinc-300 text-xs flex items-center gap-1"><Lock className="h-3 w-3" />密码保护</Label>
                  <Input value={article.password || ''} onChange={e => updateField('password', e.target.value)} placeholder="留空则不设密码" className="bg-zinc-800 border-zinc-700 text-white mt-1 text-sm" />
                </div>
              </div>
            </div>

            <Separator className="bg-zinc-800" />

            {/* Schedule Publish */}
            <div>
              <h3 className="text-sm font-semibold text-emerald-400 mb-3 flex items-center gap-2"><Clock className="h-4 w-4" />定时发布</h3>
              <Input
                type="datetime-local"
                value={article.scheduledAt ? new Date(article.scheduledAt).toISOString().slice(0, 16) : ''}
                onChange={e => updateField('scheduledAt', e.target.value ? new Date(e.target.value).toISOString() : null)}
                className="bg-zinc-800 border-zinc-700 text-white text-sm"
              />
              {isScheduled && article.scheduledAt && (
                <div className="mt-2 p-2.5 rounded-lg bg-blue-500/5 border border-blue-500/20">
                  <div className="flex items-center gap-2 text-blue-400 text-xs font-medium mb-1">
                    <Clock className="h-3.5 w-3.5" />
                    定时发布已设置
                  </div>
                  <p className="text-xs text-zinc-400">
                    将于 <span className="text-blue-300">{new Date(article.scheduledAt).toLocaleString('zh-CN', { year: 'numeric', month: '2-digit', day: '2-digit', hour: '2-digit', minute: '2-digit' })}</span> 自动发布
                  </p>
                  <Button
                    variant="ghost"
                    size="sm"
                    onClick={() => updateField('scheduledAt', null)}
                    className="text-red-400 hover:text-red-300 h-6 text-[10px] mt-1.5 gap-1 px-0"
                  >
                    <X className="h-3 w-3" />取消定时
                  </Button>
                </div>
              )}
              {!isScheduled && (
                <p className="text-xs text-zinc-500 mt-1.5">设置未来时间后，文章将在指定时间自动发布</p>
              )}
            </div>

            {/* Category & Tags */}
            <div>
              <h3 className="text-sm font-semibold text-emerald-400 mb-3 flex items-center gap-2"><Tag className="h-4 w-4" />分类与标签</h3>
              <div className="space-y-3">
                <div>
                  <Label className="text-zinc-300 text-xs">分类</Label>
                  <select value={article.categoryId || ''} onChange={e => updateField('categoryId', e.target.value)} className="w-full rounded-md bg-zinc-800 border border-zinc-700 text-white px-3 py-2 text-sm mt-1">
                    <option value="">无分类</option>
                    {categories.map(c => <option key={c.id} value={c.id}>{c.name}</option>)}
                  </select>
                </div>
                <div>
                  <Label className="text-zinc-300 text-xs">标签</Label>
                  <div className="flex flex-wrap gap-1.5 mt-1.5">
                    {allTags.map(tag => (
                      <button
                        key={tag.id}
                        onClick={() => {
                          const next = new Set(selectedTagIds);
                          if (next.has(tag.id)) next.delete(tag.id); else next.add(tag.id);
                          setSelectedTagIds(next);
                          setDirty(true);
                          setSaveStatus('unsaved');
                        }}
                        className={`px-2 py-1 rounded-md text-xs transition-colors ${
                          selectedTagIds.has(tag.id)
                            ? 'bg-emerald-500/20 text-emerald-400 border border-emerald-500/30'
                            : 'bg-zinc-800 text-zinc-400 border border-zinc-700 hover:border-zinc-600'
                        }`}
                        style={selectedTagIds.has(tag.id) && tag.color ? { backgroundColor: tag.color + '20', color: tag.color, borderColor: tag.color + '40' } : {}}
                      >
                        {tag.name}
                      </button>
                    ))}
                  </div>
                </div>
              </div>
            </div>

            <Separator className="bg-zinc-800" />

            {/* Cover Image with drag-and-drop */}
            <div>
              <h3 className="text-sm font-semibold text-emerald-400 mb-3 flex items-center gap-2"><ImageIcon className="h-4 w-4" />封面图</h3>
              {article.coverImage ? (
                <div className="relative group rounded-lg overflow-hidden border border-zinc-700">
                  <img src={article.coverImage} alt="封面" className="w-full aspect-video object-cover" />
                  <div className="absolute inset-0 bg-black/50 opacity-0 group-hover:opacity-100 transition-opacity flex items-center justify-center gap-2">
                    <Button size="sm" variant="outline" onClick={() => coverInputRef.current?.click()} className="text-white border-white/30 text-xs">
                      <Upload className="h-3 w-3 mr-1" />更换
                    </Button>
                    <Button size="sm" variant="outline" onClick={() => updateField('coverImage', '')} className="text-red-300 border-white/30 text-xs">
                      <X className="h-3 w-3 mr-1" />移除
                    </Button>
                  </div>
                </div>
              ) : (
                <div
                  className={`border-2 border-dashed rounded-lg p-6 text-center transition-colors cursor-pointer ${
                    coverDragOver ? 'border-emerald-500 bg-emerald-500/5' : 'border-zinc-700 hover:border-zinc-600 hover:bg-zinc-800/50'
                  }`}
                  onDragOver={e => { e.preventDefault(); setCoverDragOver(true); }}
                  onDragLeave={() => setCoverDragOver(false)}
                  onDrop={async e => {
                    e.preventDefault();
                    setCoverDragOver(false);
                    const file = e.dataTransfer.files[0];
                    if (file?.type.startsWith('image/')) {
                      const formData = new FormData();
                      formData.append('file', file);
                      try {
                        const res = await fetch('/api/media/upload', { method: 'POST', body: formData });
                        if (res.ok) { const data = await res.json(); updateField('coverImage', data.url); toast.success('封面上传成功'); }
                        else toast.error('上传失败');
                      } catch { toast.error('上传失败'); }
                    }
                  }}
                  onClick={() => coverInputRef.current?.click()}
                >
                  <Upload className="h-8 w-8 mx-auto text-zinc-600 mb-2" />
                  <p className="text-sm text-zinc-400">拖拽图片到此处或点击上传</p>
                  <p className="text-xs text-zinc-600 mt-1">支持 JPG, PNG, WebP, GIF</p>
                </div>
              )}
              <input ref={coverInputRef} type="file" accept="image/*" className="hidden" onChange={async e => {
                const file = e.target.files?.[0];
                if (file) {
                  const formData = new FormData();
                  formData.append('file', file);
                  try {
                    const res = await fetch('/api/media/upload', { method: 'POST', body: formData });
                    if (res.ok) { const data = await res.json(); updateField('coverImage', data.url); toast.success('封面上传成功'); }
                    else toast.error('上传失败');
                  } catch { toast.error('上传失败'); }
                }
              }} />
              <Input value={article.coverImage || ''} onChange={e => updateField('coverImage', e.target.value)} placeholder="或直接输入图片URL" className="bg-zinc-800 border-zinc-700 text-white text-sm mt-2" />
            </div>

            <Separator className="bg-zinc-800" />

            {/* SEO */}
            <div>
              <h3 className="text-sm font-semibold text-emerald-400 mb-3 flex items-center gap-2"><Globe className="h-4 w-4" />SEO设置</h3>
              <div className="space-y-3">
                <div>
                  <Label className="text-zinc-300 text-xs">自定义标题</Label>
                  <Input value={article.metaTitle || ''} onChange={e => updateField('metaTitle', e.target.value)} placeholder="覆盖默认标题" className="bg-zinc-800 border-zinc-700 text-white mt-1 text-sm" />
                </div>
                <div>
                  <Label className="text-zinc-300 text-xs">自定义描述</Label>
                  <Textarea value={article.metaDescription || ''} onChange={e => updateField('metaDescription', e.target.value)} placeholder="SEO描述" rows={2} className="bg-zinc-800 border-zinc-700 text-white mt-1 text-sm" />
                </div>
                <div>
                  <Label className="text-zinc-300 text-xs">关键词</Label>
                  <Input value={article.metaKeywords || ''} onChange={e => updateField('metaKeywords', e.target.value)} placeholder="多个关键词用逗号分隔" className="bg-zinc-800 border-zinc-700 text-white mt-1 text-sm" />
                </div>
                <div>
                  <Label className="text-zinc-300 text-xs">原文链接</Label>
                  <Input value={article.canonicalUrl || ''} onChange={e => updateField('canonicalUrl', e.target.value)} placeholder="https://..." className="bg-zinc-800 border-zinc-700 text-white mt-1 text-sm" />
                </div>
              </div>

              {/* SEO Preview Card */}
              <div className="mt-4 p-3 bg-white rounded-lg border border-zinc-200">
                <p className="text-[10px] text-zinc-400 mb-1.5 flex items-center gap-1"><Search className="h-3 w-3" />Google 搜索预览</p>
                <p className="text-blue-700 text-sm truncate hover:underline cursor-pointer">
                  {(article.metaTitle || article.title || '文章标题').substring(0, 60)}
                </p>
                <p className="text-green-700 text-xs truncate">
                  {typeof window !== 'undefined' ? window.location.origin : 'https://example.com'}/blog/{article.slug || 'article-slug'}
                </p>
                <p className="text-zinc-600 text-xs line-clamp-2 mt-0.5">
                  {(article.metaDescription || article.excerpt || '暂无描述...').substring(0, 160)}
                </p>
              </div>
            </div>

            <Separator className="bg-zinc-800" />

            {/* Slug */}
            <div>
              <Label className="text-zinc-300 text-xs">URL路径 (slug)</Label>
              <Input value={article.slug || ''} onChange={e => updateField('slug', e.target.value)} placeholder="auto-generated-slug" className="bg-zinc-800 border-zinc-700 text-white mt-1 text-sm" />
            </div>

            <Separator className="bg-zinc-800" />

            {/* TOC preview */}
            {editorToc.length > 0 && (
              <div>
                <h3 className="text-sm font-semibold text-emerald-400 mb-3 flex items-center gap-2"><List className="h-4 w-4" />文章目录</h3>
                <div className="space-y-0.5 max-h-40 overflow-y-auto">
                  {editorToc.map(item => (
                    <div key={item.id} className={`text-xs text-zinc-400 ${item.level === 2 ? 'pl-0 font-medium' : item.level === 3 ? 'pl-3' : 'pl-6'}`}>{item.text}</div>
                  ))}
                </div>
                <p className="text-[10px] text-zinc-600 mt-2">共 {editorToc.length} 个标题</p>
              </div>
            )}

            <Separator className="bg-zinc-800" />

            {/* Auto-save info & shortcuts */}
            <div className="text-center text-zinc-600 text-xs space-y-1">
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

        {/* Version History Panel */}
        {showVersions && !isNew && (
          <div className="hidden lg:block fixed right-0 top-[57px] bottom-0 w-80 bg-zinc-900 border-l border-zinc-800 overflow-y-auto p-5">
            <div className="flex items-center justify-between mb-4">
              <h3 className="text-sm font-semibold text-emerald-400 flex items-center gap-2"><History className="h-4 w-4" />版本历史</h3>
              <Button variant="ghost" size="sm" onClick={() => setShowVersions(false)} className="text-zinc-500 h-6 w-6 p-0">X</Button>
            </div>
            {versions.length === 0 ? (
              <p className="text-sm text-zinc-500 text-center py-8">暂无版本记录<br /><span className="text-xs">保存文章时自动创建版本</span></p>
            ) : (
              <div className="space-y-2">
                {versions.map(v => (
                  <div key={v.id} className="p-3 rounded-lg bg-zinc-800 border border-zinc-700 hover:border-zinc-600 transition-colors">
                    <div className="flex items-center justify-between mb-1">
                      <span className="text-xs font-medium text-emerald-400">v{v.version}</span>
                      <span className="text-[10px] text-zinc-500">{new Date(v.createdAt).toLocaleString('zh-CN')}</span>
                    </div>
                    <p className="text-xs text-zinc-400 truncate">{v.title}</p>
                    {v.changeNote && <p className="text-[10px] text-zinc-500 mt-1">{v.changeNote}</p>}
                    <div className="flex items-center gap-2 mt-2">
                      <Button
                        variant="ghost"
                        size="sm"
                        onClick={async () => {
                          try {
                            const res = await fetch(`/api/articles/versions/${v.id}`);
                            if (res.ok) {
                              const data = await res.json();
                              setPreviewVersion(data);
                            }
                          } catch { toast.error('加载版本详情失败'); }
                        }}
                        className="text-xs text-blue-400 hover:text-blue-300 gap-1 h-6"
                      >
                        <Eye className="h-3 w-3" />预览
                      </Button>
                      <Button
                        variant="ghost"
                        size="sm"
                        onClick={async () => {
                          if (!confirm(`确定回滚到 v${v.version}? 当前内容将自动保存为新版本。`)) return;
                          try {
                            const res = await fetch(`/api/articles/versions/${v.id}/rollback`, { method: 'POST' });
                            if (res.ok) {
                              toast.success(`已回滚到 v${v.version}`);
                              fetchArticle();
                            } else {
                              toast.error('回滚失败');
                            }
                          } catch { toast.error('回滚失败'); }
                        }}
                        className="text-xs text-amber-400 hover:text-amber-300 gap-1 h-6"
                      >
                        <RotateCcw className="h-3 w-3" />回滚
                      </Button>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        )}

        {/* Version Preview Dialog */}
        {previewVersion && (
          <div className="fixed inset-0 bg-black/60 z-50 flex items-center justify-center" onClick={() => setPreviewVersion(null)}>
            <div className="bg-zinc-900 border border-zinc-700 rounded-xl max-w-3xl w-full mx-4 max-h-[85vh] flex flex-col" onClick={e => e.stopPropagation()}>
              <div className="flex items-center justify-between p-4 border-b border-zinc-800">
                <div className="flex items-center gap-3">
                  <Badge className="bg-emerald-500/10 text-emerald-400">v{previewVersion.version}</Badge>
                  <h3 className="font-semibold text-white truncate">{previewVersion.title}</h3>
                </div>
                <div className="flex items-center gap-2">
                  <Button
                    size="sm"
                    onClick={async () => {
                      if (!confirm('确定回滚到此版本？当前内容将自动保存为新版本。')) return;
                      try {
                        const res = await fetch(`/api/articles/versions/${previewVersion.id}/rollback`, { method: 'POST' });
                        if (res.ok) {
                          toast.success(`已回滚到 v${previewVersion.version}`);
                          setPreviewVersion(null);
                          fetchArticle();
                        } else { toast.error('回滚失败'); }
                      } catch { toast.error('回滚失败'); }
                    }}
                    className="gap-1 bg-amber-600 hover:bg-amber-700 text-white text-xs"
                  >
                    <RotateCcw className="h-3 w-3" />恢复此版本
                  </Button>
                  <Button variant="ghost" size="sm" onClick={() => setPreviewVersion(null)} className="text-zinc-400 h-6 w-6 p-0"><X className="h-4 w-4" /></Button>
                </div>
              </div>
              <div className="p-4 overflow-y-auto flex-1">
                <div className="flex items-center gap-2 text-xs text-zinc-500 mb-4">
                  <span>{new Date(previewVersion.createdAt).toLocaleString('zh-CN')}</span>
                  {previewVersion.changeNote && <><span>·</span><span>{previewVersion.changeNote}</span></>}
                </div>
                {previewVersion.excerpt && (
                  <div className="mb-4 p-3 bg-zinc-800/50 rounded-lg border border-zinc-700">
                    <p className="text-xs text-zinc-400 font-medium mb-1">摘要</p>
                    <p className="text-sm text-zinc-300">{previewVersion.excerpt}</p>
                  </div>
                )}
                <div className="border border-zinc-800 rounded-lg bg-white p-6 min-h-[300px]">
                  <MarkdownRenderer content={previewVersion.content || ''} className="text-sm" />
                </div>
              </div>
            </div>
          </div>
        )}
      </div>

      {/* Unsaved warning bar */}
      {dirty && saveStatus === 'unsaved' && (
        <div className="fixed bottom-4 left-1/2 -translate-x-1/2 bg-amber-500/10 border border-amber-500/20 text-amber-400 px-4 py-2 rounded-lg text-sm flex items-center gap-2 z-50">
          <AlertCircle className="h-4 w-4" />
          <span>有未保存的更改</span>
          <Button size="sm" onClick={() => saveArticle()} disabled={saving} className="bg-emerald-600 hover:bg-emerald-700 text-white text-xs h-7">
            {saving ? <Loader2 className="h-3 w-3 animate-spin" /> : '保存 (Ctrl+S)'}
          </Button>
        </div>
      )}

      {/* Keyboard shortcuts overlay */}
      {showShortcuts && (
        <div className="fixed inset-0 bg-black/50 z-50 flex items-center justify-center" onClick={() => setShowShortcuts(false)}>
          <div className="bg-zinc-900 border border-zinc-700 rounded-xl p-6 max-w-sm w-full mx-4" onClick={e => e.stopPropagation()}>
            <div className="flex items-center justify-between mb-4">
              <h3 className="font-semibold text-white flex items-center gap-2"><Keyboard className="h-4 w-4 text-emerald-400" />快捷键</h3>
              <Button variant="ghost" size="sm" onClick={() => setShowShortcuts(false)} className="text-zinc-400 h-6 w-6 p-0"><X className="h-4 w-4" /></Button>
            </div>
            <div className="space-y-2.5">
              {[
                ['Ctrl + S', '保存草稿'],
                ['Ctrl + Shift + S', '保存并发布'],
                ['/', '打开命令菜单'],
                ['Ctrl + B', '加粗'],
                ['Ctrl + I', '斜体'],
                ['Ctrl + K', '插入链接'],
                ['Ctrl + Shift + E', '代码块'],
              ].map(([key, desc]) => (
                <div key={key} className="flex items-center justify-between">
                  <span className="text-sm text-zinc-300">{desc}</span>
                  <kbd className="px-2 py-0.5 bg-zinc-800 rounded text-xs text-zinc-400 border border-zinc-700">{key}</kbd>
                </div>
              ))}
            </div>
          </div>
        </div>
      )}
    </AdminLayoutInner>
  );
}
