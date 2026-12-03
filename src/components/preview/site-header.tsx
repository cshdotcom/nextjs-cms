'use client';

import { motion, AnimatePresence } from 'framer-motion';
import { Menu, X, Sun, Moon, Monitor, ChevronRight, Search, LogIn, Check, User, FileText, Settings, LogOut, LayoutDashboard } from 'lucide-react';
import { useState, useEffect, useCallback } from 'react';
import { useTheme } from 'next-themes';
import { useRouter, usePathname } from 'next/navigation';
import { useSession, signOut } from 'next-auth/react';
import { Button } from '@/components/ui/button';
import { Sheet, SheetContent, SheetTitle, SheetTrigger } from '@/components/ui/sheet';
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog';
import { Input } from '@/components/ui/input';
import { Avatar, AvatarFallback, AvatarImage } from '@/components/ui/avatar';
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
  DropdownMenuLabel,
} from '@/components/ui/dropdown-menu';
import { Badge } from '@/components/ui/badge';
import { Separator } from '@/components/ui/separator';

interface NavLink {
  label: string;
  href: string;
  target?: string;
  children?: NavLink[];
}

interface SiteHeaderProps {
  onEditClick?: () => void;
}

export function SiteHeader({ onEditClick }: SiteHeaderProps) {
  const [mobileOpen, setMobileOpen] = useState(false);
  const [searchOpen, setSearchOpen] = useState(false);
  const [searchQuery, setSearchQuery] = useState('');
  const [scrolled, setScrolled] = useState(false);
  const { theme, setTheme, resolvedTheme } = useTheme();
  const router = useRouter();
  const pathname = usePathname();
  const { data: session } = useSession();
  const [siteName, setSiteName] = useState('智领科技');
  const [siteLogoUrl, setSiteLogoUrl] = useState('');
  const [navLinks, setNavLinks] = useState<NavLink[]>([
    { label: '首页', href: '/' },
    { label: '博客', href: '/blog' },
    { label: '瞬间', href: '/moments' },
  ]);
  const [openDropdown, setOpenDropdown] = useState<string | null>(null);

  // Track scroll for header effects
  useEffect(() => {
    const handleScroll = () => {
      setScrolled(window.scrollY > 10);
    };
    window.addEventListener('scroll', handleScroll, { passive: true });
    handleScroll();
    return () => window.removeEventListener('scroll', handleScroll);
  }, []);

  // Load site config for name and logo
  useEffect(() => {
    async function loadConfig() {
      try {
        const res = await fetch('/api/site-config');
        if (res.ok) {
          const data = await res.json();
          if (data.site_name) setSiteName(data.site_name);
          if (data.site_logo_url) setSiteLogoUrl(data.site_logo_url);
        }
      } catch {
        // Keep defaults
      }
    }
    loadConfig();
  }, []);

  // Load navigation from menu database (main-nav or primary), fallback to pages
  useEffect(() => {
    async function loadNav() {
      try {
        // First, try loading from the menus API
        const menusRes = await fetch('/api/menus');
        if (menusRes.ok) {
          const menus = await menusRes.json();
          // Find the primary menu (main-nav, primary, header, or first one)
          const primaryMenu = menus.find((m: { slug: string }) => 
            ['main-nav', 'primary', 'header', 'main', 'navigation', 'top-nav'].includes(m.slug)
          ) || menus[0];
          
          if (primaryMenu && primaryMenu.items && primaryMenu.items.length > 0) {
            const menuLinks: NavLink[] = primaryMenu.items.map((item: { label: string; url: string; target?: string; children?: { label: string; url: string; target?: string }[] }) => ({
              label: item.label,
              href: item.url,
              target: item.target,
              children: item.children?.map((child: { label: string; url: string; target?: string }) => ({
                label: child.label,
                href: child.url,
                target: child.target,
              })),
            }));
            setNavLinks(menuLinks);
            return;
          }
        }
        
        // Fallback: load from published pages
        const res = await fetch('/api/pages');
        if (!res.ok) return;
        const pages = await res.json();
        const publishedPages = pages
          .filter((p: { published: boolean; slug: string; parentId: string | null }) => p.published && p.slug !== 'home' && !p.parentId)
          .map((p: { title: string; slug: string }) => ({
            label: p.title.replace(/^智领科技\s*[-–—]\s*/, ''),
            href: `/${p.slug}`,
          }));
        if (publishedPages.length > 0) {
          setNavLinks([
            { label: '首页', href: '/' },
            { label: '博客', href: '/blog' },
            { label: '瞬间', href: '/moments' },
            ...publishedPages.slice(0, 4),
          ]);
        }
      } catch {
        // Keep default nav
      }
    }
    loadNav();
  }, []);

  // Command+K shortcut to open search
  useEffect(() => {
    function handleKeyDown(e: KeyboardEvent) {
      if ((e.metaKey || e.ctrlKey) && e.key === 'k') {
        e.preventDefault();
        setSearchOpen(true);
      }
    }
    document.addEventListener('keydown', handleKeyDown);
    return () => document.removeEventListener('keydown', handleKeyDown);
  }, []);

  const handleSearchSubmit = useCallback((e: React.FormEvent) => {
    e.preventDefault();
    if (searchQuery.trim()) {
      setSearchOpen(false);
      router.push(`/search?q=${encodeURIComponent(searchQuery.trim())}`);
    }
  }, [searchQuery, router]);

  const handleNavClick = useCallback((href: string) => {
    if (href.startsWith('#')) {
      const el = document.querySelector(href);
      if (el) {
        el.scrollIntoView({ behavior: 'smooth' });
        return;
      }
    }
    setMobileOpen(false);
  }, []);

  const isActive = useCallback((href: string) => {
    if (href === '/') return pathname === '/';
    return pathname.startsWith(href);
  }, [pathname]);

  const LogoElement = siteLogoUrl ? (
    <img src={siteLogoUrl} alt={siteName} className="w-8 h-8 rounded-lg object-contain transition-transform duration-300" />
  ) : (
    <div className="w-8 h-8 rounded-lg bg-gradient-to-br from-emerald-500 to-teal-600 flex items-center justify-center transition-transform duration-300">
      <span className="text-white font-bold text-sm">{siteName[0]}</span>
    </div>
  );

  const isLoggedIn = !!session?.user;
  const userName = (session?.user as { name?: string })?.name || '';
  const userImage = (session?.user as { image?: string })?.image || '';
  const userRole = (session?.user as { role?: string })?.role || '';
  const userEmail = (session?.user as { email?: string })?.email || '';

  const roleLabels: Record<string, string> = {
    superadmin: '超级管理员',
    admin: '管理员',
    editor: '编辑',
    author: '作者',
    reader: '读者',
    contributor: '贡献者',
  };

  const isAdminRole = ['superadmin', 'admin', 'editor'].includes(userRole);
  const canEdit = ['superadmin', 'admin', 'editor', 'author', 'contributor'].includes(userRole);

  return (
    <header
      className={`sticky top-0 z-50 w-full transition-all duration-500 ease-out ${
        scrolled
          ? 'bg-background/80 backdrop-blur-xl shadow-md border-b border-border/50'
          : 'bg-background/60 backdrop-blur-lg border-b border-border/30'
      }`}
    >
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className={`flex items-center justify-between transition-all duration-500 ease-out ${
          scrolled ? 'h-12 md:h-14' : 'h-14 md:h-16'
        }`}>
          {/* Logo - slight scale on scroll */}
          <a href="/" className="flex items-center gap-2.5 shrink-0 group">
            <div className={`transition-transform duration-500 ${scrolled ? 'scale-90' : 'scale-100'}`}>
              {LogoElement}
            </div>
            <span className={`font-bold tracking-tight transition-all duration-500 ${
              scrolled ? 'text-base md:text-lg' : 'text-lg md:text-xl'
            }`}>
              {siteName}
            </span>
          </a>

          {/* Desktop navigation */}
          <nav className="hidden md:flex items-center gap-1">
            {isLoggedIn && (
              <a
                href="/user"
                className="relative px-3 py-1.5 text-sm font-medium transition-colors rounded-md text-muted-foreground hover:text-foreground hover:bg-muted/50"
              >
                用户中心
              </a>
            )}
            {navLinks.map((link) => (
              link.children && link.children.length > 0 ? (
                <div
                  key={link.href}
                  className="relative"
                  onMouseEnter={() => setOpenDropdown(link.href)}
                  onMouseLeave={() => setOpenDropdown(null)}
                >
                  <a
                    href={link.href}
                    onClick={(e) => {
                      if (link.href.startsWith('#')) {
                        e.preventDefault();
                        handleNavClick(link.href);
                      }
                    }}
                    className={`relative px-3 py-1.5 text-sm font-medium transition-colors rounded-md flex items-center gap-1 ${
                      isActive(link.href)
                        ? 'text-foreground'
                        : 'text-muted-foreground hover:text-foreground hover:bg-muted/50'
                    }`}
                  >
                    {link.label}
                    <ChevronRight className={`h-3 w-3 transition-transform ${openDropdown === link.href ? 'rotate-90' : ''}`} />
                    {isActive(link.href) && (
                      <motion.div
                        layoutId="activeNav"
                        className="absolute bottom-0 left-1.5 right-1.5 h-[2px] bg-gradient-to-r from-emerald-500 to-teal-500 rounded-full"
                        transition={{ type: 'spring', stiffness: 380, damping: 30 }}
                      />
                    )}
                  </a>
                  {openDropdown === link.href && (
                    <div className="absolute top-full left-0 mt-1 w-48 bg-popover border border-border rounded-lg shadow-lg py-1 z-50">
                      {link.children.map((child) => (
                        <a
                          key={child.href}
                          href={child.href}
                          target={child.target === '_blank' ? '_blank' : undefined}
                          rel={child.target === '_blank' ? 'noopener noreferrer' : undefined}
                          className="block px-3 py-2 text-sm text-muted-foreground hover:text-foreground hover:bg-muted/50 transition-colors"
                        >
                          {child.label}
                        </a>
                      ))}
                    </div>
                  )}
                </div>
              ) : (
                <a
                  key={link.href}
                  href={link.href}
                  target={link.target === '_blank' ? '_blank' : undefined}
                  rel={link.target === '_blank' ? 'noopener noreferrer' : undefined}
                  onClick={(e) => {
                    if (link.href.startsWith('#')) {
                      e.preventDefault();
                      handleNavClick(link.href);
                    }
                  }}
                  className={`relative px-3 py-1.5 text-sm font-medium transition-colors rounded-md ${
                    isActive(link.href)
                      ? 'text-foreground'
                      : 'text-muted-foreground hover:text-foreground hover:bg-muted/50'
                  }`}
                >
                  {link.label}
                  {isActive(link.href) && (
                    <motion.div
                      layoutId="activeNav"
                      className="absolute bottom-0 left-1.5 right-1.5 h-[2px] bg-gradient-to-r from-emerald-500 to-teal-500 rounded-full"
                      transition={{ type: 'spring', stiffness: 380, damping: 30 }}
                    />
                  )}
                </a>
              )
            ))}
          </nav>

          {/* Right side controls */}
          <div className="flex items-center gap-1 sm:gap-1.5">
            {onEditClick && canEdit && (
              <Button
                variant="ghost"
                size="sm"
                onClick={onEditClick}
                className="hidden sm:flex gap-1.5 text-muted-foreground hover:text-foreground"
              >
                编辑
              </Button>
            )}
            {/* Search button */}
            <Button
              variant="ghost"
              size="icon"
              onClick={() => setSearchOpen(true)}
              className="h-8 w-8 md:h-9 md:w-9"
              aria-label="搜索"
            >
              <Search className="h-4 w-4" />
            </Button>
            {/* Shortcut hint on desktop */}
            <button
              onClick={() => setSearchOpen(true)}
              className="hidden lg:flex items-center gap-1.5 px-2.5 py-1.5 text-xs text-muted-foreground border border-border/60 rounded-md hover:bg-muted/50 transition-colors"
            >
              <Search className="h-3 w-3" />
              <span>搜索</span>
              <kbd className="ml-1 pointer-events-none inline-flex h-5 select-none items-center gap-0.5 rounded border border-border/60 bg-muted px-1.5 font-mono text-[10px] font-medium text-muted-foreground">
                ⌘K
              </kbd>
            </button>
            {/* Theme toggle - 3 mode: light/dark/system */}
            <DropdownMenu>
              <DropdownMenuTrigger asChild>
                <Button
                  variant="ghost"
                  size="icon"
                  className="h-8 w-8 md:h-9 md:w-9 relative"
                  aria-label="切换主题"
                >
                  {resolvedTheme ? (
                    <>
                      <Sun className="h-4 w-4 rotate-0 scale-100 transition-all dark:-rotate-90 dark:scale-0" />
                      <Moon className="absolute h-4 w-4 rotate-90 scale-0 transition-all dark:rotate-0 dark:scale-100" />
                    </>
                  ) : (
                    <Sun className="h-4 w-4" />
                  )}
                </Button>
              </DropdownMenuTrigger>
              <DropdownMenuContent align="end" className="w-36">
                <DropdownMenuItem
                  onClick={() => setTheme('light')}
                  className={resolvedTheme === 'light' && theme !== 'system' ? 'bg-muted' : ''}
                >
                  <Sun className="h-4 w-4 mr-2" />
                  浅色
                  {resolvedTheme === 'light' && theme !== 'system' && <Check className="h-3 w-3 ml-auto" />}
                </DropdownMenuItem>
                <DropdownMenuItem
                  onClick={() => setTheme('dark')}
                  className={resolvedTheme === 'dark' && theme !== 'system' ? 'bg-muted' : ''}
                >
                  <Moon className="h-4 w-4 mr-2" />
                  深色
                  {resolvedTheme === 'dark' && theme !== 'system' && <Check className="h-3 w-3 ml-auto" />}
                </DropdownMenuItem>
                <DropdownMenuItem
                  onClick={() => setTheme('system')}
                  className={theme === 'system' ? 'bg-muted' : ''}
                >
                  <Monitor className="h-4 w-4 mr-2" />
                  跟随系统
                  {theme === 'system' && <Check className="h-3 w-3 ml-auto" />}
                </DropdownMenuItem>
              </DropdownMenuContent>
            </DropdownMenu>

            {/* User avatar / login button - Enhanced dropdown */}
            {isLoggedIn ? (
              <DropdownMenu>
                <DropdownMenuTrigger asChild>
                  <Button variant="ghost" className="h-8 md:h-9 rounded-full px-1.5 gap-2 hover:bg-muted/50">
                    <Avatar className="h-6 w-6 md:h-7 md:w-7 ring-1 ring-border/50">
                      {userImage ? (
                        <AvatarImage src={userImage} alt={userName} />
                      ) : (
                        <AvatarFallback className="bg-emerald-500/10 text-emerald-600 dark:text-emerald-400 text-[10px] md:text-xs font-bold">
                          {userName?.[0]?.toUpperCase() || 'U'}
                        </AvatarFallback>
                      )}
                    </Avatar>
                    <span className="hidden md:inline text-sm font-medium max-w-[80px] truncate">{userName}</span>
                  </Button>
                </DropdownMenuTrigger>
                <DropdownMenuContent align="end" className="w-56 p-0 overflow-hidden">
                  {/* User profile header */}
                  <div className="bg-gradient-to-br from-emerald-500/10 via-teal-500/5 to-transparent p-4 border-b border-border/40">
                    <div className="flex items-center gap-3">
                      <Avatar className="h-10 w-10 ring-2 ring-emerald-500/20">
                        {userImage ? (
                          <AvatarImage src={userImage} alt={userName} />
                        ) : (
                          <AvatarFallback className="bg-emerald-500/10 text-emerald-600 dark:text-emerald-400 text-sm font-bold">
                            {userName?.[0]?.toUpperCase() || 'U'}
                          </AvatarFallback>
                        )}
                      </Avatar>
                      <div className="min-w-0">
                        <p className="text-sm font-semibold truncate">{userName}</p>
                        {userEmail && (
                          <p className="text-[11px] text-muted-foreground truncate">{userEmail}</p>
                        )}
                      </div>
                    </div>
                    {userRole && (
                      <Badge className="mt-2 text-[10px] bg-emerald-500/10 text-emerald-600 dark:text-emerald-400 border-emerald-500/20">
                        {roleLabels[userRole] || userRole}
                      </Badge>
                    )}
                  </div>

                  <div className="p-1.5">
                    <DropdownMenuItem onClick={() => router.push('/user')} className="gap-2.5 py-2 cursor-pointer">
                      <User className="h-4 w-4 text-muted-foreground" />
                      用户中心
                    </DropdownMenuItem>
                    {isAdminRole && (
                      <DropdownMenuItem onClick={() => router.push('/admin/dashboard')} className="gap-2.5 py-2 cursor-pointer">
                        <LayoutDashboard className="h-4 w-4 text-muted-foreground" />
                        管理后台
                      </DropdownMenuItem>
                    )}
                    <DropdownMenuItem onClick={() => router.push('/user?tab=articles')} className="gap-2.5 py-2 cursor-pointer">
                      <FileText className="h-4 w-4 text-muted-foreground" />
                      我的文章
                    </DropdownMenuItem>
                    <DropdownMenuItem onClick={() => router.push('/user?tab=profile')} className="gap-2.5 py-2 cursor-pointer">
                      <Settings className="h-4 w-4 text-muted-foreground" />
                      个人资料
                    </DropdownMenuItem>
                  </div>

                  <Separator className="!mt-0" />

                  <div className="p-1.5">
                    <DropdownMenuItem
                      onClick={async () => {
                        await signOut({ redirect: false });
                        router.push('/');
                      }}
                      className="gap-2.5 py-2 cursor-pointer text-red-600 dark:text-red-400 focus:text-red-600 dark:focus:text-red-400"
                    >
                      <LogOut className="h-4 w-4" />
                      退出登录
                    </DropdownMenuItem>
                  </div>
                </DropdownMenuContent>
              </DropdownMenu>
            ) : (
              <Button
                variant="ghost"
                size="sm"
                className="h-8 md:h-9 gap-1.5 text-muted-foreground hover:text-foreground"
                onClick={() => router.push('/login')}
                aria-label="登录"
              >
                <LogIn className="h-4 w-4" />
                <span className="hidden sm:inline text-sm">登录</span>
              </Button>
            )}

            {/* Mobile menu - Sheet drawer */}
            <div className="md:hidden">
              <Sheet open={mobileOpen} onOpenChange={setMobileOpen}>
                <SheetTrigger asChild>
                  <Button variant="ghost" size="icon" className="h-8 w-8">
                    <Menu className="h-5 w-5" />
                  </Button>
                </SheetTrigger>
                <SheetContent side="right" className="w-[300px] sm:w-[350px] p-0">
                  <SheetTitle className="sr-only">导航菜单</SheetTitle>
                  <div className="flex flex-col h-full">
                    {/* Header */}
                    <div className="flex items-center justify-between p-4 border-b">
                      <div className="flex items-center gap-2">
                        {LogoElement}
                        <span className="font-bold text-lg">{siteName}</span>
                      </div>
                    </div>

                    {/* User info in mobile menu */}
                    {isLoggedIn && (
                      <div className="p-4 border-b bg-gradient-to-br from-emerald-500/5 to-transparent">
                        <div className="flex items-center gap-3">
                          <Avatar className="h-11 w-11 ring-2 ring-emerald-500/20">
                            {userImage ? (
                              <AvatarImage src={userImage} alt={userName} />
                            ) : (
                              <AvatarFallback className="bg-emerald-500/10 text-emerald-600 dark:text-emerald-400 text-sm font-bold">
                                {userName?.[0]?.toUpperCase() || 'U'}
                              </AvatarFallback>
                            )}
                          </Avatar>
                          <div className="min-w-0 flex-1">
                            <p className="font-medium text-sm">{userName}</p>
                            <div className="flex items-center gap-2">
                              {userRole && (
                                <Badge className="text-[9px] h-4 bg-emerald-500/10 text-emerald-600 dark:text-emerald-400 border-emerald-500/20 px-1.5">
                                  {roleLabels[userRole] || userRole}
                                </Badge>
                              )}
                              <button
                                onClick={() => { router.push('/user'); setMobileOpen(false); }}
                                className="text-xs text-emerald-600 dark:text-emerald-400 hover:underline"
                              >
                                用户中心
                              </button>
                              {isAdminRole && (
                                <button
                                  onClick={() => { router.push('/admin/dashboard'); setMobileOpen(false); }}
                                  className="text-xs text-muted-foreground hover:underline"
                                >
                                  管理后台
                                </button>
                              )}
                            </div>
                          </div>
                        </div>
                      </div>
                    )}

                    {/* Navigation links */}
                    <nav className="flex-1 p-3">
                      <div className="space-y-0.5">
                        {navLinks.map((link) => (
                          <a
                            key={link.href}
                            href={link.href}
                            onClick={(e) => {
                              if (link.href.startsWith('#')) {
                                e.preventDefault();
                                handleNavClick(link.href);
                              } else {
                                setMobileOpen(false);
                              }
                            }}
                            className={`flex items-center justify-between px-3 py-2.5 rounded-lg text-sm font-medium transition-colors ${
                              isActive(link.href)
                                ? 'bg-emerald-500/10 text-emerald-600 dark:text-emerald-400'
                                : 'hover:bg-muted'
                            }`}
                          >
                            {link.label}
                            {isActive(link.href) && (
                              <div className="w-1.5 h-1.5 rounded-full bg-emerald-500" />
                            )}
                            <ChevronRight className={`h-4 w-4 text-muted-foreground ${isActive(link.href) ? 'hidden' : ''}`} />
                          </a>
                        ))}
                        {isLoggedIn && (
                          <a
                            href="/user"
                            onClick={() => setMobileOpen(false)}
                            className={`flex items-center justify-between px-3 py-2.5 rounded-lg text-sm font-medium transition-colors ${isActive('/user') ? 'bg-emerald-500/10 text-emerald-600 dark:text-emerald-400' : 'hover:bg-muted'}`}
                          >
                            用户中心
                            {isActive('/user') ? <div className="w-1.5 h-1.5 rounded-full bg-emerald-500" /> : <ChevronRight className="h-4 w-4 text-muted-foreground" />}
                          </a>
                        )}
                        {onEditClick && canEdit && (
                          <a
                            onClick={(e) => { e.preventDefault(); onEditClick(); setMobileOpen(false); }}
                            className="flex items-center justify-between px-3 py-2.5 rounded-lg text-sm font-medium hover:bg-muted transition-colors cursor-pointer"
                          >
                            编辑网站
                            <ChevronRight className="h-4 w-4 text-muted-foreground" />
                          </a>
                        )}
                      </div>
                    </nav>

                    {/* Footer */}
                    <div className="p-4 border-t space-y-2">
                      <div className="space-y-1">
                      <p className="text-xs text-muted-foreground px-3 mb-1.5">主题</p>
                      <button onClick={() => setTheme('light')} className={`w-full flex items-center gap-2.5 px-3 py-2 text-sm transition-colors rounded-lg ${resolvedTheme === 'light' && theme !== 'system' ? 'bg-emerald-500/10 text-emerald-600 dark:text-emerald-400' : 'hover:bg-muted'}`}>
                        <Sun className="h-4 w-4" />浅色{resolvedTheme === 'light' && theme !== 'system' && <Check className="h-3.5 w-3.5 ml-auto" />}
                      </button>
                      <button onClick={() => setTheme('dark')} className={`w-full flex items-center gap-2.5 px-3 py-2 text-sm transition-colors rounded-lg ${resolvedTheme === 'dark' && theme !== 'system' ? 'bg-emerald-500/10 text-emerald-600 dark:text-emerald-400' : 'hover:bg-muted'}`}>
                        <Moon className="h-4 w-4" />深色{resolvedTheme === 'dark' && theme !== 'system' && <Check className="h-3.5 w-3.5 ml-auto" />}
                      </button>
                      <button onClick={() => setTheme('system')} className={`w-full flex items-center gap-2.5 px-3 py-2 text-sm transition-colors rounded-lg ${theme === 'system' ? 'bg-emerald-500/10 text-emerald-600 dark:text-emerald-400' : 'hover:bg-muted'}`}>
                        <Monitor className="h-4 w-4" />跟随系统{theme === 'system' && <Check className="h-3.5 w-3.5 ml-auto" />}
                      </button>
                    </div>
                      {!isLoggedIn && (
                        <Button
                          variant="outline"
                          className="w-full gap-2"
                          onClick={() => { router.push('/login'); setMobileOpen(false); }}
                        >
                          <LogIn className="h-4 w-4" />
                          登录
                        </Button>
                      )}
                      {isLoggedIn && (
                        <Button
                          variant="outline"
                          className="w-full gap-2 text-red-600 dark:text-red-400 border-red-500/20 hover:bg-red-500/5"
                          onClick={async () => {
                            setMobileOpen(false);
                            await signOut({ redirect: false });
                            router.push('/');
                          }}
                        >
                          <LogOut className="h-4 w-4" />
                          退出登录
                        </Button>
                      )}
                    </div>
                  </div>
                </SheetContent>
              </Sheet>
            </div>
          </div>
        </div>
      </div>

      {/* Search Dialog */}
      <Dialog open={searchOpen} onOpenChange={setSearchOpen}>
        <DialogContent className="sm:max-w-lg p-0 gap-0 overflow-hidden" showCloseButton={false}>
          <DialogHeader className="sr-only">
            <DialogTitle>搜索文章</DialogTitle>
          </DialogHeader>
          <form onSubmit={handleSearchSubmit}>
            <div className="flex items-center border-b border-border/60 px-4">
              <Search className="h-5 w-5 text-muted-foreground shrink-0" />
              <Input
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="搜索文章..."
                className="border-0 shadow-none focus-visible:ring-0 h-12 text-base"
                autoFocus
              />
              {searchQuery && (
                <button
                  type="button"
                  onClick={() => setSearchQuery('')}
                  className="shrink-0 text-muted-foreground hover:text-foreground transition-colors"
                >
                  <X className="h-4 w-4" />
                </button>
              )}
            </div>
          </form>
          <div className="p-4">
            <div className="text-sm text-muted-foreground text-center py-6">
              <p>输入关键词后按 Enter 搜索</p>
              <p className="text-xs mt-1">支持搜索文章标题、内容和摘要</p>
            </div>
          </div>
        </DialogContent>
      </Dialog>
    </header>
  );
}
