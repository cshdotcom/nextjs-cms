'use client';

import { useEffect, useRef, useCallback } from 'react';
import { io, Socket } from 'socket.io-client';
import { toast } from 'sonner';

export interface RealtimeNotification {
  id: string;
  type: string;
  title: string;
  message: string;
  link: string | null;
  adminId: string | null;
  createdAt: string;
}

interface UseRealtimeNotificationsOptions {
  adminId?: string;
  onNotification?: (notification: RealtimeNotification) => void;
  enabled?: boolean;
}

export function useRealtimeNotifications(options: UseRealtimeNotificationsOptions = {}) {
  const { adminId, onNotification, enabled = true } = options;
  const socketRef = useRef<Socket | null>(null);
  const onNotificationRef = useRef(onNotification);

  // Keep callback ref up to date
  useEffect(() => {
    onNotificationRef.current = onNotification;
  }, [onNotification]);

  const connect = useCallback(() => {
    if (!enabled || !adminId) return;
    if (socketRef.current?.connected) return;

    // Connect to notification service on port 3003
    const socket = io('/notifications', {
      // Use XTransformPort header to route through the transform proxy
      transportOptions: {
        polling: {
          extraHeaders: {
            'X-Transform-Port': '3003',
          },
        },
      },
      // Fallback: try direct connection
      hostname: typeof window !== 'undefined' ? window.location.hostname : 'localhost',
      port: 3003,
      transports: ['websocket', 'polling'],
      reconnection: true,
      reconnectionAttempts: Infinity,
      reconnectionDelay: 1000,
      reconnectionDelayMax: 10000,
      timeout: 10000,
      autoConnect: true,
    });

    socket.on('connect', () => {
      console.log('[RealtimeNotifications] Connected:', socket.id);
      // Join admin room
      socket.emit('join-room', adminId);
    });

    socket.on('room-joined', (data: { adminId: string; socketId: string }) => {
      console.log('[RealtimeNotifications] Room joined:', data.adminId);
    });

    socket.on('notification', (notification: RealtimeNotification) => {
      console.log('[RealtimeNotifications] Received:', notification.title);

      // Show toast
      toast.info(notification.title, {
        description: notification.message,
        duration: 5000,
        action: notification.link
          ? {
              label: '查看',
              onClick: () => {
                window.location.href = notification.link!;
              },
            }
          : undefined,
      });

      // Call callback
      if (onNotificationRef.current) {
        onNotificationRef.current(notification);
      }
    });

    socket.on('disconnect', (reason) => {
      console.log('[RealtimeNotifications] Disconnected:', reason);
    });

    socket.on('connect_error', (err) => {
      console.warn('[RealtimeNotifications] Connection error:', err.message);
    });

    socketRef.current = socket;
  }, [adminId, enabled]);

  useEffect(() => {
    if (!enabled || !adminId) return;

    connect();

    return () => {
      if (socketRef.current) {
        socketRef.current.disconnect();
        socketRef.current = null;
      }
    };
  }, [connect, enabled, adminId]);
}
