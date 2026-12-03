'use client';

import { useEffect, useState } from 'react';
import { useAppStore } from '@/lib/store';
import { SiteHeader } from '@/components/preview/site-header';
import { SiteFooter } from '@/components/preview/site-footer';
import { renderBlock } from '@/components/blocks';
import { motion, AnimatePresence } from 'framer-motion';
import {
  Edit3, BookOpen, ArrowRight, Eye, Tag, FolderOpen, FileText,
  Bot, Palette, BarChart3, Shield, Rocket, Sparkles, ChevronRight,
  Calendar, Clock, Activity,
} from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Card, CardContent } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Skeleton } from '@/components/ui/skeleton';
import Link from 'next/link';
import { format } from 'date-fns';

interface SiteConfig {
  site_name?: string;
  site_description?: string;
  site_logo_url?: string;
}

interface StatsData {
  articleCount: number;
  categoryCount: number;
  tagCount: number;
  totalVisits: number;
}

interface ArticleItem {
  id: string;
  slug: string;
  title: string;
  excerpt?: string;
  coverImage?: string;
  published: boolean;
  featured: boolean;
  views: number;
  createdAt: string;
  publishedAt?: string;
  author?: { name?: string; username: string; avatar?: string };
  category?: { id: string; name: string; slug: string } | null;
  tags?: { id: string; name: string; slug: string; color?: string }[];
  _count?: { comments: number };
}

const features = [
  { icon: FileText, title: '内容管理', desc: '专业的文章与页面管理', color: 'from-emerald-500 to-green-600' },
  { icon: Bot, title: 'AI 助手', desc: '智能对话与内容生成', color: 'from-teal-500 to-cyan-600' },
  { icon: Palette, title: '主题定制', desc: '灵活的外观配置', color: 'from-amber-500 to-orange-600' },
  { icon: BarChart3, title: '数据分析', desc: '全面的访问统计', color: 'from-rose-500 to-pink-600' },
  { icon: Shield, title: '安全防护', desc: 'WAF与权限管理', color: 'from-violet-500 to-purple-600' },
  { icon: Rocket, title: 'SEO 优化', desc: '搜索引擎优化', color: 'from-sky-500 to-blue-600' },
];

const containerVariants = {
  hidden: { opacity: 0 },
  visible: {
    opacity: 1,
    transition: { staggerChildren: 0.08 },
  },
};

const itemVariants = {
  hidden: { opacity: 0, y: 20 },
  visible: { opacity: 1, y: 0, transition: { duration: 0.5, ease: 'easeOut' } },
};

const featureVariants = {
  hidden: { opacity: 0, y: 30 },
  visible: (i: number) => ({
    opacity: 1,
    y: 0,
    transition: { delay: i * 0.1, duration: 0.5, ease: 'easeOut' },
  }),
};

export default function Home() {
  const currentPage = useAppStore((s) => s.currentPage);
  const setCurrentPage = useAppStore((s) => s.setCurrentPage);
  const isLoading = useAppStore((s) => s.isLoading);
  const setIsLoading = useAppStore((s) => s.setIsLoading);
  const [initialized, setInitialized] = useState(false);

  const [siteConfig, setSiteConfig] = useState<SiteConfig>({});
  const [stats, setStats] = useState<StatsData>({ articleCount: 0, categoryCount: 0, tagCount: 0, totalVisits: 0 });
  const [latestArticles, setLatestArticles] = useState<ArticleItem[]>([]);
  const [statsLoading, setStatsLoading] = useState(true);
  const [articlesLoading, setArticlesLoading] = useState(true);

  useEffect(() => {
    async function initData() {
      try {
        await fetch('/api/seed', { method: 'POST' });

        const pageRes = await fetch('/api/pages/slug/home');
        if (pageRes.ok) {
          const page = await pageRes.json();
          setCurrentPage(page);
        } else {
          const pagesRes = await fetch('/api/pages');
          const pages = await pagesRes.json();
          const home = pages.find((p: { slug: string }) => p.slug === 'home') || pages[0];
          if (home) setCurrentPage(home);
        }
      } catch (err) {
        console.error('Failed to initialize:', err);
      } finally {
        setIsLoading(false);
        setInitialized(true);
      }
    }
    initData();
  }, [setCurrentPage, setIsLoading]);

  useEffect(() => {
    async function loadSiteData() {
      try {
        const [configRes, statsRes, articlesRes] = await Promise.all([
          fetch('/api/site-config'),
          fetch('/api/stats'),
          fetch('/api/articles?status=published&pageSize=6&sort=publishedAt&order=desc'),
        ]);

        if (configRes.ok) {
          const data = await configRes.json();
          setSiteConfig(data);
        }
        if (statsRes.ok) {
          const data = await statsRes.json();
          setStats(data);
        }
        setStatsLoading(false);

        if (articlesRes.ok) {
          const data = await articlesRes.json();
          setLatestArticles(data.data || []);
        }
        setArticlesLoading(false);
      } catch {
        setStatsLoading(false);
        setArticlesLoading(false);
      }
    }
    loadSiteData();
  }, []);

  const siteName = siteConfig.site_name || '智领科技';
  const siteDescription = siteConfig.site_description || '我们致力于为企业提供最前沿的数字化解决方案，通过创新技术和专业服务，助力企业实现数字化转型与业务增长。';

  if (!initialized || isLoading) {
    return (
      <div className="min-h-screen flex flex-col items-center justify-center bg-background">
        <motion.div
          animate={{ rotate: 360 }}
          transition={{ repeat: Infinity, duration: 1, ease: 'linear' }}
        >
          <div className="w-12 h-12 rounded-xl bg-gradient-to-br from-emerald-500 to-teal-600 flex items-center justify-center">
            <span className="text-white font-bold text-lg">Z</span>
          </div>
        </motion.div>
        <p className="mt-4 text-muted-foreground text-sm">加载中...</p>
      </div>
    );
  }

  const hasBlocks = currentPage?.blocks && currentPage.blocks.length > 0;

  return (
    <div className="min-h-screen flex flex-col">
      <SiteHeader />
      <main className="flex-1">
        {/* Hero Section */}
        <section className="relative overflow-hidden">
          {/* Gradient Background */}
          <div className="absolute inset-0 bg-gradient-to-br from-emerald-600 via-teal-600 to-emerald-700" />
          {/* Animated Pattern Overlay */}
          <div className="absolute inset-0 opacity-10">
            <div className="absolute inset-0" style={{
              backgroundImage: `radial-gradient(circle at 25% 25%, white 1px, transparent 1px),
                               radial-gradient(circle at 75% 75%, white 1px, transparent 1px)`,
              backgroundSize: '50px 50px',
            }} />
          </div>
          {/* Decorative Grid Pattern Overlay */}
          <div className="absolute inset-0 grid-pattern opacity-60" />

          {/* Floating Orbs with parallax-style float animation */}
          <div className="absolute top-20 left-10 w-72 h-72 bg-white/5 rounded-full blur-3xl animate-float-slow" />
          <div className="absolute bottom-10 right-20 w-96 h-96 bg-teal-300/10 rounded-full blur-3xl animate-float" />
          <div className="absolute top-40 right-40 w-48 h-48 bg-emerald-300/10 rounded-full blur-2xl animate-float-fast" />

          <div className="relative max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-20 md:py-32 lg:py-40">
            <motion.div
              initial={{ opacity: 0, y: 30 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.8, ease: 'easeOut' }}
              className="text-center"
            >
              <motion.div
                initial={{ opacity: 0, scale: 0.8 }}
                animate={{ opacity: 1, scale: 1 }}
                transition={{ delay: 0.2, duration: 0.5 }}
                className="inline-flex items-center gap-2 px-4 py-1.5 rounded-full bg-white/10 backdrop-blur-sm border border-white/20 text-white/90 text-sm mb-8"
              >
                <Sparkles className="h-4 w-4" />
                <span>欢迎来到 {siteName}</span>
              </motion.div>

              <motion.h1
                initial={{ opacity: 0, y: 20 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ delay: 0.3, duration: 0.6 }}
                className="text-4xl md:text-5xl lg:text-6xl font-bold text-white mb-6 tracking-tight"
              >
                {siteName}
              </motion.h1>

              <motion.p
                initial={{ opacity: 0, y: 20 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ delay: 0.4, duration: 0.6 }}
                className="text-lg md:text-xl text-white/80 max-w-2xl mx-auto mb-10 leading-relaxed"
              >
                {siteDescription}
              </motion.p>

              <motion.div
                initial={{ opacity: 0, y: 20 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ delay: 0.5, duration: 0.6 }}
                className="flex flex-col sm:flex-row items-center justify-center gap-4"
              >
                <Link href="/blog">
                  <Button size="lg" className="gradient-border bg-white text-emerald-700 hover:bg-white/90 font-semibold px-8 h-12 text-base shadow-lg shadow-black/10">
                    <BookOpen className="h-5 w-5 mr-2" />
                    浏览博客
                  </Button>
                </Link>
                <Link href="#features">
                  <Button size="lg" variant="outline" className="gradient-border border-white/30 text-white hover:bg-white/10 backdrop-blur-sm px-8 h-12 text-base">
                    了解更多
                    <ChevronRight className="h-4 w-4 ml-1" />
                  </Button>
                </Link>
              </motion.div>
            </motion.div>
          </div>

          {/* Bottom Wave */}
          <div className="absolute bottom-0 left-0 right-0">
            <svg viewBox="0 0 1440 60" fill="none" xmlns="http://www.w3.org/2000/svg" className="w-full">
              <path d="M0 60V20C240 50 480 0 720 20C960 40 1200 10 1440 30V60H0Z" className="fill-background" />
            </svg>
          </div>
        </section>

        {/* Stats Section */}
        <section className="py-12 md:py-16">
          <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
            <motion.div
              variants={containerVariants}
              initial="hidden"
              whileInView="visible"
              viewport={{ once: true, margin: '-50px' }}
              className="grid grid-cols-2 md:grid-cols-4 gap-4 md:gap-6"
            >
              {[
                { icon: FileText, label: '文章数', value: stats.articleCount, color: 'text-emerald-600 dark:text-emerald-400' },
                { icon: FolderOpen, label: '分类数', value: stats.categoryCount, color: 'text-teal-600 dark:text-teal-400' },
                { icon: Tag, label: '标签数', value: stats.tagCount, color: 'text-amber-600 dark:text-amber-400' },
                { icon: Activity, label: '实时数据', value: stats.totalVisits, color: 'text-rose-600 dark:text-rose-400', live: true },
              ].map((stat) => (
                <motion.div key={stat.label} variants={itemVariants}>
                  <Card className="glass border-border/30 hover:shadow-lg transition-all duration-300 text-center group">
                    <CardContent className="p-5 md:p-6">
                      <div className="relative inline-block">
                        <stat.icon className={`h-7 w-7 mx-auto mb-3 ${stat.color} group-hover:scale-110 transition-transform duration-300`} />
                        {stat.live && (
                          <span className="absolute -top-1 -right-2 flex h-2.5 w-2.5">
                            <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-emerald-400 opacity-75" />
                            <span className="relative inline-flex rounded-full h-2.5 w-2.5 bg-emerald-500" />
                          </span>
                        )}
                      </div>
                      {statsLoading ? (
                        <div className="shimmer h-8 w-16 mx-auto mb-1 rounded" />
                      ) : (
                        <p className="text-2xl md:text-3xl font-bold">{stat.value.toLocaleString()}</p>
                      )}
                      <p className="text-sm text-muted-foreground mt-1">{stat.label}</p>
                    </CardContent>
                  </Card>
                </motion.div>
              ))}
            </motion.div>
          </div>
        </section>

        {/* Page Builder Blocks (if any) */}
        {hasBlocks && (
          <section className="py-8">
            <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
              <AnimatePresence>
                {currentPage.blocks.map((block) => (
                  <motion.div
                    key={block.id}
                    initial={{ opacity: 0 }}
                    animate={{ opacity: 1 }}
                    transition={{ duration: 0.3 }}
                  >
                    {renderBlock(block)}
                  </motion.div>
                ))}
              </AnimatePresence>
            </div>
          </section>
        )}

        {/* Latest Articles Section */}
        <section className="py-12 md:py-16 bg-muted/20">
          <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
            <motion.div
              initial={{ opacity: 0, y: 20 }}
              whileInView={{ opacity: 1, y: 0 }}
              viewport={{ once: true, margin: '-50px' }}
              transition={{ duration: 0.5 }}
            >
              <div className="flex items-center justify-between mb-8">
                <div>
                  <h2 className="text-2xl md:text-3xl font-bold">最新文章</h2>
                  <p className="text-muted-foreground mt-1">探索最新发布的技术分享与思考</p>
                </div>
                <Link href="/blog">
                  <Button variant="outline" size="sm" className="hidden sm:flex gap-1.5">
                    查看全部 <ArrowRight className="h-4 w-4" />
                  </Button>
                </Link>
              </div>
            </motion.div>

            {articlesLoading ? (
              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4 md:gap-6">
                {[1, 2, 3].map((i) => (
                  <Card key={i} className="border-border/50">
                    <Skeleton className="aspect-video rounded-t-lg" />
                    <CardContent className="p-4 md:p-5 space-y-3">
                      <Skeleton className="h-4 w-1/3" />
                      <Skeleton className="h-5 w-3/4" />
                      <Skeleton className="h-3 w-full" />
                      <Skeleton className="h-3 w-2/3" />
                      <div className="flex justify-between pt-2">
                        <Skeleton className="h-3 w-20" />
                        <Skeleton className="h-3 w-16" />
                      </div>
                    </CardContent>
                  </Card>
                ))}
              </div>
            ) : latestArticles.length === 0 ? (
              <Card className="border-border/50">
                <CardContent className="py-16 text-center">
                  <Edit3 className="h-12 w-12 mx-auto text-muted-foreground/30 mb-4" />
                  <p className="text-lg font-medium text-muted-foreground">暂无文章</p>
                  <p className="text-sm text-muted-foreground mt-1">还没有发布任何文章，敬请期待</p>
                </CardContent>
              </Card>
            ) : (
              <motion.div
                variants={containerVariants}
                initial="hidden"
                whileInView="visible"
                viewport={{ once: true, margin: '-50px' }}
                className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4 md:gap-6"
              >
                {latestArticles.map((article) => (
                  <motion.div key={article.id} variants={itemVariants}>
                    <Link href={`/blog/${article.slug}`}>
                      <Card className="overflow-hidden hover:shadow-lg hover:-translate-y-0.5 transition-all duration-300 group h-full border-border/50">
                        <div className="aspect-video overflow-hidden">
                          {article.coverImage ? (
                            <img
                              src={article.coverImage}
                              alt={article.title}
                              className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-500"
                              loading="lazy"
                              onError={(e) => {
                                const target = e.target as HTMLImageElement;
                                target.style.display = 'none';
                                const parent = target.parentElement;
                                if (parent) {
                                  parent.innerHTML = '<div class="w-full h-full bg-gradient-to-br from-emerald-500/10 to-teal-500/10 flex items-center justify-center"><svg class="w-10 h-10 text-emerald-500/40" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path stroke-linecap="round" stroke-linejoin="round" stroke-width="1.5" d="M4 16l4.586-4.586a2 2 0 012.828 0L16 16m-2-2l1.586-1.586a2 2 0 012.828 0L20 14m-6-6h.01M6 20h12a2 2 0 002-2V6a2 2 0 00-2-2H6a2 2 0 00-2 2v12a2 2 0 002 2z"/></svg></div>';
                                }
                              }}
                            />
                          ) : (
                            <div className="w-full h-full bg-gradient-to-br from-emerald-500/10 to-teal-500/10 flex items-center justify-center">
                              <BookOpen className="h-10 w-10 text-emerald-500/40" />
                            </div>
                          )}
                        </div>
                        <CardContent className="p-4 md:p-5">
                          <div className="flex items-center gap-2 mb-2 flex-wrap">
                            {article.category && (
                              <Badge variant="outline" className="text-[10px] text-emerald-600 dark:text-emerald-400 border-emerald-500/30">
                                {article.category.name}
                              </Badge>
                            )}
                            {article.tags?.slice(0, 2).map((tag) => (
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
                            <span className="flex items-center gap-1">
                              <Calendar className="h-3 w-3" />
                              {format(new Date(article.publishedAt || article.createdAt), 'yyyy-MM-dd')}
                            </span>
                            <span className="flex items-center gap-1">
                              <Eye className="h-3 w-3" />
                              {article.views}
                            </span>
                          </div>
                        </CardContent>
                      </Card>
                    </Link>
                  </motion.div>
                ))}
              </motion.div>
            )}

            <div className="mt-6 text-center sm:hidden">
              <Link href="/blog">
                <Button variant="outline" className="gap-1.5">
                  查看全部文章 <ArrowRight className="h-4 w-4" />
                </Button>
              </Link>
            </div>
          </div>
        </section>

        {/* Features Section */}
        <section id="features" className="py-16 md:py-24">
          <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
            <motion.div
              initial={{ opacity: 0, y: 20 }}
              whileInView={{ opacity: 1, y: 0 }}
              viewport={{ once: true, margin: '-50px' }}
              transition={{ duration: 0.5 }}
              className="text-center mb-12"
            >
              <Badge className="mb-4 bg-emerald-500/10 text-emerald-600 dark:text-emerald-400 border-emerald-500/20">
                <Sparkles className="h-3 w-3 mr-1" /> 平台特性
              </Badge>
              <h2 className="text-2xl md:text-4xl font-bold mb-4">强大的功能特性</h2>
              <p className="text-muted-foreground max-w-2xl mx-auto text-base md:text-lg">
                集内容管理、AI 智能、安全防护于一体的现代化 CMS 平台
              </p>
            </motion.div>

            <div
              className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4 md:gap-6"
            >
              {features.map((feature, idx) => (
                <motion.div key={feature.title} custom={idx} variants={featureVariants} initial="hidden" whileInView="visible" viewport={{ once: true }}>
                  <Card className="h-full border-border/50 hover:shadow-xl hover:-translate-y-1.5 transition-all duration-300 group cursor-default">
                    <CardContent className="p-6">
                      <div className={`w-12 h-12 rounded-xl bg-gradient-to-br ${feature.color} flex items-center justify-center mb-4 group-hover:scale-110 transition-transform duration-300`}>
                        <feature.icon className="h-6 w-6 text-white" />
                      </div>
                      <h3 className="text-lg font-bold mb-2">{feature.title}</h3>
                      <p className="text-sm text-muted-foreground leading-relaxed">{feature.desc}</p>
                    </CardContent>
                  </Card>
                </motion.div>
              ))}
            </div>
          </div>
        </section>

        {/* CTA Section */}
        <section className="py-16 md:py-20 bg-muted/20">
          <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
            <motion.div
              initial={{ opacity: 0, y: 20 }}
              whileInView={{ opacity: 1, y: 0 }}
              viewport={{ once: true, margin: '-50px' }}
              transition={{ duration: 0.5 }}
            >
              <Card className="relative overflow-hidden border-0">
                <div className="absolute inset-0 animated-gradient-bg" />
                <div className="absolute top-0 right-0 w-64 h-64 bg-white/5 rounded-full blur-3xl -translate-y-1/2 translate-x-1/2 animate-float-slow" />
                <div className="absolute bottom-0 left-0 w-48 h-48 bg-teal-300/10 rounded-full blur-2xl translate-y-1/2 -translate-x-1/2 animate-float" />

                <CardContent className="relative p-8 md:p-12 lg:p-16 text-center">
                  <h2 className="text-2xl md:text-3xl lg:text-4xl font-bold text-white mb-4">
                    开始探索精彩内容
                  </h2>
                  <p className="text-white/80 max-w-xl mx-auto mb-8 text-base md:text-lg">
                    发现更多技术洞察、产品思考与行业趋势，与我们一起探索数字化的未来
                  </p>
                  <div className="flex flex-col sm:flex-row items-center justify-center gap-4">
                    <Link href="/blog">
                      <Button size="lg" className="bg-white text-emerald-700 hover:bg-white/90 font-semibold px-8 h-12 shadow-lg shadow-black/10">
                        <BookOpen className="h-5 w-5 mr-2" />
                        浏览博客
                      </Button>
                    </Link>
                    <Link href="/moments">
                      <Button size="lg" variant="outline" className="border-white/30 text-white hover:bg-white/10 backdrop-blur-sm px-8 h-12">
                        <Clock className="h-5 w-5 mr-2" />
                        生活瞬间
                      </Button>
                    </Link>
                  </div>
                </CardContent>
              </Card>
            </motion.div>
          </div>
        </section>
      </main>
      <SiteFooter />
    </div>
  );
}
