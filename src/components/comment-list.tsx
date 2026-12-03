'use client';

import { useState } from 'react';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { MarkdownRenderer } from '@/components/markdown/markdown-renderer';
import {
  Reply, ChevronDown, ChevronUp, Shield, ExternalLink, Clock, MessageCircle,
} from 'lucide-react';
import { format } from 'date-fns';

interface CommentData {
  id: string;
  content: string;
  authorName: string;
  authorEmail?: string;
  authorUrl?: string;
  createdAt: string;
  status?: string;
  admin?: { id: string; name: string; username: string } | null;
  replies?: CommentData[];
}

interface CommentListProps {
  comments: CommentData[];
  allowMarkdown?: boolean;
  onReply?: (comment: CommentData) => void;
}

function CommentItem({
  comment,
  depth = 0,
  onReply,
  allowMarkdown,
}: {
  comment: CommentData;
  depth?: number;
  onReply?: (comment: CommentData) => void;
  allowMarkdown?: boolean;
}) {
  const [showReplies, setShowReplies] = useState(depth < 1);
  const isAdmin = !!comment.admin;

  return (
    <div className={depth > 0 ? `ml-6 md:ml-8 border-l-2 border-border/40 pl-4` : ''}>
      <div className="py-3">
        {/* Header */}
        <div className="flex items-center gap-2 mb-2 flex-wrap">
          <div className={`w-7 h-7 rounded-full flex items-center justify-center text-xs font-bold shrink-0 ${
            isAdmin
              ? 'bg-emerald-500/10 text-emerald-600 dark:text-emerald-400 ring-1 ring-emerald-500/30'
              : 'bg-muted text-muted-foreground'
          }`}>
            {isAdmin ? <Shield className="h-3.5 w-3.5" /> : (comment.authorName[0]?.toUpperCase() || '?')}
          </div>
          <span className={`font-medium text-sm ${isAdmin ? 'text-emerald-600 dark:text-emerald-400' : ''}`}>
            {comment.authorName}
          </span>
          {isAdmin && (
            <Badge className="text-[9px] bg-emerald-500/10 text-emerald-600 dark:text-emerald-400 border-emerald-500/20">
              <Shield className="h-2.5 w-2.5 mr-0.5" />作者
            </Badge>
          )}
          {comment.authorUrl && !isAdmin && (
            <a href={comment.authorUrl} target="_blank" rel="noopener noreferrer"
              className="text-muted-foreground hover:text-emerald-500">
              <ExternalLink className="h-3 w-3" />
            </a>
          )}
          <span className="text-xs text-muted-foreground flex items-center gap-1">
            <Clock className="h-3 w-3" />
            {format(new Date(comment.createdAt), 'yyyy-MM-dd HH:mm')}
          </span>
          {comment.replies && comment.replies.length > 0 && (
            <Badge variant="outline" className="text-[9px] gap-0.5 px-1.5 py-0">
              <MessageCircle className="h-2.5 w-2.5" />
              {comment.replies.length}
            </Badge>
          )}
        </div>

        {/* Content */}
        <div className="pl-9">
          {allowMarkdown ? (
            <div className="text-sm text-muted-foreground leading-relaxed prose prose-sm dark:prose-invert max-w-none
              prose-p:my-1 prose-headings:my-2 prose-ul:my-1 prose-ol:my-1 prose-li:my-0
              prose-code:bg-muted prose-code:px-1 prose-code:py-0.5 prose-code:rounded prose-code:text-xs prose-code:before:content-none prose-code:after:content-none
              prose-a:text-emerald-600 dark:prose-a:text-emerald-400
              prose-img:rounded-lg prose-img:max-w-full">
              <MarkdownRenderer content={comment.content} className="text-sm leading-relaxed" />
            </div>
          ) : (
            <p className="text-sm text-muted-foreground leading-relaxed whitespace-pre-wrap">{comment.content}</p>
          )}

          {/* Actions */}
          <div className="flex items-center gap-2 mt-2">
            {onReply && (
              <Button
                variant="ghost"
                size="sm"
                onClick={() => onReply(comment)}
                className="h-6 text-xs text-muted-foreground hover:text-foreground gap-1 px-2"
              >
                <Reply className="h-3 w-3" />回复
              </Button>
            )}
            {comment.replies && comment.replies.length > 0 && (
              <Button
                variant="ghost"
                size="sm"
                onClick={() => setShowReplies(!showReplies)}
                className="h-6 text-xs text-muted-foreground hover:text-foreground gap-1 px-2"
              >
                {showReplies ? (
                  <><ChevronUp className="h-3 w-3" />隐藏回复</>
                ) : (
                  <><ChevronDown className="h-3 w-3" />{comment.replies.length} 条回复</>
                )}
              </Button>
            )}
          </div>

          {/* Nested replies */}
          {showReplies && comment.replies && comment.replies.length > 0 && (
            <div className="mt-2">
              {comment.replies.map(reply => (
                <CommentItem
                  key={reply.id}
                  comment={reply}
                  depth={depth + 1}
                  onReply={onReply}
                  allowMarkdown={allowMarkdown}
                />
              ))}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}

export function CommentList({ comments, allowMarkdown = true, onReply }: CommentListProps) {
  if (comments.length === 0) {
    return (
      <div className="text-center py-8">
        <p className="text-muted-foreground">暂无评论，来说两句吧~</p>
      </div>
    );
  }

  return (
    <div className="space-y-1">
      {comments.map(comment => (
        <CommentItem
          key={comment.id}
          comment={comment}
          onReply={onReply}
          allowMarkdown={allowMarkdown}
        />
      ))}
    </div>
  );
}
