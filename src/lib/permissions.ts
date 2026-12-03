import { db } from '@/lib/db';

// ========== Resource & Action Types ==========

export type Resource =
  | 'articles' | 'pages' | 'media' | 'comments' | 'settings' | 'users'
  | 'plugins' | 'themes' | 'seo' | 'moments' | 'menus' | 'friend_links'
  | 'redirects' | 'import_export' | 'system_logs' | 'ai_assistant' | 'analytics';

export type Action = 'read' | 'create' | 'update' | 'delete' | 'publish';

export const RESOURCES: Resource[] = [
  'articles', 'pages', 'media', 'comments', 'settings', 'users',
  'plugins', 'themes', 'seo', 'moments', 'menus', 'friend_links',
  'redirects', 'import_export', 'system_logs', 'ai_assistant', 'analytics',
];

export const ACTIONS: Action[] = ['read', 'create', 'update', 'delete', 'publish'];

export type PermissionMap = Record<Resource, Record<Action, boolean>>;

// ========== Role Default Permissions ==========

function allPermissions(): PermissionMap {
  const map = {} as PermissionMap;
  for (const resource of RESOURCES) {
    map[resource] = {} as Record<Action, boolean>;
    for (const action of ACTIONS) {
      map[resource][action] = true;
    }
  }
  return map;
}

function noPermissions(): PermissionMap {
  const map = {} as PermissionMap;
  for (const resource of RESOURCES) {
    map[resource] = {} as Record<Action, boolean>;
    for (const action of ACTIONS) {
      map[resource][action] = false;
    }
  }
  return map;
}

function setPermission(map: PermissionMap, resource: Resource, actions: Action[], allowed: boolean): void {
  for (const action of actions) {
    map[resource][action] = allowed;
  }
}

export const ROLE_DEFAULTS: Record<string, PermissionMap> = {
  superadmin: allPermissions(),
  admin: (() => {
    const map = allPermissions();
    // admin cannot delete users
    setPermission(map, 'users', ['delete'], false);
    return map;
  })(),
  editor: (() => {
    const map = noPermissions();
    // articles: CRUD + publish
    setPermission(map, 'articles', ['read', 'create', 'update', 'delete', 'publish'], true);
    // pages: CRUD
    setPermission(map, 'pages', ['read', 'create', 'update', 'delete'], true);
    // media: CRUD
    setPermission(map, 'media', ['read', 'create', 'update', 'delete'], true);
    // comments: read + update
    setPermission(map, 'comments', ['read', 'update'], true);
    // moments: CRUD
    setPermission(map, 'moments', ['read', 'create', 'update', 'delete'], true);
    // categories & tags are part of articles management
    setPermission(map, 'seo', ['read'], true);
    return map;
  })(),
  author: (() => {
    const map = noPermissions();
    // articles: CRUD + publish (own articles)
    setPermission(map, 'articles', ['read', 'create', 'update', 'delete', 'publish'], true);
    // media: read + create
    setPermission(map, 'media', ['read', 'create'], true);
    // comments: read
    setPermission(map, 'comments', ['read'], true);
    return map;
  })(),
  contributor: (() => {
    const map = noPermissions();
    // articles: create + read own
    setPermission(map, 'articles', ['create', 'read'], true);
    // media: read
    setPermission(map, 'media', ['read'], true);
    return map;
  })(),
};

// ========== Permission Checking ==========

/**
 * Check if a user has permission for a specific resource and action.
 * Checks in order:
 * 1. User's role default permissions
 * 2. User's group permissions (if in a group)
 * 3. Individual permission overrides (Permission table)
 */
export async function checkPermission(
  userId: string,
  resource: Resource,
  action: Action
): Promise<boolean> {
  // Get user with group info
  const user = await db.admin.findUnique({
    where: { id: userId },
    include: { group: true },
  });

  if (!user) return false;

  // Superadmin always has all permissions
  if (user.role === 'superadmin') return true;

  // 1. Start with role defaults
  const roleDefaults = ROLE_DEFAULTS[user.role] || noPermissions();
  let allowed = roleDefaults[resource]?.[action] ?? false;

  // 2. Apply group permissions (if in a group, group can override)
  if (user.group?.permissions) {
    try {
      const groupPerms = JSON.parse(user.group.permissions) as Partial<PermissionMap>;
      if (groupPerms[resource] && groupPerms[resource]![action] !== undefined) {
        allowed = groupPerms[resource]![action]!;
      }
    } catch {
      // Invalid JSON, ignore group permissions
    }
  }

  // 3. Apply individual permission overrides (highest priority)
  const override = await db.permission.findUnique({
    where: {
      role_resource_action: {
        role: `user:${userId}`,
        resource,
        action,
      },
    },
  });

  if (override) {
    allowed = override.allowed;
  }

  return allowed;
}

/**
 * Get all effective permissions for a user
 */
export async function getUserPermissions(userId: string): Promise<PermissionMap> {
  const user = await db.admin.findUnique({
    where: { id: userId },
    include: { group: true },
  });

  if (!user) return noPermissions();

  // Start with role defaults
  const roleDefaults = ROLE_DEFAULTS[user.role] || noPermissions();
  const permissions: PermissionMap = JSON.parse(JSON.stringify(roleDefaults));

  // Apply group permissions
  if (user.group?.permissions) {
    try {
      const groupPerms = JSON.parse(user.group.permissions) as Partial<PermissionMap>;
      for (const resource of RESOURCES) {
        if (groupPerms[resource]) {
          for (const action of ACTIONS) {
            if (groupPerms[resource]![action] !== undefined) {
              (permissions[resource] as Record<Action, boolean>)[action] = groupPerms[resource]![action]!;
            }
          }
        }
      }
    } catch {
      // Invalid JSON, ignore
    }
  }

  // Apply individual overrides
  const overrides = await db.permission.findMany({
    where: { role: `user:${userId}` },
  });

  for (const override of overrides) {
    const r = override.resource as Resource;
    const a = override.action as Action;
    if (permissions[r]) {
      (permissions[r] as Record<Action, boolean>)[a] = override.allowed;
    }
  }

  return permissions;
}

/**
 * Check if a user has any of the specified permissions
 */
export async function hasAnyPermission(
  userId: string,
  checks: Array<{ resource: Resource; action: Action }>
): Promise<boolean> {
  for (const check of checks) {
    if (await checkPermission(userId, check.resource, check.action)) {
      return true;
    }
  }
  return false;
}

/**
 * Map sidebar nav item IDs to required permissions
 */
export const NAV_PERMISSION_MAP: Record<string, { resource: Resource; action: Action }[]> = {
  dashboard: [], // always visible
  articles: [{ resource: 'articles', action: 'read' }],
  pages: [{ resource: 'pages', action: 'read' }],
  categories: [{ resource: 'articles', action: 'read' }],
  tags: [{ resource: 'articles', action: 'read' }],
  moments: [{ resource: 'moments', action: 'read' }],
  trash: [{ resource: 'articles', action: 'delete' }],
  comments: [{ resource: 'comments', action: 'read' }],
  attachments: [{ resource: 'media', action: 'read' }],
  gallery: [{ resource: 'media', action: 'read' }],
  themes: [{ resource: 'themes', action: 'read' }],
  menus: [{ resource: 'menus', action: 'read' }],
  seo: [{ resource: 'seo', action: 'read' }],
  'friend-links': [{ resource: 'friend_links', action: 'read' }],
  redirects: [{ resource: 'redirects', action: 'read' }],
  'import-export': [{ resource: 'import_export', action: 'read' }],
  plugins: [{ resource: 'plugins', action: 'read' }],
  users: [{ resource: 'users', action: 'read' }],
  'ai-assistant': [{ resource: 'ai_assistant', action: 'read' }],
  analytics: [{ resource: 'analytics', action: 'read' }],
  'api-keys': [{ resource: 'settings', action: 'read' }],
  settings: [{ resource: 'settings', action: 'read' }],
  profile: [], // always visible
  website: [], // always visible
};

/**
 * Filter nav items based on user permissions (client-side)
 */
export function filterNavByPermissions(
  navItems: Array<{ id: string }>,
  permissions: PermissionMap
): Array<{ id: string }> {
  return navItems.filter((item) => {
    const requiredPerms = NAV_PERMISSION_MAP[item.id];
    if (!requiredPerms || requiredPerms.length === 0) return true;
    return requiredPerms.some((req) => permissions[req.resource]?.[req.action]);
  });
}
