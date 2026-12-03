'use client';

import { useEffect, useState, useCallback } from 'react';
import { SiteHeader } from '@/components/preview/site-header';
import { SiteFooter } from '@/components/preview/site-footer';
import { SiteSidebar } from '@/components/preview/site-sidebar';
import { Card, CardContent } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Skeleton } from '@/components/ui/skeleton';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';
import { motion } from 'framer-motion';
import {
  Search, Calendar, Clock, Eye, ArrowRight, User, BookOpen,
  ChevronLeft, ChevronRight, PenLine, LayoutGrid, List,
  SlidersHorizontal, X, MessageCircle, TrendingUp, Star, Sparkles,
} from 'lucide-react';
import Link from 'next/link';
import { format } from 'date-fns';

interface ArticleItem {
  id: string;
  slug: string;
  title: string;
  subtitle?: string;
  excerpt?: string;
  coverImage?: string;
  published: boolean;
  featured: boolean;
  views: number;
  createdAt: string;
  updatedAt: string;
  publishedAt?: string;
  author?: { name?: string; username: string; avatar?: string };
  category?: { id: string; name: string; slug: string } | null;
  tags?: { id: string; name: string; slug: string; color?: string }[];
  _count?: { comments: number };
}

interface CategoryItem {
  id: string;
  name: string;
  slug: string;
  description?: string;
  _count?: { articles: number };
}

interface TagItem {
  id: string;
  name: string;
  slug: string;
  color?: string;
  _count?: { articles: number };
}

type ViewMode = 'grid' | 'list';
type SortOption = 'latest' | 'popular' | 'comments';

const ALPHABET = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ'.split('');

const containerVariants = {
  hidden: { opacity: 0 },
  visible: { opacity: 1, transition: { staggerChildren: 0.05 } },
};

const itemVariants = {
  hidden: { opacity: 0, y: 15 },
  visible: { opacity: 1, y: 0, transition: { duration: 0.4, ease: 'easeOut' } },
};

export default function BlogPage() {
  const [articles, setArticles] = useState<ArticleItem[]>([]);
  const [featuredArticles, setFeaturedArticles] = useState<ArticleItem[]>([]);
  const [categories, setCategories] = useState<CategoryItem[]>([]);
  const [tags, setTags] = useState<TagItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState('');
  const [activeCategory, setActiveCategory] = useState<string>('all');
  const [activeTag, setActiveTag] = useState<string>('all');
  const [sort, setSort] = useState<SortOption>('latest');
  const [viewMode, setViewMode] = useState<ViewMode>('grid');
  const [page, setPage] = useState(1);
  const [totalPages, setTotalPages] = useState(1);
  const [total, setTotal] = useState(0);
  const [showFilters, setShowFilters] = useState(false);
  const pageSize = 12;

  // New filters
  const [alphaFilter, setAlphaFilter] = useState<string>('');
  const [dateFrom, setDateFrom] = useState<string>('');
  const [dateTo, setDateTo] = useState<string>('');

  useEffect(() => {
    fetchCategories();
    fetchTags();
  }, []);

  useEffect(() => {
    fetchArticles();
  }, [page, activeCategory, activeTag, sort, search]);

  useEffect(() => {
    if (page === 1 && activeCategory === 'all' && activeTag === 'all' && !search && sort === 'latest') {
      fetchFeatured();
    }
  }, [page, activeCategory, activeTag, search, sort]);

  const fetchCategories = async () => {
    try {
      const res = await fetch('/api/categories');
      if (res.ok) {
        const data = await res.json();
        setCategories(Array.isArray(data) ? data : data.data || []);
      }
    } catch { /* keep empty */ }
  };

  const fetchTags = async () => {
    try {
      const res = await fetch('/api/tags');
      if (res.ok) {
        const data = await res.json();
        setTags(Array.isArray(data) ? data : []);
      }
    } catch { /* keep empty */ }
  };

  const fetchFeatured = async () => {
    try {
      const res = await fetch('/api/articles?status=published&featured=true&pageSize=3&sort=publishedAt&order=desc');
      if (res.ok) {
        const data = await res.json();
        setFeaturedArticles(data.data || []);
      }
    } catch { /* keep empty */ }
  };

  const fetchArticles = useCallback(async () => {
    setLoading(true);
    try {
      const params = new URLSearchParams();
      params.set('status', 'published');
      params.set('page', page.toString());
      params.set('pageSize', pageSize.toString());

      // Map sort to API params
      if (sort === 'latest') {
        params.set('sort', 'publishedAt');
        params.set('order', 'desc');
      } else if (sort === 'popular') {
        params.set('sort', 'views');
        params.set('order', 'desc');
      } else {
        params.set('sort', 'publishedAt');
        params.set('order', 'desc');
      }

      if (activeCategory !== 'all') params.set('categoryId', activeCategory);
      if (activeTag !== 'all') params.set('tagId', activeTag);
      if (search) params.set('search', search);
      if (dateFrom) params.set('dateFrom', dateFrom);
      if (dateTo) params.set('dateTo', dateTo);

      const res = await fetch(`/api/articles?${params}`);
      if (res.ok) {
        const data = await res.json();
        setArticles(data.data || []);
        setTotalPages(data.pagination?.totalPages || 1);
        setTotal(data.pagination?.total || 0);
      }
    } catch { /* keep empty */ } finally {
      setLoading(false);
    }
  }, [page, activeCategory, activeTag, sort, search, dateFrom, dateTo]);

  const readingTime = (content?: string) => {
    if (!content) return '1 分钟';
    const chars = content.length;
    const minutes = Math.max(1, Math.ceil(chars / 500));
    return `${minutes} 分钟`;
  };

  const handleSearch = (e: React.FormEvent) => {
    e.preventDefault();
    setPage(1);
    fetchArticles();
  };

  const clearFilters = () => {
    setActiveCategory('all');
    setActiveTag('all');
    setSort('latest');
    setSearch('');
    setPage(1);
    setAlphaFilter('');
    setDateFrom('');
    setDateTo('');
  };

  const hasActiveFilters = activeCategory !== 'all' || activeTag !== 'all' || sort !== 'latest' || search !== '' || alphaFilter !== '' || dateFrom !== '' || dateTo !== '';

  // Client-side alphabet filtering
  const filteredArticles = articles.filter((article) => {
    if (alphaFilter) {
      const firstChar = article.title.charAt(0).toUpperCase();
      if (alphaFilter === '#') {
        if (/[A-Z]/.test(firstChar)) return false;
      } else {
        if (firstChar !== alphaFilter) return false;
      }
    }
    return true;
  });

  // Featured Article Card
  const FeaturedCard = ({ article, idx }: { article: ArticleItem; idx: number }) => (
    <motion.div initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: idx * 0.05, duration: 0.4 }}>
      <Link href={`/blog/${article.slug}`}>
        <Card className="overflow-hidden hover:shadow-xl hover:-translate-y-1 transition-all duration-300 group h-full border-border/60 relative">
          {/* Featured badge with shimmer glow */}
          <div className="absolute top-3 right-3 z-10">
            <Badge className="bg-gradient-to-r from-amber-500 to-orange-500 text-white border-0 text-[10px] shadow-lg shadow-amber-500/25 pulse-glow">
              <Star className="h-2.5 w-2.5 mr-0.5 fill-current" /> 精选
            </Badge>
          </div>
          {article.coverImage ? (
            <div className="aspect-video overflow-hidden relative">
              <img src={article.coverImage} alt={article.title} className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-500" onError={(e) => { const t = e.target as HTMLImageElement; t.style.display='none'; const p=t.parentElement; if(p){p.innerHTML='<div class="w-full h-full bg-gradient-to-br from-emerald-500/10 to-teal-500/10 flex items-center justify-center"><svg class="h-8 w-8 text-emerald-500/50" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path stroke-linecap="round" stroke-linejoin="round" stroke-width="1.5" d="M4 16l4.586-4.586a2 2 0 012.828 0L16 16m-2-2l1.586-1.586a2 2 0 012.828 0L20 14m-6-6h.01M6 20h12a2 2 0 002-2V6a2 2 0 00-2-2H6a2 2 0 00-2 2v12a2 2 0 002 2z"/></svg></div>';} }} />
              {/* Gradient overlay on hover */}
              <div className="absolute inset-0 bg-gradient-to-t from-black/40 via-transparent to-transparent opacity-0 group-hover:opacity-100 transition-opacity duration-300" />
            </div>
          ) : (
            <div className="aspect-video bg-gradient-to-br from-emerald-500/10 to-teal-500/10 flex items-center justify-center">
              <BookOpen className="h-8 w-8 text-emerald-500/50" />
            </div>
          )}
          <CardContent className="p-4 md:p-5">
            {article.category && (
              <Badge variant="outline" className="text-xs mb-2 text-emerald-600 dark:text-emerald-400 border-emerald-500/30">
                {article.category.name}
              </Badge>
            )}
            <h3 className="font-bold text-base md:text-lg mb-2 group-hover:text-emerald-600 dark:group-hover:text-emerald-400 transition-colors line-clamp-2">
              {article.title}
            </h3>
            {article.excerpt && (
              <p className="text-sm text-muted-foreground line-clamp-2 mb-3">{article.excerpt}</p>
            )}
            <div className="flex items-center gap-3 text-xs text-muted-foreground">
              <span className="flex items-center gap-1"><Calendar className="h-3 w-3" />{format(new Date(article.publishedAt || article.createdAt), 'yyyy-MM-dd')}</span>
              <span className="flex items-center gap-1"><Eye className="h-3 w-3" />{article.views}</span>
              <span className="flex items-center gap-1"><Clock className="h-3 w-3" />{readingTime(article.excerpt)}</span>
            </div>
          </CardContent>
        </Card>
      </Link>
    </motion.div>
  );

  // Grid Article Card
  const GridCard = ({ article, index }: { article: ArticleItem; index: number }) => (
    <motion.div
      initial={{ opacity: 0, y: 15 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ delay: index * 0.05, duration: 0.4, ease: 'easeOut' }}
    >
      <Link href={`/blog/${article.slug}`}>
        <Card className="overflow-hidden hover:shadow-lg hover:-translate-y-0.5 transition-all duration-300 group h-full border-border/60 relative">
          {article.featured && (
            <div className="absolute top-3 right-3 z-10">
              <Badge className="bg-gradient-to-r from-amber-500 to-orange-500 text-white border-0 text-[10px] shadow-lg shadow-amber-500/25 pulse-glow">
                <Star className="h-2.5 w-2.5 mr-0.5 fill-current" /> 精选
              </Badge>
            </div>
          )}
          {article.coverImage ? (
            <div className="aspect-video overflow-hidden relative">
              <img src={article.coverImage} alt={article.title} className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-500" loading="lazy" onError={(e) => { const t = e.target as HTMLImageElement; t.style.display='none'; const p=t.parentElement; if(p){p.innerHTML='<div class="w-full h-full bg-gradient-to-br from-emerald-500/5 to-teal-500/5 flex items-center justify-center"><svg class="h-8 w-8 text-emerald-500/30" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path stroke-linecap="round" stroke-linejoin="round" stroke-width="1.5" d="M4 16l4.586-4.586a2 2 0 012.828 0L16 16m-2-2l1.586-1.586a2 2 0 012.828 0L20 14m-6-6h.01M6 20h12a2 2 0 002-2V6a2 2 0 00-2-2H6a2 2 0 00-2 2v12a2 2 0 002 2z"/></svg></div>';} }} />
              {/* Gradient overlay on hover */}
              <div className="absolute inset-0 bg-gradient-to-t from-black/30 via-transparent to-transparent opacity-0 group-hover:opacity-100 transition-opacity duration-300" />
            </div>
          ) : (
            <div className="aspect-video bg-gradient-to-br from-emerald-500/5 to-teal-500/5 flex items-center justify-center">
              <BookOpen className="h-8 w-8 text-emerald-500/30" />
            </div>
          )}
          <CardContent className="p-4 md:p-5">
            <div className="flex items-center gap-2 mb-2 flex-wrap">
              {article.category && (
                <Badge variant="outline" className="text-[10px] text-emerald-600 dark:text-emerald-400 border-emerald-500/30">
                  {article.category.name}
                </Badge>
              )}
              {article.tags?.slice(0, 2).map(tag => (
                <Badge key={tag.id} variant="secondary" className="text-[10px]" style={tag.color ? { backgroundColor: tag.color + '15', color: tag.color } : {}}>
                  {tag.name}
                </Badge>
              ))}
            </div>
            <h3 className="font-bold text-sm md:text-base mb-1.5 group-hover:text-emerald-600 dark:group-hover:text-emerald-400 transition-colors line-clamp-2">
              {article.title}
            </h3>
            {article.excerpt && (
              <p className="text-xs md:text-sm text-muted-foreground line-clamp-2 mb-3">{article.excerpt}</p>
            )}
            <div className="flex items-center justify-between text-[11px] text-muted-foreground pt-2 border-t border-border/40">
              <div className="flex items-center gap-2">
                {article.author?.avatar ? (
                  <img src={article.author.avatar} alt="" className="w-4 h-4 rounded-full" />
                ) : (
                  <User className="h-3 w-3" />
                )}
                <span>{article.author?.name || article.author?.username || '匿名'}</span>
              </div>
              <div className="flex items-center gap-2">
                <span className="flex items-center gap-0.5"><Clock className="h-3 w-3" />{readingTime(article.excerpt)}</span>
                <span className="flex items-center gap-0.5"><Eye className="h-3 w-3" />{article.views}</span>
              </div>
            </div>
          </CardContent>
        </Card>
      </Link>
    </motion.div>
  );

  // List Article Card
  const ListCard = ({ article, index }: { article: ArticleItem; index: number }) => (
    <motion.div
      initial={{ opacity: 0, y: 15 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ delay: index * 0.05, duration: 0.4, ease: 'easeOut' }}
    >
      <Link href={`/blog/${article.slug}`}>
        <Card className="hover:shadow-lg hover:-translate-y-0.5 transition-all duration-300 group border-border/60 relative">
          {article.featured && (
            <div className="absolute top-3 right-3 z-10">
              <Badge className="bg-gradient-to-r from-amber-500 to-orange-500 text-white border-0 text-[10px] shadow-lg shadow-amber-500/25 pulse-glow">
                <Star className="h-2.5 w-2.5 mr-0.5 fill-current" /> 精选
              </Badge>
            </div>
          )}
          <CardContent className="p-4 md:p-5 flex gap-4 md:gap-6">
            {article.coverImage ? (
              <div className="w-28 h-20 md:w-40 md:h-28 rounded-lg overflow-hidden shrink-0 relative">
                <img src={article.coverImage} alt={article.title} className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-500" loading="lazy" onError={(e) => { const t = e.target as HTMLImageElement; t.style.display='none'; const p=t.parentElement; if(p){p.innerHTML='<div class="w-full h-full bg-gradient-to-br from-emerald-500/5 to-teal-500/5 flex items-center justify-center rounded-lg"><svg class="h-6 w-6 text-emerald-500/30" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path stroke-linecap="round" stroke-linejoin="round" stroke-width="1.5" d="M4 16l4.586-4.586a2 2 0 012.828 0L16 16m-2-2l1.586-1.586a2 2 0 012.828 0L20 14m-6-6h.01M6 20h12a2 2 0 002-2V6a2 2 0 00-2-2H6a2 2 0 00-2 2v12a2 2 0 002 2z"/></svg></div>';} }} />
                {/* Gradient overlay on hover */}
                <div className="absolute inset-0 bg-gradient-to-r from-black/20 via-transparent to-transparent opacity-0 group-hover:opacity-100 transition-opacity duration-300 rounded-lg" />
              </div>
            ) : (
              <div className="w-28 h-20 md:w-40 md:h-28 rounded-lg bg-gradient-to-br from-emerald-500/5 to-teal-500/5 flex items-center justify-center shrink-0">
                <BookOpen className="h-6 w-6 text-emerald-500/30" />
              </div>
            )}
            <div className="flex-1 min-w-0">
              <div className="flex items-center gap-2 mb-1.5 flex-wrap">
                {article.category && (
                  <Badge variant="outline" className="text-[10px] text-emerald-600 dark:text-emerald-400 border-emerald-500/30">
                    {article.category.name}
                  </Badge>
                )}
                {article.tags?.slice(0, 2).map(tag => (
                  <Badge key={tag.id} variant="secondary" className="text-[10px]" style={tag.color ? { backgroundColor: tag.color + '15', color: tag.color } : {}}>
                    {tag.name}
                  </Badge>
                ))}
              </div>
              <h3 className="font-bold text-sm md:text-lg mb-1 group-hover:text-emerald-600 dark:group-hover:text-emerald-400 transition-colors line-clamp-1">
                {article.title}
              </h3>
              {article.excerpt && (
                <p className="text-xs md:text-sm text-muted-foreground line-clamp-2 mb-2">{article.excerpt}</p>
              )}
              <div className="flex items-center gap-3 text-[11px] text-muted-foreground">
                <div className="flex items-center gap-1">
                  {article.author?.avatar ? (
                    <img src={article.author.avatar} alt="" className="w-3.5 h-3.5 rounded-full" />
                  ) : (
                    <User className="h-3 w-3" />
                  )}
                  <span>{article.author?.name || article.author?.username || '匿名'}</span>
                </div>
                <span className="flex items-center gap-0.5"><Clock className="h-3 w-3" />{readingTime(article.excerpt)}</span>
                <span className="flex items-center gap-0.5"><Eye className="h-3 w-3" />{article.views}</span>
                {article._count?.comments !== undefined && (
                  <span className="flex items-center gap-0.5"><MessageCircle className="h-3 w-3" />{article._count.comments}</span>
                )}
              </div>
            </div>
          </CardContent>
        </Card>
      </Link>
    </motion.div>
  );

  // Skeleton Loading with shimmer
  const GridSkeleton = () => (
    <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4 md:gap-6">
      {[1, 2, 3, 4, 5, 6].map(i => (
        <Card key={i} className="border-border/60 overflow-hidden">
          <div className="shimmer aspect-video" />
          <CardContent className="p-4 md:p-5 space-y-3">
            <div className="flex gap-2">
              <div className="shimmer h-5 w-16 rounded-full" />
              <div className="shimmer h-5 w-12 rounded-full" />
            </div>
            <div className="shimmer h-5 w-3/4 rounded" />
            <div className="shimmer h-3 w-full rounded" />
            <div className="shimmer h-3 w-2/3 rounded" />
            <div className="flex justify-between pt-2 border-t border-border/40">
              <div className="shimmer h-3 w-20 rounded" />
              <div className="shimmer h-3 w-16 rounded" />
            </div>
          </CardContent>
        </Card>
      ))}
    </div>
  );

  const ListSkeleton = () => (
    <div className="space-y-4">
      {[1, 2, 3, 4, 5, 6].map(i => (
        <Card key={i} className="border-border/60">
          <CardContent className="p-4 md:p-5 flex gap-4 md:gap-6">
            <div className="shimmer w-28 h-20 md:w-40 md:h-28 rounded-lg shrink-0" />
            <div className="flex-1 space-y-3">
              <div className="flex gap-2">
                <div className="shimmer h-5 w-16 rounded-full" />
                <div className="shimmer h-5 w-12 rounded-full" />
              </div>
              <div className="shimmer h-5 w-3/4 rounded" />
              <div className="shimmer h-3 w-full rounded" />
              <div className="shimmer h-3 w-2/3 rounded" />
              <div className="flex gap-3">
                <div className="shimmer h-3 w-16 rounded" />
                <div className="shimmer h-3 w-20 rounded" />
                <div className="shimmer h-3 w-12 rounded" />
              </div>
            </div>
          </CardContent>
        </Card>
      ))}
    </div>
  );

  return (
    <div className="min-h-screen flex flex-col bg-background">
      <SiteHeader />
      <main className="flex-1">
        {/* Hero Section */}
        <section className="relative overflow-hidden border-b border-border/40">
          <div className="absolute inset-0 bg-gradient-to-br from-emerald-50 to-teal-50 dark:from-emerald-950/30 dark:to-teal-950/20" />
          {/* Animated background pattern */}
          <div className="absolute inset-0 opacity-[0.03] dark:opacity-[0.05]">
            <div className="absolute inset-0" style={{
              backgroundImage: `url("data:image/svg+xml,%3Csvg width='60' height='60' viewBox='0 0 60 60' xmlns='http://www.w3.org/2000/svg'%3E%3Cg fill='none' fill-rule='evenodd'%3E%3Cg fill='%2310b981' fill-opacity='1'%3E%3Cpath d='M36 34v-4h-2v4h-4v2h4v4h2v-4h4v-2h-4zm0-30V0h-2v4h-4v2h4v4h2V6h4V4h-4zM6 34v-4H4v4H0v2h4v4h2v-4h4v-2H6zM6 4V0H4v4H0v2h4v4h2V6h4V4H6z'/%3E%3C/g%3E%3C/g%3E%3C/svg%3E")`,
            }} />
          </div>
          <div className="relative max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-12 md:py-20">
            <motion.div initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} className="text-center">
              <Badge className="mb-4 bg-emerald-500/10 text-emerald-600 dark:text-emerald-400 border-emerald-500/20">
                <BookOpen className="h-3 w-3 mr-1" /> 博客
              </Badge>
              <h1 className="text-3xl md:text-5xl font-bold mb-4 gradient-text-animated">探索与分享</h1>
              <p className="text-muted-foreground text-lg max-w-2xl mx-auto mb-8">
                在这里分享技术见解、产品思考与行业洞察，期待与您交流碰撞
              </p>
              {/* Search */}
              <form onSubmit={handleSearch} className="max-w-md mx-auto">
                <div className="relative">
                  <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
                  <Input
                    value={search}
                    onChange={e => setSearch(e.target.value)}
                    placeholder="搜索文章..."
                    className="pl-10 bg-background/80 backdrop-blur border-border/60"
                  />
                </div>
              </form>
            </motion.div>
          </div>
        </section>

        {/* Divider pattern between hero and content */}
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="divider-pattern my-2" />
        </div>

        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8 md:py-12">
          <div className="grid grid-cols-1 lg:grid-cols-[1fr_300px] gap-8">
          <div>
          {/* Toolbar: Category Tabs + View/Sort Controls */}
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 mb-4">
            {/* Category Tabs - Scrollable */}
            <div className="flex items-center gap-2 overflow-x-auto pb-1 scrollbar-none">
              <Button
                variant={activeCategory === 'all' ? 'default' : 'outline'}
                size="sm"
                onClick={() => { setActiveCategory('all'); setPage(1); }}
                className={activeCategory === 'all' ? 'bg-emerald-600 hover:bg-emerald-700 text-white shrink-0 shadow-sm shadow-emerald-500/25 active:scale-95 transition-all duration-200' : 'shrink-0 hover:bg-emerald-50 dark:hover:bg-emerald-950/20 active:scale-95 transition-all duration-200'}
              >
                全部文章
                <span className="ml-1.5 text-xs opacity-70">{total}</span>
              </Button>
              {categories.slice(0, 8).map(cat => (
                <Button
                  key={cat.id}
                  variant={activeCategory === cat.id ? 'default' : 'outline'}
                  size="sm"
                  onClick={() => { setActiveCategory(cat.id); setPage(1); }}
                  className={activeCategory === cat.id ? 'bg-emerald-600 hover:bg-emerald-700 text-white shrink-0 shadow-sm shadow-emerald-500/25 active:scale-95 transition-all duration-200' : 'shrink-0 hover:bg-emerald-50 dark:hover:bg-emerald-950/20 active:scale-95 transition-all duration-200'}
                >
                  {cat.name}
                  {cat._count && (
                    <span className="ml-1 text-xs opacity-60">({cat._count.articles})</span>
                  )}
                </Button>
              ))}
            </div>

            {/* Controls */}
            <div className="flex items-center gap-2 shrink-0">
              {/* Filter Toggle */}
              <Button
                variant="outline"
                size="sm"
                onClick={() => setShowFilters(!showFilters)}
                className={showFilters ? 'bg-emerald-50 text-emerald-600 border-emerald-200 dark:bg-emerald-950/30 dark:text-emerald-400 dark:border-emerald-800' : ''}
              >
                <SlidersHorizontal className="h-4 w-4 mr-1.5" />
                筛选
              </Button>

              {/* Sort */}
              <Select value={sort} onValueChange={(v) => { setSort(v as SortOption); setPage(1); }}>
                <SelectTrigger size="sm" className="w-[110px]">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="latest">
                    <span className="flex items-center gap-1.5"><Clock className="h-3 w-3" />最新</span>
                  </SelectItem>
                  <SelectItem value="popular">
                    <span className="flex items-center gap-1.5"><TrendingUp className="h-3 w-3" />最热</span>
                  </SelectItem>
                  <SelectItem value="comments">
                    <span className="flex items-center gap-1.5"><MessageCircle className="h-3 w-3" />最多评论</span>
                  </SelectItem>
                </SelectContent>
              </Select>

              {/* View Toggle */}
              <div className="flex items-center border rounded-md overflow-hidden">
                <Button
                  variant="ghost"
                  size="sm"
                  onClick={() => setViewMode('grid')}
                  className={`h-8 w-8 p-0 rounded-none ${viewMode === 'grid' ? 'bg-muted text-foreground' : 'text-muted-foreground'}`}
                >
                  <LayoutGrid className="h-4 w-4" />
                </Button>
                <Button
                  variant="ghost"
                  size="sm"
                  onClick={() => setViewMode('list')}
                  className={`h-8 w-8 p-0 rounded-none ${viewMode === 'list' ? 'bg-muted text-foreground' : 'text-muted-foreground'}`}
                >
                  <List className="h-4 w-4" />
                </Button>
              </div>
            </div>
          </div>

          {/* Alphabet Filter Bar */}
          <div className="flex flex-wrap items-center gap-1 mb-4 p-2 bg-muted/30 rounded-lg border border-border/30">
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
                onClick={() => setAlphaFilter(alphaFilter === letter ? '' : letter)}
                className={`h-7 w-7 p-0 text-xs ${alphaFilter === letter ? 'bg-emerald-600 hover:bg-emerald-700 text-white' : 'text-muted-foreground/60 hover:text-foreground'}`}
              >
                {letter}
              </Button>
            ))}
            <Button
              variant={alphaFilter === '#' ? 'default' : 'ghost'}
              size="sm"
              onClick={() => setAlphaFilter(alphaFilter === '#' ? '' : '#')}
              className={`h-7 px-2.5 text-xs ${alphaFilter === '#' ? 'bg-emerald-600 hover:bg-emerald-700 text-white' : 'text-muted-foreground/60 hover:text-foreground'}`}
            >
              #
            </Button>
            {/* Date range */}
            <div className="flex items-center gap-1.5 ml-2 pl-2 border-l border-border/40">
              <Calendar className="h-3.5 w-3.5 text-muted-foreground shrink-0" />
              <Input
                type="date"
                value={dateFrom}
                onChange={e => setDateFrom(e.target.value)}
                className="h-7 text-xs w-[120px] bg-background border-border/50"
              />
              <span className="text-muted-foreground text-xs">至</span>
              <Input
                type="date"
                value={dateTo}
                onChange={e => setDateTo(e.target.value)}
                className="h-7 text-xs w-[120px] bg-background border-border/50"
              />
            </div>
            {hasActiveFilters && (
              <Button variant="ghost" size="sm" onClick={clearFilters} className="h-7 text-xs text-muted-foreground hover:text-foreground ml-auto gap-1">
                <X className="h-3 w-3" />清除
              </Button>
            )}
          </div>

          {/* Expandable Filter Panel */}
          {showFilters && (
            <motion.div
              initial={{ opacity: 0, height: 0 }}
              animate={{ opacity: 1, height: 'auto' }}
              exit={{ opacity: 0, height: 0 }}
              className="mb-6"
            >
              <Card className="border-border/50">
                <CardContent className="p-4">
                  <div className="flex items-center justify-between mb-3">
                    <h3 className="text-sm font-semibold">标签筛选</h3>
                    {hasActiveFilters && (
                      <Button variant="ghost" size="sm" onClick={clearFilters} className="text-xs h-7 gap-1 text-muted-foreground">
                        <X className="h-3 w-3" /> 清除筛选
                      </Button>
                    )}
                  </div>
                  <div className="flex flex-wrap gap-2">
                    <Button
                      variant={activeTag === 'all' ? 'default' : 'outline'}
                      size="sm"
                      onClick={() => { setActiveTag('all'); setPage(1); }}
                      className={activeTag === 'all' ? 'bg-emerald-600 hover:bg-emerald-700 text-white h-7 text-xs active:scale-95 transition-all duration-200' : 'h-7 text-xs active:scale-95 transition-all duration-200'}
                    >
                      全部标签
                    </Button>
                    {tags.map(tag => (
                      <Button
                        key={tag.id}
                        variant={activeTag === tag.id ? 'default' : 'outline'}
                        size="sm"
                        onClick={() => { setActiveTag(tag.id); setPage(1); }}
                        className={activeTag === tag.id ? 'bg-emerald-600 hover:bg-emerald-700 text-white h-7 text-xs active:scale-95 transition-all duration-200' : 'h-7 text-xs active:scale-95 transition-all duration-200'}
                        style={activeTag !== tag.id && tag.color ? { borderColor: tag.color + '40', color: tag.color } : {}}
                      >
                        {tag.name}
                        {tag._count && <span className="ml-1 opacity-60">({tag._count.articles})</span>}
                      </Button>
                    ))}
                  </div>
                </CardContent>
              </Card>
            </motion.div>
          )}

          {/* Featured Articles */}
          {featuredArticles.length > 0 && page === 1 && activeCategory === 'all' && activeTag === 'all' && !search && sort === 'latest' && !alphaFilter && !dateFrom && !dateTo && (
            <div className="mb-12">
              <h2 className="text-lg font-bold mb-4 flex items-center gap-2">
                <PenLine className="h-5 w-5 text-emerald-500" /> 精选推荐
              </h2>
              <div className="grid grid-cols-1 md:grid-cols-3 gap-4 md:gap-6">
                {featuredArticles.map((article, idx) => (
                  <FeaturedCard key={article.id} article={article} idx={idx} />
                ))}
              </div>
            </div>
          )}

          {/* Article Grid/List */}
          {loading ? (
            viewMode === 'grid' ? <GridSkeleton /> : <ListSkeleton />
          ) : filteredArticles.length === 0 ? (
            <div className="text-center py-20">
              <div className="w-20 h-20 mx-auto mb-6 rounded-2xl bg-emerald-500/10 flex items-center justify-center">
                <BookOpen className="h-10 w-10 text-emerald-500/40" />
              </div>
              <p className="text-lg font-medium text-muted-foreground">暂无文章</p>
              <p className="text-sm text-muted-foreground mt-1 mb-6">还没有发布任何文章</p>
              {hasActiveFilters && (
                <Button variant="outline" size="sm" onClick={clearFilters} className="gap-1.5">
                  <X className="h-4 w-4" /> 清除筛选条件
                </Button>
              )}
            </div>
          ) : (
            <motion.div
              variants={containerVariants}
              initial="hidden"
              animate="visible"
              key={`${viewMode}-${activeCategory}-${activeTag}-${sort}-${page}-${alphaFilter}`}
            >
              {viewMode === 'grid' ? (
                <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4 md:gap-6">
                  {filteredArticles.map((article, idx) => (
                    <GridCard key={article.id} article={article} index={idx} />
                  ))}
                </div>
              ) : (
                <div className="space-y-4">
                  {filteredArticles.map((article, idx) => (
                    <ListCard key={article.id} article={article} index={idx} />
                  ))}
                </div>
              )}
            </motion.div>
          )}

          {/* Pagination */}
          {totalPages > 1 && (
            <div className="flex items-center justify-center gap-2 mt-8 md:mt-12">
              <Button variant="outline" size="sm" onClick={() => setPage(p => Math.max(1, p - 1))} disabled={page === 1}>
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
                    <Button key={pageNum} variant={page === pageNum ? 'default' : 'outline'} size="sm"
                      onClick={() => setPage(pageNum)}
                      className={page === pageNum ? 'bg-emerald-600 hover:bg-emerald-700 text-white w-8 h-8' : 'w-8 h-8'}
                    >
                      {pageNum}
                    </Button>
                  );
                })}
              </div>
              <Button variant="outline" size="sm" onClick={() => setPage(p => Math.min(totalPages, p + 1))} disabled={page === totalPages}>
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
