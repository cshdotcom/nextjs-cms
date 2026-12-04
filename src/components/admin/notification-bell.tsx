'use client';

import { useState, useEffect, useRef, useCallback } from 'react';
import { useRouter } from 'next/navigation';
import { useSession } from 'next-auth/react';
import { Bell, MessageSquare, Shield, FileText, Globe, Check, CheckCheck, Megaphone, Loader2, PencilLine } from 'lucide-react';
import { useRealtimeNotifications, type RealtimeNotification } from '@/hooks/use-realtime-notifications';
import { Button } from '@/components/ui/button';
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu';
import { ScrollArea } from '@/components/ui/scroll-area';
import { Badge } from '@/components/ui/badge';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Textarea } from '@/components/ui/textarea';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog';
import { toast } from 'sonner';

interface Notification {
  id: string;
  type: string;
  title: string;
  message: string;
  link: string | null;
  read: boolean;
  createdAt: string;
}

const NOTIFICATION_ICONS: Record<string, React.ComponentType<{ className?: string }>> = {
  comment: MessageSquare,
  security: Shield,
  article: FileText,
  seo: Globe,
  system: Bell,
  announcement: Megaphone,
};

const NOTIFICATION_COLORS: Record<string, string> = {
  comment: 'text-blue-400',
  security: 'text-red-400',
  article: 'text-emerald-400',
  seo: 'text-purple-400',
  system: 'text-amber-400',
  announcement: 'text-sky-400',
};

function formatTimeAgo(dateStr: string): string {
  const date = new Date(dateStr);
  const now = new Date();
  const diffMs = now.getTime() - date.getTime();
  const diffMin = Math.floor(diffMs / 60000);
  const diffHour = Math.floor(diffMs / 3600000);
  const diffDay = Math.floor(diffMs / 86400000);

  if (diffMin < 1) return '刚刚';
  if (diffMin < 60) return `${diffMin}分钟前`;
  if (diffHour < 24) return `${diffHour}小时前`;
  if (diffDay < 30) return `${diffDay}天前`;
  return date.toLocaleDateString('zh-CN');
}

type NotificationLevel = 'info' | 'success' | 'warning' | 'error';

/**
 * The /api/notifications POST endpoint only accepts a fixed `type` enum
 * (comment/article/system/security/seo). Map the composer's "level" to the
 * closest semantic type so the bell shows a matching icon/color.
 */
const LEVEL_TO_TYPE: Record<NotificationLevel, string> = {
  info: 'system',
  success: 'article',
  warning: 'seo',
  error: 'security',
};

const LEVEL_LABELS: Array<{ value: NotificationLevel; label: string }> = [
  { value: 'info', label: '信息（蓝色铃铛）' },
  { value: 'success', label: '成功（绿色）' },
  { value: 'warning', label: '警告（紫色）' },
  { value: 'error', label: '错误（红色）' },
];

interface AdminUserOption {
  id: string;
  username: string;
  name: string | null;
  role: string;
}

interface ComposeNotificationDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  onSent?: () => void;
}

function ComposeNotificationDialog({ open, onOpenChange, onSent }: ComposeNotificationDialogProps) {
  const [title, setTitle] = useState('');
  const [content, setContent] = useState('');
  const [targetType, setTargetType] = useState<'all' | 'user'>('all');
  const [targetUserId, setTargetUserId] = useState('');
  const [level, setLevel] = useState<NotificationLevel>('info');
  const [users, setUsers] = useState<AdminUserOption[]>([]);
  const [usersLoaded, setUsersLoaded] = useState(false);
  const [sending, setSending] = useState(false);

  // Lazily load the admin user list the first time the dialog opens
  useEffect(() => {
    if (!open || usersLoaded) return;
    let cancelled = false;
    fetch('/api/admin')
      .then((res) => (res.ok ? res.json() : []))
      .then((data: AdminUserOption[]) => {
        if (!cancelled && Array.isArray(data)) {
          setUsers(data);
          setUsersLoaded(true);
        }
      })
      .catch(() => {
        // Silently ignore - user-specific targeting just stays empty
      });
    return () => {
      cancelled = true;
    };
  }, [open, usersLoaded]);

  const resetForm = () => {
    setTitle('');
    setContent('');
    setTargetType('all');
    setTargetUserId('');
    setLevel('info');
  };

  const handleSend = async () => {
    if (!title.trim()) {
      toast.error('请填写通知标题');
      return;
    }
    if (!content.trim()) {
      toast.error('请填写通知内容');
      return;
    }
    if (targetType === 'user' && !targetUserId) {
      toast.error('请选择接收通知的用户');
      return;
    }

    setSending(true);
    try {
      const res = await fetch('/api/notifications', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          type: LEVEL_TO_TYPE[level],
          title: title.trim(),
          message: content.trim(),
          link: null,
          adminId: targetType === 'user' ? targetUserId : null,
        }),
      });
      if (res.ok) {
        toast.success(targetType === 'user' ? '通知已发送给指定用户' : '通知已发送给所有用户');
        resetForm();
        onOpenChange(false);
        onSent?.();
      } else {
        const data = await res.json().catch(() => null);
        toast.error(data?.error || '发送通知失败');
      }
    } catch {
      toast.error('发送通知失败，请重试');
    } finally {
      setSending(false);
    }
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-lg bg-zinc-900 border-zinc-800 text-white">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2 text-white">
            <PencilLine className="h-5 w-5 text-emerald-400" />
            写通知
          </DialogTitle>
          <DialogDescription className="text-zinc-400">
            向后台用户发送一条站内通知
          </DialogDescription>
        </DialogHeader>

        <div className="space-y-4">
          <div className="space-y-2">
            <Label htmlFor="notify-title" className="text-zinc-300">
              标题 <span className="text-red-400">*</span>
            </Label>
            <Input
              id="notify-title"
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              placeholder="通知标题"
              maxLength={100}
              className="bg-zinc-800 border-zinc-700 text-white placeholder:text-zinc-500 focus-visible:ring-emerald-500"
            />
          </div>

          <div className="space-y-2">
            <Label htmlFor="notify-content" className="text-zinc-300">
              内容 <span className="text-red-400">*</span>
            </Label>
            <Textarea
              id="notify-content"
              value={content}
              onChange={(e) => setContent(e.target.value)}
              placeholder="通知内容"
              rows={4}
              maxLength={500}
              className="bg-zinc-800 border-zinc-700 text-white placeholder:text-zinc-500 focus-visible:ring-emerald-500"
            />
            <p className="text-right text-[11px] text-zinc-600">{content.length}/500</p>
          </div>

          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <div className="space-y-2">
              <Label className="text-zinc-300">接收对象</Label>
              <Select
                value={targetType}
                onValueChange={(value) => setTargetType(value as 'all' | 'user')}
              >
                <SelectTrigger className="bg-zinc-800 border-zinc-700 text-white focus:ring-emerald-500">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent className="bg-zinc-900 border-zinc-700 text-white">
                  <SelectItem value="all">所有用户</SelectItem>
                  <SelectItem value="user">指定用户</SelectItem>
                </SelectContent>
              </Select>
            </div>

            <div className="space-y-2">
              <Label className="text-zinc-300">级别</Label>
              <Select
                value={level}
                onValueChange={(value) => setLevel(value as NotificationLevel)}
              >
                <SelectTrigger className="bg-zinc-800 border-zinc-700 text-white focus:ring-emerald-500">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent className="bg-zinc-900 border-zinc-700 text-white">
                  {LEVEL_LABELS.map((option) => (
                    <SelectItem key={option.value} value={option.value}>
                      {option.label}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
          </div>

          {targetType === 'user' && (
            <div className="space-y-2">
              <Label className="text-zinc-300">选择用户</Label>
              <Select value={targetUserId} onValueChange={setTargetUserId}>
                <SelectTrigger className="bg-zinc-800 border-zinc-700 text-white focus:ring-emerald-500">
                  <SelectValue placeholder={usersLoaded ? '选择用户' : '加载用户列表...'} />
                </SelectTrigger>
                <SelectContent className="bg-zinc-900 border-zinc-700 text-white max-h-60">
                  {users.map((user) => (
                    <SelectItem key={user.id} value={user.id}>
                      {user.name || user.username}
                      <span className="ml-2 text-xs text-zinc-500">@{user.username}</span>
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
          )}
        </div>

        <DialogFooter>
          <Button
            variant="ghost"
            onClick={() => onOpenChange(false)}
            className="text-zinc-400 hover:text-white hover:bg-zinc-800"
          >
            取消
          </Button>
          <Button
            onClick={handleSend}
            disabled={sending}
            className="gap-2 bg-emerald-600 hover:bg-emerald-700 text-white"
          >
            {sending ? (
              <Loader2 className="h-4 w-4 animate-spin" />
            ) : (
              <Megaphone className="h-4 w-4" />
            )}
            发送通知
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}

export function NotificationBell() {
  const router = useRouter();
  const { data: session } = useSession();
  const [notifications, setNotifications] = useState<Notification[]>([]);
  const [unreadCount, setUnreadCount] = useState(0);
  const [open, setOpen] = useState(false);
  const [composeOpen, setComposeOpen] = useState(false);
  const intervalRef = useRef<ReturnType<typeof setInterval> | null>(null);

  // Only admins/superadmins may send notifications (API enforces this too)
  const role = (session?.user as { role?: string })?.role;
  const canCompose = role === 'superadmin' || role === 'admin';

  // Real-time WebSocket notifications
  const adminId = (session?.user as { adminId?: string })?.adminId;
  useRealtimeNotifications({
    adminId,
    enabled: !!adminId,
    onNotification: (notification: RealtimeNotification) => {
      // Add the real-time notification to the list
      const newNotification: Notification = {
        id: notification.id,
        type: notification.type,
        title: notification.title,
        message: notification.message,
        link: notification.link,
        read: false,
        createdAt: notification.createdAt,
      };
      setNotifications((prev) => [newNotification, ...prev].slice(0, 20));
      setUnreadCount((prev) => prev + 1);
    },
  });

  const loadNotifications = useCallback(async () => {
    try {
      const res = await fetch('/api/notifications?pageSize=10');
      if (res.ok) {
        const data = await res.json();
        setNotifications(data.data || []);
        setUnreadCount(data.unreadCount || 0);
      }
    } catch {
      // Silently ignore fetch errors
    }
  }, []);

  useEffect(() => {
    // Initial load deferred via setTimeout (keeps the effect body free of a
    // synchronous setState call); then auto-refresh every 30 seconds.
    const initialTimer = setTimeout(loadNotifications, 0);
    intervalRef.current = setInterval(loadNotifications, 30000);

    return () => {
      clearTimeout(initialTimer);
      if (intervalRef.current) {
        clearInterval(intervalRef.current);
      }
    };
  }, [loadNotifications]);

  const handleMarkAllRead = async () => {
    try {
      const res = await fetch('/api/notifications', {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ markAllRead: true }),
      });
      if (res.ok) {
        setNotifications((prev) => prev.map((n) => ({ ...n, read: true })));
        setUnreadCount(0);
      }
    } catch {
      // Silently ignore
    }
  };

  const handleMarkOneRead = async (notificationId: string) => {
    try {
      const res = await fetch('/api/notifications', {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ notificationId }),
      });
      if (res.ok) {
        setNotifications((prev) =>
          prev.map((n) => (n.id === notificationId ? { ...n, read: true } : n))
        );
        setUnreadCount((prev) => Math.max(0, prev - 1));
      }
    } catch {
      // Silently ignore
    }
  };

  const handleNotificationClick = async (notification: Notification) => {
    // Mark as read first
    if (!notification.read) {
      await handleMarkOneRead(notification.id);
    }

    // Navigate to link if present
    if (notification.link) {
      setOpen(false);
      router.push(notification.link);
    }
  };

  return (
    <DropdownMenu open={open} onOpenChange={setOpen}>
      <DropdownMenuTrigger asChild>
        <Button
          variant="ghost"
          size="icon"
          className="relative text-zinc-400 hover:text-white hover:bg-zinc-800 h-9 w-9"
        >
          <Bell className="h-4 w-4" />
          {unreadCount > 0 && (
            <Badge
              className="absolute -top-1 -right-1 h-4 min-w-[16px] px-1 text-[10px] font-bold bg-red-500 text-white border-0 flex items-center justify-center"
            >
              {unreadCount > 99 ? '99+' : unreadCount}
            </Badge>
          )}
        </Button>
      </DropdownMenuTrigger>
      <DropdownMenuContent
        align="end"
        className="w-80 bg-zinc-900 border-zinc-800 text-white p-0"
      >
        <DropdownMenuLabel className="flex items-center justify-between px-4 py-3 border-b border-zinc-800">
          <div className="flex items-center gap-3">
            <span className="text-sm font-semibold">通知</span>
            {canCompose && (
              <button
                onClick={() => {
                  setOpen(false);
                  // Let the dropdown finish closing before opening the dialog
                  setTimeout(() => setComposeOpen(true), 0);
                }}
                className="flex items-center gap-1 text-xs text-emerald-400 hover:text-emerald-300 transition-colors"
              >
                <PencilLine className="h-3 w-3" />
                写通知
              </button>
            )}
          </div>
          {unreadCount > 0 && (
            <button
              onClick={handleMarkAllRead}
              className="flex items-center gap-1 text-xs text-emerald-400 hover:text-emerald-300 transition-colors"
            >
              <CheckCheck className="h-3 w-3" />
              全部已读
            </button>
          )}
        </DropdownMenuLabel>

        <ScrollArea className="max-h-[400px]">
          {notifications.length === 0 ? (
            <div className="flex flex-col items-center justify-center py-8 text-zinc-500">
              <Bell className="h-8 w-8 mb-2 opacity-30" />
              <p className="text-sm">暂无通知</p>
            </div>
          ) : (
            <div className="py-1">
              {notifications.map((notification) => {
                const IconComponent = NOTIFICATION_ICONS[notification.type] || Bell;
                const colorClass = NOTIFICATION_COLORS[notification.type] || 'text-zinc-400';

                return (
                  <div
                    key={notification.id}
                    className={`flex items-start gap-3 px-4 py-3 cursor-pointer transition-colors ${
                      notification.read
                        ? 'opacity-60 hover:bg-zinc-800/50'
                        : 'hover:bg-zinc-800 bg-zinc-800/30'
                    }`}
                    onClick={() => handleNotificationClick(notification)}
                  >
                    {/* Icon */}
                    <div className={`mt-0.5 shrink-0 ${colorClass}`}>
                      <IconComponent className="h-4 w-4" />
                    </div>

                    {/* Content */}
                    <div className="flex-1 min-w-0">
                      <div className="flex items-start justify-between gap-2">
                        <p className={`text-sm leading-tight ${!notification.read ? 'font-medium text-white' : 'text-zinc-300'}`}>
                          {notification.title}
                        </p>
                        {!notification.read && (
                          <div className="mt-1 shrink-0 w-2 h-2 rounded-full bg-emerald-500" />
                        )}
                      </div>
                      <p className="text-xs text-zinc-500 mt-1 line-clamp-2">
                        {notification.message}
                      </p>
                      <p className="text-[10px] text-zinc-600 mt-1">
                        {formatTimeAgo(notification.createdAt)}
                      </p>
                    </div>

                    {/* Quick mark as read */}
                    {!notification.read && (
                      <button
                        onClick={(e) => {
                          e.stopPropagation();
                          handleMarkOneRead(notification.id);
                        }}
                        className="shrink-0 mt-1 p-0.5 rounded text-zinc-600 hover:text-emerald-400 transition-colors"
                        title="标记为已读"
                      >
                        <Check className="h-3.5 w-3.5" />
                      </button>
                    )}
                  </div>
                );
              })}
            </div>
          )}
        </ScrollArea>

        {notifications.length > 0 && (
          <>
            <DropdownMenuSeparator className="bg-zinc-800" />
            <div className="px-4 py-2">
              <button
                onClick={() => {
                  setOpen(false);
                  // Could navigate to a full notifications page in the future
                }}
                className="w-full text-center text-xs text-zinc-500 hover:text-emerald-400 transition-colors"
              >
                查看全部通知
              </button>
            </div>
          </>
        )}
      </DropdownMenuContent>
      {canCompose && (
        <ComposeNotificationDialog
          open={composeOpen}
          onOpenChange={setComposeOpen}
          onSent={loadNotifications}
        />
      )}
    </DropdownMenu>
  );
}
