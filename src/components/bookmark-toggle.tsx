'use client';

import { useState, useEffect } from 'react';
import { Bookmark, BookmarkCheck } from 'lucide-react';
import { Button } from '@/components/ui/button';
import {
  Tooltip,
  TooltipContent,
  TooltipProvider,
  TooltipTrigger,
} from '@/components/ui/tooltip';
import { toast } from 'sonner';

interface BookmarkToggleProps {
  articleId?: string;
  pageId?: string;
  size?: 'sm' | 'default';
}

export function BookmarkToggle({ articleId, pageId, size = 'default' }: BookmarkToggleProps) {
  const [isBookmarked, setIsBookmarked] = useState(false);
  const [bookmarkId, setBookmarkId] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    checkBookmarkStatus();
  }, [articleId, pageId]);

  const checkBookmarkStatus = async () => {
    try {
      const res = await fetch('/api/bookmarks');
      if (res.ok) {
        const data = await res.json();
        const found = data.data?.find((b: { articleId?: string; pageId?: string; id: string }) =>
          articleId ? b.articleId === articleId : pageId ? b.pageId === pageId : false
        );
        if (found) {
          setIsBookmarked(true);
          setBookmarkId(found.id);
        }
      }
    } catch {
      // Not logged in or error, ignore
    }
  };

  const toggleBookmark = async () => {
    setLoading(true);
    try {
      if (isBookmarked && bookmarkId) {
        const res = await fetch(`/api/bookmarks/${bookmarkId}`, { method: 'DELETE' });
        if (res.ok) {
          setIsBookmarked(false);
          setBookmarkId(null);
          toast.success('已取消收藏');
        } else {
          const data = await res.json();
          toast.error(data.error || '操作失败');
        }
      } else {
        const res = await fetch('/api/bookmarks', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ articleId, pageId }),
        });
        if (res.ok) {
          const data = await res.json();
          setIsBookmarked(true);
          setBookmarkId(data.id);
          toast.success('已收藏');
        } else if (res.status === 401) {
          toast.error('请先登录后收藏');
        } else if (res.status === 409) {
          toast.info('已经收藏过了');
          checkBookmarkStatus(); // Re-sync
        } else {
          const data = await res.json();
          toast.error(data.error || '收藏失败');
        }
      }
    } catch {
      toast.error('操作失败');
    } finally {
      setLoading(false);
    }
  };

  const iconSize = size === 'sm' ? 'h-4 w-4' : 'h-5 w-5';

  return (
    <TooltipProvider>
      <Tooltip>
        <TooltipTrigger asChild>
          <Button
            variant="ghost"
            size={size === 'sm' ? 'sm' : 'default'}
            onClick={toggleBookmark}
            disabled={loading}
            className={`gap-1.5 ${
              isBookmarked
                ? 'text-amber-500 hover:text-amber-600'
                : 'text-muted-foreground hover:text-foreground'
            }`}
          >
            {isBookmarked ? (
              <BookmarkCheck className={iconSize} />
            ) : (
              <Bookmark className={iconSize} />
            )}
            {size !== 'sm' && <span>{isBookmarked ? '已收藏' : '收藏'}</span>}
          </Button>
        </TooltipTrigger>
        <TooltipContent>
          {isBookmarked ? '取消收藏' : '收藏文章'}
        </TooltipContent>
      </Tooltip>
    </TooltipProvider>
  );
}
