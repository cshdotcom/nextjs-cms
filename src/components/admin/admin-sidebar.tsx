'use client';

import { useState, useEffect, useMemo } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { Button } from '@/components/ui/button';
import { Sheet, SheetContent, SheetTrigger, SheetTitle } from '@/components/ui/sheet';
import { ScrollArea } from '@/components/ui/scroll-area';
import {
  LayoutDashboard, FileText, FolderTree, Tags, Image, MessageSquare,
  Clock, Menu as MenuIcon, Settings, Globe, LogOut, X,
  ChevronDown, ChevronRight, Shield, Trash2, Link2, ArrowRightLeft,
  Palette, Puzzle, Users, Sparkles, Search, Paperclip, ImagePlus,
  BarChart3, Key, FileEdit, PenLine, Star, History, Pin,
} from 'lucide-react';
import { signOut, useSession } from 'next-auth/react';
import { useRouter, usePathname } from 'next/navigation';

type ActiveItem = 'dashboard' | 'articles' | 'pages' | 'categories' | 'tags' | 'media' | 'gallery' | 'comments' | 'moments' | 'menus' | 'themes' | 'plugins' | 'users' | 'ai-assistant' | 'profile' | 'settings' | 'trash' | 'friend-links' | 'redirects' | 'import-export' | 'seo' | 'attachments' | 'analytics' | 'api-keys';

interface NavItem {
  id: string;
  icon: React.ComponentType<{ className?: string }>;
  label: string;
  href: string;
  external?: boolean;
  badge?: string;
}

interface NavSection {
  label: string;
  items: NavItem[];
}

const navSections: NavSection[] = [
  {
    label: '',
    items: [
      { id: 'dashboard', icon: LayoutDashboard, label: '仪表盘', href: '/admin/dashboard' },
    ],
  },
  {
    label: '内容',
    items: [
      { id: 'articles', icon: PenLine, label: '文章管理', href: '/admin/articles' },
      { id: 'pages', icon: FileEdit, label: '页面管理', href: '/admin/pages' },
      { id: 'categories', icon: FolderTree, label: '分类管理', href: '/admin/categories' },
      { id: 'tags', icon: Tags, label: '标签管理', href: '/admin/tags' },
      { id: 'moments', icon: Clock, label: '瞬间', href: '/admin/moments' },
      { id: 'trash', icon: Trash2, label: '回收站', href: '/admin/trash' },
    ],
  },
  {
    label: '互动',
    items: [
      { id: 'comments', icon: MessageSquare, label: '评论管理', href: '/admin/comments' },
    ],
  },
  {
    label: '媒体',
    items: [
      { id: 'attachments', icon: Paperclip, label: '附件管理', href: '/admin/media' },
      { id: 'gallery', icon: ImagePlus, label: '图库', href: '/admin/media?view=gallery' },
    ],
  },
  {
    label: '外观',
    items: [
      { id: 'themes', icon: Palette, label: '主题管理', href: '/admin/themes' },
      { id: 'menus', icon: MenuIcon, label: '菜单管理', href: '/admin/menus' },
    ],
  },
  {
    label: '工具',
    items: [
      { id: 'seo', icon: Search, label: 'SEO 工具集', href: '/admin/seo' },
      { id: 'analytics', icon: BarChart3, label: '访问统计', href: '/admin/analytics' },
      { id: 'friend-links', icon: Link2, label: '友情链接', href: '/admin/friend-links' },
      { id: 'redirects', icon: ArrowRightLeft, label: '重定向管理', href: '/admin/redirects' },
      { id: 'import-export', icon: Globe, label: '导入导出', href: '/admin/import-export' },
    ],
  },
  {
    label: '系统',
    items: [
      { id: 'plugins', icon: Puzzle, label: '插件管理', href: '/admin/plugins' },
      { id: 'users', icon: Users, label: '用户管理', href: '/admin/users' },
      { id: 'api-keys', icon: Key, label: 'API 密钥', href: '/admin/api-keys' },
      { id: 'ai-assistant', icon: Sparkles, label: 'AI助手', href: '/admin/ai-assistant' },
      { id: 'settings', icon: Settings, label: '站点设置', href: '/admin/settings' },
    ],
  },
  {
    label: '',
    items: [
      { id: 'website', icon: Globe, label: '查看网站', href: '/', external: true },
    ],
  },
];

const ROLE_LABELS: Record<string, string> = {
  superadmin: '超级管理员',
  admin: '管理员',
  editor: '编辑',
  author: '作者',
  contributor: '贡献者',
};

interface AdminSidebarProps {
  activeItem: ActiveItem;
  onNavigate?: () => void;
}

export function AdminSidebar({ activeItem, onNavigate }: AdminSidebarProps) {
  const { data: session } = useSession();
  const router = useRouter();
  const [collapsedSections, setCollapsedSections] = useState<Record<string, boolean>>({});
  const [searchQuery, setSearchQuery] = useState('');
  const [favorites, setFavorites] = useState<string[]>([]);
  const [recentItems, setRecentItems] = useState<Array<{ id: string; label: string; href: string; type: string }>>([]);
  const [recentCollapsed, setRecentCollapsed] = useState(false);

  // Load favorites from localStorage
  useEffect(() => {
    try {
      const stored = localStorage.getItem('admin-favorites');
      if (stored) setFavorites(JSON.parse(stored));
    } catch { /* ignore */ }
  }, []);

  // Save favorites to localStorage
  useEffect(() => {
    try {
      localStorage.setItem('admin-favorites', JSON.stringify(favorites));
    } catch { /* ignore */ }
  }, [favorites]);

  // Load recent items from localStorage
  useEffect(() => {
    try {
      const stored = localStorage.getItem('admin-recent-items');
      if (stored) setRecentItems(JSON.parse(stored));
    } catch { /* ignore */ }
  }, []);

  const toggleFavorite = (itemId: string) => {
    setFavorites((prev) =>
      prev.includes(itemId)
        ? prev.filter((id) => id !== itemId)
        : [...prev, itemId]
    );
  };

  const toggleSection = (label: string) => {
    setCollapsedSections((prev) => ({
      ...prev,
      [label]: !prev[label],
    }));
  };

  // Filter nav items by search query
  const filteredNavSections = useMemo(() => {
    if (!searchQuery.trim()) return navSections;
    const q = searchQuery.toLowerCase();
    return navSections
      .map((section) => ({
        ...section,
        items: section.items.filter(
          (item) => item.label.toLowerCase().includes(q) || item.id.toLowerCase().includes(q)
        ),
      }))
      .filter((section) => section.items.length > 0);
  }, [searchQuery]);

  // Get favorite items from navSections
  const favoriteItems = useMemo(() => {
    if (favorites.length === 0) return [];
    const allItems = navSections.flatMap((s) => s.items);
    return favorites
      .map((favId) => allItems.find((item) => item.id === favId))
      .filter((item): item is NavItem => item !== undefined);
  }, [favorites]);

  const handleNav = (href: string, external?: boolean) => {
    if (external) {
      window.open(href, '_blank');
    } else {
      router.push(href);
    }
    onNavigate?.();
  };

  const userRole = (session?.user as { role?: string })?.role || 'admin';
  const roleLabel = ROLE_LABELS[userRole] || '管理员';
  const isSuperAdmin = userRole === 'superadmin';

  const renderNavItems = (items: NavItem[], showFavToggle = false) => (
    <div className="space-y-0.5">
      {items.map((item) => {
        const isActive = item.id === activeItem;
        const Icon = item.icon;
        const isFav = favorites.includes(item.id);
        return (
          <div key={item.id} className="relative group/nav">
            <button
              onClick={() => handleNav(item.href, item.external)}
              className={`w-full flex items-center gap-3 px-3 py-2 rounded-lg transition-all text-sm group ${
                isActive
                  ? 'bg-emerald-500/15 text-emerald-400 font-medium shadow-sm shadow-emerald-500/5'
                  : 'text-zinc-400 hover:bg-zinc-800/80 hover:text-zinc-200'
              }`}
            >
              {/* Pulsing active dot */}
              {isActive && (
                <span className="absolute left-1 top-1/2 -translate-y-1/2 w-1 h-1 rounded-full bg-emerald-400">
                  <span className="absolute inset-0 rounded-full bg-emerald-400 animate-ping opacity-75" />
                </span>
              )}
              <Icon className={`h-4 w-4 shrink-0 ${isActive ? 'text-emerald-400' : 'text-zinc-500 group-hover:text-zinc-300'}`} />
              <span className="truncate">{item.label}</span>
              {item.external && (
                <span className="ml-auto text-[10px] text-zinc-600 border border-zinc-700/50 rounded px-1 py-0.5 leading-none">外部</span>
              )}
              {item.badge && (
                <span className="ml-auto text-[10px] bg-emerald-500/20 text-emerald-400 rounded-full px-1.5 py-0.5 leading-none">{item.badge}</span>
              )}
              {isActive && (
                <motion.div
                  layoutId="activeIndicator"
                  className="absolute left-0 w-0.5 h-5 bg-emerald-400 rounded-r"
                  transition={{ type: 'spring', stiffness: 300, damping: 30 }}
                />
              )}
            </button>
            {/* Favorite toggle */}
            {showFavToggle && (
              <button
                onClick={(e) => {
                  e.stopPropagation();
                  toggleFavorite(item.id);
                }}
                className={`absolute right-2 top-1/2 -translate-y-1/2 p-1 rounded transition-opacity ${
                  isFav ? 'opacity-100 text-amber-400' : 'opacity-0 group-hover/nav:opacity-100 text-zinc-500 hover:text-amber-400'
                }`}
                title={isFav ? '取消收藏' : '添加收藏'}
              >
                <Star className={`h-3 w-3 ${isFav ? 'fill-current' : ''}`} />
              </button>
            )}
          </div>
        );
      })}
    </div>
  );

  const renderSectionedNav = () => (
    <ScrollArea className="flex-1 px-3 py-3">
      <div className="space-y-1">
        {/* Search box */}
        <div className="px-1 pb-2">
          <div className="relative">
            <Search className="absolute left-2.5 top-1/2 -translate-y-1/2 h-3.5 w-3.5 text-zinc-500" />
            <input
              type="text"
              placeholder="搜索菜单..."
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              className="w-full bg-zinc-800/50 border border-zinc-700/50 rounded-lg pl-8 pr-3 py-1.5 text-xs text-zinc-300 placeholder:text-zinc-600 focus:outline-none focus:border-emerald-500/50 focus:ring-1 focus:ring-emerald-500/20 transition-all"
            />
          </div>
        </div>

        {/* Favorites section */}
        {favoriteItems.length > 0 && !searchQuery && (
          <div className="mb-2">
            <div className="flex items-center gap-1.5 px-3 py-1.5 text-[11px] font-semibold uppercase tracking-wider text-amber-400/70">
              <Pin className="h-3 w-3" />
              收藏夹
            </div>
            {renderNavItems(favoriteItems, true)}
          </div>
        )}

        {/* Recent Items section */}
        {recentItems.length > 0 && !searchQuery && (
          <div className="mb-2">
            <button
              onClick={() => setRecentCollapsed(!recentCollapsed)}
              className="w-full flex items-center gap-1.5 px-3 py-1.5 text-[11px] font-semibold uppercase tracking-wider text-zinc-500 hover:text-zinc-300 transition-colors"
            >
              {recentCollapsed ? (
                <ChevronRight className="h-3 w-3 shrink-0" />
              ) : (
                <ChevronDown className="h-3 w-3 shrink-0" />
              )}
              <History className="h-3 w-3" />
              最近编辑
            </button>
            <AnimatePresence initial={false}>
              {!recentCollapsed && (
                <motion.div
                  initial={{ height: 0, opacity: 0 }}
                  animate={{ height: 'auto', opacity: 1 }}
                  exit={{ height: 0, opacity: 0 }}
                  transition={{ duration: 0.2, ease: 'easeInOut' }}
                  className="overflow-hidden"
                >
                  <div className="mt-0.5 space-y-0.5">
                    {recentItems.slice(0, 5).map((item) => (
                      <button
                        key={item.id}
                        onClick={() => handleNav(item.href)}
                        className="w-full flex items-center gap-3 px-3 py-1.5 rounded-lg text-sm text-zinc-400 hover:bg-zinc-800/80 hover:text-zinc-200 transition-colors"
                      >
                        <FileText className="h-3.5 w-3.5 shrink-0 text-zinc-600" />
                        <span className="truncate text-xs">{item.label}</span>
                        <span className="ml-auto text-[9px] text-zinc-600">{item.type}</span>
                      </button>
                    ))}
                  </div>
                </motion.div>
              )}
            </AnimatePresence>
          </div>
        )}

        {filteredNavSections.map((section, idx) => {
          if (!section.label) {
            return <div key={idx}>{renderNavItems(section.items, true)}</div>;
          }

          const isCollapsed = collapsedSections[section.label] ?? false;

          return (
            <div key={section.label} className="mt-1">
              <button
                onClick={() => toggleSection(section.label)}
                className="w-full flex items-center gap-1.5 px-3 py-1.5 text-[11px] font-semibold uppercase tracking-wider text-zinc-500 hover:text-zinc-300 transition-colors"
              >
                {isCollapsed ? (
                  <ChevronRight className="h-3 w-3 shrink-0" />
                ) : (
                  <ChevronDown className="h-3 w-3 shrink-0" />
                )}
                {section.label}
              </button>
              <AnimatePresence initial={false}>
                {!isCollapsed && (
                  <motion.div
                    initial={{ height: 0, opacity: 0 }}
                    animate={{ height: 'auto', opacity: 1 }}
                    exit={{ height: 0, opacity: 0 }}
                    transition={{ duration: 0.2, ease: 'easeInOut' }}
                    className="overflow-hidden"
                  >
                    <div className="mt-0.5">
                      {renderNavItems(section.items, true)}
                    </div>
                  </motion.div>
                )}
              </AnimatePresence>
            </div>
          );
        })}
      </div>
    </ScrollArea>
  );

  const renderUserSection = () => (
    <div className="p-3 border-t border-zinc-800">
      <button
        onClick={() => handleNav('/admin/profile')}
        className="w-full flex items-center gap-3 px-3 py-2.5 rounded-xl hover:bg-zinc-800 transition-colors"
      >
        <div className="w-9 h-9 rounded-full bg-gradient-to-br from-emerald-500 to-teal-600 flex items-center justify-center text-sm font-bold text-white shrink-0">
          {session?.user?.name?.[0] || 'A'}
        </div>
        <div className="flex-1 min-w-0 text-left">
          <p className="text-sm font-medium truncate text-white">{session?.user?.name}</p>
          <div className="flex items-center gap-1.5">
            {isSuperAdmin && <Shield className="h-3 w-3 text-amber-400" />}
            <p className="text-xs text-zinc-500 truncate">{roleLabel}</p>
          </div>
        </div>
        <button
          onClick={(e) => {
            e.stopPropagation();
            signOut({ callbackUrl: '/admin/login' });
          }}
          className="p-1.5 rounded-lg text-zinc-500 hover:text-red-400 hover:bg-zinc-800 transition-colors shrink-0"
          title="退出登录"
        >
          <LogOut className="h-4 w-4" />
        </button>
      </button>
    </div>
  );

  return {
    DesktopSidebar: () => (
      <div className="fixed left-0 top-0 bottom-0 w-56 lg:w-64 bg-zinc-900 border-r border-zinc-800 flex flex-col z-40 hidden md:flex">
        {/* Logo */}
        <div className="p-5 border-b border-zinc-800">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-xl bg-gradient-to-br from-emerald-500 to-teal-600 flex items-center justify-center shadow-lg shadow-emerald-500/20">
              <span className="text-white font-bold">Z</span>
            </div>
            <div>
              <h2 className="font-bold text-lg text-white">管理后台</h2>
              <p className="text-zinc-400 text-xs">智领科技 CMS</p>
            </div>
          </div>
        </div>

        {renderSectionedNav()}
        {renderUserSection()}
      </div>
    ),
    MobileSidebar: () => {
      const [open, setOpen] = useState(false);
      return (
        <Sheet open={open} onOpenChange={setOpen}>
          <SheetTrigger asChild>
            <Button variant="ghost" size="icon" className="md:hidden text-white hover:bg-zinc-800">
              <MenuIcon className="h-5 w-5" />
            </Button>
          </SheetTrigger>
          <SheetContent side="left" className="w-72 bg-zinc-900 border-zinc-800 p-0 text-white [&>button]:hidden">
            <SheetTitle className="sr-only">导航菜单</SheetTitle>
            <div className="flex items-center justify-between p-4 border-b border-zinc-800">
              <div className="flex items-center gap-2">
                <div className="w-7 h-7 rounded-lg bg-gradient-to-br from-emerald-500 to-teal-600 flex items-center justify-center">
                  <span className="text-white font-bold text-xs">Z</span>
                </div>
                <span className="font-semibold text-white">管理后台</span>
              </div>
              <Button
                variant="ghost"
                size="icon"
                onClick={() => setOpen(false)}
                className="text-zinc-400 hover:text-white hover:bg-zinc-800 h-8 w-8"
              >
                <X className="h-4 w-4" />
              </Button>
            </div>

            <ScrollArea className="flex-1 px-3 py-3">
              <div className="space-y-1">
                {navSections.map((section, idx) => {
                  if (!section.label) {
                    return (
                      <div key={idx}>
                        {section.items.map((item) => {
                          const isActive = item.id === activeItem;
                          const Icon = item.icon;
                          return (
                            <button
                              key={item.id}
                              onClick={() => {
                                handleNav(item.href, item.external);
                                setOpen(false);
                              }}
                              className={`w-full flex items-center gap-3 px-3 py-2 rounded-lg transition-all text-sm ${
                                isActive
                                  ? 'bg-emerald-500/15 text-emerald-400 font-medium'
                                  : 'text-zinc-400 hover:bg-zinc-800/80 hover:text-zinc-200'
                              }`}
                            >
                              <Icon className="h-4 w-4 shrink-0" />
                              <span>{item.label}</span>
                              {item.external && (
                                <span className="ml-auto text-[10px] text-zinc-600 border border-zinc-700/50 rounded px-1 py-0.5 leading-none">外部</span>
                              )}
                            </button>
                          );
                        })}
                      </div>
                    );
                  }

                  const isCollapsed = collapsedSections[section.label] ?? false;
                  return (
                    <div key={section.label} className="mt-1">
                      <button
                        onClick={() => toggleSection(section.label)}
                        className="w-full flex items-center gap-1.5 px-3 py-1.5 text-[11px] font-semibold uppercase tracking-wider text-zinc-500 hover:text-zinc-300 transition-colors"
                      >
                        {isCollapsed ? <ChevronRight className="h-3 w-3" /> : <ChevronDown className="h-3 w-3" />}
                        {section.label}
                      </button>
                      {!isCollapsed && (
                        <div className="mt-0.5 space-y-0.5">
                          {section.items.map((item) => {
                            const isActive = item.id === activeItem;
                            const Icon = item.icon;
                            return (
                              <button
                                key={item.id}
                                onClick={() => {
                                  handleNav(item.href, item.external);
                                  setOpen(false);
                                }}
                                className={`w-full flex items-center gap-3 px-3 py-2 rounded-lg transition-all text-sm ${
                                  isActive
                                    ? 'bg-emerald-500/15 text-emerald-400 font-medium'
                                    : 'text-zinc-400 hover:bg-zinc-800/80 hover:text-zinc-200'
                                }`}
                              >
                                <Icon className="h-4 w-4 shrink-0" />
                                <span>{item.label}</span>
                              </button>
                            );
                          })}
                        </div>
                      )}
                    </div>
                  );
                })}
              </div>
            </ScrollArea>

            {renderUserSection()}
          </SheetContent>
        </Sheet>
      );
    },
  };
}
