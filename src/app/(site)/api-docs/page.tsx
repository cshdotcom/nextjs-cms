'use client';

import { useState, useMemo } from 'react';
import { motion } from 'framer-motion';
import {
  Search, ChevronDown, ChevronRight, Copy, Check, Book,
  Lock, Unlock, ArrowRight, Code, Braces, Terminal,
} from 'lucide-react';
import { Input } from '@/components/ui/input';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Separator } from '@/components/ui/separator';
import { SiteHeader } from '@/components/preview/site-header';
import { SiteFooter } from '@/components/preview/site-footer';

// ========== Types ==========
type HttpMethod = 'GET' | 'POST' | 'PUT' | 'DELETE';

interface ApiParam {
  name: string;
  type: string;
  required?: boolean;
  description: string;
}

interface ApiEndpoint {
  method: HttpMethod;
  path: string;
  description: string;
  auth: boolean;
  params?: ApiParam[];
  body?: string;
  response?: string;
  curl?: string;
}

interface ApiCategory {
  name: string;
  icon: string;
  endpoints: ApiEndpoint[];
}

// ========== Data ==========
const methodColors: Record<HttpMethod, string> = {
  GET: 'bg-emerald-500/10 text-emerald-600 dark:text-emerald-400 border-emerald-500/20',
  POST: 'bg-blue-500/10 text-blue-600 dark:text-blue-400 border-blue-500/20',
  PUT: 'bg-amber-500/10 text-amber-600 dark:text-amber-400 border-amber-500/20',
  DELETE: 'bg-red-500/10 text-red-600 dark:text-red-400 border-red-500/20',
};

const apiCategories: ApiCategory[] = [
  {
    name: '认证 (Auth)',
    icon: '🔐',
    endpoints: [
      {
        method: 'POST',
        path: '/api/auth/register',
        description: '注册新用户账号',
        auth: false,
        body: JSON.stringify({ username: 'testuser', email: 'test@example.com', password: 'SecurePass123', name: '测试用户' }, null, 2),
        response: JSON.stringify({ id: 'clx...', username: 'testuser', role: 'author' }, null, 2),
        curl: `curl -X POST /api/auth/register \\
  -H "Content-Type: application/json" \\
  -d '{"username":"testuser","email":"test@example.com","password":"SecurePass123","name":"测试用户"}'`,
      },
      {
        method: 'GET',
        path: '/api/auth/status',
        description: '获取认证系统状态（数据库是否可达、管理员是否存在）',
        auth: false,
        response: JSON.stringify({ dbAccessible: true, adminExists: true, nextauthUrl: 'https://example.com', timestamp: '2024-01-01T00:00:00Z' }, null, 2),
        curl: 'curl /api/auth/status',
      },
      {
        method: 'POST',
        path: '/api/auth/2fa/setup',
        description: '设置两步验证（TOTP），返回二维码和密钥',
        auth: true,
        response: JSON.stringify({ secret: 'JBSWY3DPEHPK3PXP', qrCode: 'data:image/png;base64,...' }, null, 2),
        curl: `curl -X POST /api/auth/2fa/setup \\
  -H "Cookie: next-auth.session-token=..."`,
      },
      {
        method: 'POST',
        path: '/api/auth/2fa/verify',
        description: '验证两步验证代码',
        auth: true,
        body: JSON.stringify({ code: '123456' }, null, 2),
        response: JSON.stringify({ verified: true }, null, 2),
        curl: `curl -X POST /api/auth/2fa/verify \\
  -H "Content-Type: application/json" \\
  -H "Cookie: next-auth.session-token=..." \\
  -d '{"code":"123456"}'`,
      },
    ],
  },
  {
    name: '内容 (Content)',
    icon: '📝',
    endpoints: [
      {
        method: 'GET',
        path: '/api/articles',
        description: '获取文章列表，支持分页、筛选、排序',
        auth: false,
        params: [
          { name: 'page', type: 'number', description: '页码，默认 1' },
          { name: 'pageSize', type: 'number', description: '每页数量，默认 10' },
          { name: 'status', type: 'string', description: '筛选状态: published / draft' },
          { name: 'categoryId', type: 'string', description: '按分类ID筛选' },
          { name: 'tagId', type: 'string', description: '按标签ID筛选' },
          { name: 'search', type: 'string', description: '搜索关键词' },
          { name: 'sort', type: 'string', description: '排序字段: createdAt / views / title' },
          { name: 'order', type: 'string', description: '排序方向: desc / asc' },
          { name: 'featured', type: 'string', description: '筛选精选: true' },
        ],
        response: JSON.stringify({ data: [{ id: 'clx...', title: '文章标题', slug: 'article-slug', status: 'published', views: 100 }], pagination: { page: 1, pageSize: 10, total: 50, totalPages: 5 } }, null, 2),
        curl: 'curl "/api/articles?status=published&page=1&pageSize=10"',
      },
      {
        method: 'GET',
        path: '/api/articles/slug/[slug]',
        description: '根据 slug 获取单篇文章详情',
        auth: false,
        params: [
          { name: 'slug', type: 'string', required: true, description: '文章 Slug' },
        ],
        response: JSON.stringify({ id: 'clx...', title: '文章标题', content: '...', author: { name: '作者' }, category: { name: '分类' } }, null, 2),
        curl: 'curl /api/articles/slug/my-article',
      },
      {
        method: 'POST',
        path: '/api/articles',
        description: '创建新文章',
        auth: true,
        body: JSON.stringify({ title: '新文章', slug: 'new-article', content: '正文内容', published: true, categoryId: 'clx...', tagIds: ['clx...'] }, null, 2),
        response: JSON.stringify({ id: 'clx...', title: '新文章', status: 'published' }, null, 2),
        curl: `curl -X POST /api/articles \\
  -H "Content-Type: application/json" \\
  -H "Cookie: next-auth.session-token=..." \\
  -d '{"title":"新文章","slug":"new-article","content":"正文","published":true}'`,
      },
      {
        method: 'PUT',
        path: '/api/articles/[id]',
        description: '更新文章',
        auth: true,
        params: [{ name: 'id', type: 'string', required: true, description: '文章 ID' }],
        body: JSON.stringify({ title: '更新标题', published: true }, null, 2),
        response: JSON.stringify({ id: 'clx...', title: '更新标题' }, null, 2),
        curl: `curl -X PUT /api/articles/clx... \\
  -H "Content-Type: application/json" \\
  -H "Cookie: next-auth.session-token=..." \\
  -d '{"title":"更新标题","published":true}'`,
      },
      {
        method: 'DELETE',
        path: '/api/articles/[id]',
        description: '软删除文章（移入回收站）',
        auth: true,
        params: [{ name: 'id', type: 'string', required: true, description: '文章 ID' }],
        response: JSON.stringify({ message: '文章已删除' }, null, 2),
        curl: `curl -X DELETE /api/articles/clx... \\
  -H "Cookie: next-auth.session-token=..."`,
      },
      {
        method: 'POST',
        path: '/api/articles/[id]/like',
        description: '点赞/取消点赞文章',
        auth: false,
        params: [{ name: 'id', type: 'string', required: true, description: '文章 ID' }],
        body: JSON.stringify({ action: 'like' }, null, 2),
        response: JSON.stringify({ likes: 42, action: 'liked' }, null, 2),
        curl: `curl -X POST /api/articles/clx.../like \\
  -H "Content-Type: application/json" \\
  -d '{"action":"like"}'`,
      },
      {
        method: 'GET',
        path: '/api/pages',
        description: '获取页面列表',
        auth: false,
        response: JSON.stringify({ data: [{ id: 'clx...', title: '关于我们', slug: 'about', published: true }] }, null, 2),
        curl: 'curl /api/pages',
      },
      {
        method: 'GET',
        path: '/api/pages/slug/[slug]',
        description: '根据 slug 获取页面详情',
        auth: false,
        params: [{ name: 'slug', type: 'string', required: true, description: '页面 Slug' }],
        response: JSON.stringify({ id: 'clx...', title: '关于我们', blocks: [{ type: 'paragraph', content: '...' }] }, null, 2),
        curl: 'curl /api/pages/slug/about',
      },
      {
        method: 'GET',
        path: '/api/categories',
        description: '获取分类列表',
        auth: false,
        response: JSON.stringify([{ id: 'clx...', name: '技术', slug: 'tech', _count: { articles: 15 } }], null, 2),
        curl: 'curl /api/categories',
      },
      {
        method: 'GET',
        path: '/api/tags',
        description: '获取标签列表',
        auth: false,
        response: JSON.stringify([{ id: 'clx...', name: 'Next.js', slug: 'nextjs', color: '#10b981', _count: { articles: 8 } }], null, 2),
        curl: 'curl /api/tags',
      },
    ],
  },
  {
    name: '媒体 (Media)',
    icon: '🖼️',
    endpoints: [
      {
        method: 'GET',
        path: '/api/media',
        description: '获取媒体文件列表',
        auth: true,
        params: [
          { name: 'page', type: 'number', description: '页码' },
          { name: 'pageSize', type: 'number', description: '每页数量' },
          { name: 'folderId', type: 'string', description: '文件夹ID' },
        ],
        response: JSON.stringify({ data: [{ id: 'clx...', name: 'image.png', url: '/uploads/image.png', mimeType: 'image/png', size: 102400 }], pagination: { page: 1, total: 50 } }, null, 2),
        curl: `curl /api/media \\
  -H "Cookie: next-auth.session-token=..."`,
      },
      {
        method: 'POST',
        path: '/api/media/upload',
        description: '上传媒体文件（multipart/form-data）',
        auth: true,
        body: 'multipart/form-data: file=<binary>',
        response: JSON.stringify({ id: 'clx...', name: 'image.png', url: '/uploads/image.png' }, null, 2),
        curl: `curl -X POST /api/media/upload \\
  -H "Cookie: next-auth.session-token=..." \\
  -F "file=@/path/to/image.png"`,
      },
      {
        method: 'DELETE',
        path: '/api/media/[id]',
        description: '删除媒体文件',
        auth: true,
        params: [{ name: 'id', type: 'string', required: true, description: '媒体 ID' }],
        response: JSON.stringify({ message: '媒体已删除' }, null, 2),
        curl: `curl -X DELETE /api/media/clx... \\
  -H "Cookie: next-auth.session-token=..."`,
      },
    ],
  },
  {
    name: '评论 (Comments)',
    icon: '💬',
    endpoints: [
      {
        method: 'GET',
        path: '/api/comments',
        description: '获取评论列表（需管理员权限）',
        auth: true,
        params: [
          { name: 'page', type: 'number', description: '页码' },
          { name: 'pageSize', type: 'number', description: '每页数量' },
          { name: 'status', type: 'string', description: '筛选状态: pending / approved / spam' },
          { name: 'articleId', type: 'string', description: '按文章ID筛选' },
        ],
        response: JSON.stringify({ data: [{ id: 'clx...', content: '好文章！', authorName: '访客', status: 'approved', article: { title: '文章标题' } }], pagination: { page: 1, total: 30 } }, null, 2),
        curl: `curl "/api/comments?status=pending" \\
  -H "Cookie: next-auth.session-token=..."`,
      },
      {
        method: 'POST',
        path: '/api/comments',
        description: '发表评论（支持游客和登录用户）',
        auth: false,
        body: JSON.stringify({ content: '非常棒的文章！', authorName: '访客', authorEmail: 'visitor@example.com', articleId: 'clx...' }, null, 2),
        response: JSON.stringify({ id: 'clx...', content: '非常棒的文章！', status: 'pending' }, null, 2),
        curl: `curl -X POST /api/comments \\
  -H "Content-Type: application/json" \\
  -d '{"content":"非常棒的文章！","authorName":"访客","articleId":"clx..."}'`,
      },
      {
        method: 'PUT',
        path: '/api/comments/[id]',
        description: '更新评论状态（审核/标记垃圾）',
        auth: true,
        params: [{ name: 'id', type: 'string', required: true, description: '评论 ID' }],
        body: JSON.stringify({ status: 'approved' }, null, 2),
        response: JSON.stringify({ id: 'clx...', status: 'approved' }, null, 2),
        curl: `curl -X PUT /api/comments/clx... \\
  -H "Content-Type: application/json" \\
  -H "Cookie: next-auth.session-token=..." \\
  -d '{"status":"approved"}'`,
      },
    ],
  },
  {
    name: '搜索 (Search)',
    icon: '🔍',
    endpoints: [
      {
        method: 'GET',
        path: '/api/search',
        description: '全文搜索文章（标题、内容、摘要）',
        auth: false,
        params: [
          { name: 'q', type: 'string', required: true, description: '搜索关键词' },
          { name: 'page', type: 'number', description: '页码' },
          { name: 'pageSize', type: 'number', description: '每页数量' },
          { name: 'categoryId', type: 'string', description: '按分类筛选' },
          { name: 'tagId', type: 'string', description: '按标签筛选' },
        ],
        response: JSON.stringify({ data: [{ id: 'clx...', title: 'Next.js 指南', excerpt: '...<mark>搜索词</mark>...' }], pagination: { page: 1, total: 5 } }, null, 2),
        curl: 'curl "/api/search?q=nextjs&page=1&pageSize=10"',
      },
    ],
  },
  {
    name: '用户 (Users)',
    icon: '👤',
    endpoints: [
      {
        method: 'GET',
        path: '/api/bookmarks',
        description: '获取当前用户的收藏列表',
        auth: true,
        params: [
          { name: 'type', type: 'string', description: '类型筛选: article / page' },
        ],
        response: JSON.stringify({ data: [{ id: 'clx...', article: { title: '文章标题', slug: 'slug' }, createdAt: '2024-01-01' }] }, null, 2),
        curl: `curl /api/bookmarks?type=article \\
  -H "Cookie: next-auth.session-token=..."`,
      },
      {
        method: 'POST',
        path: '/api/bookmarks',
        description: '添加收藏',
        auth: true,
        body: JSON.stringify({ articleId: 'clx...', note: '重要文章' }, null, 2),
        response: JSON.stringify({ id: 'clx...', articleId: 'clx...' }, null, 2),
        curl: `curl -X POST /api/bookmarks \\
  -H "Content-Type: application/json" \\
  -H "Cookie: next-auth.session-token=..." \\
  -d '{"articleId":"clx...","note":"重要文章"}'`,
      },
      {
        method: 'DELETE',
        path: '/api/bookmarks/[id]',
        description: '取消收藏',
        auth: true,
        params: [{ name: 'id', type: 'string', required: true, description: '收藏 ID' }],
        response: JSON.stringify({ message: '书签已删除' }, null, 2),
        curl: `curl -X DELETE /api/bookmarks/clx... \\
  -H "Cookie: next-auth.session-token=..."`,
      },
    ],
  },
  {
    name: 'SEO',
    icon: '🚀',
    endpoints: [
      {
        method: 'GET',
        path: '/api/rss',
        description: '获取 RSS 订阅源，支持 RSS 2.0 / Atom / JSON Feed 格式',
        auth: false,
        params: [
          { name: 'format', type: 'string', description: '格式: rss (默认) / atom / json' },
        ],
        response: '<?xml version="1.0" encoding="UTF-8"?>\n<rss version="2.0">...</rss>',
        curl: 'curl /api/rss\ncurl "/api/rss?format=atom"\ncurl "/api/rss?format=json"',
      },
      {
        method: 'POST',
        path: '/api/seo/indexnow',
        description: '提交 URL 到搜索引擎（IndexNow 协议）',
        auth: true,
        body: JSON.stringify({ urls: ['https://example.com/blog/new-article'] }, null, 2),
        response: JSON.stringify({ message: '已提交到 4 个搜索引擎', results: [{ engine: 'IndexNow', status: 'success' }] }, null, 2),
        curl: `curl -X POST /api/seo/indexnow \\
  -H "Content-Type: application/json" \\
  -H "Cookie: next-auth.session-token=..." \\
  -d '{"urls":["https://example.com/blog/new-article"]}'`,
      },
      {
        method: 'GET',
        path: '/api/seo/overview',
        description: '获取 SEO 概览数据',
        auth: true,
        response: JSON.stringify({ totalArticles: 50, indexedPages: 45, sitemapUrls: 60, crawlerVisits: 120 }, null, 2),
        curl: `curl /api/seo/overview \\
  -H "Cookie: next-auth.session-token=..."`,
      },
    ],
  },
  {
    name: '配置 (Config)',
    icon: '⚙️',
    endpoints: [
      {
        method: 'GET',
        path: '/api/site-config',
        description: '获取网站配置（公开信息，不含敏感数据）',
        auth: false,
        response: JSON.stringify({ site_name: '我的博客', site_description: '一个技术博客', contact_email: 'admin@example.com' }, null, 2),
        curl: 'curl /api/site-config',
      },
      {
        method: 'GET',
        path: '/api/stats',
        description: '获取网站统计数据（文章数、分类数、标签数、访问量）',
        auth: false,
        response: JSON.stringify({ articleCount: 50, categoryCount: 8, tagCount: 25, totalVisits: 10000 }, null, 2),
        curl: 'curl /api/stats',
      },
    ],
  },
];

// ========== Component ==========
export default function ApiDocsPage() {
  const [searchQuery, setSearchQuery] = useState('');
  const [expandedEndpoints, setExpandedEndpoints] = useState<Set<string>>(new Set());
  const [expandedCategories, setExpandedCategories] = useState<Set<string>>(new Set(apiCategories.map(c => c.name)));
  const [copiedId, setCopiedId] = useState<string | null>(null);

  // Filter endpoints by search
  const filteredCategories = useMemo(() => {
    if (!searchQuery.trim()) return apiCategories;
    const q = searchQuery.toLowerCase();
    return apiCategories
      .map(cat => ({
        ...cat,
        endpoints: cat.endpoints.filter(
          ep =>
            ep.path.toLowerCase().includes(q) ||
            ep.description.toLowerCase().includes(q) ||
            ep.method.toLowerCase().includes(q)
        ),
      }))
      .filter(cat => cat.endpoints.length > 0);
  }, [searchQuery]);

  const toggleCategory = (name: string) => {
    setExpandedCategories(prev => {
      const next = new Set(prev);
      if (next.has(name)) next.delete(name);
      else next.add(name);
      return next;
    });
  };

  const toggleEndpoint = (key: string) => {
    setExpandedEndpoints(prev => {
      const next = new Set(prev);
      if (next.has(key)) next.delete(key);
      else next.add(key);
      return next;
    });
  };

  const copyToClipboard = async (text: string, id: string) => {
    try {
      await navigator.clipboard.writeText(text);
      setCopiedId(id);
      setTimeout(() => setCopiedId(null), 2000);
    } catch { /* ignore */ }
  };

  // Count total endpoints
  const totalEndpoints = apiCategories.reduce((sum, cat) => sum + cat.endpoints.length, 0);

  return (
    <div className="min-h-screen flex flex-col bg-background">
      <SiteHeader />

      <main className="flex-1">
        {/* Hero Section */}
        <div className="relative overflow-hidden bg-gradient-to-br from-emerald-50 via-teal-50/50 to-emerald-100/30 dark:from-emerald-950/20 dark:via-teal-950/10 dark:to-emerald-950/5 border-b border-border/40">
          <div className="absolute inset-0 grid-pattern opacity-30" />
          <div className="max-w-5xl mx-auto px-4 sm:px-6 lg:px-8 py-12 md:py-16 relative">
            <motion.div
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.5 }}
              className="text-center"
            >
              <div className="inline-flex items-center gap-2 px-3 py-1.5 rounded-full bg-emerald-500/10 border border-emerald-500/20 text-emerald-600 dark:text-emerald-400 text-sm font-medium mb-4">
                <Book className="h-4 w-4" />
                API 文档
              </div>
              <h1 className="text-3xl md:text-4xl font-bold gradient-text-animated">
                API 接口文档
              </h1>
              <p className="mt-3 text-muted-foreground max-w-xl mx-auto text-sm md:text-base">
                完整的 RESTful API 接口文档，涵盖认证、内容管理、媒体、评论、搜索、用户和 SEO 等模块
              </p>
              <div className="flex items-center justify-center gap-4 mt-5 text-sm text-muted-foreground">
                <span className="flex items-center gap-1.5">
                  <Code className="h-4 w-4 text-emerald-500" />
                  {totalEndpoints} 个接口
                </span>
                <span className="flex items-center gap-1.5">
                  <Braces className="h-4 w-4 text-emerald-500" />
                  RESTful API
                </span>
                <span className="flex items-center gap-1.5">
                  <Terminal className="h-4 w-4 text-emerald-500" />
                  cURL 示例
                </span>
              </div>
            </motion.div>

            {/* Search */}
            <motion.div
              initial={{ opacity: 0, y: 10 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.5, delay: 0.2 }}
              className="mt-8 max-w-lg mx-auto"
            >
              <div className="relative">
                <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
                <Input
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  placeholder="搜索接口路径、描述..."
                  className="pl-10 h-11 bg-background/80 border-border/60"
                />
              </div>
            </motion.div>
          </div>
        </div>

        {/* Content */}
        <div className="max-w-5xl mx-auto px-4 sm:px-6 lg:px-8 py-8 md:py-10">
          {/* Quick Stats */}
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 mb-8">
            {apiCategories.slice(0, 4).map(cat => (
              <button
                key={cat.name}
                onClick={() => {
                  setExpandedCategories(prev => new Set([...prev, cat.name]));
                  const el = document.getElementById(`cat-${cat.name.replace(/[^a-zA-Z0-9]/g, '-')}`);
                  el?.scrollIntoView({ behavior: 'smooth', block: 'start' });
                }}
                className="text-left p-3 rounded-xl bg-muted/30 border border-border/40 hover:bg-emerald-50 dark:hover:bg-emerald-950/10 hover:border-emerald-500/30 transition-all"
              >
                <div className="text-lg mb-1">{cat.icon}</div>
                <div className="text-xs font-medium">{cat.name}</div>
                <div className="text-[10px] text-muted-foreground">{cat.endpoints.length} 个接口</div>
              </button>
            ))}
          </div>

          {filteredCategories.length === 0 ? (
            <div className="text-center py-16">
              <Search className="h-12 w-12 text-muted-foreground/30 mx-auto mb-3" />
              <h3 className="font-medium text-muted-foreground">未找到匹配的接口</h3>
              <p className="text-sm text-muted-foreground/60 mt-1">尝试使用不同的关键词搜索</p>
            </div>
          ) : (
            <div className="space-y-4">
              {filteredCategories.map((category) => {
                const isExpanded = expandedCategories.has(category.name);
                return (
                  <div
                    key={category.name}
                    id={`cat-${category.name.replace(/[^a-zA-Z0-9]/g, '-')}`}
                    className="scroll-mt-20"
                  >
                    <button
                      onClick={() => toggleCategory(category.name)}
                      className="w-full flex items-center justify-between p-4 rounded-xl bg-muted/30 border border-border/40 hover:bg-muted/50 transition-colors"
                    >
                      <div className="flex items-center gap-3">
                        <span className="text-xl">{category.icon}</span>
                        <span className="font-semibold text-base">{category.name}</span>
                        <Badge variant="secondary" className="text-[10px]">
                          {category.endpoints.length}
                        </Badge>
                      </div>
                      {isExpanded ? (
                        <ChevronDown className="h-5 w-5 text-muted-foreground" />
                      ) : (
                        <ChevronRight className="h-5 w-5 text-muted-foreground" />
                      )}
                    </button>

                    {isExpanded && (
                      <motion.div
                        initial={{ opacity: 0, height: 0 }}
                        animate={{ opacity: 1, height: 'auto' }}
                        transition={{ duration: 0.2 }}
                        className="mt-2 space-y-2"
                      >
                        {category.endpoints.map((endpoint) => {
                          const key = `${endpoint.method}-${endpoint.path}`;
                          const isEpExpanded = expandedEndpoints.has(key);
                          return (
                            <Card key={key} className="overflow-hidden border-border/40">
                              {/* Endpoint Header */}
                              <button
                                onClick={() => toggleEndpoint(key)}
                                className="w-full text-left"
                              >
                                <CardContent className="p-4 hover:bg-muted/30 transition-colors">
                                  <div className="flex items-center gap-3 flex-wrap">
                                    <Badge className={`font-mono text-xs px-2.5 py-1 ${methodColors[endpoint.method]}`}>
                                      {endpoint.method}
                                    </Badge>
                                    <code className="text-sm font-mono text-foreground/90">{endpoint.path}</code>
                                    <span className="text-sm text-muted-foreground hidden sm:inline">{endpoint.description}</span>
                                    <span className="sm:hidden text-xs text-muted-foreground">{endpoint.description}</span>
                                    <div className="ml-auto flex items-center gap-2">
                                      {endpoint.auth ? (
                                        <span className="flex items-center gap-1 text-[10px] text-amber-600 dark:text-amber-400">
                                          <Lock className="h-3 w-3" />
                                          需认证
                                        </span>
                                      ) : (
                                        <span className="flex items-center gap-1 text-[10px] text-emerald-600 dark:text-emerald-400">
                                          <Unlock className="h-3 w-3" />
                                          公开
                                        </span>
                                      )}
                                      {isEpExpanded ? (
                                        <ChevronDown className="h-4 w-4 text-muted-foreground" />
                                      ) : (
                                        <ChevronRight className="h-4 w-4 text-muted-foreground" />
                                      )}
                                    </div>
                                  </div>
                                </CardContent>
                              </button>

                              {/* Expanded Detail */}
                              {isEpExpanded && (
                                <motion.div
                                  initial={{ opacity: 0 }}
                                  animate={{ opacity: 1 }}
                                  className="border-t border-border/40"
                                >
                                  <div className="p-4 space-y-4">
                                    {/* Description */}
                                    <div>
                                      <p className="text-sm text-muted-foreground">{endpoint.description}</p>
                                      <div className="flex items-center gap-2 mt-2">
                                        {endpoint.auth ? (
                                          <Badge className="text-[10px] bg-amber-500/10 text-amber-600 dark:text-amber-400 border-amber-500/20">
                                            <Lock className="h-3 w-3 mr-1" />需要登录认证
                                          </Badge>
                                        ) : (
                                          <Badge className="text-[10px] bg-emerald-500/10 text-emerald-600 dark:text-emerald-400 border-emerald-500/20">
                                            <Unlock className="h-3 w-3 mr-1" />无需认证
                                          </Badge>
                                        )}
                                      </div>
                                    </div>

                                    {/* Parameters */}
                                    {endpoint.params && endpoint.params.length > 0 && (
                                      <div>
                                        <h4 className="text-sm font-semibold mb-2 flex items-center gap-1.5">
                                          <ArrowRight className="h-3.5 w-3.5 text-emerald-500" />
                                          参数
                                        </h4>
                                        <div className="rounded-lg border border-border/40 overflow-hidden">
                                          <table className="w-full text-sm">
                                            <thead>
                                              <tr className="bg-muted/30">
                                                <th className="text-left px-3 py-2 text-xs font-medium text-muted-foreground">参数名</th>
                                                <th className="text-left px-3 py-2 text-xs font-medium text-muted-foreground">类型</th>
                                                <th className="text-left px-3 py-2 text-xs font-medium text-muted-foreground">必填</th>
                                                <th className="text-left px-3 py-2 text-xs font-medium text-muted-foreground">说明</th>
                                              </tr>
                                            </thead>
                                            <tbody>
                                              {endpoint.params.map((param) => (
                                                <tr key={param.name} className="border-t border-border/20">
                                                  <td className="px-3 py-2 font-mono text-xs text-emerald-600 dark:text-emerald-400">{param.name}</td>
                                                  <td className="px-3 py-2 text-xs text-muted-foreground">{param.type}</td>
                                                  <td className="px-3 py-2">
                                                    {param.required ? (
                                                      <Badge className="text-[9px] bg-red-500/10 text-red-600 dark:text-red-400 border-red-500/20">是</Badge>
                                                    ) : (
                                                      <span className="text-xs text-muted-foreground">否</span>
                                                    )}
                                                  </td>
                                                  <td className="px-3 py-2 text-xs text-muted-foreground">{param.description}</td>
                                                </tr>
                                              ))}
                                            </tbody>
                                          </table>
                                        </div>
                                      </div>
                                    )}

                                    {/* Request Body */}
                                    {endpoint.body && (
                                      <div>
                                        <h4 className="text-sm font-semibold mb-2 flex items-center gap-1.5">
                                          <ArrowRight className="h-3.5 w-3.5 text-emerald-500" />
                                          请求体
                                        </h4>
                                        <div className="relative">
                                          <pre className="bg-muted/50 rounded-lg p-3 text-xs font-mono overflow-x-auto max-h-48 border border-border/30">
                                            <code>{endpoint.body}</code>
                                          </pre>
                                          <Button
                                            variant="ghost"
                                            size="icon"
                                            className="absolute top-2 right-2 h-7 w-7"
                                            onClick={() => copyToClipboard(endpoint.body || '', `body-${key}`)}
                                          >
                                            {copiedId === `body-${key}` ? (
                                              <Check className="h-3.5 w-3.5 text-emerald-500" />
                                            ) : (
                                              <Copy className="h-3.5 w-3.5" />
                                            )}
                                          </Button>
                                        </div>
                                      </div>
                                    )}

                                    {/* Response */}
                                    {endpoint.response && (
                                      <div>
                                        <h4 className="text-sm font-semibold mb-2 flex items-center gap-1.5">
                                          <ArrowRight className="h-3.5 w-3.5 text-emerald-500" />
                                          响应示例
                                        </h4>
                                        <div className="relative">
                                          <pre className="bg-muted/50 rounded-lg p-3 text-xs font-mono overflow-x-auto max-h-48 border border-border/30">
                                            <code>{endpoint.response}</code>
                                          </pre>
                                          <Button
                                            variant="ghost"
                                            size="icon"
                                            className="absolute top-2 right-2 h-7 w-7"
                                            onClick={() => copyToClipboard(endpoint.response || '', `res-${key}`)}
                                          >
                                            {copiedId === `res-${key}` ? (
                                              <Check className="h-3.5 w-3.5 text-emerald-500" />
                                            ) : (
                                              <Copy className="h-3.5 w-3.5" />
                                            )}
                                          </Button>
                                        </div>
                                      </div>
                                    )}

                                    {/* cURL Example */}
                                    {endpoint.curl && (
                                      <div>
                                        <h4 className="text-sm font-semibold mb-2 flex items-center gap-1.5">
                                          <Terminal className="h-3.5 w-3.5 text-emerald-500" />
                                          试一试 (cURL)
                                        </h4>
                                        <div className="relative">
                                          <pre className="bg-zinc-900 dark:bg-zinc-950 text-zinc-100 rounded-lg p-3 text-xs font-mono overflow-x-auto max-h-48 border border-zinc-700/50">
                                            <code>{endpoint.curl}</code>
                                          </pre>
                                          <Button
                                            variant="ghost"
                                            size="icon"
                                            className="absolute top-2 right-2 h-7 w-7 text-zinc-400 hover:text-white"
                                            onClick={() => copyToClipboard(endpoint.curl || '', `curl-${key}`)}
                                          >
                                            {copiedId === `curl-${key}` ? (
                                              <Check className="h-3.5 w-3.5 text-emerald-500" />
                                            ) : (
                                              <Copy className="h-3.5 w-3.5" />
                                            )}
                                          </Button>
                                        </div>
                                      </div>
                                    )}
                                  </div>
                                </motion.div>
                              )}
                            </Card>
                          );
                        })}
                      </motion.div>
                    )}
                  </div>
                );
              })}
            </div>
          )}

          {/* Authentication Note */}
          <Card className="mt-8 border-emerald-500/20">
            <CardHeader className="pb-3">
              <CardTitle className="text-base flex items-center gap-2">
                <Lock className="h-4 w-4 text-emerald-500" />
                认证说明
              </CardTitle>
            </CardHeader>
            <CardContent className="text-sm text-muted-foreground space-y-3">
              <p>
                标记为 <Badge className="text-[10px] bg-amber-500/10 text-amber-600 dark:text-amber-400 border-amber-500/20">需认证</Badge> 的接口需要在请求中携带有效的 Session Cookie。
              </p>
              <p>
                系统使用 <strong>NextAuth.js</strong> 进行身份认证，登录后浏览器会自动设置 <code className="px-1.5 py-0.5 rounded bg-muted text-xs font-mono">next-auth.session-token</code> Cookie。
              </p>
              <p>
                在 cURL 测试中，请替换 <code className="px-1.5 py-0.5 rounded bg-muted text-xs font-mono">next-auth.session-token=...</code> 为实际的 Session Token。
              </p>
            </CardContent>
          </Card>

          {/* Base URL Note */}
          <Card className="mt-4 border-border/40">
            <CardContent className="p-4">
              <div className="flex items-center gap-2 text-sm">
                <span className="font-medium">Base URL:</span>
                <code className="px-2 py-1 rounded bg-muted text-xs font-mono">https://your-domain.com</code>
                <Separator orientation="vertical" className="h-4" />
                <span className="text-muted-foreground">所有接口路径相对于此基础 URL</span>
              </div>
            </CardContent>
          </Card>
        </div>
      </main>

      <SiteFooter />
    </div>
  );
}
