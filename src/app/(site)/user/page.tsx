'use client';

import { useEffect, useState, useCallback, Suspense } from 'react';
import { useRouter, useSearchParams } from 'next/navigation';
import { useSession, signOut } from 'next-auth/react';
import { motion, AnimatePresence } from 'framer-motion';
import {
  Bookmark, Heart, MessageSquare, FileText, Trash2, ExternalLink,
  Calendar, Eye, Clock, User as UserIcon, Mail, Tag, Shield,
  Loader2, ChevronLeft, ChevronRight, Save, Globe, Github, AtSign,
  Lock, LogOut, KeyRound,
} from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Card, CardContent } from '@/components/ui/card';
import { Avatar, AvatarFallback, AvatarImage } from '@/components/ui/avatar';
import { Badge } from '@/components/ui/badge';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Textarea } from '@/components/ui/textarea';
import { SiteHeader } from '@/components/preview/site-header';
import { SiteFooter } from '@/components/preview/site-footer';

// ========== Types ==========
interface BookmarkItem {
  id: string;
  createdAt: string;
  note?: string;
  article: {
    id: string;
    slug: string;
    title: string;
    coverImage?: string;
    excerpt?: string;
    publishedAt?: string;
    createdAt: string;
    author: { id: string; name: string; username: string };
    category: { id: string; name: string; slug: string } | null;
  } | null;
  page: {
    id: string;
    slug: string;
    title: string;
  } | null;
}

interface ArticleItem {
  id: string;
  slug: string;
  title: string;
  excerpt?: string;
  coverImage?: string;
  published: boolean;
  status: string;
  views: number;
  likes: number;
  createdAt: string;
  publishedAt?: string;
  author?: { id: string; name: string; username: string };
  category: { id: string; name: string; slug: string } | null;
  tags: { id: string; name: string; slug: string; color?: string }[];
  _count: { comments: number };
}

interface CommentItem {
  id: string;
  content: string;
  status: string;
  createdAt: string;
  article: { id: string; title: string; slug: string } | null;
}

// ========== Helpers ==========
function formatRelative(dateStr: string) {
  const now = Date.now();
  const d = new Date(dateStr).getTime();
  const diff = now - d;
  const minutes = Math.floor(diff / 60000);
  if (minutes < 1) return '刚刚';
  if (minutes < 60) return `${minutes}分钟前`;
  const hours = Math.floor(minutes / 60);
  if (hours < 24) return `${hours}小时前`;
  const days = Math.floor(hours / 24);
  if (days < 30) return `${days}天前`;
  return new Date(dateStr).toLocaleDateString('zh-CN');
}

const statusConfig: Record<string, { label: string; color: string }> = {
  published: { label: '已发布', color: 'bg-emerald-500/10 text-emerald-600 dark:text-emerald-400 border-emerald-500/20' },
  draft: { label: '草稿', color: 'bg-amber-500/10 text-amber-600 dark:text-amber-400 border-amber-500/20' },
  scheduled: { label: '已排期', color: 'bg-blue-500/10 text-blue-600 dark:text-blue-400 border-blue-500/20' },
  pending: { label: '待审核', color: 'bg-yellow-500/10 text-yellow-600 dark:text-yellow-400 border-yellow-500/20' },
  approved: { label: '已通过', color: 'bg-emerald-500/10 text-emerald-600 dark:text-emerald-400 border-emerald-500/20' },
  spam: { label: '垃圾', color: 'bg-red-500/10 text-red-600 dark:text-red-400 border-red-500/20' },
};

const roleLabels: Record<string, string> = {
  superadmin: '超级管理员',
  admin: '管理员',
  editor: '编辑',
  author: '作者',
  reader: '读者',
  contributor: '贡献者',
};

const PAGE_SIZE = 10;

// ========== Main Component ==========
export default function UserCenterPage() {
  return (
    <Suspense fallback={
      <div className="min-h-screen flex flex-col bg-background">
        <SiteHeader />
        <div className="flex-1 flex items-center justify-center">
          <Loader2 className="h-8 w-8 animate-spin text-emerald-500" />
        </div>
        <SiteFooter />
      </div>
    }>
      <UserCenterContent />
    </Suspense>
  );
}

function UserCenterContent() {
  const { data: session, status: sessionStatus } = useSession();
  const router = useRouter();
  const searchParams = useSearchParams();

  const [activeTab, setActiveTab] = useState(() => {
    const tab = searchParams.get('tab') || 'profile';
    return tab;
  });
  const [bookmarks, setBookmarks] = useState<BookmarkItem[]>([]);
  const [likedArticles, setLikedArticles] = useState<ArticleItem[]>([]);
  const [comments, setComments] = useState<CommentItem[]>([]);
  const [myArticles, setMyArticles] = useState<ArticleItem[]>([]);

  const [loadingBookmarks, setLoadingBookmarks] = useState(false);
  const [loadingLikes, setLoadingLikes] = useState(false);
  const [loadingComments, setLoadingComments] = useState(false);
  const [loadingArticles, setLoadingArticles] = useState(false);

  const [bookmarksPage, setBookmarksPage] = useState(1);
  const [commentsPage, setCommentsPage] = useState(1);
  const [articlesPage, setArticlesPage] = useState(1);
  const [bookmarksTotal, setBookmarksTotal] = useState(0);
  const [likesTotal, setLikesTotal] = useState(0);
  const [commentsTotal, setCommentsTotal] = useState(0);
  const [articlesTotal, setArticlesTotal] = useState(0);

  // Profile editing state
  const [profileName, setProfileName] = useState('');
  const [profileBio, setProfileBio] = useState('');
  const [profileWebsite, setProfileWebsite] = useState('');
  const [profileGithub, setProfileGithub] = useState('');
  const [profileTwitter, setProfileTwitter] = useState('');
  const [profileWechat, setProfileWechat] = useState('');
  const [profileWeibo, setProfileWeibo] = useState('');
  const [savingProfile, setSavingProfile] = useState(false);
  const [profileSaved, setProfileSaved] = useState(false);

  // Password change state
  const [oldPassword, setOldPassword] = useState('');
  const [newPassword, setNewPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [changingPassword, setChangingPassword] = useState(false);
  const [passwordError, setPasswordError] = useState('');
  const [passwordSuccess, setPasswordSuccess] = useState(false);

  // User stats for hero
  const [joinDate, setJoinDate] = useState('');

  // Redirect if not authenticated
  useEffect(() => {
    if (sessionStatus === 'unauthenticated') {
      router.push('/login');
    }
  }, [sessionStatus, router]);

  // Load profile data when session is available
  useEffect(() => {
    if (sessionStatus !== 'authenticated' || !session?.user) return;
    const adminId = (session.user as { adminId?: string }).adminId;
    if (!adminId) return;

    async function loadProfile() {
      try {
        const res = await fetch('/api/admin/profile');
        if (res.ok) {
          const data = await res.json();
          setProfileName(data.name || '');
          setProfileBio(data.bio || '');
          setProfileWebsite(data.website || '');
          setProfileGithub(data.socialGithub || '');
          setProfileTwitter(data.socialTwitter || '');
          setProfileWechat(data.socialWechat || '');
          setProfileWeibo(data.socialWeibo || '');
          if (data.createdAt) {
            setJoinDate(new Date(data.createdAt).toLocaleDateString('zh-CN'));
          }
        }
      } catch { /* ignore */ }
    }
    loadProfile();
  }, [sessionStatus, session]);

  // Save profile
  const saveProfile = async () => {
    setSavingProfile(true);
    setProfileSaved(false);
    try {
      const res = await fetch('/api/admin/profile', {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          name: profileName,
          bio: profileBio,
          website: profileWebsite,
          socialGithub: profileGithub,
          socialTwitter: profileTwitter,
          socialWechat: profileWechat,
          socialWeibo: profileWeibo,
        }),
      });
      if (res.ok) {
        setProfileSaved(true);
        setTimeout(() => setProfileSaved(false), 3000);
      }
    } catch { /* ignore */ } finally {
      setSavingProfile(false);
    }
  };

  // Fetch bookmarks
  const fetchBookmarks = useCallback(async (page: number) => {
    setLoadingBookmarks(true);
    try {
      const res = await fetch('/api/bookmarks?type=article');
      if (res.ok) {
        const data = await res.json();
        const all: BookmarkItem[] = data.data || [];
        setBookmarksTotal(all.length);
        const start = (page - 1) * PAGE_SIZE;
        setBookmarks(all.slice(start, start + PAGE_SIZE));
      }
    } catch { /* ignore */ } finally {
      setLoadingBookmarks(false);
    }
  }, []);

  // Fetch liked articles from the likes API (per-user DB records)
  const fetchLikedArticles = useCallback(async () => {
    if (!session?.user) return;
    setLoadingLikes(true);
    try {
      const res = await fetch('/api/likes?type=article');
      if (res.ok) {
        const data = await res.json();
        const articles: ArticleItem[] = (data.data || [])
          .map((like: { article?: ArticleItem | null }) => like.article)
          .filter((a: ArticleItem | null | undefined): a is ArticleItem => !!a);
        setLikedArticles(articles);
        setLikesTotal(articles.length);
      }
    } catch { /* ignore */ } finally {
      setLoadingLikes(false);
    }
  }, [session]);

  // Fetch user's comments
  const fetchComments = useCallback(async (page: number) => {
    if (!session?.user) return;
    setLoadingComments(true);
    try {
      const res = await fetch(`/api/comments?pageSize=100&threaded=false`);
      if (res.ok) {
        const data = await res.json();
        const adminId = (session.user as { adminId?: string }).adminId;
        const all: CommentItem[] = (data.data || []).filter(
          (c: CommentItem & { adminId?: string }) => c.adminId === adminId
        );
        setCommentsTotal(all.length);
        const start = (page - 1) * PAGE_SIZE;
        setComments(all.slice(start, start + PAGE_SIZE));
      }
    } catch { /* ignore */ } finally {
      setLoadingComments(false);
    }
  }, [session]);

  // Fetch user's articles
  const fetchMyArticles = useCallback(async (page: number) => {
    if (!session?.user) return;
    setLoadingArticles(true);
    try {
      const res = await fetch('/api/articles?pageSize=100');
      if (res.ok) {
        const data = await res.json();
        const adminId = (session.user as { adminId?: string }).adminId;
        const all: ArticleItem[] = (data.data || []).filter(
          (a: ArticleItem) => a.author?.id === adminId
        );
        setArticlesTotal(all.length);
        const start = (page - 1) * PAGE_SIZE;
        setMyArticles(all.slice(start, start + PAGE_SIZE));
      }
    } catch { /* ignore */ } finally {
      setLoadingArticles(false);
    }
  }, [session]);

  // Data loading per tab
  useEffect(() => {
    if (sessionStatus !== 'authenticated') return;
    if (activeTab === 'bookmarks') fetchBookmarks(bookmarksPage);
    else if (activeTab === 'likes') fetchLikedArticles();
    else if (activeTab === 'comments') fetchComments(commentsPage);
    else if (activeTab === 'articles') fetchMyArticles(articlesPage);
  }, [activeTab, sessionStatus, bookmarksPage, commentsPage, articlesPage, fetchBookmarks, fetchLikedArticles, fetchComments, fetchMyArticles]);

  // Load likes once on auth so the hero "点赞" stat reflects the API count
  useEffect(() => {
    if (sessionStatus === 'authenticated') fetchLikedArticles();
  }, [sessionStatus, fetchLikedArticles]);

  // Change password
  const handleChangePassword = async () => {
    setPasswordError('');
    setPasswordSuccess(false);
    if (!oldPassword || !newPassword || !confirmPassword) {
      setPasswordError('请填写所有密码字段');
      return;
    }
    if (newPassword.length < 6) {
      setPasswordError('新密码长度至少6位');
      return;
    }
    if (newPassword !== confirmPassword) {
      setPasswordError('两次输入的新密码不一致');
      return;
    }
    setChangingPassword(true);
    try {
      const res = await fetch('/api/admin/change-password', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ currentPassword: oldPassword, newPassword }),
      });
      if (res.ok) {
        setPasswordSuccess(true);
        setOldPassword('');
        setNewPassword('');
        setConfirmPassword('');
        setTimeout(() => setPasswordSuccess(false), 5000);
      } else {
        const data = await res.json();
        setPasswordError(data.error || '密码修改失败');
      }
    } catch {
      setPasswordError('密码修改失败，请重试');
    } finally {
      setChangingPassword(false);
    }
  };

  // Remove bookmark
  const removeBookmark = async (id: string) => {
    try {
      const res = await fetch(`/api/bookmarks/${id}`, { method: 'DELETE' });
      if (res.ok) {
        setBookmarks(prev => prev.filter(b => b.id !== id));
        setBookmarksTotal(prev => prev - 1);
      }
    } catch { /* ignore */ }
  };

  // Remove a like (toggles it off via the likes API)
  const removeLike = async (articleId: string) => {
    // Optimistic removal
    setLikedArticles(prev => prev.filter(a => a.id !== articleId));
    setLikesTotal(prev => Math.max(0, prev - 1));
    try {
      const res = await fetch('/api/likes/toggle', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ contentType: 'article', contentId: articleId }),
      });
      if (!res.ok) {
        // Revert on failure
        fetchLikedArticles();
      }
    } catch {
      fetchLikedArticles();
    }
  };

  // Loading & auth states
  if (sessionStatus === 'loading') {
    return (
      <div className="min-h-screen flex items-center justify-center bg-background">
        <Loader2 className="h-8 w-8 animate-spin text-emerald-500" />
      </div>
    );
  }

  if (sessionStatus === 'unauthenticated') {
    return null;
  }

  const userName = (session?.user as { name?: string })?.name || '';
  const userEmail = (session?.user as { email?: string })?.email || '';
  const userImage = (session?.user as { image?: string })?.image || '';
  const userRole = (session?.user as { role?: string })?.role || '';
  const showArticlesTab = userRole !== 'reader';

  // Adjust active tab if reader tries to access articles
  const effectiveTab = (userRole === 'reader' && activeTab === 'articles') ? 'profile' : activeTab;

  return (
    <div className="min-h-screen flex flex-col bg-background">
      <SiteHeader />

      <main className="flex-1">
        {/* Hero section */}
        <div className="relative overflow-hidden bg-gradient-to-br from-emerald-50 via-teal-50/50 to-emerald-100/30 dark:from-emerald-950/20 dark:via-teal-950/10 dark:to-emerald-950/5 border-b border-border/40">
          <div className="absolute inset-0 grid-pattern opacity-30" />
          <div className="max-w-5xl mx-auto px-4 sm:px-6 lg:px-8 py-10 md:py-14 relative">
            <div className="flex flex-col sm:flex-row items-center gap-5">
              <motion.div
                initial={{ opacity: 0, y: 20 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ duration: 0.5 }}
                className="flex flex-col sm:flex-row items-center gap-5 flex-1"
              >
                <Avatar className="h-20 w-20 md:h-24 md:w-24 ring-4 ring-emerald-500/20 shadow-lg">
                  {userImage ? (
                    <AvatarImage src={userImage} alt={userName} />
                  ) : (
                    <AvatarFallback className="bg-gradient-to-br from-emerald-500 to-teal-600 text-white text-2xl md:text-3xl font-bold">
                      {userName?.[0]?.toUpperCase() || 'U'}
                    </AvatarFallback>
                  )}
                </Avatar>
                <div className="text-center sm:text-left">
                  <h1 className="text-2xl md:text-3xl font-bold gradient-text-animated">{userName}</h1>
                  <div className="flex items-center gap-3 mt-1.5 justify-center sm:justify-start flex-wrap">
                    {userEmail && (
                      <span className="text-sm text-muted-foreground flex items-center gap-1">
                        <Mail className="h-3.5 w-3.5" />
                        {userEmail}
                      </span>
                    )}
                    {userRole && (
                      <Badge className="text-[10px] bg-emerald-500/10 text-emerald-600 dark:text-emerald-400 border-emerald-500/20">
                        <Shield className="h-3 w-3 mr-1" />
                        {roleLabels[userRole] || userRole}
                      </Badge>
                    )}
                  </div>
                  {joinDate && (
                    <p className="text-sm text-muted-foreground mt-1 flex items-center gap-1 justify-center sm:justify-start">
                      <Calendar className="h-3.5 w-3.5" />
                      加入于 {joinDate}
                    </p>
                  )}
                </div>
              </motion.div>
              <motion.div
                initial={{ opacity: 0, x: 10 }}
                animate={{ opacity: 1, x: 0 }}
                transition={{ duration: 0.5, delay: 0.2 }}
              >
                <Button
                  variant="outline"
                  size="sm"
                  onClick={() => signOut({ callbackUrl: '/' })}
                  className="gap-1.5 text-muted-foreground hover:text-red-600 hover:border-red-300"
                >
                  <LogOut className="h-4 w-4" />
                  退出登录
                </Button>
              </motion.div>
            </div>
            {/* Stats row */}
            <motion.div
              initial={{ opacity: 0, y: 10 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.5, delay: 0.3 }}
              className="grid grid-cols-2 sm:grid-cols-4 gap-3 mt-6"
            >
              <div className="flex items-center gap-2 p-2.5 rounded-lg bg-white/60 dark:bg-white/5 backdrop-blur-sm border border-border/30">
                <Bookmark className="h-4 w-4 text-emerald-500" />
                <div>
                  <p className="text-lg font-bold leading-tight">{bookmarksTotal}</p>
                  <p className="text-[10px] text-muted-foreground">收藏</p>
                </div>
              </div>
              <div className="flex items-center gap-2 p-2.5 rounded-lg bg-white/60 dark:bg-white/5 backdrop-blur-sm border border-border/30">
                <Heart className="h-4 w-4 text-red-400" />
                <div>
                  <p className="text-lg font-bold leading-tight">{likesTotal}</p>
                  <p className="text-[10px] text-muted-foreground">点赞</p>
                </div>
              </div>
              <div className="flex items-center gap-2 p-2.5 rounded-lg bg-white/60 dark:bg-white/5 backdrop-blur-sm border border-border/30">
                <MessageSquare className="h-4 w-4 text-blue-400" />
                <div>
                  <p className="text-lg font-bold leading-tight">{commentsTotal}</p>
                  <p className="text-[10px] text-muted-foreground">评论</p>
                </div>
              </div>
              <div className="flex items-center gap-2 p-2.5 rounded-lg bg-white/60 dark:bg-white/5 backdrop-blur-sm border border-border/30">
                <FileText className="h-4 w-4 text-amber-500" />
                <div>
                  <p className="text-lg font-bold leading-tight">{articlesTotal}</p>
                  <p className="text-[10px] text-muted-foreground">文章</p>
                </div>
              </div>
            </motion.div>
          </div>
        </div>

        {/* Tabs Section */}
        <div className="max-w-5xl mx-auto px-4 sm:px-6 lg:px-8 py-6 md:py-8">
          <Tabs value={effectiveTab} onValueChange={setActiveTab}>
            <TabsList className={`grid w-full mb-6 ${showArticlesTab ? 'grid-cols-5' : 'grid-cols-4'}`}>
              <TabsTrigger value="profile" className="gap-1.5 text-xs sm:text-sm">
                <UserIcon className="h-4 w-4" />
                <span className="hidden sm:inline">个人资料</span>
                <span className="sm:hidden">资料</span>
              </TabsTrigger>
              <TabsTrigger value="bookmarks" className="gap-1.5 text-xs sm:text-sm">
                <Bookmark className="h-4 w-4" />
                <span className="hidden sm:inline">我的收藏</span>
                <span className="sm:hidden">收藏</span>
              </TabsTrigger>
              <TabsTrigger value="likes" className="gap-1.5 text-xs sm:text-sm">
                <Heart className="h-4 w-4" />
                <span className="hidden sm:inline">我的点赞</span>
                <span className="sm:hidden">点赞</span>
              </TabsTrigger>
              <TabsTrigger value="comments" className="gap-1.5 text-xs sm:text-sm">
                <MessageSquare className="h-4 w-4" />
                <span className="hidden sm:inline">我的评论</span>
                <span className="sm:hidden">评论</span>
              </TabsTrigger>
              {showArticlesTab && (
                <TabsTrigger value="articles" className="gap-1.5 text-xs sm:text-sm">
                  <FileText className="h-4 w-4" />
                  <span className="hidden sm:inline">我的文章</span>
                  <span className="sm:hidden">文章</span>
                </TabsTrigger>
              )}
            </TabsList>

            {/* Profile Tab */}
            <TabsContent value="profile">
              <Card className="border-border/60">
                <CardContent className="p-4 md:p-6 space-y-6">
                  <div className="flex items-center justify-between">
                    <h2 className="text-lg font-semibold">个人资料</h2>
                    {profileSaved && (
                      <Badge className="bg-emerald-500/10 text-emerald-600 dark:text-emerald-400 border-emerald-500/20">
                        已保存
                      </Badge>
                    )}
                  </div>

                  {/* Avatar */}
                  <div className="flex items-center gap-4">
                    <Avatar className="h-16 w-16 md:h-20 md:w-20 ring-2 ring-emerald-500/20">
                      {userImage ? (
                        <AvatarImage src={userImage} alt={userName} />
                      ) : (
                        <AvatarFallback className="bg-gradient-to-br from-emerald-500 to-teal-600 text-white text-2xl font-bold">
                          {userName?.[0]?.toUpperCase() || 'U'}
                        </AvatarFallback>
                      )}
                    </Avatar>
                    <div>
                      <p className="font-medium">{userName || '用户'}</p>
                      <div className="flex items-center gap-2 mt-1">
                        {userRole && (
                          <Badge className="text-[10px] bg-emerald-500/10 text-emerald-600 dark:text-emerald-400 border-emerald-500/20">
                            <Shield className="h-3 w-3 mr-1" />
                            {roleLabels[userRole] || userRole}
                          </Badge>
                        )}
                        {userEmail && (
                          <span className="text-xs text-muted-foreground">{userEmail}</span>
                        )}
                      </div>
                    </div>
                  </div>

                  {/* Basic Info */}
                  <div className="space-y-4">
                    <h3 className="text-sm font-medium text-muted-foreground">基本信息</h3>
                    <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                      <div className="space-y-2">
                        <Label className="text-sm">显示名称</Label>
                        <div className="relative">
                          <UserIcon className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
                          <Input
                            value={profileName}
                            onChange={(e) => setProfileName(e.target.value)}
                            placeholder="您的显示名称"
                            className="pl-10"
                          />
                        </div>
                      </div>
                      <div className="space-y-2">
                        <Label className="text-sm">个人网站</Label>
                        <div className="relative">
                          <Globe className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
                          <Input
                            value={profileWebsite}
                            onChange={(e) => setProfileWebsite(e.target.value)}
                            placeholder="https://example.com"
                            className="pl-10"
                          />
                        </div>
                      </div>
                    </div>
                    <div className="space-y-2">
                      <Label className="text-sm">个人简介</Label>
                      <Textarea
                        value={profileBio}
                        onChange={(e) => setProfileBio(e.target.value)}
                        placeholder="介绍一下自己吧..."
                        rows={3}
                        className="resize-none"
                      />
                    </div>
                  </div>

                  {/* Social Links */}
                  <div className="space-y-4">
                    <h3 className="text-sm font-medium text-muted-foreground">社交链接</h3>
                    <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                      <div className="space-y-2">
                        <Label className="text-sm">GitHub</Label>
                        <div className="relative">
                          <Github className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
                          <Input
                            value={profileGithub}
                            onChange={(e) => setProfileGithub(e.target.value)}
                            placeholder="GitHub 用户名"
                            className="pl-10"
                          />
                        </div>
                      </div>
                      <div className="space-y-2">
                        <Label className="text-sm">Twitter / X</Label>
                        <div className="relative">
                          <AtSign className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
                          <Input
                            value={profileTwitter}
                            onChange={(e) => setProfileTwitter(e.target.value)}
                            placeholder="Twitter 用户名"
                            className="pl-10"
                          />
                        </div>
                      </div>
                      <div className="space-y-2">
                        <Label className="text-sm">微信号</Label>
                        <Input
                          value={profileWechat}
                          onChange={(e) => setProfileWechat(e.target.value)}
                          placeholder="微信号"
                        />
                      </div>
                      <div className="space-y-2">
                        <Label className="text-sm">微博</Label>
                        <Input
                          value={profileWeibo}
                          onChange={(e) => setProfileWeibo(e.target.value)}
                          placeholder="微博用户名"
                        />
                      </div>
                    </div>
                  </div>

                  {/* Save button */}
                  <div className="flex justify-end pt-2">
                    <Button
                      onClick={saveProfile}
                      disabled={savingProfile}
                      className="bg-emerald-600 hover:bg-emerald-700 text-white gap-2"
                    >
                      {savingProfile ? (
                        <Loader2 className="h-4 w-4 animate-spin" />
                      ) : (
                        <Save className="h-4 w-4" />
                      )}
                      保存资料
                    </Button>
                  </div>
                </CardContent>
              </Card>

              {/* Change Password Card */}
              <Card className="border-border/60 mt-6">
                <CardContent className="p-4 md:p-6 space-y-5">
                  <div className="flex items-center gap-2">
                    <KeyRound className="h-5 w-5 text-emerald-500" />
                    <h2 className="text-lg font-semibold">修改密码</h2>
                  </div>

                  {passwordSuccess && (
                    <div className="p-3 rounded-lg bg-emerald-500/10 border border-emerald-500/20 text-sm text-emerald-600 dark:text-emerald-400">
                      密码修改成功！下次登录请使用新密码。
                    </div>
                  )}

                  {passwordError && (
                    <div className="p-3 rounded-lg bg-red-500/10 border border-red-500/20 text-sm text-red-600 dark:text-red-400">
                      {passwordError}
                    </div>
                  )}

                  <div className="space-y-4">
                    <div className="space-y-2">
                      <Label className="text-sm">当前密码</Label>
                      <div className="relative">
                        <Lock className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
                        <Input
                          type="password"
                          value={oldPassword}
                          onChange={(e) => { setOldPassword(e.target.value); setPasswordError(''); }}
                          placeholder="请输入当前密码"
                          className="pl-10"
                        />
                      </div>
                    </div>
                    <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                      <div className="space-y-2">
                        <Label className="text-sm">新密码</Label>
                        <div className="relative">
                          <Lock className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
                          <Input
                            type="password"
                            value={newPassword}
                            onChange={(e) => { setNewPassword(e.target.value); setPasswordError(''); }}
                            placeholder="至少6位"
                            className="pl-10"
                          />
                        </div>
                      </div>
                      <div className="space-y-2">
                        <Label className="text-sm">确认新密码</Label>
                        <div className="relative">
                          <Lock className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
                          <Input
                            type="password"
                            value={confirmPassword}
                            onChange={(e) => { setConfirmPassword(e.target.value); setPasswordError(''); }}
                            placeholder="再次输入新密码"
                            className="pl-10"
                          />
                        </div>
                      </div>
                    </div>
                  </div>

                  <div className="flex justify-end">
                    <Button
                      onClick={handleChangePassword}
                      disabled={changingPassword}
                      variant="outline"
                      className="gap-2"
                    >
                      {changingPassword ? (
                        <Loader2 className="h-4 w-4 animate-spin" />
                      ) : (
                        <KeyRound className="h-4 w-4" />
                      )}
                      修改密码
                    </Button>
                  </div>
                </CardContent>
              </Card>
            </TabsContent>

            {/* Bookmarks Tab */}
            <TabsContent value="bookmarks">
              <div className="flex items-center justify-between mb-4">
                <h2 className="text-lg font-semibold">我的收藏</h2>
                <Badge variant="secondary">{bookmarksTotal} 篇</Badge>
              </div>
              {loadingBookmarks ? (
                <LoadingSpinner />
              ) : bookmarks.length === 0 ? (
                <EmptyState icon={Bookmark} title="暂无收藏" description="浏览文章时点击收藏按钮即可添加" />
              ) : (
                <div className="space-y-3">
                  <AnimatePresence>
                    {bookmarks.map((bm, idx) => (
                      <motion.div
                        key={bm.id}
                        initial={{ opacity: 0, y: 10 }}
                        animate={{ opacity: 1, y: 0 }}
                        exit={{ opacity: 0, x: -20 }}
                        transition={{ delay: idx * 0.05 }}
                      >
                        <Card className="group hover:shadow-md transition-all duration-200 overflow-hidden">
                          <CardContent className="p-4">
                            <div className="flex gap-4">
                              {bm.article?.coverImage && (
                                <a href={`/blog/${bm.article.slug}`} className="shrink-0">
                                  <img
                                    src={bm.article.coverImage}
                                    alt={bm.article.title}
                                    className="w-20 h-14 md:w-28 md:h-[4.5rem] object-cover rounded-lg group-hover:scale-105 transition-transform duration-300"
                                  />
                                </a>
                              )}
                              <div className="flex-1 min-w-0">
                                <div className="flex items-start justify-between gap-2">
                                  <a
                                    href={`/blog/${bm.article?.slug || '#'}`}
                                    className="font-medium text-sm md:text-base hover:text-emerald-600 dark:hover:text-emerald-400 transition-colors line-clamp-2"
                                  >
                                    {bm.article?.title || bm.page?.title || '未知内容'}
                                  </a>
                                  <Button
                                    variant="ghost"
                                    size="icon"
                                    className="shrink-0 h-8 w-8 text-muted-foreground hover:text-red-500"
                                    onClick={() => removeBookmark(bm.id)}
                                    title="取消收藏"
                                  >
                                    <Trash2 className="h-4 w-4" />
                                  </Button>
                                </div>
                                {bm.article?.excerpt && (
                                  <p className="text-xs md:text-sm text-muted-foreground mt-1 line-clamp-2">
                                    {bm.article.excerpt}
                                  </p>
                                )}
                                <div className="flex items-center gap-3 mt-2 text-xs text-muted-foreground flex-wrap">
                                  {bm.article?.category && (
                                    <span className="flex items-center gap-1">
                                      <Tag className="h-3 w-3" />
                                      {bm.article.category.name}
                                    </span>
                                  )}
                                  {bm.article?.author && (
                                    <span className="flex items-center gap-1">
                                      <UserIcon className="h-3 w-3" />
                                      {bm.article.author.name || bm.article.author.username}
                                    </span>
                                  )}
                                  <span className="flex items-center gap-1">
                                    <Clock className="h-3 w-3" />
                                    {formatRelative(bm.createdAt)}
                                  </span>
                                </div>
                              </div>
                            </div>
                          </CardContent>
                        </Card>
                      </motion.div>
                    ))}
                  </AnimatePresence>
                  {bookmarksTotal > PAGE_SIZE && (
                    <PaginationControls page={bookmarksPage} total={bookmarksTotal} pageSize={PAGE_SIZE} onChange={setBookmarksPage} />
                  )}
                </div>
              )}
            </TabsContent>

            {/* Likes Tab */}
            <TabsContent value="likes">
              <div className="flex items-center justify-between mb-4">
                <h2 className="text-lg font-semibold">我的点赞</h2>
                <Badge variant="secondary">{likesTotal} 篇</Badge>
              </div>
              {loadingLikes ? (
                <LoadingSpinner />
              ) : likedArticles.length === 0 ? (
                <EmptyState icon={Heart} title="暂无点赞" description="浏览文章时点击点赞按钮即可添加" />
              ) : (
                <div className="space-y-3">
                  <AnimatePresence>
                    {likedArticles.map((article, idx) => (
                      <motion.div
                        key={article.id}
                        initial={{ opacity: 0, y: 10 }}
                        animate={{ opacity: 1, y: 0 }}
                        exit={{ opacity: 0, x: -20 }}
                        transition={{ delay: idx * 0.05 }}
                      >
                        <Card className="group hover:shadow-md transition-all duration-200 overflow-hidden">
                          <CardContent className="p-4">
                            <div className="flex gap-4">
                              {article.coverImage && (
                                <a href={`/blog/${article.slug}`} className="shrink-0">
                                  <img
                                    src={article.coverImage}
                                    alt={article.title}
                                    className="w-20 h-14 md:w-28 md:h-[4.5rem] object-cover rounded-lg group-hover:scale-105 transition-transform duration-300"
                                  />
                                </a>
                              )}
                              <div className="flex-1 min-w-0">
                                <div className="flex items-start justify-between gap-2">
                                  <a
                                    href={`/blog/${article.slug}`}
                                    className="font-medium text-sm md:text-base hover:text-emerald-600 dark:hover:text-emerald-400 transition-colors line-clamp-2"
                                  >
                                    {article.title}
                                  </a>
                                  <Button
                                    variant="ghost"
                                    size="icon"
                                    className="shrink-0 h-8 w-8 text-red-400 hover:text-red-500"
                                    onClick={() => removeLike(article.id)}
                                    title="取消点赞"
                                  >
                                    <Heart className="h-4 w-4 fill-current" />
                                  </Button>
                                </div>
                                {article.excerpt && (
                                  <p className="text-xs md:text-sm text-muted-foreground mt-1 line-clamp-2">
                                    {article.excerpt}
                                  </p>
                                )}
                                <div className="flex items-center gap-3 mt-2 text-xs text-muted-foreground flex-wrap">
                                  {article.category && (
                                    <span className="flex items-center gap-1">
                                      <Tag className="h-3 w-3" />
                                      {article.category.name}
                                    </span>
                                  )}
                                  <span className="flex items-center gap-1">
                                    <Eye className="h-3 w-3" />
                                    {article.views}
                                  </span>
                                  <span className="flex items-center gap-1">
                                    <Heart className="h-3 w-3" />
                                    {article.likes}
                                  </span>
                                  <span className="flex items-center gap-1">
                                    <Clock className="h-3 w-3" />
                                    {formatRelative(article.publishedAt || article.createdAt)}
                                  </span>
                                </div>
                              </div>
                            </div>
                          </CardContent>
                        </Card>
                      </motion.div>
                    ))}
                  </AnimatePresence>
                </div>
              )}
            </TabsContent>

            {/* Comments Tab */}
            <TabsContent value="comments">
              <div className="flex items-center justify-between mb-4">
                <h2 className="text-lg font-semibold">我的评论</h2>
                <Badge variant="secondary">{commentsTotal} 条</Badge>
              </div>
              {loadingComments ? (
                <LoadingSpinner />
              ) : comments.length === 0 ? (
                <EmptyState icon={MessageSquare} title="暂无评论" description="浏览文章时发表评论即可在此查看" />
              ) : (
                <div className="space-y-3">
                  <AnimatePresence>
                    {comments.map((comment, idx) => (
                      <motion.div
                        key={comment.id}
                        initial={{ opacity: 0, y: 10 }}
                        animate={{ opacity: 1, y: 0 }}
                        exit={{ opacity: 0, x: -20 }}
                        transition={{ delay: idx * 0.05 }}
                      >
                        <Card className="group hover:shadow-md transition-all duration-200">
                          <CardContent className="p-4">
                            <p className="text-sm leading-relaxed line-clamp-3">{comment.content}</p>
                            <div className="flex items-center gap-3 mt-3 text-xs text-muted-foreground flex-wrap">
                              {comment.article && (
                                <a
                                  href={`/blog/${comment.article.slug}`}
                                  className="flex items-center gap-1 hover:text-emerald-600 dark:hover:text-emerald-400 transition-colors"
                                >
                                  <FileText className="h-3 w-3" />
                                  {comment.article.title}
                                </a>
                              )}
                              <span className="flex items-center gap-1">
                                <Clock className="h-3 w-3" />
                                {formatRelative(comment.createdAt)}
                              </span>
                              {statusConfig[comment.status] && (
                                <Badge className={`text-[10px] ${statusConfig[comment.status].color}`}>
                                  {statusConfig[comment.status].label}
                                </Badge>
                              )}
                            </div>
                          </CardContent>
                        </Card>
                      </motion.div>
                    ))}
                  </AnimatePresence>
                  {commentsTotal > PAGE_SIZE && (
                    <PaginationControls page={commentsPage} total={commentsTotal} pageSize={PAGE_SIZE} onChange={setCommentsPage} />
                  )}
                </div>
              )}
            </TabsContent>

            {/* My Articles Tab - only shown for non-reader roles */}
            {showArticlesTab && (
            <TabsContent value="articles">
              <div className="flex items-center justify-between mb-4">
                <h2 className="text-lg font-semibold">我的文章</h2>
                <div className="flex items-center gap-2">
                  <Badge variant="secondary">{articlesTotal} 篇</Badge>
                  {['admin', 'superadmin', 'editor'].includes(userRole) && (
                    <Button
                      size="sm"
                      className="bg-emerald-600 hover:bg-emerald-700 text-white gap-1.5 h-8"
                      onClick={() => router.push('/admin/articles')}
                    >
                      <FileText className="h-3.5 w-3.5" />
                      管理文章
                    </Button>
                  )}
                </div>
              </div>
              {loadingArticles ? (
                <LoadingSpinner />
              ) : myArticles.length === 0 ? (
                <EmptyState
                  icon={FileText}
                  title="暂无文章"
                  description="开始创作您的第一篇文章吧"
                  actionLabel="写文章"
                  onAction={() => {
                    if (['admin', 'superadmin', 'editor'].includes(userRole)) {
                      router.push('/admin/articles');
                    }
                  }}
                />
              ) : (
                <div className="space-y-3">
                  <AnimatePresence>
                    {myArticles.map((article, idx) => (
                      <motion.div
                        key={article.id}
                        initial={{ opacity: 0, y: 10 }}
                        animate={{ opacity: 1, y: 0 }}
                        exit={{ opacity: 0, x: -20 }}
                        transition={{ delay: idx * 0.05 }}
                      >
                        <Card className="group hover:shadow-md transition-all duration-200 overflow-hidden">
                          <CardContent className="p-4">
                            <div className="flex gap-4">
                              {article.coverImage && (
                                <a href={`/blog/${article.slug}`} className="shrink-0">
                                  <img
                                    src={article.coverImage}
                                    alt={article.title}
                                    className="w-20 h-14 md:w-28 md:h-[4.5rem] object-cover rounded-lg group-hover:scale-105 transition-transform duration-300"
                                  />
                                </a>
                              )}
                              <div className="flex-1 min-w-0">
                                <div className="flex items-start justify-between gap-2">
                                  <a
                                    href={`/blog/${article.slug}`}
                                    className="font-medium text-sm md:text-base hover:text-emerald-600 dark:hover:text-emerald-400 transition-colors line-clamp-2"
                                  >
                                    {article.title}
                                  </a>
                                  <Badge className={`shrink-0 text-[10px] ${statusConfig[article.status]?.color || statusConfig.draft.color}`}>
                                    {statusConfig[article.status]?.label || article.status}
                                  </Badge>
                                </div>
                                {article.excerpt && (
                                  <p className="text-xs md:text-sm text-muted-foreground mt-1 line-clamp-2">
                                    {article.excerpt}
                                  </p>
                                )}
                                <div className="flex items-center gap-3 mt-2 text-xs text-muted-foreground flex-wrap">
                                  {article.category && (
                                    <span className="flex items-center gap-1">
                                      <Tag className="h-3 w-3" />
                                      {article.category.name}
                                    </span>
                                  )}
                                  <span className="flex items-center gap-1">
                                    <Eye className="h-3 w-3" />
                                    {article.views}
                                  </span>
                                  <span className="flex items-center gap-1">
                                    <Heart className="h-3 w-3" />
                                    {article.likes}
                                  </span>
                                  <span className="flex items-center gap-1">
                                    <MessageSquare className="h-3 w-3" />
                                    {article._count?.comments || 0}
                                  </span>
                                  <span className="flex items-center gap-1">
                                    <Clock className="h-3 w-3" />
                                    {formatRelative(article.publishedAt || article.createdAt)}
                                  </span>
                                </div>
                              </div>
                            </div>
                          </CardContent>
                        </Card>
                      </motion.div>
                    ))}
                  </AnimatePresence>
                  {articlesTotal > PAGE_SIZE && (
                    <PaginationControls page={articlesPage} total={articlesTotal} pageSize={PAGE_SIZE} onChange={setArticlesPage} />
                  )}
                </div>
              )}
            </TabsContent>
            )}
          </Tabs>
        </div>
      </main>

      <SiteFooter />
    </div>
  );
}

// ========== Sub-components ==========

function LoadingSpinner() {
  return (
    <div className="flex items-center justify-center py-16">
      <Loader2 className="h-6 w-6 animate-spin text-emerald-500" />
    </div>
  );
}

function EmptyState({
  icon: Icon,
  title,
  description,
  actionLabel,
  onAction,
}: {
  icon: React.ComponentType<{ className?: string }>;
  title: string;
  description: string;
  actionLabel?: string;
  onAction?: () => void;
}) {
  return (
    <div className="flex flex-col items-center justify-center py-16 text-center">
      <div className="w-16 h-16 rounded-2xl bg-muted/50 flex items-center justify-center mb-4">
        <Icon className="h-8 w-8 text-muted-foreground/50" />
      </div>
      <h3 className="font-medium text-muted-foreground">{title}</h3>
      <p className="text-sm text-muted-foreground/60 mt-1">{description}</p>
      {actionLabel && onAction && (
        <Button
          variant="outline"
          size="sm"
          className="mt-4 gap-1.5 text-emerald-600 border-emerald-500/30 hover:bg-emerald-50 dark:hover:bg-emerald-950/20"
          onClick={onAction}
        >
          <ExternalLink className="h-3.5 w-3.5" />
          {actionLabel}
        </Button>
      )}
    </div>
  );
}

function PaginationControls({
  page,
  total,
  pageSize,
  onChange,
}: {
  page: number;
  total: number;
  pageSize: number;
  onChange: (page: number) => void;
}) {
  const totalPages = Math.ceil(total / pageSize);
  if (totalPages <= 1) return null;

  return (
    <div className="flex items-center justify-center gap-2 pt-4">
      <Button
        variant="outline"
        size="sm"
        disabled={page <= 1}
        onClick={() => onChange(page - 1)}
        className="gap-1"
      >
        <ChevronLeft className="h-4 w-4" />
        上一页
      </Button>
      <span className="text-sm text-muted-foreground">
        {page} / {totalPages}
      </span>
      <Button
        variant="outline"
        size="sm"
        disabled={page >= totalPages}
        onClick={() => onChange(page + 1)}
        className="gap-1"
      >
        下一页
        <ChevronRight className="h-4 w-4" />
      </Button>
    </div>
  );
}
