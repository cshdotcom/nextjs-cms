'use client';

import { useEffect, useState, useCallback } from 'react';
import { useSession } from 'next-auth/react';
import { useRouter } from 'next/navigation';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Checkbox } from '@/components/ui/checkbox';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter } from '@/components/ui/dialog';
import { Textarea } from '@/components/ui/textarea';
import { Separator } from '@/components/ui/separator';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { ScrollArea } from '@/components/ui/scroll-area';
import {
  Select, SelectContent, SelectItem, SelectTrigger, SelectValue,
} from '@/components/ui/select';
import { AdminLayoutInner } from '@/components/admin/admin-layout';
import { motion, AnimatePresence } from 'framer-motion';
import { toast } from 'sonner';
import {
  Users, Plus, Search, Filter, Edit2, Trash2, Lock, Loader2,
  Shield, UserCheck, Mail, Phone, Globe, FileText, Eye, EyeOff,
  AlertTriangle, Github, Twitter, MessageCircle, ChevronDown, ChevronRight,
  UserCog, FolderOpen, Check, X as XIcon, Palette, Calendar, Activity, BookOpen,
} from 'lucide-react';

// ========== Types ==========

interface UserGroup {
  id: string;
  name: string;
  displayName: string;
  description: string | null;
  permissions: Record<string, Record<string, boolean>>;
  color: string | null;
  memberCount: number;
  createdAt: string;
  updatedAt: string;
}

interface AdminUser {
  id: string;
  username: string;
  name: string | null;
  email: string | null;
  phone: string | null;
  avatar: string | null;
  bio: string | null;
  website: string | null;
  socialGithub: string | null;
  socialTwitter: string | null;
  socialWechat: string | null;
  socialWeibo: string | null;
  role: string;
  groupId: string | null;
  group: { id: string; name: string; displayName: string; color: string | null } | null;
  createdAt: string;
}

type PermissionMap = Record<string, Record<string, boolean>>;

// ========== Constants ==========

const roleConfig: Record<string, { label: string; color: string; icon: React.ComponentType<{ className?: string }> }> = {
  superadmin: { label: '超级管理员', color: 'bg-amber-500/10 text-amber-400 border-amber-500/20', icon: Shield },
  admin: { label: '管理员', color: 'bg-emerald-500/10 text-emerald-400 border-emerald-500/20', icon: UserCheck },
  editor: { label: '编辑', color: 'bg-sky-500/10 text-sky-400 border-sky-500/20', icon: FileText },
  author: { label: '作者', color: 'bg-purple-500/10 text-purple-400 border-purple-500/20', icon: Globe },
  contributor: { label: '贡献者', color: 'bg-orange-500/10 text-orange-400 border-orange-500/20', icon: UserCog },
  reader: { label: '读者', color: 'bg-teal-500/10 text-teal-400 border-teal-500/20', icon: BookOpen },
};

const RESOURCES = [
  { key: 'articles', label: '文章' },
  { key: 'pages', label: '页面' },
  { key: 'media', label: '媒体' },
  { key: 'comments', label: '评论' },
  { key: 'moments', label: '瞬间' },
  { key: 'users', label: '用户' },
  { key: 'settings', label: '设置' },
  { key: 'plugins', label: '插件' },
  { key: 'themes', label: '主题' },
  { key: 'seo', label: 'SEO' },
  { key: 'menus', label: '菜单' },
  { key: 'friend_links', label: '友情链接' },
  { key: 'redirects', label: '重定向' },
  { key: 'import_export', label: '导入导出' },
  { key: 'system_logs', label: '系统日志' },
  { key: 'ai_assistant', label: 'AI助手' },
];

const ACTIONS = [
  { key: 'read', label: '查看' },
  { key: 'create', label: '创建' },
  { key: 'update', label: '编辑' },
  { key: 'delete', label: '删除' },
  { key: 'publish', label: '发布' },
];

// ========== Main Component ==========

export default function AdminUsersPage() {
  const { data: session, status } = useSession();
  const router = useRouter();
  const currentAdminId = (session?.user as { adminId?: string })?.adminId;
  const isSuperadmin = (session?.user as { role?: string })?.role === 'superadmin';

  const [users, setUsers] = useState<AdminUser[]>([]);
  const [groups, setGroups] = useState<UserGroup[]>([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState('');
  const [roleFilter, setRoleFilter] = useState('all');
  const [activeTab, setActiveTab] = useState('users');

  // User dialogs
  const [showCreate, setShowCreate] = useState(false);
  const [showEdit, setShowEdit] = useState(false);
  const [showDelete, setShowDelete] = useState(false);
  const [showPassword, setShowPassword] = useState(false);
  const [showPermissions, setShowPermissions] = useState(false);
  const [showDetail, setShowDetail] = useState(false);
  const [selectedUser, setSelectedUser] = useState<AdminUser | null>(null);
  const [userPermissions, setUserPermissions] = useState<PermissionMap | null>(null);
  const [loadingPermissions, setLoadingPermissions] = useState(false);

  // Batch operations
  const [selectedUserIds, setSelectedUserIds] = useState<Set<string>>(new Set());
  const [showBatchAction, setShowBatchAction] = useState(false);
  const [batchAction, setBatchAction] = useState<string>('');
  const [batchGroupId, setBatchGroupId] = useState<string>('');
  const [batchRole, setBatchRole] = useState<string>('');

  // Group dialogs
  const [showCreateGroup, setShowCreateGroup] = useState(false);
  const [showEditGroup, setShowEditGroup] = useState(false);
  const [showDeleteGroup, setShowDeleteGroup] = useState(false);
  const [selectedGroup, setSelectedGroup] = useState<UserGroup | null>(null);

  // Form states
  const [createForm, setCreateForm] = useState({ username: '', password: '', name: '', email: '', role: 'author', groupId: '' });
  const [editForm, setEditForm] = useState({
    name: '', email: '', phone: '', bio: '', role: 'author', groupId: '',
    website: '', socialGithub: '', socialTwitter: '', socialWechat: '', socialWeibo: '',
  });
  const [groupForm, setGroupForm] = useState({ name: '', displayName: '', description: '', color: '#6366f1', permissions: {} as PermissionMap });
  const [newPassword, setNewPassword] = useState('');
  const [showPwd, setShowPwd] = useState(false);
  const [submitting, setSubmitting] = useState(false);

  // ========== Data Fetching ==========

  const fetchUsers = useCallback(async () => {
    try {
      const res = await fetch('/api/admin');
      if (res.ok) {
        const data = await res.json();
        setUsers(data);
      }
    } catch (err) {
      console.error('Failed to fetch users:', err);
    }
  }, []);

  const fetchGroups = useCallback(async () => {
    try {
      const res = await fetch('/api/user-groups');
      if (res.ok) {
        const data = await res.json();
        setGroups(data);
      }
    } catch (err) {
      console.error('Failed to fetch groups:', err);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    if (status === 'unauthenticated') {
      router.push('/admin/login');
    }
  }, [status, router]);

  useEffect(() => {
    if (status === 'authenticated') {
      fetchUsers();
      fetchGroups();
    }
  }, [status, fetchUsers, fetchGroups]);

  // ========== User Handlers ==========

  const filteredUsers = users.filter((u) => {
    const matchesSearch = !search ||
      u.name?.toLowerCase().includes(search.toLowerCase()) ||
      u.username.toLowerCase().includes(search.toLowerCase()) ||
      u.email?.toLowerCase().includes(search.toLowerCase());
    const matchesRole = roleFilter === 'all' || u.role === roleFilter;
    return matchesSearch && matchesRole;
  });

  const handleCreate = async () => {
    if (!createForm.username.trim() || !createForm.password.trim()) {
      toast.error('用户名和密码不能为空');
      return;
    }
    if (createForm.password.length < 6) {
      toast.error('密码长度至少6位');
      return;
    }
    setSubmitting(true);
    try {
      const res = await fetch('/api/admin', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(createForm),
      });
      if (res.ok) {
        toast.success('用户创建成功');
        setShowCreate(false);
        setCreateForm({ username: '', password: '', name: '', email: '', role: 'author', groupId: '' });
        fetchUsers();
        fetchGroups();
      } else {
        const data = await res.json();
        toast.error(data.error || '创建失败');
      }
    } catch {
      toast.error('创建失败');
    } finally {
      setSubmitting(false);
    }
  };

  const handleEdit = async () => {
    if (!selectedUser) return;
    setSubmitting(true);
    try {
      const res = await fetch(`/api/admin/${selectedUser.id}`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(editForm),
      });
      if (res.ok) {
        toast.success('用户信息已更新');
        setShowEdit(false);
        setSelectedUser(null);
        fetchUsers();
        fetchGroups();
      } else {
        const data = await res.json();
        toast.error(data.error || '更新失败');
      }
    } catch {
      toast.error('更新失败');
    } finally {
      setSubmitting(false);
    }
  };

  const handleDelete = async () => {
    if (!selectedUser) return;
    setSubmitting(true);
    try {
      const res = await fetch(`/api/admin/${selectedUser.id}`, { method: 'DELETE' });
      if (res.ok) {
        toast.success('用户已删除');
        setShowDelete(false);
        setSelectedUser(null);
        fetchUsers();
        fetchGroups();
      } else {
        const data = await res.json();
        toast.error(data.error || '删除失败');
      }
    } catch {
      toast.error('删除失败');
    } finally {
      setSubmitting(false);
    }
  };

  const handlePasswordChange = async () => {
    if (!selectedUser) return;
    if (!newPassword || newPassword.length < 6) {
      toast.error('新密码长度至少6位');
      return;
    }
    setSubmitting(true);
    try {
      const res = await fetch('/api/admin/change-password', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ targetAdminId: selectedUser.id, newPassword }),
      });
      if (res.ok) {
        toast.success('密码修改成功');
        setShowPassword(false);
        setNewPassword('');
        setSelectedUser(null);
      } else {
        const data = await res.json();
        toast.error(data.error || '修改失败');
      }
    } catch {
      toast.error('修改失败');
    } finally {
      setSubmitting(false);
    }
  };

  const openEdit = (user: AdminUser) => {
    setSelectedUser(user);
    setEditForm({
      name: user.name || '',
      email: user.email || '',
      phone: user.phone || '',
      bio: user.bio || '',
      role: user.role,
      groupId: user.groupId || '',
      website: user.website || '',
      socialGithub: user.socialGithub || '',
      socialTwitter: user.socialTwitter || '',
      socialWechat: user.socialWechat || '',
      socialWeibo: user.socialWeibo || '',
    });
    setShowEdit(true);
  };

  const openDelete = (user: AdminUser) => {
    setSelectedUser(user);
    setShowDelete(true);
  };

  const openPassword = (user: AdminUser) => {
    setSelectedUser(user);
    setNewPassword('');
    setShowPassword(true);
  };

  const openDetail = (user: AdminUser) => {
    setSelectedUser(user);
    setShowDetail(true);
  };

  const openPermissions = async (user: AdminUser) => {
    setSelectedUser(user);
    setShowPermissions(true);
    setLoadingPermissions(true);
    try {
      const res = await fetch(`/api/permissions?userId=${user.id}`);
      if (res.ok) {
        const data = await res.json();
        setUserPermissions(data.permissions);
      }
    } catch {
      toast.error('获取权限信息失败');
    } finally {
      setLoadingPermissions(false);
    }
  };

  // ========== Batch Operations ==========

  const toggleSelectUser = (id: string) => {
    const next = new Set(selectedUserIds);
    if (next.has(id)) next.delete(id); else next.add(id);
    setSelectedUserIds(next);
  };

  const toggleSelectAll = () => {
    if (selectedUserIds.size === filteredUsers.length) {
      setSelectedUserIds(new Set());
    } else {
      setSelectedUserIds(new Set(filteredUsers.map(u => u.id)));
    }
  };

  const executeBatchAction = async () => {
    if (!batchAction || selectedUserIds.size === 0) return;

    const count = selectedUserIds.size;
    const actionLabel = batchAction === 'delete' ? '删除' : batchAction === 'changeGroup' ? '修改用户组' : '修改角色';

    if (batchAction === 'delete' && !confirm(`确定要删除选中的 ${count} 个用户吗？此操作不可撤销。`)) return;

    setSubmitting(true);
    try {
      const res = await fetch('/api/admin/batch', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          action: batchAction,
          userIds: [...selectedUserIds],
          data: batchAction === 'changeGroup' ? { groupId: batchGroupId } :
                 batchAction === 'changeRole' ? { role: batchRole } : undefined,
        }),
      });

      if (res.ok) {
        const result = await res.json();
        toast.success(`已${actionLabel} ${result.succeeded}/${count} 个用户${result.failed > 0 ? `，${result.failed} 个失败` : ''}`);
        setSelectedUserIds(new Set());
        setBatchAction('');
        setShowBatchAction(false);
        fetchUsers();
        fetchGroups();
      } else {
        const data = await res.json();
        toast.error(data.error || '批量操作失败');
      }
    } catch {
      toast.error('批量操作失败');
    } finally {
      setSubmitting(false);
    }
  };

  // ========== Group Handlers ==========

  const handleSeedGroups = async () => {
    setSubmitting(true);
    try {
      const res = await fetch('/api/user-groups', { method: 'PATCH' });
      if (res.ok) {
        toast.success('默认用户组已创建');
        fetchGroups();
      } else {
        const data = await res.json();
        toast.error(data.error || '创建失败');
      }
    } catch {
      toast.error('创建失败');
    } finally {
      setSubmitting(false);
    }
  };

  const handleCreateGroup = async () => {
    if (!groupForm.name.trim() || !groupForm.displayName.trim()) {
      toast.error('组名和显示名称不能为空');
      return;
    }
    setSubmitting(true);
    try {
      const res = await fetch('/api/user-groups', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(groupForm),
      });
      if (res.ok) {
        toast.success('用户组创建成功');
        setShowCreateGroup(false);
        setGroupForm({ name: '', displayName: '', description: '', color: '#6366f1', permissions: {} as PermissionMap });
        fetchGroups();
      } else {
        const data = await res.json();
        toast.error(data.error || '创建失败');
      }
    } catch {
      toast.error('创建失败');
    } finally {
      setSubmitting(false);
    }
  };

  const handleEditGroup = async () => {
    if (!selectedGroup) return;
    setSubmitting(true);
    try {
      const res = await fetch('/api/user-groups', {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ id: selectedGroup.id, ...groupForm }),
      });
      if (res.ok) {
        toast.success('用户组更新成功');
        setShowEditGroup(false);
        setSelectedGroup(null);
        fetchGroups();
      } else {
        const data = await res.json();
        toast.error(data.error || '更新失败');
      }
    } catch {
      toast.error('更新失败');
    } finally {
      setSubmitting(false);
    }
  };

  const handleDeleteGroup = async () => {
    if (!selectedGroup) return;
    setSubmitting(true);
    try {
      const res = await fetch('/api/user-groups', {
        method: 'DELETE',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ id: selectedGroup.id }),
      });
      if (res.ok) {
        toast.success('用户组已删除');
        setShowDeleteGroup(false);
        setSelectedGroup(null);
        fetchGroups();
        fetchUsers();
      } else {
        const data = await res.json();
        toast.error(data.error || '删除失败');
      }
    } catch {
      toast.error('删除失败');
    } finally {
      setSubmitting(false);
    }
  };

  const openEditGroup = (group: UserGroup) => {
    setSelectedGroup(group);
    setGroupForm({
      name: group.name,
      displayName: group.displayName,
      description: group.description || '',
      color: group.color || '#6366f1',
      permissions: group.permissions as PermissionMap,
    });
    setShowEditGroup(true);
  };

  const openDeleteGroup = (group: UserGroup) => {
    setSelectedGroup(group);
    setShowDeleteGroup(true);
  };

  // ========== Permission Toggle for Group ==========

  const toggleGroupPermission = (resource: string, action: string) => {
    setGroupForm((prev) => {
      const perms = { ...prev.permissions };
      if (!perms[resource]) perms[resource] = {};
      perms[resource]![action] = !perms[resource]?.[action];
      return { ...prev, permissions: perms };
    });
  };

  // ========== Quick Group Assignment ==========

  const handleQuickGroupChange = async (userId: string, groupId: string) => {
    try {
      const res = await fetch(`/api/admin/${userId}`, {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ groupId: groupId || null }),
      });
      if (res.ok) {
        toast.success('用户组已更新');
        fetchUsers();
        fetchGroups();
      } else {
        const data = await res.json();
        toast.error(data.error || '更新失败');
      }
    } catch {
      toast.error('更新失败');
    }
  };

  // ========== Render Helpers ==========

  const renderPermissionBadge = (allowed: boolean) => (
    allowed ? (
      <Check className="h-3.5 w-3.5 text-emerald-400" />
    ) : (
      <XIcon className="h-3.5 w-3.5 text-zinc-600" />
    )
  );

  // ========== Loading / Auth ==========

  if (status === 'loading') {
    return (
      <div className="min-h-screen bg-zinc-950 flex items-center justify-center">
        <div className="animate-spin w-8 h-8 border-2 border-emerald-500 border-t-transparent rounded-full" />
      </div>
    );
  }

  if (!session) return null;

  return (
    <AdminLayoutInner activeItem="users">
      {/* Header */}
      <div className="sticky top-0 z-30 bg-zinc-900/80 backdrop-blur-xl border-b border-zinc-800 px-4 md:px-8 py-4">
        <div className="flex items-center justify-between">
          <div>
            <h1 className="text-xl font-bold">用户与权限</h1>
            <p className="text-zinc-400 text-sm hidden sm:block">管理系统用户、用户组和细粒度权限</p>
          </div>
          {isSuperadmin && (
            <div className="flex items-center gap-2">
              <Button
                onClick={handleSeedGroups}
                variant="outline"
                className="gap-2 border-zinc-700 text-zinc-300 hover:text-white text-sm"
                disabled={submitting}
              >
                <FolderOpen className="h-4 w-4" />
                <span className="hidden sm:inline">初始化默认组</span>
                <span className="sm:hidden">默认组</span>
              </Button>
              <Button
                onClick={() => setShowCreate(true)}
                className="gap-2 bg-emerald-600 hover:bg-emerald-700 text-white text-sm"
              >
                <Plus className="h-4 w-4" />
                <span className="hidden sm:inline">新建用户</span>
                <span className="sm:hidden">新建</span>
              </Button>
            </div>
          )}
        </div>
      </div>

      <div className="p-4 md:p-8">
        <Tabs value={activeTab} onValueChange={setActiveTab}>
          <TabsList className="bg-zinc-900 border border-zinc-800 mb-6">
            <TabsTrigger value="users" className="data-[state=active]:bg-emerald-600 data-[state=active]:text-white">
              <Users className="h-4 w-4 mr-1.5" />
              用户管理
            </TabsTrigger>
            <TabsTrigger value="groups" className="data-[state=active]:bg-emerald-600 data-[state=active]:text-white">
              <UserCog className="h-4 w-4 mr-1.5" />
              用户组
            </TabsTrigger>
          </TabsList>

          {/* ========== Users Tab ========== */}
          <TabsContent value="users">
            {/* Search & Filter */}
            <motion.div
              initial={{ opacity: 0, y: 10 }}
              animate={{ opacity: 1, y: 0 }}
              className="flex flex-col sm:flex-row gap-3 mb-6"
            >
              <div className="relative flex-1">
                <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-zinc-500" />
                <Input
                  value={search}
                  onChange={(e) => setSearch(e.target.value)}
                  placeholder="搜索用户名、姓名或邮箱..."
                  className="bg-zinc-900 border-zinc-800 text-white pl-9"
                />
              </div>
              <div className="flex items-center gap-2">
                <Filter className="h-4 w-4 text-zinc-500 hidden sm:block" />
                <Select value={roleFilter} onValueChange={setRoleFilter}>
                  <SelectTrigger className="bg-zinc-900 border-zinc-800 text-white w-[140px]">
                    <SelectValue placeholder="筛选角色" />
                  </SelectTrigger>
                  <SelectContent className="bg-zinc-900 border-zinc-800">
                    <SelectItem value="all" className="text-white">全部角色</SelectItem>
                    <SelectItem value="superadmin" className="text-white">超级管理员</SelectItem>
                    <SelectItem value="admin" className="text-white">管理员</SelectItem>
                    <SelectItem value="editor" className="text-white">编辑</SelectItem>
                    <SelectItem value="author" className="text-white">作者</SelectItem>
                    <SelectItem value="contributor" className="text-white">贡献者</SelectItem>
                    <SelectItem value="reader" className="text-white">读者</SelectItem>
                  </SelectContent>
                </Select>
              </div>
            </motion.div>

            {/* Stats */}
            <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-3 mb-6">
              {[
                { label: '全部用户', value: users.length, color: 'text-zinc-300', icon: Users },
                { label: '超级管理员', value: users.filter(u => u.role === 'superadmin').length, color: 'text-amber-400', icon: Shield },
                { label: '管理员', value: users.filter(u => u.role === 'admin').length, color: 'text-emerald-400', icon: UserCheck },
                { label: '编辑/作者', value: users.filter(u => ['editor', 'author'].includes(u.role)).length, color: 'text-sky-400', icon: FileText },
                { label: '贡献者', value: users.filter(u => u.role === 'contributor').length, color: 'text-orange-400', icon: UserCog },
                { label: '读者', value: users.filter(u => u.role === 'reader').length, color: 'text-teal-400', icon: BookOpen },
              ].map((stat) => (
                <Card key={stat.label} className="bg-zinc-900 border-zinc-800">
                  <CardContent className="p-3 md:p-4 flex items-center gap-3">
                    <div className={`w-8 h-8 rounded-lg flex items-center justify-center bg-zinc-800 ${stat.color}`}>
                      <stat.icon className="h-4 w-4" />
                    </div>
                    <div>
                      <p className="text-xs text-zinc-500">{stat.label}</p>
                      <p className={`text-xl font-bold ${stat.color}`}>{stat.value}</p>
                    </div>
                  </CardContent>
                </Card>
              ))}
            </div>

            {/* Batch Actions Bar */}
            {selectedUserIds.size > 0 && (
              <div className="flex items-center gap-3 mb-4 p-3 bg-emerald-500/5 border border-emerald-500/20 rounded-lg">
                <Checkbox
                  checked={selectedUserIds.size === filteredUsers.length && filteredUsers.length > 0}
                  onCheckedChange={toggleSelectAll}
                  className="border-zinc-600"
                />
                <span className="text-sm text-emerald-400 font-medium">已选择 {selectedUserIds.size} 个用户</span>
                <Button variant="ghost" size="sm" onClick={() => setSelectedUserIds(new Set())} className="text-zinc-400 h-7 text-xs gap-1">
                  <XIcon className="h-3 w-3" />取消选择
                </Button>
                <div className="flex-1" />
                <Select value={batchAction} onValueChange={setBatchAction}>
                  <SelectTrigger className="bg-zinc-800 border border-zinc-700 text-white w-[140px] h-8 text-xs">
                    <SelectValue placeholder="批量操作" />
                  </SelectTrigger>
                  <SelectContent className="bg-zinc-900 border-zinc-800">
                    <SelectItem value="changeGroup" className="text-white">修改用户组</SelectItem>
                    <SelectItem value="changeRole" className="text-white">修改角色</SelectItem>
                    <SelectItem value="delete" className="text-red-400">批量删除</SelectItem>
                  </SelectContent>
                </Select>
                {batchAction === 'changeGroup' && (
                  <Select value={batchGroupId} onValueChange={setBatchGroupId}>
                    <SelectTrigger className="bg-zinc-800 border border-zinc-700 text-white w-[140px] h-8 text-xs">
                      <SelectValue placeholder="选择用户组" />
                    </SelectTrigger>
                    <SelectContent className="bg-zinc-900 border-zinc-800">
                      <SelectItem value="none" className="text-zinc-400">无分组</SelectItem>
                      {groups.map(g => (
                        <SelectItem key={g.id} value={g.id} className="text-white">
                          <span className="flex items-center gap-1.5">
                            <span className="w-2 h-2 rounded-full" style={{ backgroundColor: g.color || '#6366f1' }} />
                            {g.displayName}
                          </span>
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                )}
                {batchAction === 'changeRole' && (
                  <Select value={batchRole} onValueChange={setBatchRole}>
                    <SelectTrigger className="bg-zinc-800 border border-zinc-700 text-white w-[120px] h-8 text-xs">
                      <SelectValue placeholder="选择角色" />
                    </SelectTrigger>
                    <SelectContent className="bg-zinc-900 border-zinc-800">
                      <SelectItem value="contributor" className="text-white">贡献者</SelectItem>
                      <SelectItem value="reader" className="text-white">读者</SelectItem>
                      <SelectItem value="author" className="text-white">作者</SelectItem>
                      <SelectItem value="editor" className="text-white">编辑</SelectItem>
                      <SelectItem value="admin" className="text-white">管理员</SelectItem>
                    </SelectContent>
                  </Select>
                )}
                <Button
                  size="sm"
                  onClick={executeBatchAction}
                  disabled={!batchAction || (batchAction === 'changeGroup' && !batchGroupId) || (batchAction === 'changeRole' && !batchRole) || submitting}
                  className="bg-emerald-600 hover:bg-emerald-700 text-white text-xs h-8"
                >
                  {submitting ? <Loader2 className="h-3 w-3 animate-spin mr-1" /> : null}
                  执行
                </Button>
              </div>
            )}

            {/* Select All Checkbox (only show when no batch bar) */}
            {selectedUserIds.size === 0 && filteredUsers.length > 0 && (
              <div className="flex items-center gap-3 mb-3 px-1">
                <Checkbox
                  onCheckedChange={toggleSelectAll}
                  className="border-zinc-600"
                />
                <span className="text-xs text-zinc-500">全选</span>
              </div>
            )}

            {/* User List */}
            {loading ? (
              <div className="flex items-center justify-center py-20">
                <Loader2 className="h-8 w-8 animate-spin text-emerald-500" />
              </div>
            ) : filteredUsers.length === 0 ? (
              <Card className="bg-zinc-900 border-zinc-800">
                <CardContent className="p-12 text-center">
                  <Users className="h-12 w-12 text-zinc-600 mx-auto mb-3" />
                  <p className="text-zinc-400">没有找到匹配的用户</p>
                </CardContent>
              </Card>
            ) : (
              <div className="space-y-2">
                <AnimatePresence>
                  {filteredUsers.map((user, idx) => {
                    const isSelf = user.id === currentAdminId;
                    const rc = roleConfig[user.role] || roleConfig.author;
                    const RoleIcon = rc.icon;

                    return (
                      <motion.div
                        key={user.id}
                        initial={{ opacity: 0, y: 10 }}
                        animate={{ opacity: 1, y: 0 }}
                        transition={{ delay: idx * 0.03 }}
                      >
                        <Card className={`bg-zinc-900 border-zinc-800 transition-colors ${isSelf ? 'ring-1 ring-emerald-500/30 border-emerald-500/20' : 'hover:border-zinc-700'} ${selectedUserIds.has(user.id) ? 'ring-1 ring-emerald-500/50 border-emerald-500/30' : ''}`}>
                          <CardContent className="p-4">
                            <div className="flex items-center gap-3 md:gap-4">
                              {/* Checkbox */}
                              {isSuperadmin && !isSelf && (
                                <div className="shrink-0">
                                  <Checkbox
                                    checked={selectedUserIds.has(user.id)}
                                    onCheckedChange={() => toggleSelectUser(user.id)}
                                    className="border-zinc-600"
                                  />
                                </div>
                              )}

                              {/* Avatar */}
                              <div
                                className={`w-10 h-10 md:w-12 md:h-12 rounded-xl flex items-center justify-center text-white font-bold shrink-0 cursor-pointer ${isSelf ? 'bg-gradient-to-br from-emerald-500 to-teal-600' : 'bg-zinc-800'}`}
                                onClick={() => openDetail(user)}
                              >
                                {user.avatar ? (
                                  <img src={user.avatar} alt={user.name || user.username} className="w-full h-full rounded-xl object-cover" />
                                ) : (
                                  (user.name || user.username)[0].toUpperCase()
                                )}
                              </div>

                              {/* Info */}
                              <div className="flex-1 min-w-0">
                                <div className="flex items-center gap-2 flex-wrap">
                                  <h3 className="font-semibold text-sm md:text-base truncate cursor-pointer hover:text-emerald-400" onClick={() => openDetail(user)}>
                                    {user.name || user.username}
                                  </h3>
                                  <Badge variant="outline" className={`text-[10px] ${rc.color}`}>
                                    <RoleIcon className="h-3 w-3 mr-1" />
                                    {rc.label}
                                  </Badge>
                                  {user.group && (
                                    <Badge
                                      variant="outline"
                                      className="text-[10px] border-zinc-600 text-zinc-300"
                                      style={user.group.color ? { borderColor: user.group.color + '40', color: user.group.color } : undefined}
                                    >
                                      <UserCog className="h-3 w-3 mr-1" />
                                      {user.group.displayName}
                                    </Badge>
                                  )}
                                  {isSelf && (
                                    <Badge variant="outline" className="text-[10px] border-emerald-500/30 text-emerald-400">
                                      当前用户
                                    </Badge>
                                  )}
                                </div>
                                <div className="flex items-center gap-3 text-xs text-zinc-500 mt-1 flex-wrap">
                                  <span>@{user.username}</span>
                                  {user.email && (
                                    <span className="flex items-center gap-1">
                                      <Mail className="h-3 w-3" />{user.email}
                                    </span>
                                  )}
                                  <span className="flex items-center gap-1">
                                    <Calendar className="h-3 w-3" />{new Date(user.createdAt).toLocaleDateString('zh-CN')}
                                  </span>
                                </div>
                              </div>

                              {/* Quick Group Assignment */}
                              {isSuperadmin && !isSelf && groups.length > 0 && (
                                <div className="hidden lg:block">
                                  <Select
                                    value={user.groupId || 'none'}
                                    onValueChange={(v) => handleQuickGroupChange(user.id, v === 'none' ? '' : v)}
                                  >
                                    <SelectTrigger className="bg-zinc-800 border-zinc-700 text-zinc-300 w-[120px] h-8 text-xs">
                                      <SelectValue placeholder="用户组" />
                                    </SelectTrigger>
                                    <SelectContent className="bg-zinc-900 border-zinc-800">
                                      <SelectItem value="none" className="text-zinc-400">无分组</SelectItem>
                                      {groups.map((g) => (
                                        <SelectItem key={g.id} value={g.id} className="text-white">
                                          <span className="flex items-center gap-1.5">
                                            <span className="w-2 h-2 rounded-full" style={{ backgroundColor: g.color || '#6366f1' }} />
                                            {g.displayName}
                                          </span>
                                        </SelectItem>
                                      ))}
                                    </SelectContent>
                                  </Select>
                                </div>
                              )}

                              {/* Actions */}
                              <div className="flex items-center gap-1 shrink-0">
                                <Button
                                  variant="ghost"
                                  size="sm"
                                  onClick={() => openPermissions(user)}
                                  className="text-zinc-400 hover:text-sky-400 h-8 w-8 md:h-auto md:w-auto p-0 md:p-2"
                                  title="查看权限"
                                >
                                  <Shield className="h-4 w-4" />
                                </Button>
                                {isSuperadmin && (
                                  <>
                                    <Button
                                      variant="ghost"
                                      size="sm"
                                      onClick={() => openEdit(user)}
                                      className="text-zinc-400 hover:text-emerald-400 h-8 w-8 md:h-auto md:w-auto p-0 md:p-2"
                                      title="编辑用户"
                                    >
                                      <Edit2 className="h-4 w-4" />
                                    </Button>
                                    <Button
                                      variant="ghost"
                                      size="sm"
                                      onClick={() => openPassword(user)}
                                      className="text-zinc-400 hover:text-amber-400 h-8 w-8 md:h-auto md:w-auto p-0 md:p-2"
                                      title="修改密码"
                                    >
                                      <Lock className="h-4 w-4" />
                                    </Button>
                                    {!isSelf && (
                                      <Button
                                        variant="ghost"
                                        size="sm"
                                        onClick={() => openDelete(user)}
                                        className="text-zinc-400 hover:text-red-400 h-8 w-8 md:h-auto md:w-auto p-0 md:p-2"
                                        title="删除"
                                      >
                                        <Trash2 className="h-4 w-4" />
                                      </Button>
                                    )}
                                  </>
                                )}
                              </div>
                            </div>
                          </CardContent>
                        </Card>
                      </motion.div>
                    );
                  })}
                </AnimatePresence>
              </div>
            )}
          </TabsContent>

          {/* ========== Groups Tab ========== */}
          <TabsContent value="groups">
            <div className="flex items-center justify-between mb-6">
              <div className="text-zinc-400 text-sm">
                用户组可以为组内成员统一设置权限，覆盖角色的默认权限
              </div>
              {isSuperadmin && (
                <Button
                  onClick={() => {
                    setGroupForm({ name: '', displayName: '', description: '', color: '#6366f1', permissions: {} as PermissionMap });
                    setShowCreateGroup(true);
                  }}
                  className="gap-2 bg-emerald-600 hover:bg-emerald-700 text-white text-sm"
                >
                  <Plus className="h-4 w-4" />
                  新建用户组
                </Button>
              )}
            </div>

            {groups.length === 0 ? (
              <Card className="bg-zinc-900 border-zinc-800">
                <CardContent className="p-12 text-center">
                  <UserCog className="h-12 w-12 text-zinc-600 mx-auto mb-3" />
                  <p className="text-zinc-400 mb-3">暂无用户组</p>
                  <Button onClick={handleSeedGroups} variant="outline" className="border-zinc-700 text-zinc-300">
                    <FolderOpen className="h-4 w-4 mr-2" />
                    创建默认用户组
                  </Button>
                </CardContent>
              </Card>
            ) : (
              <div className="grid gap-4 md:grid-cols-2">
                {groups.map((group, idx) => {
                  const groupMembers = users.filter(u => u.groupId === group.id);
                  return (
                    <motion.div
                      key={group.id}
                      initial={{ opacity: 0, y: 10 }}
                      animate={{ opacity: 1, y: 0 }}
                      transition={{ delay: idx * 0.05 }}
                    >
                      <Card className="bg-zinc-900 border-zinc-800 hover:border-zinc-700 transition-colors">
                        <CardHeader className="pb-3">
                          <div className="flex items-center justify-between">
                            <div className="flex items-center gap-2.5">
                              <div
                                className="w-8 h-8 rounded-lg flex items-center justify-center"
                                style={{ backgroundColor: (group.color || '#6366f1') + '20' }}
                              >
                                <UserCog className="h-4 w-4" style={{ color: group.color || '#6366f1' }} />
                              </div>
                              <div>
                                <CardTitle className="text-base">{group.displayName}</CardTitle>
                                <p className="text-xs text-zinc-500">{group.name}</p>
                              </div>
                            </div>
                            <Badge variant="outline" className="text-zinc-400 text-[10px]">
                              {group.memberCount} 成员
                            </Badge>
                          </div>
                          {group.description && (
                            <p className="text-xs text-zinc-500 mt-2">{group.description}</p>
                          )}
                        </CardHeader>
                        <CardContent className="pt-0">
                          {/* Permission summary */}
                          <div className="mb-3">
                            <p className="text-[11px] text-zinc-500 mb-1.5">权限概览</p>
                            <div className="flex flex-wrap gap-1">
                              {RESOURCES.filter(r => {
                                const perms = group.permissions[r.key];
                                return perms && ACTIONS.some(a => perms[a.key]);
                              }).map(r => (
                                <Badge key={r.key} variant="outline" className="text-[10px] border-zinc-700 text-zinc-400">
                                  {r.label}
                                </Badge>
                              ))}
                              {RESOURCES.filter(r => {
                                const perms = group.permissions[r.key];
                                return perms && ACTIONS.some(a => perms[a.key]);
                              }).length === 0 && (
                                <span className="text-[11px] text-zinc-600">无额外权限</span>
                              )}
                            </div>
                          </div>

                          {/* Members */}
                          {groupMembers.length > 0 && (
                            <div className="mb-3">
                              <p className="text-[11px] text-zinc-500 mb-1.5">组成员</p>
                              <div className="flex flex-wrap gap-1">
                                {groupMembers.slice(0, 5).map(m => (
                                  <span key={m.id} className="text-[11px] bg-zinc-800 text-zinc-300 rounded px-1.5 py-0.5">
                                    {m.name || m.username}
                                  </span>
                                ))}
                                {groupMembers.length > 5 && (
                                  <span className="text-[11px] text-zinc-500">+{groupMembers.length - 5} 更多</span>
                                )}
                              </div>
                            </div>
                          )}

                          {/* Actions */}
                          {isSuperadmin && (
                            <div className="flex items-center gap-2 pt-2 border-t border-zinc-800">
                              <Button variant="ghost" size="sm" onClick={() => openEditGroup(group)} className="text-zinc-400 hover:text-emerald-400 text-xs h-7">
                                <Edit2 className="h-3 w-3 mr-1" />编辑
                              </Button>
                              <Button variant="ghost" size="sm" onClick={() => openDeleteGroup(group)} className="text-zinc-400 hover:text-red-400 text-xs h-7">
                                <Trash2 className="h-3 w-3 mr-1" />删除
                              </Button>
                            </div>
                          )}
                        </CardContent>
                      </Card>
                    </motion.div>
                  );
                })}
              </div>
            )}
          </TabsContent>
        </Tabs>
      </div>

      {/* ========== Create User Dialog ========== */}
      <Dialog open={showCreate} onOpenChange={setShowCreate}>
        <DialogContent className="bg-zinc-900 border-zinc-800 text-white max-w-md">
          <DialogHeader>
            <DialogTitle>创建新用户</DialogTitle>
          </DialogHeader>
          <div className="space-y-4 pt-2">
            <div>
              <Label className="text-zinc-300">用户名 <span className="text-red-400">*</span></Label>
              <Input
                value={createForm.username}
                onChange={(e) => setCreateForm({ ...createForm, username: e.target.value.replace(/[^a-zA-Z0-9_]/g, '') })}
                placeholder="登录用户名"
                className="bg-zinc-800 border-zinc-700 text-white mt-1.5"
              />
            </div>
            <div>
              <Label className="text-zinc-300">密码 <span className="text-red-400">*</span></Label>
              <div className="relative mt-1.5">
                <Input
                  type={showPwd ? 'text' : 'password'}
                  value={createForm.password}
                  onChange={(e) => setCreateForm({ ...createForm, password: e.target.value })}
                  placeholder="至少6位密码"
                  className="bg-zinc-800 border-zinc-700 text-white pr-10"
                />
                <button
                  type="button"
                  onClick={() => setShowPwd(!showPwd)}
                  className="absolute right-3 top-1/2 -translate-y-1/2 text-zinc-400 hover:text-white"
                >
                  {showPwd ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
                </button>
              </div>
            </div>
            <div>
              <Label className="text-zinc-300">显示名称</Label>
              <Input
                value={createForm.name}
                onChange={(e) => setCreateForm({ ...createForm, name: e.target.value })}
                placeholder="例如：张三"
                className="bg-zinc-800 border-zinc-700 text-white mt-1.5"
              />
            </div>
            <div>
              <Label className="text-zinc-300">邮箱</Label>
              <Input
                type="email"
                value={createForm.email}
                onChange={(e) => setCreateForm({ ...createForm, email: e.target.value })}
                placeholder="user@example.com"
                className="bg-zinc-800 border-zinc-700 text-white mt-1.5"
              />
            </div>
            <div className="grid grid-cols-2 gap-3">
              <div>
                <Label className="text-zinc-300">角色</Label>
                <Select value={createForm.role} onValueChange={(v) => setCreateForm({ ...createForm, role: v })}>
                  <SelectTrigger className="bg-zinc-800 border-zinc-700 text-white mt-1.5 w-full">
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent className="bg-zinc-900 border-zinc-800">
                    <SelectItem value="contributor" className="text-white">贡献者</SelectItem>
                    <SelectItem value="reader" className="text-white">读者</SelectItem>
                    <SelectItem value="author" className="text-white">作者</SelectItem>
                    <SelectItem value="editor" className="text-white">编辑</SelectItem>
                    <SelectItem value="admin" className="text-white">管理员</SelectItem>
                    <SelectItem value="superadmin" className="text-white">超级管理员</SelectItem>
                  </SelectContent>
                </Select>
              </div>
              <div>
                <Label className="text-zinc-300">用户组</Label>
                <Select value={createForm.groupId || 'none'} onValueChange={(v) => setCreateForm({ ...createForm, groupId: v === 'none' ? '' : v })}>
                  <SelectTrigger className="bg-zinc-800 border-zinc-700 text-white mt-1.5 w-full">
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent className="bg-zinc-900 border-zinc-800">
                    <SelectItem value="none" className="text-zinc-400">无分组</SelectItem>
                    {groups.map((g) => (
                      <SelectItem key={g.id} value={g.id} className="text-white">
                        <span className="flex items-center gap-1.5">
                          <span className="w-2 h-2 rounded-full" style={{ backgroundColor: g.color || '#6366f1' }} />
                          {g.displayName}
                        </span>
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
            </div>
            <Button onClick={handleCreate} disabled={submitting || !createForm.username.trim() || !createForm.password.trim()} className="w-full bg-emerald-600 hover:bg-emerald-700 text-white">
              {submitting ? <><Loader2 className="h-4 w-4 mr-2 animate-spin" />创建中...</> : '创建用户'}
            </Button>
          </div>
        </DialogContent>
      </Dialog>

      {/* ========== Edit User Dialog ========== */}
      <Dialog open={showEdit} onOpenChange={setShowEdit}>
        <DialogContent className="bg-zinc-900 border-zinc-800 text-white max-w-lg max-h-[85vh] overflow-y-auto">
          <DialogHeader>
            <DialogTitle>编辑用户 - {selectedUser?.name || selectedUser?.username}</DialogTitle>
          </DialogHeader>
          <div className="space-y-4 pt-2">
            <div>
              <Label className="text-zinc-300">显示名称</Label>
              <Input
                value={editForm.name}
                onChange={(e) => setEditForm({ ...editForm, name: e.target.value })}
                placeholder="显示名称"
                className="bg-zinc-800 border-zinc-700 text-white mt-1.5"
              />
            </div>
            <div>
              <Label className="text-zinc-300">邮箱</Label>
              <Input
                type="email"
                value={editForm.email}
                onChange={(e) => setEditForm({ ...editForm, email: e.target.value })}
                placeholder="user@example.com"
                className="bg-zinc-800 border-zinc-700 text-white mt-1.5"
              />
            </div>
            <div>
              <Label className="text-zinc-300">电话</Label>
              <Input
                value={editForm.phone}
                onChange={(e) => setEditForm({ ...editForm, phone: e.target.value })}
                placeholder="电话号码"
                className="bg-zinc-800 border-zinc-700 text-white mt-1.5"
              />
            </div>
            <div className="grid grid-cols-2 gap-3">
              <div>
                <Label className="text-zinc-300">角色</Label>
                <Select value={editForm.role} onValueChange={(v) => setEditForm({ ...editForm, role: v })}>
                  <SelectTrigger className="bg-zinc-800 border-zinc-700 text-white mt-1.5 w-full">
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent className="bg-zinc-900 border-zinc-800">
                    <SelectItem value="contributor" className="text-white">贡献者</SelectItem>
                    <SelectItem value="reader" className="text-white">读者</SelectItem>
                    <SelectItem value="author" className="text-white">作者</SelectItem>
                    <SelectItem value="editor" className="text-white">编辑</SelectItem>
                    <SelectItem value="admin" className="text-white">管理员</SelectItem>
                    <SelectItem value="superadmin" className="text-white">超级管理员</SelectItem>
                  </SelectContent>
                </Select>
              </div>
              <div>
                <Label className="text-zinc-300">用户组</Label>
                <Select value={editForm.groupId || 'none'} onValueChange={(v) => setEditForm({ ...editForm, groupId: v === 'none' ? '' : v })}>
                  <SelectTrigger className="bg-zinc-800 border-zinc-700 text-white mt-1.5 w-full">
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent className="bg-zinc-900 border-zinc-800">
                    <SelectItem value="none" className="text-zinc-400">无分组</SelectItem>
                    {groups.map((g) => (
                      <SelectItem key={g.id} value={g.id} className="text-white">
                        <span className="flex items-center gap-1.5">
                          <span className="w-2 h-2 rounded-full" style={{ backgroundColor: g.color || '#6366f1' }} />
                          {g.displayName}
                        </span>
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
            </div>
            <div>
              <Label className="text-zinc-300">个人简介</Label>
              <Textarea
                value={editForm.bio}
                onChange={(e) => setEditForm({ ...editForm, bio: e.target.value })}
                placeholder="个人简介..."
                className="bg-zinc-800 border-zinc-700 text-white mt-1.5 min-h-[80px]"
              />
            </div>
            <div>
              <Label className="text-zinc-300">网站</Label>
              <Input
                value={editForm.website}
                onChange={(e) => setEditForm({ ...editForm, website: e.target.value })}
                placeholder="https://example.com"
                className="bg-zinc-800 border-zinc-700 text-white mt-1.5"
              />
            </div>
            <div className="grid grid-cols-2 gap-3">
              <div>
                <Label className="text-zinc-300">GitHub</Label>
                <Input
                  value={editForm.socialGithub}
                  onChange={(e) => setEditForm({ ...editForm, socialGithub: e.target.value })}
                  placeholder="GitHub 用户名"
                  className="bg-zinc-800 border-zinc-700 text-white mt-1.5"
                />
              </div>
              <div>
                <Label className="text-zinc-300">Twitter</Label>
                <Input
                  value={editForm.socialTwitter}
                  onChange={(e) => setEditForm({ ...editForm, socialTwitter: e.target.value })}
                  placeholder="Twitter 用户名"
                  className="bg-zinc-800 border-zinc-700 text-white mt-1.5"
                />
              </div>
            </div>
            <div className="grid grid-cols-2 gap-3">
              <div>
                <Label className="text-zinc-300">微信</Label>
                <Input
                  value={editForm.socialWechat}
                  onChange={(e) => setEditForm({ ...editForm, socialWechat: e.target.value })}
                  placeholder="微信号"
                  className="bg-zinc-800 border-zinc-700 text-white mt-1.5"
                />
              </div>
              <div>
                <Label className="text-zinc-300">微博</Label>
                <Input
                  value={editForm.socialWeibo}
                  onChange={(e) => setEditForm({ ...editForm, socialWeibo: e.target.value })}
                  placeholder="微博用户名"
                  className="bg-zinc-800 border-zinc-700 text-white mt-1.5"
                />
              </div>
            </div>
            <div className="flex gap-3 pt-2">
              <Button variant="outline" onClick={() => setShowEdit(false)} className="flex-1 border-zinc-700 text-zinc-300">
                取消
              </Button>
              <Button onClick={handleEdit} disabled={submitting} className="flex-1 bg-emerald-600 hover:bg-emerald-700 text-white">
                {submitting ? <><Loader2 className="h-4 w-4 mr-2 animate-spin" />保存中...</> : '保存更改'}
              </Button>
            </div>
          </div>
        </DialogContent>
      </Dialog>

      {/* ========== User Detail Dialog ========== */}
      <Dialog open={showDetail} onOpenChange={setShowDetail}>
        <DialogContent className="bg-zinc-900 border-zinc-800 text-white max-w-lg">
          <DialogHeader>
            <DialogTitle>用户详情</DialogTitle>
          </DialogHeader>
          {selectedUser && (
            <div className="space-y-4 pt-2">
              <div className="flex items-center gap-4">
                <div className="w-16 h-16 rounded-xl flex items-center justify-center text-white font-bold text-2xl bg-zinc-800 shrink-0">
                  {selectedUser.avatar ? (
                    <img src={selectedUser.avatar} alt="" className="w-full h-full rounded-xl object-cover" />
                  ) : (
                    (selectedUser.name || selectedUser.username)[0].toUpperCase()
                  )}
                </div>
                <div>
                  <h3 className="text-lg font-bold">{selectedUser.name || selectedUser.username}</h3>
                  <p className="text-zinc-400 text-sm">@{selectedUser.username}</p>
                  <div className="flex items-center gap-2 mt-1">
                    {(() => {
                      const rc = roleConfig[selectedUser.role] || roleConfig.author;
                      const RI = rc.icon;
                      return (
                        <Badge variant="outline" className={`text-[10px] ${rc.color}`}>
                          <RI className="h-3 w-3 mr-1" />{rc.label}
                        </Badge>
                      );
                    })()}
                    {selectedUser.group && (
                      <Badge variant="outline" className="text-[10px]" style={selectedUser.group.color ? { borderColor: selectedUser.group.color + '40', color: selectedUser.group.color } : undefined}>
                        <UserCog className="h-3 w-3 mr-1" />{selectedUser.group.displayName}
                      </Badge>
                    )}
                  </div>
                </div>
              </div>

              <Separator className="bg-zinc-800" />

              <div className="grid grid-cols-2 gap-3 text-sm">
                {selectedUser.email && (
                  <div className="flex items-center gap-2 text-zinc-400">
                    <Mail className="h-4 w-4 text-zinc-500" />
                    <span className="truncate">{selectedUser.email}</span>
                  </div>
                )}
                {selectedUser.phone && (
                  <div className="flex items-center gap-2 text-zinc-400">
                    <Phone className="h-4 w-4 text-zinc-500" />
                    <span>{selectedUser.phone}</span>
                  </div>
                )}
                {selectedUser.website && (
                  <div className="flex items-center gap-2 text-zinc-400">
                    <Globe className="h-4 w-4 text-zinc-500" />
                    <span className="truncate">{selectedUser.website}</span>
                  </div>
                )}
                <div className="flex items-center gap-2 text-zinc-400">
                  <Calendar className="h-4 w-4 text-zinc-500" />
                  <span>注册于 {new Date(selectedUser.createdAt).toLocaleDateString('zh-CN')}</span>
                </div>
              </div>

              {selectedUser.bio && (
                <div>
                  <Label className="text-zinc-500 text-xs">个人简介</Label>
                  <p className="text-sm text-zinc-300 mt-1">{selectedUser.bio}</p>
                </div>
              )}

              {(selectedUser.socialGithub || selectedUser.socialTwitter || selectedUser.socialWechat || selectedUser.socialWeibo) && (
                <div className="flex items-center gap-3">
                  {selectedUser.socialGithub && (
                    <a href={`https://github.com/${selectedUser.socialGithub}`} target="_blank" rel="noopener noreferrer" className="text-zinc-400 hover:text-white">
                      <Github className="h-4 w-4" />
                    </a>
                  )}
                  {selectedUser.socialTwitter && (
                    <a href={`https://twitter.com/${selectedUser.socialTwitter}`} target="_blank" rel="noopener noreferrer" className="text-zinc-400 hover:text-white">
                      <Twitter className="h-4 w-4" />
                    </a>
                  )}
                </div>
              )}

              {isSuperadmin && (
                <div className="flex gap-2 pt-2 border-t border-zinc-800">
                  <Button variant="outline" size="sm" onClick={() => { setShowDetail(false); openEdit(selectedUser); }} className="gap-1.5 border-zinc-700 text-zinc-300">
                    <Edit2 className="h-3.5 w-3.5" />编辑
                  </Button>
                  <Button variant="outline" size="sm" onClick={() => { setShowDetail(false); openPassword(selectedUser); }} className="gap-1.5 border-zinc-700 text-zinc-300">
                    <Lock className="h-3.5 w-3.5" />修改密码
                  </Button>
                  {selectedUser.id !== currentAdminId && (
                    <Button variant="outline" size="sm" onClick={() => { setShowDetail(false); openDelete(selectedUser); }} className="gap-1.5 border-red-800 text-red-400 hover:bg-red-950/30">
                      <Trash2 className="h-3.5 w-3.5" />删除
                    </Button>
                  )}
                </div>
              )}
            </div>
          )}
        </DialogContent>
      </Dialog>

      {/* ========== Delete User Dialog ========== */}
      <Dialog open={showDelete} onOpenChange={setShowDelete}>
        <DialogContent className="bg-zinc-900 border-zinc-800 text-white max-w-sm">
          <DialogHeader>
            <DialogTitle>确认删除</DialogTitle>
          </DialogHeader>
          <p className="text-zinc-400 text-sm py-4">
            确定要删除用户 <span className="text-white font-medium">{selectedUser?.name || selectedUser?.username}</span> 吗？此操作不可撤销。
          </p>
          <DialogFooter>
            <Button variant="outline" onClick={() => setShowDelete(false)} className="border-zinc-700 text-zinc-300">取消</Button>
            <Button onClick={handleDelete} disabled={submitting} className="bg-red-600 hover:bg-red-700 text-white">
              {submitting ? <Loader2 className="h-4 w-4 mr-2 animate-spin" /> : null}删除
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* ========== Change Password Dialog ========== */}
      <Dialog open={showPassword} onOpenChange={setShowPassword}>
        <DialogContent className="bg-zinc-900 border-zinc-800 text-white max-w-sm">
          <DialogHeader>
            <DialogTitle>修改密码 - {selectedUser?.name || selectedUser?.username}</DialogTitle>
          </DialogHeader>
          <div className="space-y-4 pt-2">
            <div>
              <Label className="text-zinc-300">新密码</Label>
              <Input
                type="text"
                value={newPassword}
                onChange={(e) => setNewPassword(e.target.value)}
                placeholder="至少6位新密码"
                className="bg-zinc-800 border-zinc-700 text-white mt-1.5"
              />
            </div>
            <DialogFooter>
              <Button variant="outline" onClick={() => setShowPassword(false)} className="border-zinc-700 text-zinc-300">取消</Button>
              <Button onClick={handlePasswordChange} disabled={submitting || newPassword.length < 6} className="bg-emerald-600 hover:bg-emerald-700 text-white">
                {submitting ? <Loader2 className="h-4 w-4 mr-2 animate-spin" /> : null}修改密码
              </Button>
            </DialogFooter>
          </div>
        </DialogContent>
      </Dialog>

      {/* ========== View Permissions Dialog ========== */}
      <Dialog open={showPermissions} onOpenChange={setShowPermissions}>
        <DialogContent className="bg-zinc-900 border-zinc-800 text-white max-w-2xl max-h-[80vh]">
          <DialogHeader>
            <DialogTitle>权限详情 - {selectedUser?.name || selectedUser?.username}</DialogTitle>
          </DialogHeader>
          {loadingPermissions ? (
            <div className="flex items-center justify-center py-12">
              <Loader2 className="h-8 w-8 animate-spin text-emerald-500" />
            </div>
          ) : userPermissions ? (
            <ScrollArea className="max-h-[60vh]">
              <div className="space-y-1">
                <div className="grid grid-cols-[1fr_repeat(5,40px)] gap-1 text-xs font-medium text-zinc-500 pb-2 border-b border-zinc-800">
                  <span>资源</span>
                  {ACTIONS.map(a => <span key={a.key} className="text-center">{a.label}</span>)}
                </div>
                {RESOURCES.map(r => (
                  <div key={r.key} className="grid grid-cols-[1fr_repeat(5,40px)] gap-1 items-center py-1.5 border-b border-zinc-800/50">
                    <span className="text-sm text-zinc-300">{r.label}</span>
                    {ACTIONS.map(a => (
                      <div key={a.key} className="flex justify-center">
                        {renderPermissionBadge(!!userPermissions[r.key]?.[a.key])}
                      </div>
                    ))}
                  </div>
                ))}
              </div>
            </ScrollArea>
          ) : (
            <p className="text-zinc-400 text-center py-8">无法加载权限</p>
          )}
        </DialogContent>
      </Dialog>

      {/* ========== Create Group Dialog ========== */}
      <Dialog open={showCreateGroup} onOpenChange={setShowCreateGroup}>
        <DialogContent className="bg-zinc-900 border-zinc-800 text-white max-w-2xl max-h-[85vh] overflow-y-auto">
          <DialogHeader>
            <DialogTitle>创建用户组</DialogTitle>
          </DialogHeader>
          <div className="space-y-4 pt-2">
            <div className="grid grid-cols-2 gap-3">
              <div>
                <Label className="text-zinc-300">组名 <span className="text-red-400">*</span></Label>
                <Input
                  value={groupForm.name}
                  onChange={(e) => setGroupForm({ ...groupForm, name: e.target.value.replace(/[^a-z0-9_]/g, '') })}
                  placeholder="唯一标识 (如 editors)"
                  className="bg-zinc-800 border-zinc-700 text-white mt-1.5"
                />
              </div>
              <div>
                <Label className="text-zinc-300">显示名称 <span className="text-red-400">*</span></Label>
                <Input
                  value={groupForm.displayName}
                  onChange={(e) => setGroupForm({ ...groupForm, displayName: e.target.value })}
                  placeholder="显示名称 (如 编辑组)"
                  className="bg-zinc-800 border-zinc-700 text-white mt-1.5"
                />
              </div>
            </div>
            <div>
              <Label className="text-zinc-300">描述</Label>
              <Input
                value={groupForm.description}
                onChange={(e) => setGroupForm({ ...groupForm, description: e.target.value })}
                placeholder="组描述"
                className="bg-zinc-800 border-zinc-700 text-white mt-1.5"
              />
            </div>
            <div>
              <Label className="text-zinc-300">颜色</Label>
              <div className="flex items-center gap-3 mt-1.5">
                <input type="color" value={groupForm.color} onChange={(e) => setGroupForm({ ...groupForm, color: e.target.value })} className="w-10 h-10 rounded cursor-pointer" />
                <Input value={groupForm.color} onChange={(e) => setGroupForm({ ...groupForm, color: e.target.value })} className="bg-zinc-800 border-zinc-700 text-white flex-1" />
              </div>
            </div>
            <Separator className="bg-zinc-800" />
            <div>
              <Label className="text-zinc-300 mb-2 block">权限设置</Label>
              <div className="space-y-1">
                <div className="grid grid-cols-[1fr_repeat(5,40px)] gap-1 text-xs font-medium text-zinc-500 pb-2 border-b border-zinc-800">
                  <span>资源</span>
                  {ACTIONS.map(a => <span key={a.key} className="text-center">{a.label}</span>)}
                </div>
                {RESOURCES.map(r => (
                  <div key={r.key} className="grid grid-cols-[1fr_repeat(5,40px)] gap-1 items-center py-1.5 border-b border-zinc-800/50">
                    <span className="text-sm text-zinc-300">{r.label}</span>
                    {ACTIONS.map(a => (
                      <div key={a.key} className="flex justify-center">
                        <button
                          onClick={() => toggleGroupPermission(r.key, a.key)}
                          className={`w-7 h-7 rounded flex items-center justify-center transition-colors ${groupForm.permissions[r.key]?.[a.key] ? 'bg-emerald-600/20 text-emerald-400' : 'bg-zinc-800 text-zinc-600 hover:bg-zinc-700'}`}
                        >
                          {groupForm.permissions[r.key]?.[a.key] ? <Check className="h-3.5 w-3.5" /> : <XIcon className="h-3.5 w-3.5" />}
                        </button>
                      </div>
                    ))}
                  </div>
                ))}
              </div>
            </div>
            <Button onClick={handleCreateGroup} disabled={submitting || !groupForm.name.trim() || !groupForm.displayName.trim()} className="w-full bg-emerald-600 hover:bg-emerald-700 text-white">
              {submitting ? <><Loader2 className="h-4 w-4 mr-2 animate-spin" />创建中...</> : '创建用户组'}
            </Button>
          </div>
        </DialogContent>
      </Dialog>

      {/* ========== Edit Group Dialog ========== */}
      <Dialog open={showEditGroup} onOpenChange={setShowEditGroup}>
        <DialogContent className="bg-zinc-900 border-zinc-800 text-white max-w-2xl max-h-[85vh] overflow-y-auto">
          <DialogHeader>
            <DialogTitle>编辑用户组 - {selectedGroup?.displayName}</DialogTitle>
          </DialogHeader>
          <div className="space-y-4 pt-2">
            <div className="grid grid-cols-2 gap-3">
              <div>
                <Label className="text-zinc-300">组名</Label>
                <Input
                  value={groupForm.name}
                  onChange={(e) => setGroupForm({ ...groupForm, name: e.target.value.replace(/[^a-z0-9_]/g, '') })}
                  className="bg-zinc-800 border-zinc-700 text-white mt-1.5"
                />
              </div>
              <div>
                <Label className="text-zinc-300">显示名称</Label>
                <Input
                  value={groupForm.displayName}
                  onChange={(e) => setGroupForm({ ...groupForm, displayName: e.target.value })}
                  className="bg-zinc-800 border-zinc-700 text-white mt-1.5"
                />
              </div>
            </div>
            <div>
              <Label className="text-zinc-300">描述</Label>
              <Input
                value={groupForm.description}
                onChange={(e) => setGroupForm({ ...groupForm, description: e.target.value })}
                className="bg-zinc-800 border-zinc-700 text-white mt-1.5"
              />
            </div>
            <div>
              <Label className="text-zinc-300">颜色</Label>
              <div className="flex items-center gap-3 mt-1.5">
                <input type="color" value={groupForm.color} onChange={(e) => setGroupForm({ ...groupForm, color: e.target.value })} className="w-10 h-10 rounded cursor-pointer" />
                <Input value={groupForm.color} onChange={(e) => setGroupForm({ ...groupForm, color: e.target.value })} className="bg-zinc-800 border-zinc-700 text-white flex-1" />
              </div>
            </div>
            <Separator className="bg-zinc-800" />
            <div>
              <Label className="text-zinc-300 mb-2 block">权限设置</Label>
              <div className="space-y-1">
                <div className="grid grid-cols-[1fr_repeat(5,40px)] gap-1 text-xs font-medium text-zinc-500 pb-2 border-b border-zinc-800">
                  <span>资源</span>
                  {ACTIONS.map(a => <span key={a.key} className="text-center">{a.label}</span>)}
                </div>
                {RESOURCES.map(r => (
                  <div key={r.key} className="grid grid-cols-[1fr_repeat(5,40px)] gap-1 items-center py-1.5 border-b border-zinc-800/50">
                    <span className="text-sm text-zinc-300">{r.label}</span>
                    {ACTIONS.map(a => (
                      <div key={a.key} className="flex justify-center">
                        <button
                          onClick={() => toggleGroupPermission(r.key, a.key)}
                          className={`w-7 h-7 rounded flex items-center justify-center transition-colors ${groupForm.permissions[r.key]?.[a.key] ? 'bg-emerald-600/20 text-emerald-400' : 'bg-zinc-800 text-zinc-600 hover:bg-zinc-700'}`}
                        >
                          {groupForm.permissions[r.key]?.[a.key] ? <Check className="h-3.5 w-3.5" /> : <XIcon className="h-3.5 w-3.5" />}
                        </button>
                      </div>
                    ))}
                  </div>
                ))}
              </div>
            </div>
            <div className="flex gap-3">
              <Button variant="outline" onClick={() => setShowEditGroup(false)} className="flex-1 border-zinc-700 text-zinc-300">取消</Button>
              <Button onClick={handleEditGroup} disabled={submitting} className="flex-1 bg-emerald-600 hover:bg-emerald-700 text-white">
                {submitting ? <><Loader2 className="h-4 w-4 mr-2 animate-spin" />保存中...</> : '保存更改'}
              </Button>
            </div>
          </div>
        </DialogContent>
      </Dialog>

      {/* ========== Delete Group Dialog ========== */}
      <Dialog open={showDeleteGroup} onOpenChange={setShowDeleteGroup}>
        <DialogContent className="bg-zinc-900 border-zinc-800 text-white max-w-sm">
          <DialogHeader>
            <DialogTitle>确认删除用户组</DialogTitle>
          </DialogHeader>
          <p className="text-zinc-400 text-sm py-4">
            确定要删除用户组 <span className="text-white font-medium">{selectedGroup?.displayName}</span> 吗？
            {selectedGroup && selectedGroup.memberCount > 0 && (
              <span className="text-amber-400 block mt-2">
                <AlertTriangle className="h-4 w-4 inline mr-1" />
                该组仍有 {selectedGroup.memberCount} 个成员，删除后成员将变为无分组状态。
              </span>
            )}
          </p>
          <DialogFooter>
            <Button variant="outline" onClick={() => setShowDeleteGroup(false)} className="border-zinc-700 text-zinc-300">取消</Button>
            <Button onClick={handleDeleteGroup} disabled={submitting} className="bg-red-600 hover:bg-red-700 text-white">
              {submitting ? <Loader2 className="h-4 w-4 mr-2 animate-spin" /> : null}删除
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </AdminLayoutInner>
  );
}
