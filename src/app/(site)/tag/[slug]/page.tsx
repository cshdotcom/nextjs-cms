'use client';

import { useEffect, useState } from 'react';
import { useParams } from 'next/navigation';
import { SiteHeader } from '@/components/preview/site-header';
import { SiteFooter } from '@/components/preview/site-footer';
import { SiteSidebar } from '@/components/preview/site-sidebar';
import { Card, CardContent } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import {
  Breadcrumb, BreadcrumbList, BreadcrumbItem, BreadcrumbLink,
  BreadcrumbSeparator, BreadcrumbPage,
} from '@/components/ui/breadcrumb';
import { motion } from 'framer-motion';
import {
  Calendar, Eye, User, BookOpen, Tag as TagIcon, Clock, Home,
  ChevronLeft, ChevronRight,
} from 'lucide-react';
import Link from 'next/link';
import { format } from 'date-fns';

interface ArticleItem {
  id: string;
  slug: string;
  title: string;
  excerpt?: string;
  coverImage?: string;
  views: number;
  publishedAt?: string;
  createdAt: string;
  author?: { name?: string; username: string; avatar?: string };
  category?: { id: string; name: string; slug: string } | null;
  tags?: { id: string; name: string; slug: string; color?: string }[];
}

interface TagData {
  id: string;
  name: string;
  slug: string;
  color?: string;
}

const containerVariants = {
  hidden: { opacity: 0 },
  visible: { opacity: 1, transition: { staggerChildren: 0.05 } },
};

const itemVariants = {
  hidden: { opacity: 0, y: 15 },
  visible: { opacity: 1, y: 0, transition: { duration: 0.4, ease: 'easeOut' } },
};

const readingTime = (content?: string) => {
  if (!content) return '1 分钟';
  const chars = content.length;
  const minutes = Math.max(1, Math.ceil(chars / 500));
  return `${minutes} 分钟`;
};

export default function TagPage() {
  const params = useParams();
  const slug = params.slug as string;
  const [tag, setTag] = useState<TagData | null>(null);
  const [articles, setArticles] = useState<ArticleItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [page, setPage] = useState(1);
  const [totalPages, setTotalPages] = useState(1);
  const [total, setTotal] = useState(0);

  useEffect(() => {
    fetchTag();
  }, [slug]);

  useEffect(() => {
    if (tag) fetchArticles();
  }, [tag, page]);

  const fetchTag = async () => {
    try {
      const res = await fetch('/api/tags');
      if (res.ok) {
        const data = await res.json();
        const t = (Array.isArray(data) ? data : data.data || []).find((item: TagData) => item.slug === slug);
        if (t) setTag(t);
      }
    } catch { /* keep empty */ }
  };

  const fetchArticles = async () => {
    if (!tag) return;
    setLoading(true);
    try {
      const params = new URLSearchParams();
      params.set('status', 'published');
      params.set('tagId', tag.id);
      params.set('page', page.toString());
      params.set('pageSize', '12');
      params.set('sort', 'publishedAt');
      params.set('order', 'desc');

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
  };

  if (!tag && !loading) {
    return (
      <div className="min-h-screen flex flex-col bg-background">
        <SiteHeader />
        <div className="flex-1 flex flex-col items-center justify-center py-32 text-center">
          <div className="w-20 h-20 mx-auto mb-6 rounded-2xl bg-emerald-500/10 flex items-center justify-center">
            <TagIcon className="h-10 w-10 text-emerald-500/40" />
          </div>
          <h2 className="text-2xl font-bold mb-2">标签未找到</h2>
          <p className="text-muted-foreground mb-6">您访问的标签不存在或已被删除</p>
          <Link href="/blog">
            <Button className="bg-emerald-600 hover:bg-emerald-700 text-white gap-1.5">
              <BookOpen className="h-4 w-4" />返回博客
            </Button>
          </Link>
        </div>
        <SiteFooter />
      </div>
    );
  }

  return (
    <div className="min-h-screen flex flex-col bg-background">
      <SiteHeader />
      <main className="flex-1">
        {/* Hero Section */}
        <section className="relative overflow-hidden border-b border-border/40">
          <div className="absolute inset-0 bg-gradient-to-br from-emerald-600 via-teal-600 to-emerald-700" />
          {/* Animated Pattern Overlay */}
          <div className="absolute inset-0 opacity-10">
            <div className="absolute inset-0" style={{
              backgroundImage: `radial-gradient(circle at 25% 25%, white 1px, transparent 1px),
                               radial-gradient(circle at 75% 75%, white 1px, transparent 1px)`,
              backgroundSize: '50px 50px',
            }} />
          </div>
          <div className="absolute inset-0 grid-pattern opacity-60" />
          {/* Floating Orbs */}
          <div className="absolute top-10 right-10 w-48 h-48 bg-white/5 rounded-full blur-3xl animate-float-slow" />
          <div className="absolute bottom-5 left-20 w-64 h-64 bg-teal-300/10 rounded-full blur-3xl animate-float" />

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
                    <BreadcrumbLink asChild className="text-white/70 hover:text-white transition-colors">
                      <Link href="/blog">博客</Link>
                    </BreadcrumbLink>
                  </BreadcrumbItem>
                  <BreadcrumbSeparator className="text-white/50" />
                  <BreadcrumbItem>
                    <BreadcrumbPage className="text-white font-medium">{tag?.name || '加载中...'}</BreadcrumbPage>
                  </BreadcrumbItem>
                </BreadcrumbList>
              </Breadcrumb>

              {/* Tag Info */}
              <div className="flex items-center gap-4 md:gap-5">
                <div
                  className="w-14 h-14 md:w-16 md:h-16 rounded-2xl backdrop-blur-sm border border-white/20 flex items-center justify-center shrink-0"
                  style={tag?.color ? { backgroundColor: tag.color + '30' } : { backgroundColor: 'rgba(255,255,255,0.1)' }}
                >
                  <TagIcon className="h-7 w-7 md:h-8 md:w-8 text-white" />
                </div>
                <div>
                  <h1 className="text-3xl md:text-4xl lg:text-5xl font-bold text-white mb-2">
                    {tag?.name || '加载中...'}
                  </h1>
                  <div className="flex items-center gap-4 text-white/70 text-sm">
                    <span className="flex items-center gap-1.5">
                      <BookOpen className="h-4 w-4" />
                      {total} 篇文章
                    </span>
                    {tag?.color && (
                      <span className="flex items-center gap-1.5">
                        <span className="w-3 h-3 rounded-full" style={{ backgroundColor: tag.color }} />
                        标签颜色
                      </span>
                    )}
                  </div>
                </div>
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

        {/* Divider */}
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="divider-pattern my-2" />
        </div>

        {/* Articles Grid */}
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8 md:py-12">
          <div className="grid grid-cols-1 lg:grid-cols-[1fr_300px] gap-8">
          <div>
          {loading ? (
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
          ) : articles.length === 0 ? (
            <motion.div
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              className="text-center py-20"
            >
              <div className="w-20 h-20 mx-auto mb-6 rounded-2xl bg-emerald-500/10 flex items-center justify-center">
                <BookOpen className="h-10 w-10 text-emerald-500/40" />
              </div>
              <h3 className="text-lg font-semibold mb-2">该标签下暂无文章</h3>
              <p className="text-muted-foreground mb-6">此标签还没有发布任何内容</p>
              <Link href="/blog">
                <Button variant="outline" className="gap-1.5">
                  <BookOpen className="h-4 w-4" />浏览其他文章
                </Button>
              </Link>
            </motion.div>
          ) : (
            <>
              <motion.div
                variants={containerVariants}
                initial="hidden"
                animate="visible"
                key={page}
              >
                <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4 md:gap-6">
                  {articles.map((article, idx) => (
                    <motion.div key={article.id} variants={itemVariants}>
                      <Link href={`/blog/${article.slug}`}>
                        <Card className="overflow-hidden hover:shadow-lg hover:-translate-y-0.5 transition-all duration-300 group h-full border-border/60">
                          {article.coverImage ? (
                            <div className="aspect-video overflow-hidden relative">
                              <img src={article.coverImage} alt={article.title} className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-500" loading="lazy" />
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
                              {article.tags?.filter(t => t.id !== tag?.id).slice(0, 2).map(t => (
                                <Badge key={t.id} variant="secondary" className="text-[10px]" style={t.color ? { backgroundColor: t.color + '15', color: t.color } : {}}>
                                  {t.name}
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
                                <span>{article.author?.name || '匿名'}</span>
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
                  ))}
                </div>
              </motion.div>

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
            </>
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
