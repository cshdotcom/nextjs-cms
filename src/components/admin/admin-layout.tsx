'use client';

import { useSession } from 'next-auth/react';
import { useRouter, usePathname } from 'next/navigation';
import { Button } from '@/components/ui/button';
import { Sheet, SheetContent, SheetTrigger, SheetTitle } from '@/components/ui/sheet';
import {
  LayoutDashboard, FileText, FolderTree, Tags, Image, MessageSquare,
  Clock, Menu as MenuIcon, User, Settings, Globe, LogOut, X,
  ChevronDown, ChevronRight, Shield, Trash2, Link2, ArrowRightLeft,
  Palette, Puzzle, Users, Sparkles, Search, Paperclip, ImagePlus,
  UserCog, FileEdit, BarChart3, Key, Sun, Moon, Home, ChevronLeft,
} from 'lucide-react';
import { signOut } from 'next-auth/react';
import { useTheme } from 'next-themes';
import { useState, useEffect, useCallback, useMemo, useRef } from 'react';
import { NotificationBell } from '@/components/admin/notification-bell';
import { AnnouncementBanner } from '@/components/admin/announcement-banner';
import { KeyboardShortcuts, KeyboardShortcutsHint } from '@/components/admin/keyboard-shortcuts';

type ActiveItem = 'dashboard' | 'articles' | 'pages' | 'categories' | 'tags' | 'media' | 'gallery' | 'comments' | 'moments' | 'menus' | 'themes' | 'plugins' | 'users' | 'ai-assistant' | 'profile' | 'settings' | 'trash' | 'friend-links' | 'redirects' | 'import-export' | 'seo' | 'attachments' | 'analytics' | 'api-keys';

interface NavItem {
  id: string;
  icon: React.ComponentType<{ className?: string }>;
  label: string;
  href: string;
  external?: boolean;
}

interface NavSection {
  label: string;
  items: NavItem[];
}

interface AdminLayoutInnerProps {
  children: React.ReactNode;
  activeItem?: ActiveItem;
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
      { id: 'articles', icon: FileText, label: '文章管理', href: '/admin/articles' },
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

type Resource =
  | 'articles' | 'pages' | 'media' | 'comments' | 'settings' | 'users'
  | 'plugins' | 'themes' | 'seo' | 'moments' | 'menus' | 'friend_links'
  | 'redirects' | 'import_export' | 'system_logs' | 'ai_assistant' | 'analytics';

type Action = 'read' | 'create' | 'update' | 'delete' | 'publish';

type PermissionMap = Record<Resource, Record<Action, boolean>>;

// Map nav item IDs to required permissions
const NAV_PERMISSION_MAP: Record<string, Array<{ resource: Resource; action: Action }>> = {
  dashboard: [],
  articles: [{ resource: 'articles', action: 'read' }],
  pages: [{ resource: 'pages', action: 'read' }],
  categories: [{ resource: 'articles', action: 'read' }],
  tags: [{ resource: 'articles', action: 'read' }],
  moments: [{ resource: 'moments', action: 'read' }],
  trash: [{ resource: 'articles', action: 'delete' }],
  comments: [{ resource: 'comments', action: 'read' }],
  attachments: [{ resource: 'media', action: 'read' }],
  gallery: [{ resource: 'media', action: 'read' }],
  themes: [{ resource: 'themes', action: 'read' }],
  menus: [{ resource: 'menus', action: 'read' }],
  seo: [{ resource: 'seo', action: 'read' }],
  'friend-links': [{ resource: 'friend_links', action: 'read' }],
  redirects: [{ resource: 'redirects', action: 'read' }],
  'import-export': [{ resource: 'import_export', action: 'read' }],
  plugins: [{ resource: 'plugins', action: 'read' }],
  users: [{ resource: 'users', action: 'read' }],
  'ai-assistant': [{ resource: 'ai_assistant', action: 'read' }],
  analytics: [{ resource: 'analytics', action: 'read' }],
  'api-keys': [{ resource: 'settings', action: 'read' }],
  settings: [{ resource: 'settings', action: 'read' }],
  profile: [],
  website: [],
};

const ROLE_LABELS: Record<string, string> = {
  superadmin: '超级管理员',
  admin: '管理员',
  editor: '编辑',
  author: '作者',
  contributor: '贡献者',
  reader: '读者',
};

export function AdminLayoutInner({ children, activeItem = 'pages' }: AdminLayoutInnerProps) {
  const { data: session } = useSession();
  const router = useRouter();
  const pathname = usePathname();
  const { theme, setTheme } = useTheme();
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [permissions, setPermissions] = useState<PermissionMap | null>(null);
  const [scrolled, setScrolled] = useState(false);

  // Default admin to dark theme on first visit
  useEffect(() => {
    const stored = localStorage.getItem('theme');
    if (!stored) {
      setTheme('dark');
    }
  }, [setTheme]);

  // Track collapsed state for each section by label
  const [collapsedSections, setCollapsedSections] = useState<Record<string, boolean>>({});

  // Scroll listener for sticky header shadow
  useEffect(() => {
    const handleScroll = () => {
      setScrolled(window.scrollY > 10);
    };
    window.addEventListener('scroll', handleScroll, { passive: true });
    return () => window.removeEventListener('scroll', handleScroll);
  }, []);

  // Build breadcrumb from pathname
  const breadcrumbs = useMemo(() => {
    const segments = pathname.split('/').filter(Boolean);
    // Start with just "管理后台" home link, don't add /admin/dashboard yet
    const crumbs: Array<{ label: string; href: string }> = [{ label: '管理后台', href: '/admin/dashboard' }];
    
    const labelMap: Record<string, string> = {
      admin: '管理',
      dashboard: '仪表盘',
      articles: '文章管理',
      pages: '页面管理',
      categories: '分类管理',
      tags: '标签管理',
      moments: '瞬间',
      trash: '回收站',
      comments: '评论管理',
      media: '附件管理',
      gallery: '图库',
      themes: '主题管理',
      menus: '菜单管理',
      seo: 'SEO 工具',
      analytics: '访问统计',
      'friend-links': '友情链接',
      redirects: '重定向管理',
      'import-export': '导入导出',
      plugins: '插件管理',
      users: '用户管理',
      'api-keys': 'API 密钥',
      'ai-assistant': 'AI助手',
      settings: '站点设置',
      profile: '个人资料',
    };

    // Skip "admin" segment since we already have "管理后台" as home
    const pathSegments = segments.slice(1);
    let currentPath = '/admin';
    for (const segment of pathSegments) {
      currentPath += `/${segment}`;
      const label = labelMap[segment] || segment;
      // Skip duplicate if same href as the home crumb
      if (currentPath === '/admin/dashboard') continue;
      crumbs.push({ label, href: currentPath });
    }
    return crumbs;
  }, [pathname]);

  // Fetch permissions once when session is available
  const hasFetchedRef = useRef(false);
  const [permissionsLoaded, setPermissionsLoaded] = useState(false);

  useEffect(() => {
    if (!session || hasFetchedRef.current) return;
    hasFetchedRef.current = true;

    let cancelled = false;
    fetch('/api/permissions?me=true')
      .then((res) => res.ok ? res.json() : null)
      .then((data) => {
        if (!cancelled && data?.permissions) {
          setPermissions(data.permissions);
          setPermissionsLoaded(true);
        }
      })
      .catch(() => {
        // Ignore - will show all nav items
      });

    return () => { cancelled = true; };
  }, [session]);

  // Check if a nav item should be visible based on permissions
  const isNavItemVisible = useCallback((itemId: string): boolean => {
    if (!permissions) return true; // While loading, show everything
    const requiredPerms = NAV_PERMISSION_MAP[itemId];
    if (!requiredPerms || requiredPerms.length === 0) return true;
    return requiredPerms.some((req) => permissions[req.resource]?.[req.action] ?? false);
  }, [permissions]);

  // Filter nav sections based on permissions
  const filteredNavSections = useMemo(() => {
    return navSections.map(section => ({
      ...section,
      items: section.items.filter(item => isNavItemVisible(item.id)),
    })).filter(section => section.items.length > 0);
  }, [isNavItemVisible]);

  const toggleSection = (label: string) => {
    setCollapsedSections((prev) => ({
      ...prev,
      [label]: !prev[label],
    }));
  };

  const handleNav = (href: string, external?: boolean) => {
    setMobileMenuOpen(false);
    if (external) {
      window.open(href, '_blank');
    } else {
      router.push(href);
    }
  };

  const userRole = (session?.user as { role?: string })?.role || 'admin';
  const roleLabel = ROLE_LABELS[userRole] || '管理员';
  const isSuperAdmin = userRole === 'superadmin';

  const renderNavItems = (items: NavItem[]) => (
    <div className="space-y-0.5">
      {items.map((item) => {
        const isActive = item.id === activeItem;
        const Icon = item.icon;
        return (
          <button
            key={item.id}
            onClick={() => handleNav(item.href, item.external)}
            className={`w-full flex items-center gap-3 px-3 py-2 md:py-2.5 rounded-lg transition-colors text-sm ${
              isActive
                ? 'bg-emerald-500/10 text-emerald-400 font-medium'
                : 'text-zinc-400 hover:bg-zinc-800 hover:text-zinc-200'
            }`}
          >
            <Icon className="h-4 w-4 shrink-0" />
            <span className="truncate">{item.label}</span>
            {item.external && (
              <span className="ml-auto text-[10px] text-zinc-600 border border-zinc-700 rounded px-1 py-0.5 leading-none">外部</span>
            )}
          </button>
        );
      })}
    </div>
  );

  const renderSectionedNav = () => (
    <nav className="flex-1 px-3 md:px-4 py-3 md:py-4 space-y-1 overflow-y-auto max-h-[calc(100vh-8rem)]">
      {filteredNavSections.map((section, idx) => {
        // Sections without label render directly (like dashboard, website)
        if (!section.label) {
          return <div key={idx}>{renderNavItems(section.items)}</div>;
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
            {!isCollapsed && (
              <div className="mt-0.5">
                {renderNavItems(section.items)}
              </div>
            )}
          </div>
        );
      })}
    </nav>
  );

  const renderUserSection = () => (
    <div className="p-3 md:p-4 border-t border-zinc-800">
      <div className="w-full flex items-center gap-3 px-3 py-2.5 rounded-xl hover:bg-zinc-800 transition-colors">
        <button
          onClick={() => handleNav('/admin/profile')}
          className="flex items-center gap-3 flex-1 min-w-0 text-left"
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
        </button>
        <button
          onClick={() => {
            signOut({ callbackUrl: '/admin/login' });
          }}
          className="p-1.5 rounded-lg text-zinc-500 hover:text-red-400 hover:bg-zinc-800 transition-colors shrink-0"
          title="退出登录"
        >
          <LogOut className="h-4 w-4" />
        </button>
      </div>
    </div>
  );

  return (
    <div className="admin-shell min-h-screen bg-zinc-950 text-white">
      {/* Announcement Banner - visible at the very top */}
      <AnnouncementBanner />
      {/* Global keyboard shortcuts (listener + help dialog) */}
      <KeyboardShortcuts />
      
      {/* Desktop sidebar - hidden on mobile */}
      <div className="fixed left-0 top-0 bottom-0 w-56 lg:w-64 bg-zinc-900 border-r border-zinc-800 z-40 hidden md:flex flex-col">
        {/* Logo area */}
        <div className="p-5 md:p-6 border-b border-zinc-800">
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

        {/* Sectioned Navigation */}
        {renderSectionedNav()}

        {/* User section */}
        {renderUserSection()}
      </div>

      {/* Mobile top bar - visible only on mobile */}
      <div className="md:hidden sticky top-0 z-50 bg-zinc-900 border-b border-zinc-800">
        <div className="flex items-center justify-between h-14 px-3">
          {/* Mobile menu trigger */}
          <Sheet open={mobileMenuOpen} onOpenChange={setMobileMenuOpen}>
            <SheetTrigger asChild>
              <Button variant="ghost" size="icon" className="text-white hover:bg-zinc-800 -ml-1 h-10 w-10">
                <MenuIcon className="h-5 w-5" />
              </Button>
            </SheetTrigger>
            <SheetContent side="left" className="w-72 bg-zinc-900 border-zinc-800 p-0 text-white [&>button]:hidden">
              <SheetTitle className="sr-only">导航菜单</SheetTitle>
              {/* Close button inside sheet */}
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
                  onClick={() => setMobileMenuOpen(false)}
                  className="text-zinc-400 hover:text-white hover:bg-zinc-800 h-8 w-8"
                >
                  <X className="h-4 w-4" />
                </Button>
              </div>

              {/* Mobile Navigation */}
              {renderSectionedNav()}

              {/* Mobile User section */}
              {renderUserSection()}
            </SheetContent>
          </Sheet>

          {/* Mobile logo */}
          <div className="flex items-center gap-2">
            <div className="w-7 h-7 rounded-lg bg-gradient-to-br from-emerald-500 to-teal-600 flex items-center justify-center">
              <span className="text-white font-bold text-xs">Z</span>
            </div>
            <span className="font-bold text-sm">管理后台</span>
          </div>

          {/* Mobile notification + user avatar */}
          <div className="flex items-center gap-2">
            <NotificationBell />
            <button
              onClick={() => handleNav('/admin/profile')}
              className="w-9 h-9 rounded-full bg-emerald-500/20 text-emerald-400 flex items-center justify-center text-xs font-bold hover:bg-emerald-500/30 transition-colors"
            >
              {session?.user?.name?.[0] || 'A'}
            </button>
          </div>
        </div>
      </div>

      {/* Main content area */}
      <div className="md:ml-56 lg:ml-64">
        {/* Desktop top bar with notifications, theme toggle, breadcrumb */}
        <div className={`hidden md:flex items-center justify-between h-12 px-6 border-b border-zinc-800 bg-zinc-950/80 backdrop-blur-sm sticky top-0 z-30 transition-shadow ${scrolled ? 'shadow-lg shadow-black/20' : ''}`}>
          {/* Breadcrumb */}
          <nav className="flex items-center gap-1 text-sm">
            {breadcrumbs.map((crumb, idx) => (
              <div key={`bc-${idx}`} className="flex items-center gap-1">
                {idx > 0 && <ChevronRight className="h-3 w-3 text-zinc-600" />}
                {idx === breadcrumbs.length - 1 ? (
                  <span className="text-zinc-200 font-medium">{crumb.label}</span>
                ) : (
                  <button
                    onClick={() => router.push(crumb.href)}
                    className="text-zinc-500 hover:text-zinc-300 transition-colors"
                  >
                    {idx === 0 ? <Home className="h-3.5 w-3.5" /> : crumb.label}
                  </button>
                )}
              </div>
            ))}
          </nav>
          
          {/* Right actions */}
          <div className="flex items-center gap-2">
            <KeyboardShortcutsHint />
            <Button
              variant="ghost"
              size="icon"
              onClick={() => setTheme(theme === 'dark' ? 'light' : 'dark')}
              className="text-zinc-400 hover:text-white hover:bg-zinc-800 h-9 w-9"
              title={theme === 'dark' ? '切换亮色模式' : '切换暗色模式'}
            >
              {theme === 'dark' ? <Sun className="h-4 w-4" /> : <Moon className="h-4 w-4" />}
            </Button>
            <NotificationBell />
          </div>
        </div>
        
        {/* Mobile breadcrumb bar */}
        <div className="md:hidden flex items-center gap-2 px-4 py-2 border-b border-zinc-800 bg-zinc-950/80 backdrop-blur-sm sticky top-14 z-20">
          <button onClick={() => router.back()} className="text-zinc-500 hover:text-zinc-300">
            <ChevronLeft className="h-4 w-4" />
          </button>
          <nav className="flex items-center gap-1 text-xs overflow-x-auto">
            {breadcrumbs.map((crumb, idx) => (
              <div key={`bc-m-${idx}`} className="flex items-center gap-1 shrink-0">
                {idx > 0 && <ChevronRight className="h-2.5 w-2.5 text-zinc-600" />}
                <span className={idx === breadcrumbs.length - 1 ? 'text-zinc-200' : 'text-zinc-500'}>
                  {crumb.label}
                </span>
              </div>
            ))}
          </nav>
          <div className="ml-auto flex items-center gap-1 shrink-0">
            <KeyboardShortcutsHint className="hidden sm:inline-flex" />
            <Button
              variant="ghost"
              size="icon"
              onClick={() => setTheme(theme === 'dark' ? 'light' : 'dark')}
              className="text-zinc-400 hover:text-white hover:bg-zinc-800 h-8 w-8"
            >
              {theme === 'dark' ? <Sun className="h-3.5 w-3.5" /> : <Moon className="h-3.5 w-3.5" />}
            </Button>
          </div>
        </div>
        
        {children}
      </div>
    </div>
  );
}
