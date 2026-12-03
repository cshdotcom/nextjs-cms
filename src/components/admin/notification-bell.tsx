'use client';

import { useState, useEffect, useRef } from 'react';
import { useRouter } from 'next/navigation';
import { useSession } from 'next-auth/react';
import { Bell, MessageSquare, Shield, FileText, Globe, Check, CheckCheck, Megaphone } from 'lucide-react';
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

export function NotificationBell() {
  const router = useRouter();
  const { data: session } = useSession();
  const [notifications, setNotifications] = useState<Notification[]>([]);
  const [unreadCount, setUnreadCount] = useState(0);
  const [open, setOpen] = useState(false);
  const intervalRef = useRef<ReturnType<typeof setInterval> | null>(null);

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

  useEffect(() => {
    let cancelled = false;

    const loadNotifications = async () => {
      try {
        const res = await fetch('/api/notifications?pageSize=10');
        if (!cancelled && res.ok) {
          const data = await res.json();
          setNotifications(data.data || []);
          setUnreadCount(data.unreadCount || 0);
        }
      } catch {
        // Silently ignore fetch errors
      }
    };

    loadNotifications();

    // Auto-refresh every 30 seconds
    intervalRef.current = setInterval(loadNotifications, 30000);

    return () => {
      cancelled = true;
      if (intervalRef.current) {
        clearInterval(intervalRef.current);
      }
    };
  }, []);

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
          <span className="text-sm font-semibold">通知</span>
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
    </DropdownMenu>
  );
}
