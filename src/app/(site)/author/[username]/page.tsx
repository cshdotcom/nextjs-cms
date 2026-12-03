'use client';

import { useEffect, useState, useCallback } from 'react';
import { useParams } from 'next/navigation';
import { SiteHeader } from '@/components/preview/site-header';
import { SiteFooter } from '@/components/preview/site-footer';
import { Card, CardContent } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Avatar, AvatarFallback, AvatarImage } from '@/components/ui/avatar';
import {
  Breadcrumb, BreadcrumbList, BreadcrumbItem, BreadcrumbLink,
  BreadcrumbSeparator, BreadcrumbPage,
} from '@/components/ui/breadcrumb';
import { motion } from 'framer-motion';
import {
  User, BookOpen, Eye, Calendar, Heart, Globe, Github, Twitter,
  MessageCircle, ExternalLink, ArrowLeft, PenLine, Bookmark,
  ChevronLeft, ChevronRight, Mail, Home, Clock, Sparkles, Activity,
} from 'lucide-react';
import Link from 'next/link';
import { format } from 'date-fns';

interface AuthorData {
  author: {
    id: string;
    username: string;
    name: string;
    avatar: string | null;
    bio: string | null;
    website: string | null;
    socialGithub: string | null;
    socialTwitter: string | null;
    socialWechat: string | null;
    socialWeibo: string | null;
    email: string | null;
    role: string;
    createdAt: string;
  };
  articles: {
    id: string;
    slug: string;
    title: string;
    subtitle?: string;
    excerpt?: string;
    coverImage?: string;
    views: number;
    likes: number;
    publishedAt?: string;
    createdAt: string;
    category?: { id: string; name: string; slug: string } | null;
    tags?: { id: string; name: string; slug: string; color?: string }[];
    _count?: { comments: number };
  }[];
  stats: {
    articleCount: number;
    totalViews: number;
    bookmarkCount: number;
  };
  pagination: {
    page: number;
    pageSize: number;
    total: number;
    totalPages: number;
  };
}

const roleLabels: Record<string, { label: string; color: string }> = {
  superadmin: { label: '超级管理员', color: 'bg-amber-500/10 text-amber-600 dark:text-amber-400 border-amber-500/20' },
  admin: { label: '管理员', color: 'bg-emerald-500/10 text-emerald-600 dark:text-emerald-400 border-emerald-500/20' },
  editor: { label: '编辑', color: 'bg-blue-500/10 text-blue-600 dark:text-blue-400 border-blue-500/20' },
  author: { label: '作者', color: 'bg-purple-500/10 text-purple-600 dark:text-purple-400 border-purple-500/20' },
};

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

export default function AuthorPage() {
  const params = useParams();
  const username = params.username as string;
  const [data, setData] = useState<AuthorData | null>(null);
  const [loading, setLoading] = useState(true);
  const [notFound, setNotFound] = useState(false);
  const [currentPage, setCurrentPage] = useState(1);

  const fetchAuthor = useCallback(async (page = 1) => {
    try {
      const res = await fetch(`/api/authors/${username}?page=${page}&pageSize=12`);
      if (res.ok) {
        const result = await res.json();
        setData(result);
        setCurrentPage(page);
      } else if (res.status === 404) {
        setNotFound(true);
      }
    } catch {
      setNotFound(true);
    } finally {
      setLoading(false);
    }
  }, [username]);

  useEffect(() => {
    if (username) fetchAuthor(1);
  }, [username, fetchAuthor]);

  if (loading) {
    return (
      <div className="min-h-screen flex flex-col bg-background">
        <SiteHeader />
        <main className="flex-1 flex items-center justify-center">
          <motion.div
            animate={{ rotate: 360 }}
            transition={{ repeat: Infinity, duration: 1, ease: 'linear' }}
          >
            <div className="w-10 h-10 rounded-xl bg-gradient-to-br from-emerald-500 to-teal-600 flex items-center justify-center">
              <span className="text-white font-bold">Z</span>
            </div>
          </motion.div>
        </main>
        <SiteFooter />
      </div>
    );
  }

  if (notFound || !data) {
    return (
      <div className="min-h-screen flex flex-col bg-background">
        <SiteHeader />
        <main className="flex-1 flex items-center justify-center">
          <div className="text-center py-20">
            <User className="h-16 w-16 mx-auto text-muted-foreground/20 mb-4" />
            <h1 className="text-2xl font-bold mb-2">作者不存在</h1>
            <p className="text-muted-foreground mb-6">未找到该作者的信息</p>
            <Link href="/">
              <Button variant="outline" className="gap-2">
                <ArrowLeft className="h-4 w-4" />返回首页
              </Button>
            </Link>
          </div>
        </main>
        <SiteFooter />
      </div>
    );
  }

  const { author, articles, stats, pagination } = data;
  const displayName = author.name || author.username;
  const roleInfo = roleLabels[author.role] || roleLabels.author;
  const initials = displayName.slice(0, 2).toUpperCase();
  const joinDate = author.createdAt ? format(new Date(author.createdAt), 'yyyy年MM月') : '';

  return (
    <div className="min-h-screen flex flex-col bg-background">
      <SiteHeader />
      <main className="flex-1">
        {/* Hero / Profile Section */}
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
          <div className="absolute top-10 right-20 w-48 h-48 bg-white/5 rounded-full blur-3xl animate-float-slow" />
          <div className="absolute bottom-5 left-10 w-64 h-64 bg-teal-300/10 rounded-full blur-3xl animate-float" />

          <div className="relative max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-12 md:py-20">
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
                    <BreadcrumbPage className="text-white font-medium">{displayName}</BreadcrumbPage>
                  </BreadcrumbItem>
                </BreadcrumbList>
              </Breadcrumb>

              {/* Profile Card */}
              <div className="flex flex-col md:flex-row items-center gap-6 md:gap-8">
                {/* Avatar */}
                <Avatar className="w-24 h-24 md:w-32 md:h-32 border-4 border-white/20 shadow-xl">
                  {author.avatar ? (
                    <AvatarImage src={author.avatar} alt={displayName} />
                  ) : null}
                  <AvatarFallback className="bg-gradient-to-br from-emerald-500 to-teal-600 text-white font-bold text-3xl md:text-4xl">
                    {initials}
                  </AvatarFallback>
                </Avatar>

                {/* Info */}
                <div className="text-center md:text-left flex-1">
                  <div className="flex items-center gap-3 justify-center md:justify-start mb-2">
                    <h1 className="text-2xl md:text-4xl font-bold text-white">{displayName}</h1>
                    <Badge variant="outline" className={`text-xs ${roleInfo.color} bg-white/10 backdrop-blur-sm`}>
                      {roleInfo.label}
                    </Badge>
                  </div>
                  <p className="text-sm text-white/60 mb-3">@{author.username}</p>
                  {author.bio && (
                    <p className="text-white/80 max-w-xl leading-relaxed mb-4 line-clamp-3">
                      {author.bio}
                    </p>
                  )}
                  {joinDate && (
                    <p className="text-white/50 text-sm mb-4 flex items-center gap-1.5 justify-center md:justify-start">
                      <Calendar className="h-3.5 w-3.5" /> 加入于 {joinDate}
                    </p>
                  )}

                  {/* Stats */}
                  <div className="flex items-center gap-6 justify-center md:justify-start mb-4">
                    <div className="text-center">
                      <p className="text-xl md:text-2xl font-bold text-white">{stats.articleCount}</p>
                      <p className="text-xs text-white/60">文章</p>
                    </div>
                    <div className="w-px h-8 bg-white/20" />
                    <div className="text-center">
                      <p className="text-xl md:text-2xl font-bold text-white">{stats.totalViews.toLocaleString()}</p>
                      <p className="text-xs text-white/60">阅读量</p>
                    </div>
                    <div className="w-px h-8 bg-white/20" />
                    <div className="text-center">
                      <p className="text-xl md:text-2xl font-bold text-white">{stats.bookmarkCount}</p>
                      <p className="text-xs text-white/60">收藏</p>
                    </div>
                  </div>

                  {/* Social Links */}
                  <div className="flex items-center gap-2 justify-center md:justify-start flex-wrap">
                    {author.website && (
                      <a href={author.website} target="_blank" rel="noopener noreferrer"
                        className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-white/10 backdrop-blur-sm border border-white/20 text-sm text-white/80 hover:text-white hover:border-white/40 transition-colors">
                        <Globe className="h-3.5 w-3.5" />网站
                      </a>
                    )}
                    {author.socialGithub && (
                      <a href={author.socialGithub} target="_blank" rel="noopener noreferrer"
                        className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-white/10 backdrop-blur-sm border border-white/20 text-sm text-white/80 hover:text-white hover:border-white/40 transition-colors">
                        <Github className="h-3.5 w-3.5" />GitHub
                      </a>
                    )}
                    {author.socialTwitter && (
                      <a href={author.socialTwitter} target="_blank" rel="noopener noreferrer"
                        className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-white/10 backdrop-blur-sm border border-white/20 text-sm text-white/80 hover:text-white hover:border-white/40 transition-colors">
                        <Twitter className="h-3.5 w-3.5" />Twitter
                      </a>
                    )}
                    {author.socialWechat && (
                      <span
                        className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-white/10 backdrop-blur-sm border border-white/20 text-sm text-white/80"
                        title={`微信: ${author.socialWechat}`}
                      >
                        <MessageCircle className="h-3.5 w-3.5" />微信
                      </span>
                    )}
                    {author.socialWeibo && (
                      <a href={author.socialWeibo} target="_blank" rel="noopener noreferrer"
                        className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-white/10 backdrop-blur-sm border border-white/20 text-sm text-white/80 hover:text-white hover:border-white/40 transition-colors">
                        <ExternalLink className="h-3.5 w-3.5" />微博
                      </a>
                    )}
                    {author.email && (
                      <a href={`mailto:${author.email}`}
                        className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-white/10 backdrop-blur-sm border border-white/20 text-sm text-white/80 hover:text-white hover:border-white/40 transition-colors">
                        <Mail className="h-3.5 w-3.5" />邮箱
                      </a>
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

        {/* Recent Activity Section */}
        {articles.length > 0 && (
          <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-6">
            <h2 className="text-lg font-bold mb-4 flex items-center gap-2">
              <Activity className="h-5 w-5 text-emerald-500" />
              最近动态
            </h2>
            <div className="flex items-center gap-3 overflow-x-auto pb-2 scrollbar-none">
              {articles.slice(0, 5).map(article => (
                <Link key={article.id} href={`/blog/${article.slug}`} className="shrink-0">
                  <Card className="hover:shadow-md transition-all group border-border/60 w-56">
                    {article.coverImage ? (
                      <div className="aspect-[16/10] overflow-hidden rounded-t-lg">
                        <img src={article.coverImage} alt="" className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-300" loading="lazy" />
                      </div>
                    ) : (
                      <div className="aspect-[16/10] bg-gradient-to-br from-emerald-500/5 to-teal-500/5 flex items-center justify-center rounded-t-lg">
                        <BookOpen className="h-5 w-5 text-emerald-500/30" />
                      </div>
                    )}
                    <CardContent className="p-3">
                      <h4 className="text-xs font-medium line-clamp-2 group-hover:text-emerald-600 dark:group-hover:text-emerald-400 transition-colors">
                        {article.title}
                      </h4>
                      <p className="text-[10px] text-muted-foreground mt-1">
                        {format(new Date(article.publishedAt || article.createdAt), 'yyyy-MM-dd')}
                      </p>
                    </CardContent>
                  </Card>
                </Link>
              ))}
            </div>
          </section>
        )}

        {/* Articles Section */}
        <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8 md:py-12">
          <h2 className="text-lg font-bold mb-6 flex items-center gap-2">
            <PenLine className="h-5 w-5 text-emerald-500" />
            发表的文章
            <span className="text-sm font-normal text-muted-foreground">({stats.articleCount})</span>
          </h2>

          {articles.length === 0 ? (
            <motion.div
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              className="text-center py-16"
            >
              <div className="w-20 h-20 mx-auto mb-6 rounded-2xl bg-emerald-500/10 flex items-center justify-center">
                <BookOpen className="h-10 w-10 text-emerald-500/40" />
              </div>
              <p className="text-lg font-medium text-muted-foreground">暂无文章</p>
              <p className="text-sm text-muted-foreground mt-1">该作者还没有发布文章</p>
            </motion.div>
          ) : (
            <>
              <motion.div
                variants={containerVariants}
                initial="hidden"
                animate="visible"
                key={currentPage}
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
                              <span className="flex items-center gap-1">
                                <Calendar className="h-3 w-3" />
                                {format(new Date(article.publishedAt || article.createdAt), 'yyyy-MM-dd')}
                              </span>
                              <div className="flex items-center gap-2">
                                <span className="flex items-center gap-0.5"><Clock className="h-3 w-3" />{readingTime(article.excerpt)}</span>
                                <span className="flex items-center gap-0.5"><Eye className="h-3 w-3" />{article.views}</span>
                                <span className="flex items-center gap-0.5"><Heart className="h-3 w-3" />{article.likes}</span>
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
              {pagination.totalPages > 1 && (
                <div className="flex items-center justify-center gap-2 mt-8 md:mt-12">
                  <Button
                    variant="outline"
                    size="sm"
                    disabled={currentPage <= 1}
                    onClick={() => fetchAuthor(currentPage - 1)}
                    className="gap-1"
                  >
                    <ChevronLeft className="h-4 w-4" />上一页
                  </Button>
                  <div className="flex items-center gap-1">
                    {Array.from({ length: Math.min(pagination.totalPages, 7) }, (_, i) => {
                      let pageNum: number;
                      if (pagination.totalPages <= 7) {
                        pageNum = i + 1;
                      } else if (currentPage <= 4) {
                        pageNum = i + 1;
                      } else if (currentPage >= pagination.totalPages - 3) {
                        pageNum = pagination.totalPages - 6 + i;
                      } else {
                        pageNum = currentPage - 3 + i;
                      }
                      return (
                        <Button key={pageNum} variant={currentPage === pageNum ? 'default' : 'outline'} size="sm"
                          onClick={() => fetchAuthor(pageNum)}
                          className={currentPage === pageNum ? 'bg-emerald-600 hover:bg-emerald-700 text-white w-8 h-8' : 'w-8 h-8'}
                        >
                          {pageNum}
                        </Button>
                      );
                    })}
                  </div>
                  <Button
                    variant="outline"
                    size="sm"
                    disabled={currentPage >= pagination.totalPages}
                    onClick={() => fetchAuthor(currentPage + 1)}
                    className="gap-1"
                  >
                    下一页<ChevronRight className="h-4 w-4" />
                  </Button>
                </div>
              )}
            </>
          )}
        </section>
      </main>
      <SiteFooter />
    </div>
  );
}
