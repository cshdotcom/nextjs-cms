'use client';

import { useEffect, useState, useMemo } from 'react';
import { useParams, useRouter } from 'next/navigation';
import { useSession } from 'next-auth/react';
import { SiteHeader } from '@/components/preview/site-header';
import { SiteFooter } from '@/components/preview/site-footer';
import { SiteSidebar } from '@/components/preview/site-sidebar';
import { MarkdownRenderer } from '@/components/markdown/markdown-renderer';
import { ReadingProgressBar } from '@/components/reading-progress';
import { TocSidebar } from '@/components/toc-sidebar';
import { BookmarkToggle } from '@/components/bookmark-toggle';
import { CommentEditor } from '@/components/comment-editor';
import { CommentList } from '@/components/comment-list';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Card, CardContent } from '@/components/ui/card';
import { Separator } from '@/components/ui/separator';
import { Avatar, AvatarFallback, AvatarImage } from '@/components/ui/avatar';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';
import { motion, AnimatePresence } from 'framer-motion';
import {
  Calendar, Clock, Eye, ArrowLeft, Share2, MessageSquare,
  Lock, BookOpen, ChevronRight, LogIn, Users, Heart,
  Twitter, Link2, ChevronLeft, Copy, Check,
  Type, ArrowUp, Sparkles, ChevronDown,
} from 'lucide-react';
import Link from 'next/link';
import { format } from 'date-fns';
import { toast } from 'sonner';

interface ArticleData {
  id: string;
  slug: string;
  title: string;
  subtitle?: string;
  content: string;
  excerpt?: string;
  coverImage?: string;
  published: boolean;
  featured: boolean;
  allowComment: boolean;
  password?: string;
  passwordProtected?: boolean;
  accessRestricted?: boolean;
  accessLevel?: string;
  views: number;
  likes: number;
  aiSummary?: string;
  aiSummaryAt?: string;
  publishedAt?: string;
  createdAt: string;
  author?: { id: string; name?: string; username: string; avatar?: string; bio?: string };
  category?: { id: string; name: string; slug: string } | null;
  tags?: { id: string; name: string; slug: string; color?: string }[];
  comments?: CommentData[];
  customFields?: { key: string; value: string }[];
}

interface CommentData {
  id: string;
  content: string;
  authorName: string;
  authorEmail?: string;
  authorUrl?: string;
  admin?: { id: string; name: string; username: string; avatar?: string } | null;
  createdAt: string;
  replies?: CommentData[];
}

interface CommentSettings {
  autoApprove: boolean;
  requireLogin: boolean;
  allowMarkdown: boolean;
}

interface NeighborArticle {
  id: string;
  slug: string;
  title: string;
  coverImage?: string;
  publishedAt?: string;
  createdAt: string;
}

// Helper: count all replies recursively
function countReplies(comments: CommentData[]): number {
  let count = 0;
  for (const c of comments) {
    if (c.replies && c.replies.length > 0) {
      count += c.replies.length + countReplies(c.replies);
    }
  }
  return count;
}

// Helper: relative time string
function getRelativeTime(dateStr: string): string {
  const now = new Date();
  const date = new Date(dateStr);
  const diffMs = now.getTime() - date.getTime();
  const diffSeconds = Math.floor(diffMs / 1000);
  const diffMinutes = Math.floor(diffSeconds / 60);
  const diffHours = Math.floor(diffMinutes / 60);
  const diffDays = Math.floor(diffHours / 24);

  if (diffSeconds < 60) return '刚刚';
  if (diffMinutes < 60) return `${diffMinutes} 分钟前`;
  if (diffHours < 24) return `${diffHours} 小时前`;
  if (diffDays < 30) return `${diffDays} 天前`;
  return format(date, 'yyyy年MM月dd日');
}

export default function ArticleDetailPage() {
  const params = useParams();
  const slug = params.slug as string;
  const router = useRouter();
  const { data: session } = useSession();
  const [article, setArticle] = useState<ArticleData | null>(null);
  const [loading, setLoading] = useState(true);
  const [notFound, setNotFound] = useState(false);
  const [needsPassword, setNeedsPassword] = useState(false);
  const [accessRestricted, setAccessRestricted] = useState(false);
  const [accessLevel, setAccessLevel] = useState<string>('');
  const [passwordInput, setPasswordInput] = useState('');
  const [toc, setToc] = useState<{ id: string; text: string; level: number }[]>([]);
  const [activeHeading, setActiveHeading] = useState('');
  const [relatedArticles, setRelatedArticles] = useState<ArticleData[]>([]);
  const [submitting, setSubmitting] = useState(false);
  const [replyTo, setReplyTo] = useState<{ id: string; authorName: string } | null>(null);
  const [commentSettings, setCommentSettings] = useState<CommentSettings>({
    autoApprove: false,
    requireLogin: false,
    allowMarkdown: true,
  });
  const [comments, setComments] = useState<CommentData[]>([]);
  const [prevArticle, setPrevArticle] = useState<NeighborArticle | null>(null);
  const [nextArticle, setNextArticle] = useState<NeighborArticle | null>(null);
  const [linkCopied, setLinkCopied] = useState(false);
  const [liked, setLiked] = useState(false);
  const [likeCount, setLikeCount] = useState(0);
  const [likeAnimating, setLikeAnimating] = useState(false);
  const [commentSort, setCommentSort] = useState<'newest' | 'oldest'>('newest');
  const [showBackToTop, setShowBackToTop] = useState(false);
  const [aiSummaryOpen, setAiSummaryOpen] = useState(true);

  useEffect(() => {
    if (slug) fetchArticle();
  }, [slug]);

  useEffect(() => {
    // Fetch comment settings
    fetch('/api/comments/settings')
      .then(res => res.ok ? res.json() : null)
      .then(data => {
        if (data) setCommentSettings(data);
      })
      .catch(() => {});
  }, []);

  // Sync like state: count from article payload, liked from the likes API (auth users only)
  useEffect(() => {
    if (!article?.id) return;
    setLikeCount(article.likes || 0);
    if (session?.user) {
      fetch(`/api/likes?contentType=article&contentId=${article.id}`)
        .then(res => (res.ok ? res.json() : null))
        .then(data => {
          if (data) {
            setLiked(!!data.liked);
            if (typeof data.likes === 'number') setLikeCount(data.likes);
          }
        })
        .catch(() => {});
    } else {
      setLiked(false);
    }
  }, [article?.id, session?.user]);

  // Back to top visibility
  useEffect(() => {
    const handleScroll = () => {
      setShowBackToTop(window.scrollY > 600);
    };
    window.addEventListener('scroll', handleScroll, { passive: true });
    return () => window.removeEventListener('scroll', handleScroll);
  }, []);

  const fetchArticle = async () => {
    try {
      const res = await fetch(`/api/articles/slug/${slug}`);
      if (!res.ok) {
        setNotFound(true);
        return;
      }
      const data = await res.json();

      if (data.passwordProtected) {
        setNeedsPassword(true);
        setArticle(data);
      } else if (data.accessRestricted) {
        setAccessRestricted(true);
        setAccessLevel(data.accessLevel || '');
        setArticle(data);
      } else {
        setArticle(data);
        setComments(data.comments || []);
      }
    } catch {
      setNotFound(true);
    } finally {
      setLoading(false);
    }
  };

  // Extract TOC from content headings
  useEffect(() => {
    if (!article?.content) return;
    const timer = setTimeout(() => {
      const headings = document.querySelectorAll(
        '.article-content h1, .article-content h2, .article-content h3, .article-content h4'
      );
      const items: { id: string; text: string; level: number }[] = [];
      headings.forEach((heading, idx) => {
        const text = heading.textContent?.trim() || '';
        const id = text.toLowerCase().replace(/[^\w\u4e00-\u9fa5]+/g, '-').replace(/^-+|-+$/g, '') || `heading-${idx}`;
        heading.id = id;
        const level = parseInt(heading.tagName[1]);
        items.push({ id, text, level });
      });
      setToc(items);
    }, 300);
    return () => clearTimeout(timer);
  }, [article?.content]);

  // Fetch related articles and neighbor articles
  useEffect(() => {
    if (!article?.id) return;

    // Related articles - fetch 5 to ensure 4 after filtering
    if (article.category?.id) {
      fetch(`/api/articles?status=published&categoryId=${article.category.id}&pageSize=5&sort=publishedAt&order=desc`)
        .then(res => res.json())
        .then(data => {
          const related = (data.data || []).filter((a: ArticleData) => a.id !== article.id).slice(0, 4);
          setRelatedArticles(related);
        })
        .catch(() => {});
    } else {
      // No category, fetch recent articles as related
      fetch(`/api/articles?status=published&pageSize=5&sort=publishedAt&order=desc`)
        .then(res => res.json())
        .then(data => {
          const related = (data.data || []).filter((a: ArticleData) => a.id !== article.id).slice(0, 4);
          setRelatedArticles(related);
        })
        .catch(() => {});
    }

    // Neighbor articles (prev/next)
    fetch(`/api/articles?status=published&pageSize=100&sort=publishedAt&order=desc`)
      .then(res => res.json())
      .then(data => {
        const all = data.data || [];
        const idx = all.findIndex((a: ArticleData) => a.id === article.id);
        if (idx > 0) setPrevArticle(all[idx - 1]);
        if (idx < all.length - 1) setNextArticle(all[idx + 1]);
      })
      .catch(() => {});
  }, [article?.id, article?.category?.id]);

  // Track active heading on scroll
  useEffect(() => {
    if (toc.length === 0) return;
    const observer = new IntersectionObserver(
      (entries) => {
        entries.forEach(entry => {
          if (entry.isIntersecting) {
            setActiveHeading(entry.target.id);
          }
        });
      },
      { rootMargin: '-80px 0px -70% 0px' }
    );
    const timer = setTimeout(() => {
      toc.forEach(h => {
        const el = document.getElementById(h.id);
        if (el) observer.observe(el);
      });
    }, 500);
    return () => { clearTimeout(timer); observer.disconnect(); };
  }, [toc]);

  const handlePasswordSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (passwordInput && article?.password && passwordInput === article.password) {
      setNeedsPassword(false);
    } else {
      toast.error('密码错误');
    }
  };

  const handleComment = async (data: {
    content: string;
    authorName: string;
    authorEmail: string;
    authorUrl?: string;
    parentId?: string;
  }) => {
    setSubmitting(true);
    try {
      const res = await fetch('/api/comments', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          ...data,
          articleId: article?.id,
        }),
      });
      if (res.ok) {
        const newComment = await res.json();
        if (newComment.status === 'approved') {
          toast.success('评论已发布');
          fetchArticle();
        } else if (newComment.status === 'pending') {
          toast.success('评论已提交，等待审核');
        } else if (newComment.status === 'spam') {
          toast.error('评论被识别为垃圾内容');
        }
        setReplyTo(null);
      } else {
        const errData = await res.json();
        toast.error(errData.error || '评论提交失败');
      }
    } catch {
      toast.error('评论提交失败');
    } finally {
      setSubmitting(false);
    }
  };

  const handleShare = async () => {
    if (navigator.share) {
      navigator.share({ title: article?.title, url: window.location.href });
    } else {
      await navigator.clipboard.writeText(window.location.href);
      toast.success('链接已复制到剪贴板');
    }
  };

  const handleCopyLink = async () => {
    await navigator.clipboard.writeText(window.location.href);
    setLinkCopied(true);
    toast.success('链接已复制');
    setTimeout(() => setLinkCopied(false), 2000);
  };

  const handleShareTwitter = () => {
    window.open(`https://twitter.com/intent/tweet?text=${encodeURIComponent(article?.title || '')}&url=${encodeURIComponent(window.location.href)}`, '_blank', 'width=600,height=400');
  };

  const handleHeadingClick = (id: string) => {
    document.getElementById(id)?.scrollIntoView({ behavior: 'smooth' });
  };

  const handleLike = async () => {
    if (!article?.id) return;
    // Likes are stored per-user in DB; guests must sign in
    if (!session?.user) {
      toast('登录后点赞', {
        description: '请先登录再为这篇文章点赞',
        action: {
          label: '去登录',
          onClick: () => router.push(`/login?callbackUrl=${encodeURIComponent(window.location.pathname)}`),
        },
      });
      return;
    }

    const wasLiked = liked;
    // Optimistic update
    setLiked(!wasLiked);
    setLikeCount(prev => (wasLiked ? Math.max(0, prev - 1) : prev + 1));
    if (!wasLiked) {
      setLikeAnimating(true);
      setTimeout(() => setLikeAnimating(false), 400);
    }

    try {
      const res = await fetch('/api/likes/toggle', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ contentType: 'article', contentId: article.id }),
      });
      if (res.ok) {
        const data = await res.json();
        setLiked(!!data.liked);
        if (typeof data.likes === 'number') setLikeCount(data.likes);
      } else {
        // Revert optimistic update on failure
        setLiked(wasLiked);
        setLikeCount(prev => (wasLiked ? prev + 1 : Math.max(0, prev - 1)));
        if (res.status === 401) {
          toast.error('登录已过期，请重新登录');
        } else {
          toast.error('点赞失败，请稍后重试');
        }
      }
    } catch {
      setLiked(wasLiked);
      setLikeCount(prev => (wasLiked ? prev + 1 : Math.max(0, prev - 1)));
      toast.error('网络错误，点赞失败');
    }
  };

  const readingTime = (content?: string) => {
    if (!content) return '1 分钟';
    const minutes = Math.max(1, Math.ceil(content.length / 500));
    return `${minutes} 分钟`;
  };

  const wordCount = (content?: string) => {
    if (!content) return 0;
    return content.replace(/<[^>]*>/g, '').length;
  };

  // Sort comments
  const sortedComments = useMemo(() => {
    const sorted = [...comments];
    if (commentSort === 'newest') {
      sorted.sort((a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime());
    } else {
      sorted.sort((a, b) => new Date(a.createdAt).getTime() - new Date(b.createdAt).getTime());
    }
    return sorted;
  }, [comments, commentSort]);

  // Total comment count including replies
  const totalCommentCount = useMemo(() => {
    return comments.length + countReplies(comments);
  }, [comments]);

  // Logged-in user info
  const isLoggedIn = !!session?.user;
  const userName = session?.user?.name || '';
  const userEmail = (session?.user as { email?: string })?.email || '';

  // Content animation variants for staggered paragraphs
  const contentVariants = {
    hidden: { opacity: 0, y: 20 },
    visible: (i: number) => ({
      opacity: 1,
      y: 0,
      transition: { delay: i * 0.06, duration: 0.5, ease: 'easeOut' },
    }),
  };

  if (loading) {
    return (
      <div className="min-h-screen flex flex-col items-center justify-center bg-background">
        <div className="animate-spin w-10 h-10 border-2 border-emerald-500 border-t-transparent rounded-full" />
        <p className="mt-4 text-muted-foreground text-sm">加载中...</p>
      </div>
    );
  }

  if (notFound || !article) {
    return (
      <div className="min-h-screen flex flex-col">
        <SiteHeader />
        <div className="flex-1 flex flex-col items-center justify-center py-32 text-center">
          <BookOpen className="h-12 w-12 text-muted-foreground/30 mb-4" />
          <h2 className="text-2xl font-bold mb-2">文章未找到</h2>
          <p className="text-muted-foreground mb-6">您访问的文章不存在或尚未发布</p>
          <Link href="/blog"><Button className="bg-emerald-600 hover:bg-emerald-700 text-white">返回博客</Button></Link>
        </div>
        <SiteFooter />
      </div>
    );
  }

  // Password-protected view
  if (needsPassword) {
    return (
      <div className="min-h-screen flex flex-col">
        <SiteHeader />
        <div className="flex-1 flex flex-col items-center justify-center py-32">
          <motion.div initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} className="max-w-sm w-full mx-auto p-6">
            <div className="text-center mb-6">
              <Lock className="h-10 w-10 mx-auto text-emerald-500 mb-3" />
              <h2 className="text-xl font-bold">{article.title}</h2>
              <p className="text-sm text-muted-foreground mt-1">这篇文章需要密码访问</p>
            </div>
            <form onSubmit={handlePasswordSubmit} className="space-y-4">
              <Input type="password" value={passwordInput} onChange={e => setPasswordInput(e.target.value)} placeholder="请输入访问密码" className="text-center" />
              <Button type="submit" className="w-full bg-emerald-600 hover:bg-emerald-700 text-white">解锁文章</Button>
            </form>
          </motion.div>
        </div>
        <SiteFooter />
      </div>
    );
  }

  // Access restricted view
  if (accessRestricted) {
    return (
      <div className="min-h-screen flex flex-col">
        <SiteHeader />
        <div className="flex-1 flex flex-col items-center justify-center py-32">
          <motion.div initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} className="max-w-sm w-full mx-auto p-6 text-center">
            {accessLevel === 'login_required' ? (
              <>
                <LogIn className="h-10 w-10 mx-auto text-emerald-500 mb-3" />
                <h2 className="text-xl font-bold">需要登录</h2>
                <p className="text-sm text-muted-foreground mt-1 mb-6">这篇文章需要登录后才能查看</p>
                <Link href="/login">
                  <Button className="bg-emerald-600 hover:bg-emerald-700 text-white gap-2">
                    <LogIn className="h-4 w-4" />登录
                  </Button>
                </Link>
              </>
            ) : accessLevel === 'user_group' ? (
              <>
                <Users className="h-10 w-10 mx-auto text-emerald-500 mb-3" />
                <h2 className="text-xl font-bold">权限不足</h2>
                <p className="text-sm text-muted-foreground mt-1 mb-6">这篇文章仅限特定用户组查看</p>
                <Link href="/login">
                  <Button className="bg-emerald-600 hover:bg-emerald-700 text-white gap-2">
                    <LogIn className="h-4 w-4" />登录
                  </Button>
                </Link>
              </>
            ) : (
              <>
                <Lock className="h-10 w-10 mx-auto text-emerald-500 mb-3" />
                <h2 className="text-xl font-bold">内容受限</h2>
                <p className="text-sm text-muted-foreground mt-1">您没有权限查看此内容</p>
              </>
            )}
          </motion.div>
        </div>
        <SiteFooter />
      </div>
    );
  }

  return (
    <div className="min-h-screen flex flex-col bg-background">
      {/* Reading progress bar */}
      <ReadingProgressBar articleId={article.id} />

      <SiteHeader />
      <main className="flex-1">
        {/* Cover Hero with gradient overlay and title */}
        {article.coverImage && (
          <div className="relative w-full aspect-[21/9] md:aspect-[3/1] overflow-hidden">
            <img src={article.coverImage} alt={article.title} className="w-full h-full object-cover" onError={(e) => { (e.target as HTMLImageElement).closest('.relative')?.remove(); }} />
            {/* Gradient overlay: dark at bottom for title readability */}
            <div className="absolute inset-0 bg-gradient-to-t from-black/70 via-black/30 to-transparent" />
            {/* Title overlaid on cover image */}
            <div className="absolute bottom-0 left-0 right-0 p-6 md:p-10 lg:p-14">
              <div className="max-w-3xl">
                <AnimatePresence>
                  <motion.div
                    initial={{ opacity: 0, y: 30 }}
                    animate={{ opacity: 1, y: 0 }}
                    transition={{ duration: 0.6, ease: 'easeOut' }}
                  >
                    {/* Category & Tags on cover */}
                    <div className="flex items-center gap-2 flex-wrap mb-3">
                      {article.category && (
                        <Badge className="bg-emerald-500/20 text-emerald-300 border-emerald-500/30 backdrop-blur-sm">{article.category.name}</Badge>
                      )}
                      {article.featured && <Badge className="bg-amber-500/20 text-amber-300 border-amber-500/30 backdrop-blur-sm">精选</Badge>}
                    </div>
                    <h1 className="text-2xl md:text-4xl lg:text-5xl font-bold text-white leading-tight mb-2 drop-shadow-lg">{article.title}</h1>
                    {article.subtitle && <p className="text-base md:text-lg text-white/80 mb-3 drop-shadow">{article.subtitle}</p>}
                    <div className="flex items-center gap-3 flex-wrap text-sm text-white/70">
                      {article.author && (
                        <span className="flex items-center gap-1.5">
                          {article.author.avatar ? (
                            <img src={article.author.avatar} alt="" className="w-5 h-5 rounded-full ring-1 ring-white/30" />
                          ) : (
                            <div className="w-5 h-5 rounded-full bg-emerald-500/50 flex items-center justify-center text-[10px] text-white font-bold">{article.author.name?.[0] || 'A'}</div>
                          )}
                          {article.author.name || article.author.username}
                        </span>
                      )}
                      <span className="flex items-center gap-1"><Calendar className="h-3.5 w-3.5" />{format(new Date(article.publishedAt || article.createdAt), 'yyyy年MM月dd日')}</span>
                      <span className="flex items-center gap-1"><BookOpen className="h-3.5 w-3.5" />{readingTime(article.content)}</span>
                      <span className="flex items-center gap-1"><Eye className="h-3.5 w-3.5" />{article.views} 阅读</span>
                    </div>
                  </motion.div>
                </AnimatePresence>
              </div>
            </div>
          </div>
        )}

        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8 md:py-12">
          <div className="grid grid-cols-1 lg:grid-cols-[1fr_280px] gap-8 lg:gap-12">
          <div className="flex gap-8 lg:gap-12 relative">
            {/* Floating Share Bar - Desktop */}
            <div className="hidden lg:flex flex-col items-center gap-2 sticky top-24 self-start">
              <button
                onClick={handleShareTwitter}
                className="w-9 h-9 rounded-full bg-muted/80 hover:bg-blue-500/10 hover:text-blue-500 flex items-center justify-center transition-colors"
                title="分享到 Twitter"
              >
                <Twitter className="h-4 w-4" />
              </button>
              <button
                onClick={handleCopyLink}
                className="w-9 h-9 rounded-full bg-muted/80 hover:bg-emerald-500/10 hover:text-emerald-500 flex items-center justify-center transition-colors"
                title="复制链接"
              >
                {linkCopied ? <Check className="h-4 w-4 text-emerald-500" /> : <Link2 className="h-4 w-4" />}
              </button>
              <button
                onClick={() => {
                  const text = `${article.title} ${window.location.href}`;
                  window.open(`https://service.weibo.com/share/share.php?title=${encodeURIComponent(text)}`, '_blank', 'width=600,height=400');
                }}
                className="w-9 h-9 rounded-full bg-muted/80 hover:bg-red-500/10 hover:text-red-500 flex items-center justify-center transition-colors"
                title="分享到微博"
              >
                <Share2 className="h-4 w-4" />
              </button>
              <BookmarkToggle articleId={article.id} size="sm" />
              {/* Like button */}
              <button
                onClick={handleLike}
                className={`w-9 h-9 rounded-full flex items-center justify-center transition-colors ${
                  liked
                    ? 'bg-red-500/10 text-red-500'
                    : 'bg-muted/80 hover:bg-red-500/10 hover:text-red-500'
                }`}
                title={liked ? '取消点赞' : '点赞'}
              >
                <Heart className={`h-4 w-4 ${likeAnimating ? 'heart-animate' : ''} ${liked ? 'fill-current' : ''}`} />
              </button>
              <div className="w-6 h-px bg-border/40 my-1" />
              <span className="text-[10px] text-muted-foreground writing-mode-vertical">{readingTime(article.content)}</span>
            </div>

            {/* Main Content */}
            <motion.article initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} className="flex-1 min-w-0 max-w-none lg:max-w-3xl">
              {/* Back to blog button */}
              <Link href="/blog" className="inline-flex items-center gap-1.5 text-sm text-muted-foreground hover:text-foreground transition-colors mb-4 group">
                <ArrowLeft className="h-4 w-4 group-hover:-translate-x-0.5 transition-transform" />返回博客
              </Link>

              {/* Breadcrumb */}
              <nav className="flex items-center gap-1.5 text-sm text-muted-foreground mb-6">
                <Link href="/" className="hover:text-foreground transition-colors">首页</Link>
                <ChevronRight className="h-3.5 w-3.5" />
                <Link href="/blog" className="hover:text-foreground transition-colors">博客</Link>
                {article.category && (
                  <>
                    <ChevronRight className="h-3.5 w-3.5" />
                    <span>{article.category.name}</span>
                  </>
                )}
                <ChevronRight className="h-3.5 w-3.5" />
                <span className="text-foreground truncate">{article.title}</span>
              </nav>

              {/* Title - shown when no cover image */}
              {!article.coverImage && (
                <header className="mb-8 article-header-pattern rounded-xl p-6 md:p-8">
                  <div className="flex items-center gap-2 flex-wrap mb-3">
                    {article.category && (
                      <Link href={`/blog?category=${article.category.id}`}>
                        <Badge className="bg-emerald-500/10 text-emerald-600 dark:text-emerald-400 border-emerald-500/20">{article.category.name}</Badge>
                      </Link>
                    )}
                    {article.featured && <Badge className="bg-amber-500/10 text-amber-600 dark:text-amber-400 border-amber-500/20">精选</Badge>}
                    {article.accessLevel && article.accessLevel !== 'public' && (
                      <Badge className="bg-orange-500/10 text-orange-600 dark:text-orange-400 border-orange-500/20 gap-1">
                        <Lock className="h-3 w-3" />
                        {article.accessLevel === 'login_required' ? '登录可见' :
                         article.accessLevel === 'password' ? '密码保护' :
                         article.accessLevel === 'user_group' ? '限定可见' : ''}
                      </Badge>
                    )}
                  </div>
                  <h1 className="text-2xl md:text-4xl font-bold leading-tight mb-3">{article.title}</h1>
                  {article.subtitle && <p className="text-lg text-muted-foreground mb-4">{article.subtitle}</p>}
                  <div className="flex items-center gap-3 flex-wrap text-sm text-muted-foreground">
                    {article.author && (
                      <Link href={`/author/${article.author.username}`} className="flex items-center gap-2 hover:text-foreground transition-colors">
                        {article.author.avatar ? (
                          <img src={article.author.avatar} alt="" className="w-6 h-6 rounded-full" />
                        ) : (
                          <div className="w-6 h-6 rounded-full bg-emerald-500/10 text-emerald-600 dark:text-emerald-400 flex items-center justify-center text-xs font-bold">{article.author.name?.[0] || 'A'}</div>
                        )}
                        <span>{article.author.name || article.author.username}</span>
                      </Link>
                    )}
                    <span className="flex items-center gap-1"><Calendar className="h-3.5 w-3.5" />{format(new Date(article.publishedAt || article.createdAt), 'yyyy年MM月dd日')}</span>
                    <span className="flex items-center gap-1"><Eye className="h-3.5 w-3.5" />{article.views} 阅读</span>
                  </div>
                </header>
              )}

              {/* Reading time & word count bar - prominent */}
              <motion.div
                initial={{ opacity: 0, y: 10 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ delay: 0.2 }}
                className="flex items-center gap-4 flex-wrap mb-6 p-3 rounded-lg bg-muted/40 border border-border/40"
              >
                <span className="flex items-center gap-1.5 text-sm font-medium text-emerald-600 dark:text-emerald-400">
                  <BookOpen className="h-4 w-4" />预计阅读 {readingTime(article.content)}
                </span>
                <span className="flex items-center gap-1.5 text-sm text-muted-foreground">
                  <Type className="h-4 w-4" />{wordCount(article.content).toLocaleString()} 字
                </span>
                <span className="flex items-center gap-1.5 text-sm text-muted-foreground">
                  <Calendar className="h-4 w-4" />{format(new Date(article.publishedAt || article.createdAt), 'yyyy年MM月dd日')}
                </span>
                {!article.coverImage && (
                  <>
                    <span className="flex items-center gap-1.5 text-sm text-muted-foreground">
                      <Eye className="h-4 w-4" />{article.views} 阅读
                    </span>
                    <BookmarkToggle articleId={article.id} size="sm" />
                    <Button variant="ghost" size="sm" onClick={handleShare} className="gap-1 text-muted-foreground hover:text-foreground h-7">
                      <Share2 className="h-3.5 w-3.5" />分享
                    </Button>
                  </>
                )}
              </motion.div>

              {/* Tag pills - clickable */}
              {article.tags && article.tags.length > 0 && (
                <motion.div
                  initial={{ opacity: 0, y: 8 }}
                  animate={{ opacity: 1, y: 0 }}
                  transition={{ delay: 0.3 }}
                  className="flex items-center gap-2 flex-wrap mb-6"
                >
                  {article.tags.map(tag => (
                    <Link key={tag.id} href={`/blog?tag=${tag.slug}`}>
                      <Badge
                        variant="outline"
                        className="text-xs px-3 py-1 hover:bg-emerald-500/10 hover:border-emerald-500/30 transition-colors cursor-pointer"
                        style={tag.color ? { color: tag.color, borderColor: tag.color + '40' } : {}}
                      >
                        #{tag.name}
                      </Badge>
                    </Link>
                  ))}
                </motion.div>
              )}

              <Separator className="mb-8" />

              {/* AI Summary Card */}
              {article.aiSummary && (
                <motion.div
                  initial={{ opacity: 0, y: 12 }}
                  animate={{ opacity: 1, y: 0 }}
                  transition={{ duration: 0.5, ease: 'easeOut' }}
                  className="mb-8"
                >
                  <div className="rounded-xl border border-emerald-200 dark:border-emerald-500/20 bg-emerald-50/50 dark:bg-emerald-500/5 overflow-hidden">
                    <button
                      onClick={() => setAiSummaryOpen(!aiSummaryOpen)}
                      className="w-full flex items-center justify-between px-4 py-3 hover:bg-emerald-100/50 dark:hover:bg-emerald-500/10 transition-colors"
                    >
                      <div className="flex items-center gap-2">
                        <div className="w-6 h-6 rounded-md bg-emerald-500/10 flex items-center justify-center">
                          <Sparkles className="h-3.5 w-3.5 text-emerald-600 dark:text-emerald-400" />
                        </div>
                        <span className="text-sm font-semibold text-emerald-700 dark:text-emerald-400">AI 摘要</span>
                        {article.aiSummaryAt && (
                          <span className="text-xs text-emerald-600/60 dark:text-emerald-400/50">
                            AI生成于 {getRelativeTime(article.aiSummaryAt)}
                          </span>
                        )}
                      </div>
                      <ChevronDown
                        className={`h-4 w-4 text-emerald-600/50 dark:text-emerald-400/50 transition-transform duration-200 ${aiSummaryOpen ? 'rotate-180' : ''}`}
                      />
                    </button>
                    <AnimatePresence>
                      {aiSummaryOpen && (
                        <motion.div
                          initial={{ height: 0, opacity: 0 }}
                          animate={{ height: 'auto', opacity: 1 }}
                          exit={{ height: 0, opacity: 0 }}
                          transition={{ duration: 0.3, ease: 'easeInOut' }}
                          className="overflow-hidden"
                        >
                          <div className="px-4 pb-4 pt-1">
                            <p className="text-sm leading-relaxed text-emerald-800/80 dark:text-emerald-100/70">
                              {article.aiSummary}
                            </p>
                          </div>
                        </motion.div>
                      )}
                    </AnimatePresence>
                  </div>
                </motion.div>
              )}

              {/* Content with enhanced typography */}
              <motion.div
                className="article-content article-body drop-cap"
                initial="hidden"
                animate="visible"
                variants={{
                  visible: { transition: { staggerChildren: 0.06 } },
                  hidden: {},
                }}
              >
                <motion.div variants={contentVariants} custom={0}>
                  <MarkdownRenderer content={article.content} className="text-base leading-relaxed" />
                </motion.div>
              </motion.div>

              {/* Like button inline (mobile-friendly) */}
              <motion.div
                initial={{ opacity: 0, scale: 0.9 }}
                animate={{ opacity: 1, scale: 1 }}
                transition={{ delay: 0.5 }}
                className="flex items-center justify-center my-8"
              >
                <button
                  onClick={handleLike}
                  className={`flex items-center gap-2 px-6 py-3 rounded-full border transition-all duration-200 ${
                    liked
                      ? 'bg-red-500/10 border-red-500/30 text-red-500'
                      : 'bg-muted/50 border-border/60 text-muted-foreground hover:border-red-500/30 hover:text-red-500 hover:bg-red-500/5'
                  }`}
                >
                  <Heart className={`h-5 w-5 ${likeAnimating ? 'heart-animate' : ''} ${liked ? 'fill-current' : ''}`} />
                  <span className="font-medium">{liked ? '已点赞' : '点赞'}</span>
                  <span className="text-sm opacity-70">({likeCount})</span>
                </button>
              </motion.div>

              {/* Custom Fields */}
              {article.customFields && article.customFields.length > 0 && (
                <div className="mt-8 p-4 rounded-lg bg-muted/50 border border-border/40">
                  <h3 className="font-semibold mb-3 text-sm">附加信息</h3>
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                    {article.customFields.map((field, idx) => (
                      <div key={idx} className="flex items-center gap-2 text-sm">
                        <span className="text-muted-foreground">{field.key}:</span>
                        <span>{field.value}</span>
                      </div>
                    ))}
                  </div>
                </div>
              )}

              <Separator className="my-8" />

              {/* Comments Section */}
              {article.allowComment && (
                <section className="mt-8">
                  <div className="flex items-center justify-between mb-6">
                    <h2 className="text-xl font-bold flex items-center gap-2">
                      <MessageSquare className="h-5 w-5 text-emerald-500" />
                      评论
                      {totalCommentCount > 0 && (
                        <Badge className="bg-emerald-500/10 text-emerald-600 dark:text-emerald-400 border-emerald-500/20 text-xs ml-1">
                          {totalCommentCount}
                        </Badge>
                      )}
                    </h2>
                    {comments.length > 1 && (
                      <Select value={commentSort} onValueChange={(v) => setCommentSort(v as 'newest' | 'oldest')}>
                        <SelectTrigger className="w-[130px] h-8 text-xs">
                          <SelectValue />
                        </SelectTrigger>
                        <SelectContent>
                          <SelectItem value="newest">最新优先</SelectItem>
                          <SelectItem value="oldest">最早优先</SelectItem>
                        </SelectContent>
                      </Select>
                    )}
                  </div>

                  {/* Comment editor */}
                  <div className="mb-8">
                    <CommentEditor
                      onSubmit={handleComment}
                      replyTo={replyTo}
                      onCancelReply={() => setReplyTo(null)}
                      isLoggedIn={isLoggedIn}
                      userName={userName}
                      userEmail={userEmail}
                      submitting={submitting}
                      allowMarkdown={commentSettings.allowMarkdown}
                      requireLogin={commentSettings.requireLogin}
                    />
                  </div>

                  {/* Comments list */}
                  <CommentList
                    comments={sortedComments}
                    allowMarkdown={commentSettings.allowMarkdown}
                    onReply={(comment) => setReplyTo({ id: comment.id, authorName: comment.authorName })}
                  />
                </section>
              )}

              {/* Author Bio Card */}
              {article.author && (
                <section className="mt-10 mb-8">
                  <Card className="border-border/60 overflow-hidden">
                    <CardContent className="p-5 flex flex-col sm:flex-row items-start gap-4">
                      <Avatar className="h-16 w-16 shrink-0">
                        {article.author.avatar ? (
                          <AvatarImage src={article.author.avatar} alt={article.author.name || ''} />
                        ) : (
                          <AvatarFallback className="bg-emerald-500/10 text-emerald-600 dark:text-emerald-400 text-xl font-bold">
                            {article.author.name?.[0] || article.author.username?.[0] || 'A'}
                          </AvatarFallback>
                        )}
                      </Avatar>
                      <div className="flex-1 min-w-0">
                        <div className="flex items-center gap-2 mb-1">
                          <Link href={`/author/${article.author.username}`} className="font-semibold hover:text-emerald-600 dark:hover:text-emerald-400 transition-colors">
                            {article.author.name || article.author.username}
                          </Link>
                        </div>
                        {article.author.bio ? (
                          <p className="text-sm text-muted-foreground line-clamp-3">{article.author.bio}</p>
                        ) : (
                          <p className="text-sm text-muted-foreground">这位作者很懒，还没有简介</p>
                        )}
                      </div>
                    </CardContent>
                  </Card>
                </section>
              )}

              {/* Related Articles - 4 items with horizontal scroll on mobile */}
              <section className="mt-12">
                <h2 className="text-xl font-bold mb-6">相关文章</h2>
                {relatedArticles.length > 0 ? (
                  <>
                    {/* Desktop: 4-column grid */}
                    <div className="hidden sm:grid grid-cols-2 lg:grid-cols-4 gap-4">
                      {relatedArticles.map(ra => (
                        <Link key={ra.id} href={`/blog/${ra.slug}`}>
                          <Card className="hover:shadow-md transition-all group h-full border-border/60">
                            {ra.coverImage ? (
                              <div className="aspect-video overflow-hidden rounded-t-lg">
                                <img src={ra.coverImage} alt={ra.title} className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-300" loading="lazy" />
                              </div>
                            ) : (
                              <div className="aspect-video bg-gradient-to-br from-emerald-500/5 to-teal-500/5 flex items-center justify-center rounded-t-lg">
                                <BookOpen className="h-6 w-6 text-emerald-500/30" />
                              </div>
                            )}
                            <CardContent className="p-3">
                              <h3 className="font-semibold text-sm line-clamp-2 group-hover:text-emerald-600 dark:group-hover:text-emerald-400 transition-colors">{ra.title}</h3>
                              <p className="text-xs text-muted-foreground mt-1">{format(new Date(ra.publishedAt || ra.createdAt), 'yyyy-MM-dd')}</p>
                            </CardContent>
                          </Card>
                        </Link>
                      ))}
                    </div>
                    {/* Mobile: horizontal scrollable */}
                    <div className="sm:hidden flex gap-4 overflow-x-auto pb-4 -mx-4 px-4 snap-x snap-mandatory custom-scrollbar">
                      {relatedArticles.map(ra => (
                        <Link key={ra.id} href={`/blog/${ra.slug}`} className="flex-shrink-0 w-[260px] snap-start">
                          <Card className="hover:shadow-md transition-all group h-full border-border/60">
                            {ra.coverImage ? (
                              <div className="aspect-video overflow-hidden rounded-t-lg">
                                <img src={ra.coverImage} alt={ra.title} className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-300" loading="lazy" />
                              </div>
                            ) : (
                              <div className="aspect-video bg-gradient-to-br from-emerald-500/5 to-teal-500/5 flex items-center justify-center rounded-t-lg">
                                <BookOpen className="h-6 w-6 text-emerald-500/30" />
                              </div>
                            )}
                            <CardContent className="p-3">
                              <h3 className="font-semibold text-sm line-clamp-2 group-hover:text-emerald-600 dark:group-hover:text-emerald-400 transition-colors">{ra.title}</h3>
                              <p className="text-xs text-muted-foreground mt-1">{format(new Date(ra.publishedAt || ra.createdAt), 'yyyy-MM-dd')}</p>
                            </CardContent>
                          </Card>
                        </Link>
                      ))}
                    </div>
                  </>
                ) : (
                  /* No related articles fallback */
                  <div className="text-center py-12 rounded-xl bg-muted/30 border border-border/40">
                    <BookOpen className="h-10 w-10 text-muted-foreground/30 mx-auto mb-3" />
                    <p className="text-muted-foreground mb-3">暂无相关文章</p>
                    <Link href="/blog">
                      <Button variant="outline" size="sm" className="gap-1.5">
                        浏览更多文章 <ChevronRight className="h-3.5 w-3.5" />
                      </Button>
                    </Link>
                  </div>
                )}
              </section>

              {/* Prev/Next Navigation */}
              <nav className="mt-10 flex flex-col sm:flex-row gap-3">
                {prevArticle ? (
                  <Link href={`/blog/${prevArticle.slug}`} className="flex-1 group">
                    <Card className="h-full hover:border-emerald-500/30 transition-colors">
                      <CardContent className="p-4 flex items-center gap-3">
                        <ChevronLeft className="h-5 w-5 text-muted-foreground group-hover:text-emerald-500 transition-colors shrink-0" />
                        <div className="min-w-0">
                          <p className="text-xs text-muted-foreground mb-0.5">上一篇</p>
                          <p className="text-sm font-medium line-clamp-1 group-hover:text-emerald-600 dark:group-hover:text-emerald-400 transition-colors">{prevArticle.title}</p>
                        </div>
                      </CardContent>
                    </Card>
                  </Link>
                ) : <div className="flex-1" />}
                {nextArticle ? (
                  <Link href={`/blog/${nextArticle.slug}`} className="flex-1 group">
                    <Card className="h-full hover:border-emerald-500/30 transition-colors text-right">
                      <CardContent className="p-4 flex items-center justify-end gap-3">
                        <div className="min-w-0">
                          <p className="text-xs text-muted-foreground mb-0.5">下一篇</p>
                          <p className="text-sm font-medium line-clamp-1 group-hover:text-emerald-600 dark:group-hover:text-emerald-400 transition-colors">{nextArticle.title}</p>
                        </div>
                        <ChevronRight className="h-5 w-5 text-muted-foreground group-hover:text-emerald-500 transition-colors shrink-0" />
                      </CardContent>
                    </Card>
                  </Link>
                ) : <div className="flex-1" />}
              </nav>
            </motion.article>

            {/* Sidebar - Table of Contents (desktop) */}
            <TocSidebar
              items={toc}
              activeId={activeHeading}
              onHeadingClick={handleHeadingClick}
            />
          </div>
          <div className="hidden lg:block">
            <div className="sticky top-24">
              <SiteSidebar />
            </div>
          </div>
          </div>
        </div>
      </main>

      {/* Back to top button */}
      <AnimatePresence>
        {showBackToTop && (
          <motion.button
            initial={{ opacity: 0, scale: 0.8 }}
            animate={{ opacity: 1, scale: 1 }}
            exit={{ opacity: 0, scale: 0.8 }}
            onClick={() => window.scrollTo({ top: 0, behavior: 'smooth' })}
            className="fixed bottom-6 left-6 z-50 w-10 h-10 rounded-full bg-emerald-600 hover:bg-emerald-700 text-white shadow-lg flex items-center justify-center transition-colors"
            aria-label="回到顶部"
          >
            <ArrowUp className="h-4 w-4" />
          </motion.button>
        )}
      </AnimatePresence>

      <SiteFooter />
    </div>
  );
}
