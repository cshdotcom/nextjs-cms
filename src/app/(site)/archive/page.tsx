'use client';

import { useEffect, useState, useMemo } from 'react';
import { SiteHeader } from '@/components/preview/site-header';
import { SiteFooter } from '@/components/preview/site-footer';
import { SiteSidebar } from '@/components/preview/site-sidebar';
import { Card, CardContent } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import {
  Breadcrumb, BreadcrumbList, BreadcrumbItem, BreadcrumbLink,
  BreadcrumbSeparator, BreadcrumbPage,
} from '@/components/ui/breadcrumb';
import {
  Collapsible, CollapsibleTrigger, CollapsibleContent,
} from '@/components/ui/collapsible';
import { motion, AnimatePresence, type Variants } from 'framer-motion';
import {
  Calendar, BookOpen, Archive, ChevronRight, Home, Search,
  ChevronDown, ChevronUp, TrendingUp,
} from 'lucide-react';
import Link from 'next/link';
import { format } from 'date-fns';

interface ArticleItem {
  id: string;
  slug: string;
  title: string;
  excerpt?: string;
  publishedAt?: string;
  createdAt: string;
  category?: { id: string; name: string; slug: string } | null;
  tags?: { id: string; name: string; slug: string; color?: string }[];
}

interface YearGroup {
  year: string;
  months: { month: string; articles: ArticleItem[] }[];
}

const containerVariants: Variants = {
  hidden: { opacity: 0 },
  visible: { opacity: 1, transition: { staggerChildren: 0.08 } },
};

const itemVariants: Variants = {
  hidden: { opacity: 0, y: 15 },
  visible: { opacity: 1, y: 0, transition: { duration: 0.4, ease: 'easeOut' } },
};

// Alphabet letters for the A-Z filter
const ALPHABET = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ'.split('');

function titleLetter(title: string): string {
  const firstChar = title.trim().charAt(0).toUpperCase();
  return /[A-Z]/.test(firstChar) ? firstChar : '#';
}

export default function ArchivePage() {
  const [allGroups, setAllGroups] = useState<YearGroup[]>([]);
  const [loading, setLoading] = useState(true);
  const [total, setTotal] = useState(0);
  const [searchQuery, setSearchQuery] = useState('');
  const [alphaFilter, setAlphaFilter] = useState<string>('');
  const [openYears, setOpenYears] = useState<Record<string, boolean>>({});
  const [openMonths, setOpenMonths] = useState<Record<string, boolean>>({});

  useEffect(() => {
    fetchArchive();
  }, []);

  const fetchArchive = async () => {
    try {
      const res = await fetch('/api/articles?status=published&pageSize=200&sort=publishedAt&order=desc');
      if (res.ok) {
        const data = await res.json();
        const articles: ArticleItem[] = data.data || [];
        setTotal(data.pagination?.total || articles.length);
        // Group by year and month
        const yearMap = new Map<string, Map<string, ArticleItem[]>>();
        for (const article of articles) {
          const date = new Date(article.publishedAt || article.createdAt);
          const year = date.getFullYear().toString();
          const month = (date.getMonth() + 1).toString().padStart(2, '0');
          if (!yearMap.has(year)) yearMap.set(year, new Map());
          const monthMap = yearMap.get(year)!;
          if (!monthMap.has(month)) monthMap.set(month, []);
          monthMap.get(month)!.push(article);
        }
        // Convert to sorted array
        const result: YearGroup[] = [];
        for (const [year, monthMap] of [...yearMap.entries()].sort((a, b) => b[0].localeCompare(a[0]))) {
          const months: YearGroup['months'] = [];
          for (const [month, articles] of [...monthMap.entries()].sort((a, b) => b[0].localeCompare(a[0]))) {
            months.push({ month, articles });
          }
          result.push({ year, months });
        }
        setAllGroups(result);
        // Auto-open the most recent year
        if (result.length > 0) {
          setOpenYears({ [result[0].year]: true });
        }
      }
    } catch { /* keep empty */ } finally {
      setLoading(false);
    }
  };

  const monthNames: Record<string, string> = {
    '01': '一月', '02': '二月', '03': '三月', '04': '四月',
    '05': '五月', '06': '六月', '07': '七月', '08': '八月',
    '09': '九月', '10': '十月', '11': '十一月', '12': '十二月',
  };

  // Filter articles based on search and letter
  const groups = useMemo(() => {
    const query = searchQuery.toLowerCase();
    return allGroups.map(group => ({
      ...group,
      months: group.months.map(mg => ({
        ...mg,
        articles: mg.articles.filter(a => {
          if (alphaFilter && titleLetter(a.title) !== alphaFilter) return false;
          if (!query) return true;
          return (
            a.title.toLowerCase().includes(query) ||
            a.excerpt?.toLowerCase().includes(query) ||
            a.category?.name.toLowerCase().includes(query) ||
            a.tags?.some(t => t.name.toLowerCase().includes(query))
          );
        }),
      })).filter(mg => mg.articles.length > 0),
    })).filter(group => group.months.length > 0);
  }, [allGroups, searchQuery, alphaFilter]);

  // Letters that actually have articles (for the filter bar)
  const availableLetters = useMemo(() => {
    const set = new Set<string>();
    for (const g of allGroups) for (const m of g.months) for (const a of m.articles) set.add(titleLetter(a.title));
    return set;
  }, [allGroups]);

  // Heat map data: articles per month over last 12 months
  const heatMapData = useMemo(() => {
    const now = new Date();
    const data: { month: string; count: number; label: string }[] = [];
    for (let i = 11; i >= 0; i--) {
      const d = new Date(now.getFullYear(), now.getMonth() - i, 1);
      const yearKey = d.getFullYear().toString();
      const monthKey = (d.getMonth() + 1).toString().padStart(2, '0');
      const yearGroup = allGroups.find(g => g.year === yearKey);
      const monthGroup = yearGroup?.months.find(m => m.month === monthKey);
      data.push({
        month: monthKey,
        count: monthGroup?.articles.length || 0,
        label: `${d.getFullYear()}-${monthKey}`,
      });
    }
    return data;
  }, [allGroups]);

  const maxHeatCount = Math.max(...heatMapData.map(d => d.count), 1);

  const toggleYear = (year: string) => {
    setOpenMonths({}); // Close all months when toggling year
    setOpenYears(prev => ({ ...prev, [year]: !prev[year] }));
  };

  const toggleMonth = (key: string) => {
    setOpenMonths(prev => ({ ...prev, [key]: !prev[key] }));
  };

  const totalFiltered = groups.reduce((sum, g) => sum + g.months.reduce((ms, m) => ms + m.articles.length, 0), 0);

  return (
    <div className="min-h-screen flex flex-col bg-background">
      <SiteHeader />
      <main className="flex-1">
        {/* Hero Section */}
        <section className="relative overflow-hidden border-b border-border/40">
          <div className="absolute inset-0 bg-gradient-to-br from-emerald-600 via-teal-600 to-emerald-700" />
          <div className="absolute inset-0 opacity-10">
            <div className="absolute inset-0" style={{
              backgroundImage: `radial-gradient(circle at 25% 25%, white 1px, transparent 1px),
                               radial-gradient(circle at 75% 75%, white 1px, transparent 1px)`,
              backgroundSize: '50px 50px',
            }} />
          </div>
          <div className="absolute inset-0 grid-pattern opacity-60" />
          <div className="absolute top-10 left-20 w-48 h-48 bg-white/5 rounded-full blur-3xl animate-float-slow" />
          <div className="absolute bottom-5 right-10 w-64 h-64 bg-teal-300/10 rounded-full blur-3xl animate-float" />

          <div className="relative max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-16 md:py-24">
            <motion.div initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.5 }}>
              {/* Breadcrumb */}
              <Breadcrumb className="mb-6">
                <BreadcrumbList className="text-white/70">
                  <BreadcrumbItem>
                    <BreadcrumbLink asChild className="text-white/70 hover:text-white transition-colors">
                      <Link href="/"><Home className="h-3.5 w-3.5" /></Link>
                    </BreadcrumbLink>
                  </BreadcrumbItem>
                  <BreadcrumbSeparator className="text-white/50" />
                  <BreadcrumbItem>
                    <BreadcrumbPage className="text-white font-medium">文章归档</BreadcrumbPage>
                  </BreadcrumbItem>
                </BreadcrumbList>
              </Breadcrumb>

              <div className="text-center">
                <div className="inline-flex items-center gap-2 px-4 py-1.5 rounded-full bg-white/10 backdrop-blur-sm border border-white/20 text-white/90 text-sm mb-6">
                  <Archive className="h-4 w-4" />
                  <span>文章归档</span>
                </div>
                <h1 className="text-3xl md:text-5xl font-bold text-white mb-4">文章归档</h1>
                <p className="text-white/80 text-lg max-w-2xl mx-auto">
                  共 {total} 篇文章，按时间线回顾所有内容
                </p>
              </div>
            </motion.div>
          </div>

          {/* Bottom Wave */}
          <div className="absolute bottom-0 left-0 right-0">
            <svg viewBox="0 0 1440 60" fill="none" xmlns="http://www.w3.org/2000/svg" className="w-full">
              <path d="M0 60V20C240 50 480 0 720 20C960 40 1200 10 1440 30V60H0Z" className="fill-background" />
            </svg>
          </div>
        </section>

        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8 md:py-12">
          <div className="grid grid-cols-1 lg:grid-cols-[1fr_300px] gap-8">
          <div>
          {/* Heat Map */}
          {!loading && heatMapData.length > 0 && (
            <motion.div
              initial={{ opacity: 0, y: 15 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: 0.1 }}
              className="mb-8"
            >
              <Card className="border-border/60">
                <CardContent className="p-4 md:p-5">
                  <div className="flex items-center gap-2 mb-3">
                    <TrendingUp className="h-4 w-4 text-emerald-500" />
                    <h3 className="text-sm font-semibold">近12个月发布热度</h3>
                  </div>
                  <div className="grid grid-cols-12 gap-1.5">
                    {heatMapData.map(d => {
                      const intensity = d.count === 0 ? 0 : Math.min(1, d.count / maxHeatCount);
                      return (
                        <div key={d.label} className="flex flex-col items-center gap-1">
                          <div
                            className="w-full aspect-square rounded-md transition-colors"
                            style={{
                              backgroundColor: intensity === 0
                                ? 'var(--muted)'
                                : `oklch(${0.4 + intensity * 0.4} 0.15 ${150 + intensity * 10})`,
                            }}
                            title={`${d.label}: ${d.count} 篇`}
                          />
                          <span className="text-[9px] text-muted-foreground">{parseInt(d.month)}月</span>
                        </div>
                      );
                    })}
                  </div>
                  <div className="flex items-center justify-end gap-1.5 mt-2">
                    <span className="text-[10px] text-muted-foreground">少</span>
                    {[0, 0.25, 0.5, 0.75, 1].map(i => (
                      <div
                        key={i}
                        className="w-3 h-3 rounded-sm"
                        style={{
                          backgroundColor: i === 0
                            ? 'var(--muted)'
                            : `oklch(${0.4 + i * 0.4} 0.15 ${150 + i * 10})`,
                        }}
                      />
                    ))}
                    <span className="text-[10px] text-muted-foreground">多</span>
                  </div>
                </CardContent>
              </Card>
            </motion.div>
          )}

          {/* Search / Filter */}
          <motion.div
            initial={{ opacity: 0, y: 15 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 0.2 }}
            className="mb-6"
          >
            <div className="relative">
              <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
              <Input
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="搜索归档文章..."
                className="pl-10 bg-background/80 border-border/60"
              />
            </div>
            {searchQuery && (
              <p className="text-sm text-muted-foreground mt-2">
                找到 <span className="font-medium text-foreground">{totalFiltered}</span> 篇相关文章
              </p>
            )}
          </motion.div>

          {/* A-Z + # letter filter */}
          <motion.div
            initial={{ opacity: 0, y: 15 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 0.25 }}
            className="mb-6 flex flex-wrap items-center gap-1"
          >
            <Button
              variant={alphaFilter === '' ? 'default' : 'ghost'}
              size="sm"
              onClick={() => setAlphaFilter('')}
              className={`h-7 px-2.5 text-xs ${alphaFilter === '' ? 'bg-emerald-600 hover:bg-emerald-700 text-white' : 'text-muted-foreground hover:text-foreground'}`}
            >
              全部
            </Button>
            {ALPHABET.map(letter => (
              <Button
                key={letter}
                variant={alphaFilter === letter ? 'default' : 'ghost'}
                size="sm"
                disabled={!availableLetters.has(letter)}
                onClick={() => setAlphaFilter(alphaFilter === letter ? '' : letter)}
                className={`h-7 w-7 p-0 text-xs ${alphaFilter === letter ? 'bg-emerald-600 hover:bg-emerald-700 text-white' : 'text-muted-foreground/60 hover:text-foreground'}`}
              >
                {letter}
              </Button>
            ))}
            <Button
              variant={alphaFilter === '#' ? 'default' : 'ghost'}
              size="sm"
              disabled={!availableLetters.has('#')}
              onClick={() => setAlphaFilter(alphaFilter === '#' ? '' : '#')}
              className={`h-7 w-7 p-0 text-xs ${alphaFilter === '#' ? 'bg-emerald-600 hover:bg-emerald-700 text-white' : 'text-muted-foreground/60 hover:text-foreground'}`}
            >
              #
            </Button>
          </motion.div>

          {loading ? (
            <div className="space-y-8">
              {[1, 2, 3].map(i => (
                <div key={i} className="space-y-3">
                  <div className="shimmer h-8 w-32 rounded-lg" />
                  <div className="space-y-2 ml-5">
                    {[1, 2, 3].map(j => (
                      <div key={j} className="shimmer h-12 rounded-lg" />
                    ))}
                  </div>
                </div>
              ))}
            </div>
          ) : groups.length === 0 ? (
            <motion.div
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              className="text-center py-20"
            >
              <div className="w-20 h-20 mx-auto mb-6 rounded-2xl bg-emerald-500/10 flex items-center justify-center">
                <BookOpen className="h-10 w-10 text-emerald-500/40" />
              </div>
              <h3 className="text-lg font-semibold mb-2">
                {searchQuery || alphaFilter ? '未找到匹配的文章' : '暂无文章'}
              </h3>
              <p className="text-muted-foreground mb-6">
                {searchQuery || alphaFilter ? '尝试不同的搜索关键词或字母筛选' : '还没有发布任何文章'}
              </p>
              {(searchQuery || alphaFilter) && (
                <Button variant="outline" size="sm" onClick={() => { setSearchQuery(''); setAlphaFilter(''); }} className="gap-1.5">
                  清除筛选
                </Button>
              )}
            </motion.div>
          ) : (
            <motion.div
              variants={containerVariants}
              initial="hidden"
              animate="visible"
              className="space-y-4"
            >
              {groups.map((group, gi) => {
                const yearArticleCount = group.months.reduce((sum, m) => sum + m.articles.length, 0);
                const isYearOpen = openYears[group.year] ?? false;

                return (
                  <motion.div key={group.year} variants={itemVariants}>
                    <Collapsible
                      open={isYearOpen}
                      onOpenChange={() => toggleYear(group.year)}
                    >
                      <CollapsibleTrigger asChild>
                        <Button
                          variant="ghost"
                          className="w-full justify-between p-3 md:p-4 h-auto hover:bg-muted/50 rounded-xl group"
                        >
                          <div className="flex items-center gap-3">
                            <div className="w-10 h-10 rounded-lg bg-emerald-500/10 text-emerald-600 dark:text-emerald-400 flex items-center justify-center font-bold text-sm shrink-0">
                              {group.year.slice(2)}
                            </div>
                            <div className="text-left">
                              <h2 className="text-xl md:text-2xl font-bold group-hover:text-emerald-600 dark:group-hover:text-emerald-400 transition-colors">
                                {group.year}
                              </h2>
                            </div>
                            <Badge variant="outline" className="text-xs">
                              {yearArticleCount} 篇
                            </Badge>
                          </div>
                          {isYearOpen ? (
                            <ChevronUp className="h-5 w-5 text-muted-foreground" />
                          ) : (
                            <ChevronDown className="h-5 w-5 text-muted-foreground" />
                          )}
                        </Button>
                      </CollapsibleTrigger>
                      <CollapsibleContent>
                        <AnimatePresence>
                          {isYearOpen && (
                            <motion.div
                              initial={{ opacity: 0, height: 0 }}
                              animate={{ opacity: 1, height: 'auto' }}
                              exit={{ opacity: 0, height: 0 }}
                              transition={{ duration: 0.3 }}
                              className="ml-5 border-l-2 border-emerald-500/20 pl-6 mt-2 space-y-4"
                            >
                              {group.months.map(monthGroup => {
                                const monthKey = `${group.year}-${monthGroup.month}`;
                                const isMonthOpen = openMonths[monthKey] ?? true;
                                return (
                                  <Collapsible
                                    key={monthGroup.month}
                                    open={isMonthOpen}
                                    onOpenChange={() => toggleMonth(monthKey)}
                                  >
                                    <CollapsibleTrigger asChild>
                                      <button className="flex items-center gap-2 w-full text-left mb-2 group/month">
                                        <div className="w-2 h-2 rounded-full bg-emerald-500 pulse-glow shrink-0" />
                                        <h3 className="font-semibold text-sm text-muted-foreground group-hover/month:text-foreground transition-colors flex items-center gap-2">
                                          <Calendar className="h-3.5 w-3.5" />
                                          {monthNames[monthGroup.month] || monthGroup.month}月
                                          <Badge variant="secondary" className="text-[10px] h-4 px-1.5">
                                            {monthGroup.articles.length}
                                          </Badge>
                                        </h3>
                                        {isMonthOpen ? (
                                          <ChevronUp className="h-3.5 w-3.5 text-muted-foreground ml-auto" />
                                        ) : (
                                          <ChevronDown className="h-3.5 w-3.5 text-muted-foreground ml-auto" />
                                        )}
                                      </button>
                                    </CollapsibleTrigger>
                                    <CollapsibleContent>
                                      <div className="space-y-2 mb-2">
                                        {monthGroup.articles.map(article => (
                                          <Link key={article.id} href={`/blog/${article.slug}`} className="group">
                                            <Card className="hover:shadow-sm hover:border-emerald-500/30 transition-all border-border/40 py-0">
                                              <CardContent className="p-3 flex items-center gap-3">
                                                <span className="text-xs text-muted-foreground shrink-0 w-16">
                                                  {format(new Date(article.publishedAt || article.createdAt), 'MM-dd')}
                                                </span>
                                                <ChevronRight className="h-3.5 w-3.5 text-muted-foreground/50 shrink-0" />
                                                <span className="text-sm font-medium group-hover:text-emerald-600 dark:group-hover:text-emerald-400 transition-colors truncate">
                                                  {article.title}
                                                </span>
                                                {article.category && (
                                                  <Badge variant="outline" className="text-[10px] shrink-0 text-emerald-600 dark:text-emerald-400 border-emerald-500/30">
                                                    {article.category.name}
                                                  </Badge>
                                                )}
                                              </CardContent>
                                            </Card>
                                          </Link>
                                        ))}
                                      </div>
                                    </CollapsibleContent>
                                  </Collapsible>
                                );
                              })}
                            </motion.div>
                          )}
                        </AnimatePresence>
                      </CollapsibleContent>
                    </Collapsible>
                  </motion.div>
                );
              })}
            </motion.div>
          )}
          </div>
          <SiteSidebar />
          </div>
        </div>
      </main>
      <SiteFooter />
    </div>
  );
}
