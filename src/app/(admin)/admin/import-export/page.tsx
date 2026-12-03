'use client';

import { useEffect, useState, useRef } from 'react';
import { useSession } from 'next-auth/react';
import { useRouter } from 'next/navigation';
import { AdminLayoutInner } from '@/components/admin/admin-layout';
import { Card, CardContent } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { Textarea } from '@/components/ui/textarea';
import { motion } from 'framer-motion';
import { toast } from 'sonner';
import { Download, Upload, FileJson, FileText, Loader2, CheckCircle2, AlertCircle, FileCode, Markdown, Database } from 'lucide-react';

export default function ImportExportPage() {
  const { data: session, status } = useSession();
  const router = useRouter();
  const [exporting, setExporting] = useState(false);
  const [importing, setImporting] = useState(false);
  const [importProgress, setImportProgress] = useState('');
  const [importResult, setImportResult] = useState<{ articles: number; categories: number; tags: number; pages: number; errors: string[] } | null>(null);
  const [importTab, setImportTab] = useState<'json' | 'markdown' | 'wordpress' | 'wordpress-sql'>('json');
  const [markdownContent, setMarkdownContent] = useState('');
  const [wpJsonContent, setWpJsonContent] = useState('');
  const [wpSqlContent, setWpSqlContent] = useState('');
  const fileInputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    if (status === 'unauthenticated') router.push('/admin/login');
  }, [status, router]);

  const handleExport = async () => {
    setExporting(true);
    try {
      const res = await fetch('/api/export');
      if (res.ok) {
        const blob = await res.blob();
        const url = URL.createObjectURL(blob);
        const a = document.createElement('a');
        a.href = url;
        a.download = `cms-export-${new Date().toISOString().slice(0, 10)}.json`;
        a.click();
        URL.revokeObjectURL(url);
        toast.success('导出成功');
      } else {
        toast.error('导出失败');
      }
    } catch {
      toast.error('导出失败');
    } finally {
      setExporting(false);
    }
  };

  const handleJsonImport = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    setImporting(true);
    setImportProgress('正在读取文件...');
    setImportResult(null);
    try {
      const text = await file.text();
      setImportProgress('正在解析数据...');
      const data = JSON.parse(text);

      if (!data.data && !data.rss?.channel) {
        toast.error('无效的导入文件格式');
        return;
      }

      setImportProgress('正在导入...');
      const res = await fetch('/api/import', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          data: data.data || data,
          format: data.rss?.channel ? 'wordpress' : 'json',
        }),
      });

      if (res.ok) {
        const result = await res.json();
        setImportResult(result);
        toast.success(`导入完成: ${result.articles}篇文章, ${result.categories}个分类`);
      } else {
        toast.error('导入失败');
      }
    } catch {
      toast.error('导入文件解析失败，请检查文件格式');
    } finally {
      setImporting(false);
      setImportProgress('');
      e.target.value = '';
    }
  };

  const handleMarkdownImport = async () => {
    if (!markdownContent.trim()) {
      toast.error('请输入Markdown内容');
      return;
    }

    setImporting(true);
    setImportProgress('正在转换Markdown...');
    setImportResult(null);
    try {
      const res = await fetch('/api/import', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ data: markdownContent, format: 'markdown' }),
      });

      if (res.ok) {
        const result = await res.json();
        setImportResult(result);
        toast.success(`导入完成: ${result.articles}篇文章`);
      } else {
        toast.error('导入失败');
      }
    } catch {
      toast.error('Markdown导入失败');
    } finally {
      setImporting(false);
      setImportProgress('');
    }
  };

  const handleWordPressImport = async () => {
    if (!wpJsonContent.trim()) {
      toast.error('请输入WordPress数据');
      return;
    }

    setImporting(true);
    setImportProgress('正在解析WordPress数据...');
    setImportResult(null);
    try {
      // Check if the content looks like XML
      const trimmed = wpJsonContent.trim();
      if (trimmed.startsWith('<?xml') || trimmed.startsWith('<rss')) {
        // Send as file-like data for XML parsing
        const blob = new Blob([wpJsonContent], { type: 'text/xml' });
        const formData = new FormData();
        formData.append('file', blob, 'wordpress-export.xml');
        formData.append('format', 'wordpress');

        setImportProgress('正在导入...');
        const res = await fetch('/api/import', {
          method: 'POST',
          body: formData,
        });

        if (res.ok) {
          const result = await res.json();
          setImportResult(result);
          toast.success(`导入完成: ${result.articles}篇文章, ${result.pages}个页面`);
        } else {
          toast.error('导入失败');
        }
      } else {
        // Try JSON format
        const data = JSON.parse(wpJsonContent);
        setImportProgress('正在导入...');
        const res = await fetch('/api/import', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ data, format: 'wordpress' }),
        });

        if (res.ok) {
          const result = await res.json();
          setImportResult(result);
          toast.success(`导入完成: ${result.articles}篇文章, ${result.pages}个页面`);
        } else {
          toast.error('导入失败');
        }
      }
    } catch {
      toast.error('WordPress数据解析失败，请检查XML或JSON格式');
    } finally {
      setImporting(false);
      setImportProgress('');
    }
  };

  const handleFileImport = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    setImporting(true);
    setImportProgress('正在读取文件...');
    setImportResult(null);

    try {
      // Determine format from file extension
      const ext = file.name.split('.').pop()?.toLowerCase();
      let format = 'json';
      if (ext === 'md' || ext === 'markdown') format = 'markdown';
      else if (ext === 'xml') format = 'wordpress';
      else if (ext === 'sql') format = 'wordpress-sql';

      if (format === 'wordpress-sql') {
        setImportProgress('正在解析WordPress SQL数据...');
        const formData = new FormData();
        formData.append('file', file);
        formData.append('format', 'wordpress-sql');
        const res = await fetch('/api/import', {
          method: 'POST',
          body: formData,
        });
        if (res.ok) {
          const result = await res.json();
          setImportResult(result);
          toast.success(`导入完成: ${result.articles}篇文章, ${result.categories}个分类`);
        } else {
          toast.error('导入失败');
        }
      } else if (format === 'markdown') {
        const text = await file.text();
        setImportProgress('正在转换Markdown...');
        const res = await fetch('/api/import', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ data: text, format: 'markdown' }),
        });
        if (res.ok) {
          const result = await res.json();
          setImportResult(result);
          toast.success(`导入完成: ${result.articles}篇文章`);
        } else {
          toast.error('导入失败');
        }
      } else if (format === 'wordpress') {
        // XML file - send as file upload for XML parsing
        setImportProgress('正在解析WordPress XML数据...');
        const formData = new FormData();
        formData.append('file', file);
        formData.append('format', 'wordpress');
        const res = await fetch('/api/import', {
          method: 'POST',
          body: formData,
        });
        if (res.ok) {
          const result = await res.json();
          setImportResult(result);
          toast.success(`导入完成: ${result.articles}篇文章, ${result.categories}个分类`);
        } else {
          toast.error('导入失败');
        }
      } else {
        // JSON or XML - send as file
        const text = await file.text();
        setImportProgress('正在解析数据...');
        try {
          const data = JSON.parse(text);
          const importFormat = data.rss?.channel ? 'wordpress' : 'json';
          setImportProgress('正在导入...');
          const res = await fetch('/api/import', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ data: data.data || data, format: importFormat }),
          });
          if (res.ok) {
            const result = await res.json();
            setImportResult(result);
            toast.success(`导入完成: ${result.articles}篇文章, ${result.categories}个分类`);
          } else {
            toast.error('导入失败');
          }
        } catch {
          toast.error('文件格式无法识别，请确保是有效的JSON文件');
        }
      }
    } catch {
      toast.error('文件读取失败');
    } finally {
      setImporting(false);
      setImportProgress('');
      e.target.value = '';
    }
  };

  if (status === 'loading') {
    return (
      <div className="min-h-screen bg-zinc-950 flex items-center justify-center">
        <div className="animate-spin w-10 h-10 border-2 border-emerald-500 border-t-transparent rounded-full" />
      </div>
    );
  }

  return (
    <AdminLayoutInner activeItem="import-export">
      <div className="sticky top-0 z-30 bg-zinc-900/80 backdrop-blur-xl border-b border-zinc-800 px-4 md:px-8 py-4">
        <h1 className="text-xl font-bold flex items-center gap-2">
          <Upload className="h-5 w-5 text-emerald-400" /> 导入导出
        </h1>
        <p className="text-zinc-400 text-sm">导入或导出网站内容数据</p>
      </div>

      <div className="p-4 md:p-8">
        <div className="grid grid-cols-1 md:grid-cols-2 gap-6 max-w-5xl">
          {/* Export Card */}
          <motion.div initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }}>
            <Card className="bg-zinc-900 border-zinc-800 h-full">
              <CardContent className="p-6">
                <div className="w-12 h-12 rounded-xl bg-emerald-500/10 text-emerald-400 flex items-center justify-center mb-4">
                  <Download className="h-6 w-6" />
                </div>
                <h2 className="text-lg font-bold mb-2">导出数据</h2>
                <p className="text-sm text-zinc-400 mb-6">
                  将所有网站内容（文章、分类、标签、页面、瞬间、评论、菜单、友情链接、站点配置）导出为JSON文件。
                  可用于备份或迁移到其他实例。
                </p>
                <div className="space-y-3">
                  <div className="flex items-center gap-2 text-xs text-zinc-500">
                    <FileJson className="h-4 w-4" />
                    <span>包含文章、分类、标签、页面等所有内容</span>
                  </div>
                  <div className="flex items-center gap-2 text-xs text-zinc-500">
                    <FileText className="h-4 w-4" />
                    <span>JSON格式，兼容导入功能</span>
                  </div>
                </div>
                <Button onClick={handleExport} disabled={exporting} className="w-full mt-6 bg-emerald-600 hover:bg-emerald-700 text-white gap-2">
                  {exporting ? <><Loader2 className="h-4 w-4 animate-spin" />导出中...</> : <><Download className="h-4 w-4" />导出全部数据</>}
                </Button>
              </CardContent>
            </Card>
          </motion.div>

          {/* Import Card */}
          <motion.div initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.1 }}>
            <Card className="bg-zinc-900 border-zinc-800 h-full">
              <CardContent className="p-6">
                <div className="w-12 h-12 rounded-xl bg-amber-500/10 text-amber-400 flex items-center justify-center mb-4">
                  <Upload className="h-6 w-6" />
                </div>
                <h2 className="text-lg font-bold mb-2">导入数据</h2>
                <p className="text-sm text-zinc-400 mb-4">
                  支持多种格式导入：JSON、Markdown、WordPress导出格式。
                  已存在的slug将被自动跳过。
                </p>
                <div className="space-y-2 mb-4">
                  <div className="flex items-center gap-2 text-xs text-zinc-500">
                    <FileJson className="h-4 w-4" />
                    <span>JSON格式（本系统导出）</span>
                  </div>
                  <div className="flex items-center gap-2 text-xs text-zinc-500">
                    <FileText className="h-4 w-4" />
                    <span>Markdown文件（支持frontmatter）</span>
                  </div>
                  <div className="flex items-center gap-2 text-xs text-zinc-500">
                    <FileCode className="h-4 w-4" />
                    <span>WordPress WXR/XML格式</span>
                  </div>
                  <div className="flex items-center gap-2 text-xs text-zinc-500">
                    <Database className="h-4 w-4" />
                    <span>WordPress SQL数据库导出</span>
                  </div>
                </div>
                <label className="w-full">
                  <input ref={fileInputRef} type="file" accept=".json,.md,.markdown,.xml,.sql" onChange={handleFileImport} className="hidden" disabled={importing} />
                  <Button disabled={importing} className="w-full bg-amber-600 hover:bg-amber-700 text-white gap-2" asChild>
                    <span>
                      {importing ? <><Loader2 className="h-4 w-4 animate-spin" />{importProgress || '导入中...'}</> : <><Upload className="h-4 w-4" />选择文件导入</>}
                    </span>
                  </Button>
                </label>
              </CardContent>
            </Card>
          </motion.div>
        </div>

        {/* Advanced import options */}
        <div className="max-w-5xl mt-6">
          <Card className="bg-zinc-900 border-zinc-800">
            <CardContent className="p-6">
              <h3 className="text-lg font-bold mb-4">高级导入</h3>
              <Tabs value={importTab} onValueChange={(v) => setImportTab(v as 'json' | 'markdown' | 'wordpress' | 'wordpress-sql')}>
                <TabsList className="bg-zinc-800 border border-zinc-700">
                  <TabsTrigger value="json" className="gap-1 text-xs">
                    <FileJson className="h-3.5 w-3.5" />JSON
                  </TabsTrigger>
                  <TabsTrigger value="markdown" className="gap-1 text-xs">
                    <FileText className="h-3.5 w-3.5" />Markdown
                  </TabsTrigger>
                  <TabsTrigger value="wordpress" className="gap-1 text-xs">
                    <FileCode className="h-3.5 w-3.5" />WordPress
                  </TabsTrigger>
                  <TabsTrigger value="wordpress-sql" className="gap-1 text-xs">
                    <Database className="h-3.5 w-3.5" />WP SQL
                  </TabsTrigger>
                </TabsList>

                <TabsContent value="json" className="mt-4">
                  <p className="text-sm text-zinc-400 mb-3">
                    粘贴本系统导出的JSON数据。数据应包含 articles、categories、tags、pages 等字段。
                  </p>
                  <Textarea
                    placeholder='{"data": {"articles": [...], "categories": [...], ...}}'
                    className="bg-zinc-800 border-zinc-700 text-white text-sm font-mono min-h-[200px]"
                  />
                  <p className="text-xs text-zinc-600 mt-2">提示：也可以直接使用上方的"选择文件导入"按钮上传JSON文件</p>
                </TabsContent>

                <TabsContent value="markdown" className="mt-4">
                  <p className="text-sm text-zinc-400 mb-3">
                    粘贴Markdown内容，支持YAML frontmatter（title、date、tags、category、cover等字段）。
                  </p>
                  <Textarea
                    value={markdownContent}
                    onChange={(e) => setMarkdownContent(e.target.value)}
                    placeholder={`---\ntitle: 我的第一篇文章\ndate: 2024-01-15\ncategory: 技术\ntags: [JavaScript, React]\ncover: https://example.com/cover.jpg\n---\n\n# 文章标题\n\n这是文章内容...`}
                    className="bg-zinc-800 border-zinc-700 text-white text-sm font-mono min-h-[200px]"
                  />
                  <Button
                    onClick={handleMarkdownImport}
                    disabled={importing || !markdownContent.trim()}
                    className="mt-3 bg-emerald-600 hover:bg-emerald-700 text-white gap-2"
                  >
                    {importing ? <><Loader2 className="h-4 w-4 animate-spin" />{importProgress}</> : <><Upload className="h-4 w-4" />导入Markdown</>}
                  </Button>
                </TabsContent>

                <TabsContent value="wordpress" className="mt-4">
                  <p className="text-sm text-zinc-400 mb-3">
                    支持WordPress导出的WXR/XML格式，也可以粘贴JSON格式数据。支持文章、页面、分类和标签的导入。
                    外部图片会自动下载并重新上传到本系统。
                  </p>
                  <Textarea
                    value={wpJsonContent}
                    onChange={(e) => setWpJsonContent(e.target.value)}
                    placeholder="上传WordPress XML导出文件，或粘贴XML/JSON数据..."
                    className="bg-zinc-800 border-zinc-700 text-white text-sm font-mono min-h-[200px]"
                  />
                  <Button
                    onClick={handleWordPressImport}
                    disabled={importing || !wpJsonContent.trim()}
                    className="mt-3 bg-emerald-600 hover:bg-emerald-700 text-white gap-2"
                  >
                    {importing ? <><Loader2 className="h-4 w-4 animate-spin" />{importProgress}</> : <><Upload className="h-4 w-4" />导入WordPress数据</>}
                  </Button>
                </TabsContent>

                <TabsContent value="wordpress-sql" className="mt-4">
                  <p className="text-sm text-zinc-400 mb-3">
                    支持WordPress数据库SQL导出（.sql文件）。自动解析 wp_posts、wp_terms、wp_term_taxonomy、wp_term_relationships 表。
                    支持phpMyAdmin导出和mysqldump格式。外部图片会自动下载并重新上传。
                  </p>
                  <Textarea
                    value={wpSqlContent}
                    onChange={(e) => setWpSqlContent(e.target.value)}
                    placeholder="粘贴WordPress SQL导出内容，或上传.sql文件..."
                    className="bg-zinc-800 border-zinc-700 text-white text-sm font-mono min-h-[200px]"
                  />
                  <Button
                    onClick={async () => {
                      if (!wpSqlContent.trim()) {
                        toast.error('请输入SQL数据');
                        return;
                      }
                      setImporting(true);
                      setImportProgress('正在解析SQL数据...');
                      setImportResult(null);
                      try {
                        const blob = new Blob([wpSqlContent], { type: 'text/plain' });
                        const formData = new FormData();
                        formData.append('file', blob, 'wordpress-export.sql');
                        formData.append('format', 'wordpress-sql');
                        setImportProgress('正在导入...');
                        const res = await fetch('/api/import', {
                          method: 'POST',
                          body: formData,
                        });
                        if (res.ok) {
                          const result = await res.json();
                          setImportResult(result);
                          toast.success(`导入完成: ${result.articles}篇文章, ${result.categories}个分类, ${result.pages}个页面`);
                        } else {
                          const err = await res.json();
                          toast.error(err.error || '导入失败');
                        }
                      } catch {
                        toast.error('SQL数据解析失败，请检查格式');
                      } finally {
                        setImporting(false);
                        setImportProgress('');
                      }
                    }}
                    disabled={importing || !wpSqlContent.trim()}
                    className="mt-3 bg-emerald-600 hover:bg-emerald-700 text-white gap-2"
                  >
                    {importing ? <><Loader2 className="h-4 w-4 animate-spin" />{importProgress}</> : <><Database className="h-4 w-4" />导入WordPress SQL</>}
                  </Button>
                </TabsContent>
              </Tabs>
            </CardContent>
          </Card>
        </div>

        {/* Import Result */}
        {importResult && (
          <motion.div initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} className="max-w-5xl mt-6">
            <Card className="bg-zinc-900 border-zinc-800">
              <CardContent className="p-6">
                <h3 className="font-bold mb-4 flex items-center gap-2">
                  <CheckCircle2 className="h-5 w-5 text-emerald-400" /> 导入结果
                </h3>
                <div className="grid grid-cols-2 md:grid-cols-4 gap-4 mb-4">
                  <div className="text-center p-3 rounded-lg bg-zinc-800">
                    <p className="text-2xl font-bold text-emerald-400">{importResult.articles}</p>
                    <p className="text-xs text-zinc-500">文章</p>
                  </div>
                  <div className="text-center p-3 rounded-lg bg-zinc-800">
                    <p className="text-2xl font-bold text-emerald-400">{importResult.categories}</p>
                    <p className="text-xs text-zinc-500">分类</p>
                  </div>
                  <div className="text-center p-3 rounded-lg bg-zinc-800">
                    <p className="text-2xl font-bold text-emerald-400">{importResult.tags}</p>
                    <p className="text-xs text-zinc-500">标签</p>
                  </div>
                  <div className="text-center p-3 rounded-lg bg-zinc-800">
                    <p className="text-2xl font-bold text-emerald-400">{importResult.pages}</p>
                    <p className="text-xs text-zinc-500">页面</p>
                  </div>
                </div>
                {importResult.errors.length > 0 && (
                  <div className="mt-4">
                    <h4 className="text-sm font-semibold text-amber-400 mb-2">错误信息：</h4>
                    <div className="space-y-1 max-h-40 overflow-y-auto">
                      {importResult.errors.map((err, i) => (
                        <p key={i} className="text-xs text-red-400">{err}</p>
                      ))}
                    </div>
                  </div>
                )}
              </CardContent>
            </Card>
          </motion.div>
        )}
      </div>
    </AdminLayoutInner>
  );
}
