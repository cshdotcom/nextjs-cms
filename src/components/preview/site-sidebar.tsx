'use client';

import { useEffect, useState } from 'react';
import { useSession } from 'next-auth/react';
import { Card, CardContent } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Avatar, AvatarFallback, AvatarImage } from '@/components/ui/avatar';
import { Search, Clock, Tag, FolderOpen, Link2, ExternalLink, FileText, Code, User, Heart, Bookmark, LogIn, MessageSquare } from 'lucide-react';

interface SidebarWidget {
  type: string;
  title: string;
  enabled: boolean;
  order: number;
  config?: Record<string, string>;
}

interface ArticleItem {
  id: string;
  title: string;
  slug: string;
  publishedAt: string | null;
  createdAt: string;
}

interface CategoryItem {
  id: string;
  name: string;
  slug: string;
  _count?: { articles: number };
}

interface TagItem {
  id: string;
  name: string;
  slug: string;
  color?: string;
}

interface FriendLinkItem {
  id: string;
  name: string;
  url: string;
  logo?: string;
}

export function SiteSidebar() {
  const { data: session } = useSession();
  const [widgets, setWidgets] = useState<SidebarWidget[]>([]);
  const [recentArticles, setRecentArticles] = useState<ArticleItem[]>([]);
  const [categories, setCategories] = useState<CategoryItem[]>([]);
  const [tags, setTags] = useState<TagItem[]>([]);
  const [friendLinks, setFriendLinks] = useState<FriendLinkItem[]>([]);
  const [searchQuery, setSearchQuery] = useState('');

  useEffect(() => {
    // Load sidebar config
    async function loadSidebarConfig() {
      try {
        const res = await fetch('/api/site-config');
        if (res.ok) {
          const config = await res.json();
          const sidebarConfig = config.sidebar_config;
          if (sidebarConfig) {
            try {
              const parsed = JSON.parse(sidebarConfig);
              setWidgets(parsed.widgets || getDefaultWidgets());
            } catch {
              setWidgets(getDefaultWidgets());
            }
          } else {
            setWidgets(getDefaultWidgets());
          }
        }
      } catch {
        setWidgets(getDefaultWidgets());
      }
    }

    loadSidebarConfig();
  }, []);

  useEffect(() => {
    if (widgets.length === 0) return;

    // Load data for enabled widgets
    const enabledTypes = widgets.filter(w => w.enabled).map(w => w.type);

    if (enabledTypes.includes('recent_articles')) {
      fetch('/api/articles?status=published&pageSize=5&sort=publishedAt&order=desc')
        .then(res => res.ok ? res.json() : null)
        .then(data => {
          if (data?.data) setRecentArticles(data.data);
        })
        .catch(() => {});
    }

    if (enabledTypes.includes('categories')) {
      fetch('/api/categories')
        .then(res => res.ok ? res.json() : null)
        .then(data => setCategories(Array.isArray(data) ? data : []))
        .catch(() => {});
    }

    if (enabledTypes.includes('tags')) {
      fetch('/api/tags')
        .then(res => res.ok ? res.json() : null)
        .then(data => setTags(Array.isArray(data) ? data : []))
        .catch(() => {});
    }

    if (enabledTypes.includes('friend_links')) {
      fetch('/api/friend-links')
        .then(res => res.ok ? res.json() : null)
        .then(data => {
          const visibleLinks = (Array.isArray(data) ? data : []).filter(
            (l: FriendLinkItem & { visible?: boolean }) => l.visible !== false
          );
          setFriendLinks(visibleLinks);
        })
        .catch(() => {});
    }
  }, [widgets]);

  const enabledWidgets = widgets
    .filter(w => w.enabled)
    .sort((a, b) => a.order - b.order);

  if (enabledWidgets.length === 0) return null;

  const handleSearch = (e: React.FormEvent) => {
    e.preventDefault();
    if (searchQuery.trim()) {
      window.location.href = `/blog?search=${encodeURIComponent(searchQuery.trim())}`;
    }
  };

  const renderWidget = (widget: SidebarWidget) => {
    switch (widget.type) {
      case 'search':
        return (
          <Card key={widget.type} className="border-border/60">
            <CardContent className="p-4">
              <h3 className="font-semibold text-sm mb-3 flex items-center gap-2">
                <Search className="h-4 w-4 text-emerald-500" />
                {widget.title || '搜索'}
              </h3>
              <form onSubmit={handleSearch}>
                <div className="relative">
                  <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
                  <Input
                    value={searchQuery}
                    onChange={(e) => setSearchQuery(e.target.value)}
                    placeholder="搜索文章..."
                    className="pl-9 bg-muted/50 border-border/60 text-sm"
                  />
                </div>
              </form>
            </CardContent>
          </Card>
        );

      case 'recent_articles':
        return (
          <Card key={widget.type} className="border-border/60">
            <CardContent className="p-4">
              <h3 className="font-semibold text-sm mb-3 flex items-center gap-2">
                <Clock className="h-4 w-4 text-emerald-500" />
                {widget.title || '最新文章'}
              </h3>
              {recentArticles.length === 0 ? (
                <p className="text-xs text-muted-foreground">暂无文章</p>
              ) : (
                <ul className="space-y-2">
                  {recentArticles.map(article => (
                    <li key={article.id}>
                      <a
                        href={`/blog/${article.slug}`}
                        className="text-sm text-muted-foreground hover:text-foreground transition-colors line-clamp-2 flex items-start gap-2"
                      >
                        <FileText className="h-3.5 w-3.5 mt-0.5 shrink-0 text-muted-foreground/50" />
                        {article.title}
                      </a>
                    </li>
                  ))}
                </ul>
              )}
            </CardContent>
          </Card>
        );

      case 'categories':
        return (
          <Card key={widget.type} className="border-border/60">
            <CardContent className="p-4">
              <h3 className="font-semibold text-sm mb-3 flex items-center gap-2">
                <FolderOpen className="h-4 w-4 text-emerald-500" />
                {widget.title || '分类'}
              </h3>
              {categories.length === 0 ? (
                <p className="text-xs text-muted-foreground">暂无分类</p>
              ) : (
                <ul className="space-y-1.5">
                  {categories.map(cat => (
                    <li key={cat.id}>
                      <a
                        href={`/category/${cat.slug}`}
                        className="text-sm text-muted-foreground hover:text-foreground transition-colors flex items-center justify-between"
                      >
                        <span className="truncate">{cat.name}</span>
                        {cat._count && (
                          <Badge variant="secondary" className="text-[10px] ml-2 shrink-0">
                            {cat._count.articles}
                          </Badge>
                        )}
                      </a>
                    </li>
                  ))}
                </ul>
              )}
            </CardContent>
          </Card>
        );

      case 'tags':
        return (
          <Card key={widget.type} className="border-border/60">
            <CardContent className="p-4">
              <h3 className="font-semibold text-sm mb-3 flex items-center gap-2">
                <Tag className="h-4 w-4 text-emerald-500" />
                {widget.title || '标签'}
              </h3>
              {tags.length === 0 ? (
                <p className="text-xs text-muted-foreground">暂无标签</p>
              ) : (
                <div className="flex flex-wrap gap-1.5">
                  {tags.map(tag => (
                    <a
                      key={tag.id}
                      href={`/tag/${tag.slug}`}
                      className="inline-block"
                    >
                      <Badge
                        variant="outline"
                        className="text-[10px] hover:bg-muted transition-colors cursor-pointer"
                        style={tag.color ? { borderColor: tag.color + '40', color: tag.color } : undefined}
                      >
                        {tag.name}
                      </Badge>
                    </a>
                  ))}
                </div>
              )}
            </CardContent>
          </Card>
        );

      case 'friend_links':
        return (
          <Card key={widget.type} className="border-border/60">
            <CardContent className="p-4">
              <h3 className="font-semibold text-sm mb-3 flex items-center gap-2">
                <Link2 className="h-4 w-4 text-emerald-500" />
                {widget.title || '友情链接'}
              </h3>
              {friendLinks.length === 0 ? (
                <p className="text-xs text-muted-foreground">暂无友链</p>
              ) : (
                <ul className="space-y-1.5">
                  {friendLinks.map(link => (
                    <li key={link.id}>
                      <a
                        href={link.url}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="text-sm text-muted-foreground hover:text-foreground transition-colors flex items-center gap-2"
                      >
                        {link.logo ? (
                          <img src={link.logo} alt="" className="w-4 h-4 rounded object-contain" />
                        ) : (
                          <ExternalLink className="h-3 w-3 shrink-0" />
                        )}
                        {link.name}
                      </a>
                    </li>
                  ))}
                </ul>
              )}
            </CardContent>
          </Card>
        );

      case 'custom_html':
        return (
          <Card key={widget.type} className="border-border/60">
            <CardContent className="p-4">
              {widget.title && (
                <h3 className="font-semibold text-sm mb-3 flex items-center gap-2">
                  <Code className="h-4 w-4 text-emerald-500" />
                  {widget.title}
                </h3>
              )}
              <div
                className="text-sm text-muted-foreground prose prose-sm dark:prose-invert max-w-none"
                dangerouslySetInnerHTML={{
                  __html: widget.config?.html || '<p class="text-muted-foreground text-xs">自定义HTML内容</p>',
                }}
              />
            </CardContent>
          </Card>
        );

      case 'user_center':
        return (
          <Card key={widget.type} className="border-border/60 overflow-hidden">
            <CardContent className="p-0">
              <h3 className="font-semibold text-sm px-4 pt-4 pb-2 flex items-center gap-2">
                <User className="h-4 w-4 text-emerald-500" />
                {widget.title || '用户中心'}
              </h3>
              {session?.user ? (
                <div className="px-4 pb-4">
                  {/* Logged in user info */}
                  <div className="flex items-center gap-3 mb-3">
                    <Avatar className="h-10 w-10 ring-2 ring-emerald-500/20">
                      <AvatarFallback className="bg-emerald-500/10 text-emerald-600 dark:text-emerald-400 text-sm font-bold">
                        {(session.user as { name?: string }).name?.[0]?.toUpperCase() || 'U'}
                      </AvatarFallback>
                    </Avatar>
                    <div className="min-w-0 flex-1">
                      <p className="text-sm font-medium truncate">{(session.user as { name?: string }).name || '用户'}</p>
                      <p className="text-[11px] text-muted-foreground truncate">
                        {(session.user as { role?: string }).role === 'reader' ? '读者' :
                         (session.user as { role?: string }).role === 'author' ? '作者' :
                         (session.user as { role?: string }).role === 'editor' ? '编辑' :
                         (session.user as { role?: string }).role === 'admin' ? '管理员' :
                         (session.user as { role?: string }).role === 'superadmin' ? '超管' : '用户'}
                      </p>
                    </div>
                  </div>
                  <div className="grid grid-cols-3 gap-1">
                    <a
                      href="/user?tab=bookmarks"
                      className="flex flex-col items-center gap-1 py-2 rounded-lg hover:bg-muted/50 transition-colors"
                    >
                      <Bookmark className="h-4 w-4 text-muted-foreground" />
                      <span className="text-[10px] text-muted-foreground">收藏</span>
                    </a>
                    <a
                      href="/user?tab=likes"
                      className="flex flex-col items-center gap-1 py-2 rounded-lg hover:bg-muted/50 transition-colors"
                    >
                      <Heart className="h-4 w-4 text-muted-foreground" />
                      <span className="text-[10px] text-muted-foreground">点赞</span>
                    </a>
                    <a
                      href="/user?tab=comments"
                      className="flex flex-col items-center gap-1 py-2 rounded-lg hover:bg-muted/50 transition-colors"
                    >
                      <MessageSquare className="h-4 w-4 text-muted-foreground" />
                      <span className="text-[10px] text-muted-foreground">评论</span>
                    </a>
                  </div>
                  <Button
                    variant="outline"
                    size="sm"
                    className="w-full mt-2 text-xs h-8 gap-1.5"
                    onClick={() => { window.location.href = '/user'; }}
                  >
                    <User className="h-3.5 w-3.5" />
                    进入用户中心
                  </Button>
                </div>
              ) : (
                <div className="px-4 pb-4">
                  <p className="text-xs text-muted-foreground mb-3">登录后可收藏文章、点赞和评论</p>
                  <div className="flex gap-2">
                    <Button
                      size="sm"
                      className="flex-1 text-xs h-8 bg-emerald-600 hover:bg-emerald-700 text-white gap-1"
                      onClick={() => { window.location.href = '/login'; }}
                    >
                      <LogIn className="h-3.5 w-3.5" />
                      登录
                    </Button>
                    <Button
                      variant="outline"
                      size="sm"
                      className="flex-1 text-xs h-8 gap-1"
                      onClick={() => { window.location.href = '/register'; }}
                    >
                      注册
                    </Button>
                  </div>
                </div>
              )}
            </CardContent>
          </Card>
        );

      default:
        return null;
    }
  };

  return (
    <aside className="space-y-4 w-full">
      {enabledWidgets.map(widget => renderWidget(widget))}
    </aside>
  );
}

function getDefaultWidgets(): SidebarWidget[] {
  return [
    { type: 'user_center', title: '用户中心', enabled: true, order: 0 },
    { type: 'search', title: '搜索', enabled: true, order: 1 },
    { type: 'recent_articles', title: '最新文章', enabled: true, order: 2 },
    { type: 'categories', title: '分类', enabled: true, order: 3 },
    { type: 'tags', title: '标签', enabled: true, order: 4 },
  ];
}
