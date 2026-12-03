'use client';

import { useEffect, useState, useCallback } from 'react';
import { SiteHeader } from '@/components/preview/site-header';
import { SiteFooter } from '@/components/preview/site-footer';
import { Card, CardContent } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Skeleton } from '@/components/ui/skeleton';
import { motion } from 'framer-motion';
import {
  Clock, Globe, Loader2, Heart, MessageCircle, Share2,
  ChevronDown, Sparkles,
} from 'lucide-react';
import { format, isToday, isYesterday, isThisWeek, subDays } from 'date-fns';
import { zhCN } from 'date-fns/locale';

interface MomentItem {
  id: string;
  content: string;
  media?: string;
  status: string;
  visibility: string;
  likes?: number;
  createdAt: string;
}

interface SiteConfig {
  site_name?: string;
  site_description?: string;
  site_logo_url?: string;
  owner_name?: string;
  owner_avatar?: string;
}

interface LikedState {
  [key: string]: boolean;
}

type TimeGroup = 'today' | 'yesterday' | 'thisWeek' | 'earlier';

const groupLabel: Record<TimeGroup, string> = {
  today: '今天',
  yesterday: '昨天',
  thisWeek: '本周',
  earlier: '更早',
};

function getTimeGroup(date: Date): TimeGroup {
  if (isToday(date)) return 'today';
  if (isYesterday(date)) return 'yesterday';
  if (isThisWeek(date)) return 'thisWeek';
  return 'earlier';
}

function formatGroupDate(date: Date): string {
  if (isToday(date)) return '今天';
  if (isYesterday(date)) return '昨天';
  return format(date, 'M月d日 EEEE', { locale: zhCN });
}

// Image Grid Component
function ImageGrid({ urls }: { urls: string[] }) {
  const count = urls.length;

  if (count === 1) {
    return (
      <div className="mt-3">
        <img src={urls[0]} alt="" className="max-h-80 rounded-lg object-cover w-auto" loading="lazy" />
      </div>
    );
  }

  if (count === 2) {
    return (
      <div className="mt-3 grid grid-cols-2 gap-1.5">
        {urls.map((url, i) => (
          <img key={i} src={url} alt="" className="w-full aspect-square rounded-lg object-cover" loading="lazy" />
        ))}
      </div>
    );
  }

  if (count === 3) {
    return (
      <div className="mt-3 grid grid-cols-3 gap-1.5">
        <img src={urls[0]} alt="" className="col-span-2 row-span-2 aspect-square rounded-lg object-cover" loading="lazy" />
        <img src={urls[1]} alt="" className="aspect-square rounded-lg object-cover" loading="lazy" />
        <img src={urls[2]} alt="" className="aspect-square rounded-lg object-cover" loading="lazy" />
      </div>
    );
  }

  if (count === 4) {
    return (
      <div className="mt-3 grid grid-cols-2 gap-1.5">
        {urls.map((url, i) => (
          <img key={i} src={url} alt="" className="aspect-square rounded-lg object-cover" loading="lazy" />
        ))}
      </div>
    );
  }

  // 5+ images: 3 columns grid, show first 9
  const displayUrls = urls.slice(0, 9);
  return (
    <div className="mt-3 grid grid-cols-3 gap-1.5">
      {displayUrls.map((url, i) => (
        <div key={i} className="relative">
          <img src={url} alt="" className="aspect-square rounded-lg object-cover w-full" loading="lazy" />
          {i === 8 && urls.length > 9 && (
            <div className="absolute inset-0 bg-black/50 rounded-lg flex items-center justify-center">
              <span className="text-white font-bold text-lg">+{urls.length - 9}</span>
            </div>
          )}
        </div>
      ))}
    </div>
  );
}

export default function MomentsPage() {
  const [moments, setMoments] = useState<MomentItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [loadingMore, setLoadingMore] = useState(false);
  const [hasMore, setHasMore] = useState(true);
  const [siteConfig, setSiteConfig] = useState<SiteConfig>({});
  const [likedMoments, setLikedMoments] = useState<LikedState>({});
  const [likeCounts, setLikeCounts] = useState<Record<string, number>>({});
  const pageSize = 10;
  const [currentPage, setCurrentPage] = useState(1);

  useEffect(() => {
    async function loadConfig() {
      try {
        const res = await fetch('/api/site-config');
        if (res.ok) {
          const data = await res.json();
          setSiteConfig(data);
        }
      } catch { /* keep defaults */ }
    }
    loadConfig();
  }, []);

  useEffect(() => {
    fetchMoments(1, true);
  }, []);

  const fetchMoments = useCallback(async (page: number, isInitial: boolean = false) => {
    if (isInitial) setLoading(true);
    else setLoadingMore(true);

    try {
      const res = await fetch(`/api/moments?status=published&pageSize=${pageSize}&page=${page}`);
      if (res.ok) {
        const data = await res.json();
        const items = Array.isArray(data) ? data : data.data || [];

        if (isInitial) {
          setMoments(items);
        } else {
          setMoments(prev => [...prev, ...items]);
        }

        setHasMore(items.length >= pageSize);
        setCurrentPage(page);
      }
    } catch {
      // Keep empty
    } finally {
      setLoading(false);
      setLoadingMore(false);
    }
  }, []);

  const handleLoadMore = () => {
    fetchMoments(currentPage + 1);
  };

  const handleLike = (momentId: string) => {
    setLikedMoments(prev => {
      const isLiked = prev[momentId];
      setLikeCounts(counts => ({
        ...counts,
        [momentId]: (counts[momentId] || 0) + (isLiked ? -1 : 1),
      }));
      return { ...prev, [momentId]: !isLiked };
    });
  };

  const ownerName = siteConfig.site_name || '管理员';
  const ownerAvatar = siteConfig.site_logo_url || '';

  // Group moments by time
  const groupedMoments = moments.reduce((acc, moment) => {
    const date = new Date(moment.createdAt);
    const group = getTimeGroup(date);
    if (!acc[group]) acc[group] = [];
    acc[group].push(moment);
    return acc;
  }, {} as Record<TimeGroup, MomentItem[]>);

  const groupOrder: TimeGroup[] = ['today', 'yesterday', 'thisWeek', 'earlier'];

  const parseMedia = (media?: string): string[] => {
    if (!media) return [];
    try {
      const parsed = JSON.parse(media);
      if (Array.isArray(parsed)) return parsed;
      return [media];
    } catch {
      return [media];
    }
  };

  // Moment Card Component
  const MomentCard = ({ moment, index }: { moment: MomentItem; index: number }) => {
    const mediaUrls = parseMedia(moment.media);
    const isLiked = likedMoments[moment.id] || false;
    const likeCount = likeCounts[moment.id] ?? (moment.likes || 0);

    return (
      <motion.div
        initial={{ opacity: 0, x: -20 }}
        animate={{ opacity: 1, x: 0 }}
        transition={{ delay: index * 0.03, duration: 0.4, ease: 'easeOut' }}
        className="relative pl-8 md:pl-12 pb-6"
      >
        {/* Timeline dot with glow */}
        <div className="absolute left-0 md:left-3 top-3 z-10">
          <div className="w-3 h-3 rounded-full bg-emerald-500 ring-4 ring-background pulse-glow" />
        </div>
        {/* Timeline line with subtle pattern */}
        <div className="absolute left-[5px] md:left-[13px] top-6 bottom-0 w-0.5 bg-border/60" style={{ backgroundImage: 'repeating-linear-gradient(180deg, transparent, transparent 4px, oklch(0.527 0.17 155.69 / 15%) 4px, oklch(0.527 0.17 155.69 / 15%) 8px)' }} />

        <Card className="border-border/60 hover:shadow-lg transition-all duration-300 ml-2">
          <CardContent className="p-4 md:p-5">
            <div className="flex items-start gap-3">
              {/* Avatar */}
              {ownerAvatar ? (
                <img src={ownerAvatar} alt={ownerName} className="w-10 h-10 rounded-full object-cover shrink-0 ring-2 ring-emerald-500/20" />
              ) : (
                <div className="w-10 h-10 rounded-full bg-gradient-to-br from-emerald-500 to-teal-600 flex items-center justify-center text-sm font-bold text-white shrink-0 ring-2 ring-emerald-500/20">
                  {ownerName[0]}
                </div>
              )}
              <div className="flex-1 min-w-0">
                <div className="flex items-center gap-2 mb-2 flex-wrap">
                  <span className="font-medium text-sm">{ownerName}</span>
                  <span className="text-xs text-muted-foreground">
                    {format(new Date(moment.createdAt), 'HH:mm')}
                  </span>
                  {moment.visibility === 'public' && (
                    <Badge variant="outline" className="text-[10px] border-emerald-500/30 text-emerald-600 dark:text-emerald-400">
                      <Globe className="h-2.5 w-2.5 mr-0.5" />公开
                    </Badge>
                  )}
                </div>
                <p className="text-sm leading-relaxed whitespace-pre-wrap">{moment.content}</p>

                {/* Image Grid */}
                {mediaUrls.length > 0 && (
                  <ImageGrid urls={mediaUrls} />
                )}

                {/* Actions */}
                <div className="flex items-center gap-1 mt-3 -ml-2">
                  <Button
                    variant="ghost"
                    size="sm"
                    onClick={() => handleLike(moment.id)}
                    className={`h-8 gap-1.5 text-xs transition-all duration-200 ${isLiked ? 'text-rose-500 hover:text-rose-600' : 'text-muted-foreground hover:text-foreground'}`}
                  >
                    <Heart className={`h-4 w-4 transition-transform duration-200 ${isLiked ? 'fill-current scale-110' : ''}`} />
                    <span className={`${likeCount > 0 ? 'inline' : 'hidden'}`}>{likeCount > 0 ? likeCount : ''}</span>
                  </Button>
                  <Button variant="ghost" size="sm" className="h-8 gap-1.5 text-xs text-muted-foreground hover:text-foreground">
                    <MessageCircle className="h-4 w-4" />
                  </Button>
                  <Button variant="ghost" size="sm" className="h-8 gap-1.5 text-xs text-muted-foreground hover:text-foreground">
                    <Share2 className="h-4 w-4" />
                  </Button>
                </div>
              </div>
            </div>
          </CardContent>
        </Card>
      </motion.div>
    );
  };

  return (
    <div className="min-h-screen flex flex-col bg-background">
      <SiteHeader />
      <main className="flex-1">
        {/* Hero */}
        <section className="relative overflow-hidden border-b border-border/40">
          <div className="absolute inset-0 bg-gradient-to-br from-emerald-50 via-teal-50 to-emerald-100/50 dark:from-emerald-950/30 dark:via-teal-950/20 dark:to-emerald-950/10" />
          <div className="absolute inset-0 opacity-[0.03] dark:opacity-[0.05]">
            <div className="absolute inset-0" style={{
              backgroundImage: `radial-gradient(circle at 20% 50%, currentColor 1px, transparent 1px),
                               radial-gradient(circle at 80% 50%, currentColor 1px, transparent 1px)`,
              backgroundSize: '40px 40px',
            }} />
          </div>
          <div className="relative max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-12 md:py-20">
            <motion.div initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} className="text-center">
              <Badge className="mb-4 bg-emerald-500/10 text-emerald-600 dark:text-emerald-400 border-emerald-500/20">
                <Clock className="h-3 w-3 mr-1" /> 瞬间
              </Badge>
              <h1 className="text-3xl md:text-5xl font-bold mb-4 gradient-text-animated">生活随笔</h1>
              <p className="text-muted-foreground text-lg max-w-2xl mx-auto">
                记录生活中的点滴思考与感悟
              </p>
            </motion.div>
          </div>
        </section>

        <div className="max-w-2xl mx-auto px-4 sm:px-6 lg:px-8 py-8 md:py-12">
          {loading ? (
            <div className="space-y-6">
              {[1, 2, 3, 4].map(i => (
                <div key={i} className="relative pl-8 md:pl-12 pb-6">
                  <div className="absolute left-0 md:left-3 top-3 w-3 h-3 rounded-full bg-muted ring-4 ring-background" />
                  <div className="absolute left-[5px] md:left-[13px] top-6 bottom-0 w-0.5 bg-border/60" />
                  <Card className="border-border/60 ml-2">
                    <CardContent className="p-4 md:p-5">
                      <div className="flex items-start gap-3">
                        <Skeleton className="w-10 h-10 rounded-full shrink-0" />
                        <div className="flex-1 space-y-3">
                          <div className="flex items-center gap-2">
                            <Skeleton className="h-4 w-16" />
                            <Skeleton className="h-3 w-12" />
                          </div>
                          <Skeleton className="h-4 w-full" />
                          <Skeleton className="h-4 w-3/4" />
                        </div>
                      </div>
                    </CardContent>
                  </Card>
                </div>
              ))}
            </div>
          ) : moments.length === 0 ? (
            <div className="text-center py-20">
              <div className="w-20 h-20 mx-auto mb-6 rounded-2xl bg-emerald-500/10 flex items-center justify-center">
                <Sparkles className="h-10 w-10 text-emerald-500/40" />
              </div>
              <p className="text-lg font-medium text-muted-foreground">暂无瞬间</p>
              <p className="text-sm text-muted-foreground mt-1">还没有发布任何瞬间</p>
            </div>
          ) : (
            <>
              {groupOrder.map(group => {
                const groupMoments = groupedMoments[group];
                if (!groupMoments || groupMoments.length === 0) return null;

                return (
                  <div key={group} className="mb-8">
                    {/* Group Header */}
                    <div className="flex items-center gap-3 mb-4 pl-8 md:pl-12">
                      <Badge variant="outline" className="text-xs font-medium border-emerald-500/30 text-emerald-600 dark:text-emerald-400">
                        {groupLabel[group]}
                      </Badge>
                      {groupMoments[0] && (
                        <span className="text-xs text-muted-foreground">
                          {formatGroupDate(new Date(groupMoments[0].createdAt))}
                        </span>
                      )}
                    </div>

                    {/* Timeline Items */}
                    <div className="relative">
                      {/* Main Timeline Line with pattern */}
                      <div className="absolute left-[5px] md:left-[13px] top-0 bottom-0 w-0.5 bg-border/40" style={{ backgroundImage: 'repeating-linear-gradient(180deg, transparent, transparent 6px, oklch(0.527 0.17 155.69 / 12%) 6px, oklch(0.527 0.17 155.69 / 12%) 10px)' }} />

                      {groupMoments.map((moment, idx) => (
                        <MomentCard key={moment.id} moment={moment} index={idx} />
                      ))}
                    </div>
                  </div>
                );
              })}

              {/* Load More */}
              {hasMore && (
                <div className="text-center pt-4 pb-8">
                  <Button
                    variant="outline"
                    size="lg"
                    onClick={handleLoadMore}
                    disabled={loadingMore}
                    className="gap-2 min-w-[160px]"
                  >
                    {loadingMore ? (
                      <>
                        <Loader2 className="h-4 w-4 animate-spin" />
                        加载中...
                      </>
                    ) : (
                      <>
                        <ChevronDown className="h-4 w-4" />
                        加载更多
                      </>
                    )}
                  </Button>
                </div>
              )}
            </>
          )}
        </div>
      </main>
      <SiteFooter />
    </div>
  );
}
