'use client';

import { useEffect, useCallback, useRef, useState } from 'react';
import { useSession, signOut } from 'next-auth/react';
import { useRouter } from 'next/navigation';
import { apiClient } from '@/lib/api-client';

/**
 * Enhanced authentication hook with:
 * - Token refresh (automatic session refresh)
 * - Idle timeout detection
 * - Activity tracking
 * - API client integration
 * - Better client-side auth state
 */

const IDLE_TIMEOUT = 30 * 60 * 1000; // 30 minutes idle timeout
const SESSION_REFRESH_INTERVAL = 5 * 60 * 1000; // 5 min refresh
const ACTIVITY_EVENTS = ['mousedown', 'keydown', 'scroll', 'touchstart', 'click'] as const;

export function useAuth(requireAuth = true) {
  const { data: session, status, update } = useSession();
  const router = useRouter();
  const sessionCheckRef = useRef<NodeJS.Timeout | null>(null);
  const idleTimerRef = useRef<NodeJS.Timeout | null>(null);
  const [lastActivity, setLastActivity] = useState(Date.now());
  const [isIdle, setIsIdle] = useState(false);

  // Track user activity to detect idle state
  useEffect(() => {
    function handleActivity() {
      setLastActivity(Date.now());
      setIsIdle(false);
    }

    ACTIVITY_EVENTS.forEach((event) => {
      window.addEventListener(event, handleActivity, { passive: true });
    });

    return () => {
      ACTIVITY_EVENTS.forEach((event) => {
        window.removeEventListener(event, handleActivity);
      });
    };
  }, []);

  // Idle timeout detection
  useEffect(() => {
    if (status !== 'authenticated') return;

    idleTimerRef.current = setInterval(() => {
      const timeSinceActivity = Date.now() - lastActivity;
      if (timeSinceActivity >= IDLE_TIMEOUT) {
        setIsIdle(true);
        // Auto logout after idle timeout
        signOut({ callbackUrl: '/admin/login?reason=idle' });
      }
    }, 60 * 1000); // Check every minute

    return () => {
      if (idleTimerRef.current) {
        clearInterval(idleTimerRef.current);
      }
    };
  }, [status, lastActivity, signOut]);

  // Setup API client unauthorized handler with token refresh attempt
  useEffect(() => {
    apiClient.setOnUnauthorized(async () => {
      // Try to refresh session first
      try {
        await update();
        // If refresh succeeded, the apiClient will retry the request
      } catch {
        // Refresh failed, sign out
        signOut({ callbackUrl: '/admin/login?reason=expired' });
      }
    });
  }, [signOut, update]);

  // Redirect to login if unauthenticated and auth is required
  useEffect(() => {
    if (requireAuth && status === 'unauthenticated') {
      const currentPath = window.location.pathname;
      const callbackUrl = currentPath !== '/admin/login' ? currentPath : undefined;
      router.push(callbackUrl ? `/admin/login?callbackUrl=${encodeURIComponent(callbackUrl)}` : '/admin/login');
    }
  }, [status, requireAuth, router]);

  // Periodic session check with token refresh
  useEffect(() => {
    if (status !== 'authenticated') return;

    sessionCheckRef.current = setInterval(async () => {
      try {
        await update();
      } catch {
        signOut({ callbackUrl: '/admin/login?reason=expired' });
      }
    }, SESSION_REFRESH_INTERVAL);

    return () => {
      if (sessionCheckRef.current) {
        clearInterval(sessionCheckRef.current);
      }
    };
  }, [status, update, signOut]);

  const isAdmin = (session?.user as { role?: string })?.role === 'superadmin';
  const isSuperAdmin = (session?.user as { role?: string })?.role === 'superadmin';
  const isAdminRole = ['superadmin', 'admin'].includes((session?.user as { role?: string })?.role || '');
  const userId = (session?.user as { adminId?: string })?.adminId;
  const userName = session?.user?.name;
  const userEmail = session?.user?.email;
  const userRole = (session?.user as { role?: string })?.role;

  const logout = useCallback(async () => {
    await signOut({ callbackUrl: '/admin/login' });
  }, [signOut]);

  const refreshToken = useCallback(async () => {
    try {
      await update();
      return true;
    } catch {
      return false;
    }
  }, [update]);

  return {
    session,
    status,
    isLoading: status === 'loading',
    isAuthenticated: status === 'authenticated',
    isUnauthenticated: status === 'unauthenticated',
    isAdmin,
    isSuperAdmin,
    isAdminRole,
    userId,
    userName,
    userEmail,
    userRole,
    isIdle,
    lastActivity,
    logout,
    refreshSession: update,
    refreshToken,
  };
}
