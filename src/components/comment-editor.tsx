'use client';

import { useState, useRef, useCallback } from 'react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Textarea } from '@/components/ui/textarea';
import { Card, CardContent } from '@/components/ui/card';
import {
  Bold, Italic, Code, Link2, Image as ImageIcon, List,
  Send, X, Smile, Quote, AtSign, Eye
} from 'lucide-react';
import {
  Tooltip,
  TooltipContent,
  TooltipProvider,
  TooltipTrigger,
} from '@/components/ui/tooltip';
import { MarkdownRenderer } from '@/components/markdown/markdown-renderer';

interface CommentEditorProps {
  onSubmit: (data: {
    content: string;
    authorName: string;
    authorEmail: string;
    authorUrl?: string;
    parentId?: string;
  }) => void;
  replyTo?: { id: string; authorName: string } | null;
  onCancelReply?: () => void;
  isLoggedIn?: boolean;
  userName?: string;
  userEmail?: string;
  submitting?: boolean;
  allowMarkdown?: boolean;
  requireLogin?: boolean;
}

const toolbarActions = [
  { icon: Bold, label: '粗体 (Ctrl+B)', prefix: '**', suffix: '**', placeholder: '粗体文字', shortcut: 'b' },
  { icon: Italic, label: '斜体 (Ctrl+I)', prefix: '_', suffix: '_', placeholder: '斜体文字', shortcut: 'i' },
  { icon: Code, label: '代码 (Ctrl+E)', prefix: '`', suffix: '`', placeholder: '代码', shortcut: 'e' },
  { icon: Link2, label: '链接 (Ctrl+K)', prefix: '[', suffix: '](https://)', placeholder: '链接文字', shortcut: 'k' },
  { icon: ImageIcon, label: '图片', prefix: '![', suffix: '](https://)', placeholder: '图片描述' },
  { icon: List, label: '列表', prefix: '- ', suffix: '', placeholder: '列表项' },
  { icon: Quote, label: '引用', prefix: '> ', suffix: '', placeholder: '引用内容' },
];

export function CommentEditor({
  onSubmit,
  replyTo,
  onCancelReply,
  isLoggedIn,
  userName,
  userEmail,
  submitting,
  allowMarkdown = true,
  requireLogin = false,
}: CommentEditorProps) {
  const [content, setContent] = useState('');
  const [authorName, setAuthorName] = useState(userName || '');
  const [authorEmail, setAuthorEmail] = useState(userEmail || '');
  const [authorUrl, setAuthorUrl] = useState('');
  const [showPreview, setShowPreview] = useState(false);
  const textareaRef = useRef<HTMLTextAreaElement>(null);

  const insertMarkdown = useCallback((prefix: string, suffix: string, placeholder: string) => {
    const textarea = textareaRef.current;
    if (!textarea) return;

    const start = textarea.selectionStart;
    const end = textarea.selectionEnd;
    const selectedText = content.substring(start, end);
    const replacement = selectedText
      ? `${prefix}${selectedText}${suffix}`
      : `${prefix}${placeholder}${suffix}`;

    const newContent = content.substring(0, start) + replacement + content.substring(end);
    setContent(newContent);

    setTimeout(() => {
      textarea.focus();
      const cursorPos = selectedText
        ? start + prefix.length + selectedText.length + suffix.length
        : start + prefix.length + placeholder.length + suffix.length;
      textarea.setSelectionRange(cursorPos, cursorPos);
    }, 0);
  }, [content]);

  const handleKeyDown = useCallback((e: React.KeyboardEvent) => {
    if (!allowMarkdown) return;

    const isCtrlOrMeta = e.ctrlKey || e.metaKey;
    if (!isCtrlOrMeta) return;

    const key = e.key.toLowerCase();
    const action = toolbarActions.find(a => a.shortcut === key);
    if (action) {
      e.preventDefault();
      insertMarkdown(action.prefix, action.suffix, action.placeholder);
    }
  }, [allowMarkdown, insertMarkdown]);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!content.trim()) return;
    if (!isLoggedIn && !authorName.trim()) return;

    onSubmit({
      content: content.trim(),
      authorName: isLoggedIn ? (userName || '用户') : authorName.trim(),
      authorEmail: isLoggedIn ? (userEmail || '') : authorEmail.trim(),
      authorUrl: authorUrl.trim() || undefined,
      parentId: replyTo?.id,
    });

    setContent('');
  };

  return (
    <Card className="border-border/60">
      <CardContent className="p-4 md:p-6">
        <form onSubmit={handleSubmit} className="space-y-4">
          {/* Reply indicator */}
          {replyTo && (
            <div className="flex items-center gap-2 text-sm bg-emerald-500/5 border border-emerald-500/20 rounded-lg px-3 py-2">
              <AtSign className="h-3.5 w-3.5 text-emerald-500" />
              <span>回复 <strong className="text-emerald-600 dark:text-emerald-400">{replyTo.authorName}</strong></span>
              <button type="button" onClick={onCancelReply} className="ml-auto text-muted-foreground hover:text-foreground">
                <X className="h-3.5 w-3.5" />
              </button>
            </div>
          )}

          {/* Name, Email, URL (for anonymous users) */}
          {!isLoggedIn && !requireLogin && (
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <Input
                value={authorName}
                onChange={e => setAuthorName(e.target.value)}
                placeholder="昵称 *"
                required
                className="bg-background"
              />
              <Input
                type="email"
                value={authorEmail}
                onChange={e => setAuthorEmail(e.target.value)}
                placeholder="邮箱（选填，不公开显示）"
                className="bg-background"
              />
            </div>
          )}

          {requireLogin && !isLoggedIn && (
            <div className="text-sm text-muted-foreground bg-muted/50 rounded-lg p-3 border border-border/40">
              <p>请先 <a href="/admin/login" className="text-emerald-600 dark:text-emerald-400 underline">登录</a> 后发表评论</p>
            </div>
          )}

          {/* Markdown toolbar */}
          {allowMarkdown && (!requireLogin || isLoggedIn) && (
            <div className="flex items-center gap-0.5 border-b border-border/40 pb-2">
              <TooltipProvider>
                {toolbarActions.map((action, idx) => (
                  <Tooltip key={idx}>
                    <TooltipTrigger asChild>
                      <button
                        type="button"
                        onClick={() => insertMarkdown(action.prefix, action.suffix, action.placeholder)}
                        className="p-1.5 rounded hover:bg-muted text-muted-foreground hover:text-foreground transition-colors"
                      >
                        <action.icon className="h-3.5 w-3.5" />
                      </button>
                    </TooltipTrigger>
                    <TooltipContent className="text-xs">{action.label}</TooltipContent>
                  </Tooltip>
                ))}
              </TooltipProvider>
              <div className="ml-auto flex items-center gap-1">
                <Button
                  type="button"
                  variant="ghost"
                  size="sm"
                  onClick={() => setShowPreview(!showPreview)}
                  className="text-xs h-7 text-muted-foreground gap-1"
                >
                  <Eye className="h-3 w-3" />
                  {showPreview ? '编辑' : '预览'}
                </Button>
              </div>
            </div>
          )}

          {/* Content area */}
          {showPreview ? (
            <div className="min-h-[100px] p-3 rounded-md border border-input bg-background text-sm">
              {content.trim() ? (
                <MarkdownRenderer content={content} className="text-sm leading-relaxed" />
              ) : (
                <span className="text-muted-foreground">暂无内容</span>
              )}
            </div>
          ) : (
            <textarea
              ref={textareaRef}
              value={content}
              onChange={e => setContent(e.target.value)}
              onKeyDown={handleKeyDown}
              placeholder={allowMarkdown ? '写下你的评论... (支持 Markdown，Ctrl+B 粗体，Ctrl+I 斜体，Ctrl+K 链接)' : '写下你的评论...'}
              rows={4}
              required
              className="comment-textarea w-full rounded-md border border-input bg-background px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-emerald-500 resize-y"
            />
          )}

          {/* Website URL (optional) */}
          {!isLoggedIn && !requireLogin && (
            <Input
              value={authorUrl}
              onChange={e => setAuthorUrl(e.target.value)}
              placeholder="个人网站（选填）"
              className="bg-background"
            />
          )}

          {/* Submit */}
          <div className="flex items-center justify-between">
            <p className="text-xs text-muted-foreground">
              {allowMarkdown && '支持 Markdown 格式 · Ctrl+B 粗体 · Ctrl+I 斜体 · Ctrl+K 链接'}
            </p>
            <Button
              type="submit"
              disabled={submitting || !content.trim() || (!isLoggedIn && !authorName.trim())}
              className="bg-emerald-600 hover:bg-emerald-700 text-white gap-2"
            >
              <Send className="h-4 w-4" />
              {submitting ? '提交中...' : replyTo ? '回复' : '提交评论'}
            </Button>
          </div>
        </form>
      </CardContent>
    </Card>
  );
}
