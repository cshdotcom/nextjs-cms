'use client';

import { useEffect, useState, useCallback, Suspense, useRef, useMemo } from 'react';
import { useSearchParams, useRouter } from 'next/navigation';
import { SiteHeader } from '@/components/preview/site-header';
import { SiteFooter } from '@/components/preview/site-footer';
import { SiteSidebar } from '@/components/preview/site-sidebar';
import { Card, CardContent } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { motion, AnimatePresence } from 'framer-motion';
import {
  Search,
  Calendar,
  Eye,
  Heart,
  User,
  BookOpen,
  Filter,
  X,
  Loader2,
  ChevronLeft,
  ChevronRight,
  Clock,
  SearchX,
  FileQuestion,
} from 'lucide-react';
import Link from 'next/link';
import { format } from 'date-fns';

interface SearchResult {
  id: string;
  slug: string;
  title: string;
  titleHighlighted: string;
  subtitle?: string;
  excerptHighlighted: string;
  coverImage?: string;
  publishedAt?: string;
  createdAt: string;
  views: number;
  likes: number;
  author?: { id: string; name?: string; username: string; avatar?: string };
  category?: { id: string; name: string; slug: string } | null;
  tags?: { id: string; name: string; slug: string; color?: string }[];
}

interface SearchResponse {
  results: SearchResult[];
  pagination: { page: number; pageSize: number; total: number; totalPages: number };
  searchTime: number;
  query: string;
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

export default function SearchPage() {
  return (
    <Suspense
      fallback={
        <div className="min-h-screen flex flex-col bg-background">
          <SiteHeader />
          <main className="flex-1 flex items-center justify-center">
            <Loader2 className="h-8 w-8 animate-spin text-emerald-500" />
          </main>
          <SiteFooter />
        </div>
      }
    >
      <SearchContent />
    </Suspense>
  );
}

function SearchContent() {
  const searchInputRef = useRef<HTMLInputElement>(null);

  // Typewriter placeholder text
  const placeholders = useMemo(() => ['搜索文章...', '输入关键词...', '查找技术文章...', '探索新内容...'], []);
  const [placeholderIdx, setPlaceholderIdx] = useState(0);
  const [placeholderText, setPlaceholderText] = useState('');
  const [isTyping, setIsTyping] = useState(true);

  useEffect(() => {
    const currentFull = placeholders[placeholderIdx];
    let charIdx = placeholderText.length;
    const speed = isTyping ? 80 : 40;

    const timer = setTimeout(() => {
      if (isTyping) {
        if (charIdx < currentFull.length) {
          setPlaceholderText(currentFull.slice(0, charIdx + 1));
        } else {
          setTimeout(() => setIsTyping(false), 1500);
        }
      } else {
        if (charIdx > 0) {
          setPlaceholderText(currentFull.slice(0, charIdx - 1));
        } else {
          setIsTyping(true);
          setPlaceholderIdx((prev) => (prev + 1) % placeholders.length);
        }
      }
    }, speed);

    return () => clearTimeout(timer);
  }, [placeholderText, isTyping, placeholderIdx, placeholders]);

  const searchParams = useSearchParams();
  const router = useRouter();
  const initialQuery = searchParams.get('q') || '';

  const [query, setQuery] = useState(initialQuery);
  const [debouncedQuery, setDebouncedQuery] = useState(initialQuery);
  const [results, setResults] = useState<SearchResult[]>([]);
  const [loading, setLoading] = useState(false);
  const [searchTime, setSearchTime] = useState(0);
  const [total, setTotal] = useState(0);

  // Animated number counter for result count
  const [displayedTotal, setDisplayedTotal] = useState(0);
  useEffect(() => {
    if (total === displayedTotal) return;
    const step = total > displayedTotal ? 1 : -1;
    const diff = Math.abs(total - displayedTotal);
    const increment = Math.max(1, Math.floor(diff / 10));
    const timer = setInterval(() => {
      setDisplayedTotal(prev => {
        const next = prev + step * increment;
        if ((step > 0 && next >= total) || (step < 0 && next <= total)) {
          clearInterval(timer);
          return total;
        }
        return next;
      });
    }, 30);
    return () => clearInterval(timer);
  }, [total]);
  const [page, setPage] = useState(1);
  const [totalPages, setTotalPages] = useState(0);
  const [searchFocused, setSearchFocused] = useState(false);
  const pageSize = 10;

  // Filters
  const [categories, setCategories] = useState<CategoryItem[]>([]);
  const [tags, setTags] = useState<TagItem[]>([]);
  const [selectedCategory, setSelectedCategory] = useState<string>('');
  const [selectedTag, setSelectedTag] = useState<string>('');
  const [showFilters, setShowFilters] = useState(false);
  // Time (date range) + letter filters, applied client-side on the result page
  const [dateFrom, setDateFrom] = useState<string>('');
  const [dateTo, setDateTo] = useState<string>('');
  const [alphaFilter, setAlphaFilter] = useState<string>('');

  const ALPHABET = useMemo(() => 'ABCDEFGHIJKLMNOPQRSTUVWXYZ'.split(''), []);

  // Debounce search query
  useEffect(() => {
    const timer = setTimeout(() => {
      setDebouncedQuery(query);
      setPage(1);
    }, 400);
    return () => clearTimeout(timer);
  }, [query]);

  // Load categories and tags
  useEffect(() => {
    async function loadFilters() {
      try {
        const [catRes, tagRes] = await Promise.all([
          fetch('/api/categories'),
          fetch('/api/tags'),
        ]);
        if (catRes.ok) {
          const data = await catRes.json();
          setCategories(Array.isArray(data) ? data : data.data || []);
        }
        if (tagRes.ok) {
          const data = await tagRes.json();
          setTags(Array.isArray(data) ? data : data.data || []);
        }
      } catch {
        // Keep defaults
      }
    }
    loadFilters();
  }, []);

  // Fetch search results
  const fetchResults = useCallback(async () => {
    if (!debouncedQuery.trim()) {
      setResults([]);
      setTotal(0);
      setTotalPages(0);
      setSearchTime(0);
      return;
    }

    setLoading(true);
    try {
      const params = new URLSearchParams();
      params.set('q', debouncedQuery);
      params.set('page', page.toString());
      params.set('pageSize', pageSize.toString());
      if (selectedCategory) params.set('categoryId', selectedCategory);
      if (selectedTag) params.set('tagId', selectedTag);

      const res = await fetch(`/api/search?${params}`);
      if (res.ok) {
        const data: SearchResponse = await res.json();
        setResults(data.results);
        setTotal(data.pagination.total);
        setTotalPages(data.pagination.totalPages);
        setSearchTime(data.searchTime);
      }
    } catch {
      // Silently fail
    } finally {
      setLoading(false);
    }
  }, [debouncedQuery, page, selectedCategory, selectedTag]);

  useEffect(() => {
    fetchResults();
  }, [fetchResults]);

  // Update URL when query changes
  useEffect(() => {
    if (debouncedQuery) {
      router.replace(`/search?q=${encodeURIComponent(debouncedQuery)}`, { scroll: false });
    }
  }, [debouncedQuery, router]);

  const clearFilters = () => {
    setSelectedCategory('');
    setSelectedTag('');
    setDateFrom('');
    setDateTo('');
    setAlphaFilter('');
  };

  const hasActiveFilters = selectedCategory || selectedTag || dateFrom || dateTo || alphaFilter;

  // Results after client-side time/letter filtering
  const visibleResults = useMemo(() => {
    return results.filter((article) => {
      if (alphaFilter) {
        const firstChar = (article.title || '').trim().charAt(0).toUpperCase();
        const letter = /[A-Z]/.test(firstChar) ? firstChar : '#';
        if (letter !== alphaFilter) return false;
      }
      if (dateFrom || dateTo) {
        const ts = new Date(article.publishedAt || article.createdAt).getTime();
        if (dateFrom) {
          const from = new Date(dateFrom);
          from.setHours(0, 0, 0, 0);
          if (ts < from.getTime()) return false;
        }
        if (dateTo) {
          const to = new Date(dateTo);
          to.setHours(23, 59, 59, 999);
          if (ts > to.getTime()) return false;
        }
      }
      return true;
    });
  }, [results, alphaFilter, dateFrom, dateTo]);

  return (
    <div className="min-h-screen flex flex-col bg-background">
      <SiteHeader />
      <main className="flex-1">
        {/* Search Hero */}
        <section className="relative overflow-hidden border-b border-border/40">
          <div className="absolute inset-0 bg-gradient-to-br from-emerald-50 to-teal-50 dark:from-emerald-950/30 dark:to-teal-950/20" />
          <div className="relative max-w-4xl mx-auto px-4 sm:px-6 lg:px-8 py-10 md:py-16">
            <motion.div
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              className="text-center"
            >
              <div className="inline-flex items-center justify-center w-14 h-14 md:w-16 md:h-16 rounded-2xl bg-gradient-to-br from-emerald-500 to-teal-600 mb-5 shadow-lg shadow-emerald-500/20">
                <Search className="h-7 w-7 md:h-8 md:w-8 text-white" />
              </div>
              <h1 className="text-2xl md:text-4xl font-bold mb-3">搜索文章</h1>
              <p className="text-muted-foreground text-sm md:text-base max-w-lg mx-auto mb-6">
                在文章标题、内容和摘要中查找您感兴趣的内容
              </p>

              {/* Search Input with glow effect */}
              <div className={`relative max-w-2xl mx-auto transition-all duration-300 ${searchFocused ? 'scale-[1.02]' : ''}`}>
                <Search className="absolute left-4 top-1/2 -translate-y-1/2 h-5 w-5 text-muted-foreground" />
                <Input
                  ref={searchInputRef}
                  value={query}
                  onChange={(e) => setQuery(e.target.value)}
                  onFocus={() => setSearchFocused(true)}
                  onBlur={() => setSearchFocused(false)}
                  placeholder={placeholderText}
                  className={`pl-12 pr-12 h-12 md:h-14 text-base md:text-lg bg-background/80 backdrop-blur border-border/60 rounded-xl shadow-sm transition-all duration-300 ${searchFocused ? 'ring-2 ring-emerald-500/30 border-emerald-500/40 shadow-lg shadow-emerald-500/10' : 'focus-visible:ring-emerald-500/30'}`}
                  autoFocus
                />
                {query && (
                  <button
                    onClick={() => setQuery('')}
                    className="absolute right-4 top-1/2 -translate-y-1/2 text-muted-foreground hover:text-foreground transition-colors"
                  >
                    <X className="h-5 w-5" />
                  </button>
                )}
                {/* Typewriter cursor */}
                {!query && searchFocused && (
                  <span className="absolute right-4 top-1/2 -translate-y-1/2 w-0.5 h-6 bg-emerald-500" style={{ animation: 'blink-cursor 1s step-end infinite' }} />
                )}
              </div>

              {/* Filter toggle */}
              <div className="mt-4 flex items-center justify-center gap-2">
                <Button
                  variant="outline"
                  size="sm"
                  onClick={() => setShowFilters(!showFilters)}
                  className="gap-1.5 text-sm"
                >
                  <Filter className="h-3.5 w-3.5" />
                  {showFilters ? '收起筛选' : '展开筛选'}
                  {hasActiveFilters && (
                    <Badge className="ml-1 bg-emerald-500 text-white text-[10px] px-1.5 py-0">
                      {(selectedCategory ? 1 : 0) + (selectedTag ? 1 : 0) + (dateFrom || dateTo ? 1 : 0) + (alphaFilter ? 1 : 0)}
                    </Badge>
                  )}
                </Button>
                {hasActiveFilters && (
                  <Button variant="ghost" size="sm" onClick={clearFilters} className="text-sm text-muted-foreground">
                    清除筛选
                  </Button>
                )}
              </div>

              {/* Filter panel */}
              <AnimatePresence>
                {showFilters && (
                  <motion.div
                    initial={{ opacity: 0, height: 0 }}
                    animate={{ opacity: 1, height: 'auto' }}
                    exit={{ opacity: 0, height: 0 }}
                    className="overflow-hidden"
                  >
                    <div className="mt-4 max-w-2xl mx-auto space-y-3 text-left">
                      {/* Categories */}
                      {categories.length > 0 && (
                        <div>
                          <p className="text-xs font-medium text-muted-foreground mb-2">分类</p>
                          <div className="flex flex-wrap gap-1.5">
                            <Button
                              variant={!selectedCategory ? 'default' : 'outline'}
                              size="sm"
                              onClick={() => setSelectedCategory('')}
                              className={`text-xs h-7 ${!selectedCategory ? 'bg-emerald-600 hover:bg-emerald-700 text-white' : ''}`}
                            >
                              全部
                            </Button>
                            {categories.map((cat) => (
                              <Button
                                key={cat.id}
                                variant={selectedCategory === cat.id ? 'default' : 'outline'}
                                size="sm"
                                onClick={() => setSelectedCategory(selectedCategory === cat.id ? '' : cat.id)}
                                className={`text-xs h-7 ${selectedCategory === cat.id ? 'bg-emerald-600 hover:bg-emerald-700 text-white' : ''}`}
                              >
                                {cat.name}
                                {cat._count?.articles !== undefined && (
                                  <span className={`ml-1 text-[10px] ${selectedCategory === cat.id ? 'text-white/80' : 'text-muted-foreground'}`}>
                                    {cat._count.articles}
                                  </span>
                                )}
                              </Button>
                            ))}
                          </div>
                        </div>
                      )}

                      {/* Tags */}
                      {tags.length > 0 && (
                        <div>
                          <p className="text-xs font-medium text-muted-foreground mb-2">标签</p>
                          <div className="flex flex-wrap gap-1.5 max-h-24 overflow-y-auto">
                            <Button
                              variant={!selectedTag ? 'default' : 'outline'}
                              size="sm"
                              onClick={() => setSelectedTag('')}
                              className={`text-xs h-7 ${!selectedTag ? 'bg-emerald-600 hover:bg-emerald-700 text-white' : ''}`}
                            >
                              全部
                            </Button>
                            {tags.map((tag) => (
                              <Button
                                key={tag.id}
                                variant={selectedTag === tag.id ? 'default' : 'outline'}
                                size="sm"
                                onClick={() => setSelectedTag(selectedTag === tag.id ? '' : tag.id)}
                                className={`text-xs h-7 ${selectedTag === tag.id ? 'bg-emerald-600 hover:bg-emerald-700 text-white' : ''}`}
                                style={
                                  selectedTag !== tag.id && tag.color
                                    ? { borderColor: tag.color + '40', color: tag.color }
                                    : undefined
                                }
                              >
                                {tag.name}
                              </Button>
                            ))}
                          </div>
                        </div>
                      )}
                      {/* Time range (date) filter */}
                      <div>
                        <p className="text-xs font-medium text-muted-foreground mb-2">时间范围</p>
                        <div className="flex items-center gap-2">
                          <Input
                            type="date"
                            value={dateFrom}
                            onChange={(e) => { setDateFrom(e.target.value); setPage(1); }}
                            className="h-7 text-xs w-[150px]"
                            aria-label="开始日期"
                          />
                          <span className="text-xs text-muted-foreground">至</span>
                          <Input
                            type="date"
                            value={dateTo}
                            onChange={(e) => { setDateTo(e.target.value); setPage(1); }}
                            className="h-7 text-xs w-[150px]"
                            aria-label="结束日期"
                          />
                        </div>
                      </div>

                      {/* Letter (A-Z + #) filter */}
                      <div>
                        <p className="text-xs font-medium text-muted-foreground mb-2">标题首字母</p>
                        <div className="flex flex-wrap gap-1">
                          <Button
                            variant={!alphaFilter ? 'default' : 'outline'}
                            size="sm"
                            onClick={() => setAlphaFilter('')}
                            className={`text-xs h-7 px-2 ${!alphaFilter ? 'bg-emerald-600 hover:bg-emerald-700 text-white' : ''}`}
                          >
                            全部
                          </Button>
                          {ALPHABET.map((letter) => (
                            <Button
                              key={letter}
                              variant={alphaFilter === letter ? 'default' : 'outline'}
                              size="sm"
                              onClick={() => setAlphaFilter(alphaFilter === letter ? '' : letter)}
                              className={`text-xs h-7 w-7 p-0 ${alphaFilter === letter ? 'bg-emerald-600 hover:bg-emerald-700 text-white' : ''}`}
                            >
                              {letter}
                            </Button>
                          ))}
                          <Button
                            variant={alphaFilter === '#' ? 'default' : 'outline'}
                            size="sm"
                            onClick={() => setAlphaFilter(alphaFilter === '#' ? '' : '#')}
                            className={`text-xs h-7 w-7 p-0 ${alphaFilter === '#' ? 'bg-emerald-600 hover:bg-emerald-700 text-white' : ''}`}
                          >
                            #
                          </Button>
                        </div>
                      </div>
                    </div>
                  </motion.div>
                )}
              </AnimatePresence>
            </motion.div>
          </div>
        </section>

        {/* Results Section */}
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-6 md:py-10">
          <div className="grid grid-cols-1 lg:grid-cols-[1fr_300px] gap-8">
          <div>
          {/* Results header */}
          {debouncedQuery && (
            <div className="flex items-center justify-between mb-6">
              <div className="text-sm text-muted-foreground">
                {loading ? (
                  <span className="flex items-center gap-2">
                    <Loader2 className="h-3.5 w-3.5 animate-spin" /> 搜索中...
                  </span>
                ) : (
                  <>
                    找到 <span className="font-semibold text-foreground" style={{ animation: 'count-up 0.3s ease-out' }}>{displayedTotal}</span> 个结果
                    {searchTime > 0 && (
                      <span className="ml-2 text-xs">
                        (用时 {searchTime} ms)
                      </span>
                    )}
                  </>
                )}
              </div>
            </div>
          )}

          {/* Empty state - no query */}
          {!debouncedQuery && (
            <motion.div
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              className="text-center py-20"
            >
              <div className="inline-flex items-center justify-center w-20 h-20 rounded-full bg-muted/50 mb-6">
                <Search className="h-10 w-10 text-muted-foreground/40" />
              </div>
              <h2 className="text-xl font-semibold mb-2">搜索文章</h2>
              <p className="text-muted-foreground max-w-sm mx-auto">
                输入关键词开始搜索，支持搜索文章标题、内容和摘要
              </p>
            </motion.div>
          )}

          {/* No results state */}
          {debouncedQuery && !loading && visibleResults.length === 0 && (
            <motion.div
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              className="text-center py-20"
            >
              <div className="inline-flex items-center justify-center w-20 h-20 rounded-full bg-muted/50 mb-6 animate-float">
                <FileQuestion className="h-10 w-10 text-muted-foreground/40" />
              </div>
              <h2 className="text-xl font-semibold mb-2">未找到结果</h2>
              <p className="text-muted-foreground max-w-sm mx-auto mb-4">
                没有找到与 &ldquo;{debouncedQuery}&rdquo; 相关的文章
              </p>
              <div className="flex items-center justify-center gap-2">
                <Button variant="outline" size="sm" onClick={() => setQuery('')}>
                  清除搜索
                </Button>
                {hasActiveFilters && (
                  <Button variant="outline" size="sm" onClick={clearFilters}>
                    清除筛选
                  </Button>
                )}
              </div>
            </motion.div>
          )}

          {/* Search Results */}
          <AnimatePresence mode="wait">
            {visibleResults.length > 0 && (
              <motion.div
                key={debouncedQuery + page + selectedCategory + selectedTag + dateFrom + dateTo + alphaFilter}
                initial={{ opacity: 0 }}
                animate={{ opacity: 1 }}
                exit={{ opacity: 0 }}
                className="space-y-4"
              >
                {visibleResults.map((article, idx) => (
                  <motion.div
                    key={article.id}
                    initial={{ opacity: 0, y: 16 }}
                    animate={{ opacity: 1, y: 0 }}
                    transition={{ delay: idx * 0.04, duration: 0.3 }}
                  >
                    <Link href={`/blog/${article.slug}`}>
                      <Card className="overflow-hidden hover:shadow-md transition-all group border-border/60">
                        <CardContent className="p-4 md:p-5">
                          <div className="flex gap-4">
                            {/* Cover image */}
                            {article.coverImage && (
                              <div className="hidden sm:block shrink-0 w-28 md:w-36 aspect-video rounded-lg overflow-hidden">
                                <img
                                  src={article.coverImage}
                                  alt={article.title}
                                  className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-300"
                                  loading="lazy"
                                />
                              </div>
                            )}
                            {/* Content */}
                            <div className="flex-1 min-w-0">
                              {/* Tags and category */}
                              <div className="flex items-center gap-2 mb-2 flex-wrap">
                                {article.category && (
                                  <Badge
                                    variant="outline"
                                    className="text-[10px] text-emerald-600 dark:text-emerald-400 border-emerald-500/30"
                                  >
                                    {article.category.name}
                                  </Badge>
                                )}
                                {article.tags?.slice(0, 3).map((tag) => (
                                  <Badge
                                    key={tag.id}
                                    variant="secondary"
                                    className="text-[10px]"
                                    style={
                                      tag.color
                                        ? { backgroundColor: tag.color + '15', color: tag.color }
                                        : undefined
                                    }
                                  >
                                    {tag.name}
                                  </Badge>
                                ))}
                              </div>

                              {/* Title with highlight */}
                              <h3
                                className="font-bold text-base md:text-lg mb-1.5 group-hover:text-emerald-600 dark:group-hover:text-emerald-400 transition-colors line-clamp-2"
                                dangerouslySetInnerHTML={{ __html: article.titleHighlighted }}
                              />

                              {/* Excerpt with highlight */}
                              {article.excerptHighlighted && (
                                <div
                                  className="text-sm text-muted-foreground line-clamp-2 mb-3 [&_mark]:bg-emerald-200/60 dark:[&_mark]:bg-emerald-800/40 [&_mark]:text-foreground [&_mark]:rounded-sm [&_mark]:px-0.5"
                                  dangerouslySetInnerHTML={{ __html: article.excerptHighlighted }}
                                />
                              )}

                              {/* Meta info */}
                              <div className="flex items-center justify-between text-xs text-muted-foreground pt-2 border-t border-border/30">
                                <div className="flex items-center gap-3">
                                  <span className="flex items-center gap-1">
                                    {article.author?.avatar ? (
                                      <img
                                        src={article.author.avatar}
                                        alt=""
                                        className="w-4 h-4 rounded-full"
                                      />
                                    ) : (
                                      <User className="h-3 w-3" />
                                    )}
                                    {article.author?.name || article.author?.username || '匿名'}
                                  </span>
                                  <span className="flex items-center gap-1">
                                    <Calendar className="h-3 w-3" />
                                    {format(
                                      new Date(article.publishedAt || article.createdAt),
                                      'yyyy-MM-dd'
                                    )}
                                  </span>
                                </div>
                                <div className="flex items-center gap-3">
                                  <span className="flex items-center gap-1">
                                    <Eye className="h-3 w-3" />
                                    {article.views}
                                  </span>
                                  <span className="flex items-center gap-1">
                                    <Heart className="h-3 w-3" />
                                    {article.likes}
                                  </span>
                                </div>
                              </div>
                            </div>
                          </div>
                        </CardContent>
                      </Card>
                    </Link>
                  </motion.div>
                ))}
              </motion.div>
            )}
          </AnimatePresence>

          {/* Loading more */}
          {loading && results.length > 0 && (
            <div className="flex justify-center py-6">
              <Loader2 className="h-6 w-6 animate-spin text-emerald-500" />
            </div>
          )}

          {/* Pagination */}
          {totalPages > 1 && !loading && (
            <div className="flex items-center justify-center gap-2 mt-8 md:mt-10">
              <Button
                variant="outline"
                size="sm"
                onClick={() => setPage((p) => Math.max(1, p - 1))}
                disabled={page === 1}
              >
                <ChevronLeft className="h-4 w-4" /> 上一页
              </Button>
              <div className="flex items-center gap-1">
                {Array.from({ length: Math.min(totalPages, 7) }, (_, i) => {
                  let pageNum: number;
                  if (totalPages <= 7) {
                    pageNum = i + 1;
                  } else if (page <= 4) {
                    pageNum = i + 1;
                  } else if (page >= totalPages - 3) {
                    pageNum = totalPages - 6 + i;
                  } else {
                    pageNum = page - 3 + i;
                  }
                  return (
                    <Button
                      key={pageNum}
                      variant={page === pageNum ? 'default' : 'outline'}
                      size="sm"
                      onClick={() => setPage(pageNum)}
                      className={
                        page === pageNum
                          ? 'bg-emerald-600 hover:bg-emerald-700 text-white w-8 h-8'
                          : 'w-8 h-8'
                      }
                    >
                      {pageNum}
                    </Button>
                  );
                })}
              </div>
              <Button
                variant="outline"
                size="sm"
                onClick={() => setPage((p) => Math.min(totalPages, p + 1))}
                disabled={page === totalPages}
              >
                下一页 <ChevronRight className="h-4 w-4" />
              </Button>
            </div>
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
