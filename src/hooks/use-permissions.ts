'use client';

import { useEffect, useState, useCallback } from 'react';
import { useSession } from 'next-auth/react';

export type Resource =
  | 'articles' | 'pages' | 'media' | 'comments' | 'settings' | 'users'
  | 'plugins' | 'themes' | 'seo' | 'moments' | 'menus' | 'friend_links'
  | 'redirects' | 'import_export' | 'system_logs' | 'ai_assistant';

export type Action = 'read' | 'create' | 'update' | 'delete' | 'publish';

export type PermissionMap = Record<Resource, Record<Action, boolean>>;

interface UsePermissionsReturn {
  permissions: PermissionMap | null;
  loading: boolean;
  can: (resource: Resource, action: Action) => boolean;
  canAny: (checks: Array<{ resource: Resource; action: Action }>) => boolean;
  refresh: () => Promise<void>;
}

export function usePermissions(): UsePermissionsReturn {
  const { data: session, status } = useSession();
  const [permissions, setPermissions] = useState<PermissionMap | null>(null);
  const [loading, setLoading] = useState(true);

  const fetchPermissions = useCallback(async () => {
    if (status !== 'authenticated') {
      setLoading(false);
      return;
    }
    try {
      const res = await fetch('/api/permissions?me=true');
      if (res.ok) {
        const data = await res.json();
        setPermissions(data.permissions);
      }
    } catch (err) {
      console.error('Failed to fetch permissions:', err);
    } finally {
      setLoading(false);
    }
  }, [status]);

  useEffect(() => {
    fetchPermissions();
  }, [fetchPermissions]);

  const can = useCallback(
    (resource: Resource, action: Action): boolean => {
      if (!permissions) return false;
      return permissions[resource]?.[action] ?? false;
    },
    [permissions]
  );

  const canAny = useCallback(
    (checks: Array<{ resource: Resource; action: Action }>): boolean => {
      if (!permissions) return false;
      return checks.some((check) => permissions[check.resource]?.[check.action] ?? false);
    },
    [permissions]
  );

  return {
    permissions,
    loading,
    can,
    canAny,
    refresh: fetchPermissions,
  };
}
