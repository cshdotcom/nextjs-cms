'use client';

import { useEffect, useState } from 'react';
import { useSession } from 'next-auth/react';
import { useRouter } from 'next/navigation';
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Switch } from '@/components/ui/switch';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter, DialogDescription } from '@/components/ui/dialog';
import { AdminLayoutInner } from '@/components/admin/admin-layout';
import { motion } from 'framer-motion';
import {
  Key, Plus, Trash2, Copy, Loader2, CheckCircle2,
  XCircle, Clock, Shield, Eye, EyeOff, AlertCircle,
} from 'lucide-react';
import { toast } from 'sonner';

// ========== Types ==========

interface ApiKeyItem {
  id: string;
  name: string;
  key: string;
  userId: string;
  user: { id: string; name: string | null; username: string };
  permissions: string;
  lastUsedAt: string | null;
  expiresAt: string | null;
  enabled: boolean;
  createdAt: string;
}

const AVAILABLE_PERMISSIONS = [
  { id: 'articles', label: '文章' },
  { id: 'pages', label: '页面' },
  { id: 'media', label: '媒体' },
  { id: 'comments', label: '评论' },
  { id: 'categories', label: '分类' },
  { id: 'tags', label: '标签' },
  { id: 'users', label: '用户' },
  { id: 'settings', label: '设置' },
  { id: 'seo', label: 'SEO' },
  { id: 'moments', label: '瞬间' },
  { id: 'menus', label: '菜单' },
  { id: 'friend_links', label: '友链' },
  { id: '*', label: '全部权限' },
];

function timeAgo(dateStr: string): string {
  const now = new Date();
  const date = new Date(dateStr);
  const diff = now.getTime() - date.getTime();
  const minutes = Math.floor(diff / 60000);
  const hours = Math.floor(diff / 3600000);
  const days = Math.floor(diff / 86400000);
  if (minutes < 1) return '刚刚';
  if (minutes < 60) return `${minutes}分钟前`;
  if (hours < 24) return `${hours}小时前`;
  if (days < 30) return `${days}天前`;
  return date.toLocaleDateString('zh-CN');
}

export default function ApiKeysPage() {
  const { data: session, status } = useSession();
  const router = useRouter();

  const [keys, setKeys] = useState<ApiKeyItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [createDialogOpen, setCreateDialogOpen] = useState(false);
  const [newKeyName, setNewKeyName] = useState('');
  const [newKeyPermissions, setNewKeyPermissions] = useState<string[]>([]);
  const [newKeyExpiry, setNewKeyExpiry] = useState('');
  const [creating, setCreating] = useState(false);
  const [createdKey, setCreatedKey] = useState<string | null>(null);
  const [showCreatedKey, setShowCreatedKey] = useState(false);

  // Edit permissions dialog
  const [editDialogOpen, setEditDialogOpen] = useState(false);
  const [editingKey, setEditingKey] = useState<ApiKeyItem | null>(null);
  const [editPermissions, setEditPermissions] = useState<string[]>([]);

  useEffect(() => {
    if (status === 'unauthenticated') {
      router.push('/admin/login');
    }
  }, [status, router]);

  useEffect(() => {
    if (status !== 'authenticated') return;
    fetchKeys();
  }, [status]);

  const fetchKeys = async () => {
    try {
      setLoading(true);
      const res = await fetch('/api/api-keys');
      if (!res.ok) throw new Error('获取密钥失败');
      const data = await res.json();
      setKeys(data);
    } catch (err) {
      console.error('Failed to fetch API keys:', err);
      toast.error('加载API密钥失败');
    } finally {
      setLoading(false);
    }
  };

  const createKey = async () => {
    if (!newKeyName.trim()) {
      toast.error('密钥名称不能为空');
      return;
    }
    try {
      setCreating(true);
      const res = await fetch('/api/api-keys', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          name: newKeyName.trim(),
          permissions: newKeyPermissions,
          expiresAt: newKeyExpiry || null,
        }),
      });
      if (!res.ok) {
        const data = await res.json();
        throw new Error(data.error || '创建失败');
      }
      const data = await res.json();
      setCreatedKey(data.key);
      setShowCreatedKey(true);
      setNewKeyName('');
      setNewKeyPermissions([]);
      setNewKeyExpiry('');
      toast.success('API密钥创建成功');
      fetchKeys();
    } catch (err) {
      console.error('Failed to create API key:', err);
      toast.error(err instanceof Error ? err.message : '创建API密钥失败');
    } finally {
      setCreating(false);
    }
  };

  const deleteKey = async (id: string) => {
    if (!confirm('确定要删除此API密钥吗？此操作不可撤销。')) return;
    try {
      const res = await fetch(`/api/api-keys?id=${id}`, { method: 'DELETE' });
      if (!res.ok) throw new Error('删除失败');
      toast.success('API密钥已删除');
      fetchKeys();
    } catch (err) {
      console.error('Failed to delete API key:', err);
      toast.error('删除API密钥失败');
    }
  };

  const toggleKeyEnabled = async (keyItem: ApiKeyItem) => {
    try {
      const res = await fetch('/api/api-keys', {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          id: keyItem.id,
          enabled: !keyItem.enabled,
        }),
      });
      if (!res.ok) throw new Error('更新失败');
      toast.success(keyItem.enabled ? 'API密钥已禁用' : 'API密钥已启用');
      fetchKeys();
    } catch (err) {
      console.error('Failed to toggle API key:', err);
      toast.error('更新API密钥失败');
    }
  };

  const updatePermissions = async () => {
    if (!editingKey) return;
    try {
      const res = await fetch('/api/api-keys', {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          id: editingKey.id,
          permissions: editPermissions,
        }),
      });
      if (!res.ok) throw new Error('更新权限失败');
      toast.success('权限已更新');
      setEditDialogOpen(false);
      fetchKeys();
    } catch (err) {
      console.error('Failed to update permissions:', err);
      toast.error('更新权限失败');
    }
  };

  const copyToClipboard = (text: string) => {
    navigator.clipboard.writeText(text).then(() => {
      toast.success('已复制到剪贴板');
    }).catch(() => {
      toast.error('复制失败');
    });
  };

  const parsePermissions = (permStr: string): string[] => {
    try {
      return JSON.parse(permStr);
    } catch {
      return [];
    }
  };

  if (status === 'loading' || loading) {
    return (
      <AdminLayoutInner activeItem="api-keys">
        <div className="min-h-[80vh] flex items-center justify-center">
          <div className="flex flex-col items-center gap-4">
            <Loader2 className="h-8 w-8 animate-spin text-emerald-500" />
            <p className="text-zinc-400 text-sm">加载API密钥...</p>
          </div>
        </div>
      </AdminLayoutInner>
    );
  }

  if (!session) return null;

  return (
    <AdminLayoutInner activeItem="api-keys">
      {/* Top bar */}
      <div className="sticky top-0 z-30 bg-zinc-900/80 backdrop-blur-xl border-b border-zinc-800 px-4 md:px-8 py-4">
        <div className="flex items-center justify-between">
          <div>
            <h1 className="text-xl font-bold">API 密钥管理</h1>
            <p className="text-zinc-400 text-sm hidden sm:block">管理外部访问API密钥</p>
          </div>
          <Button
            onClick={() => { setCreateDialogOpen(true); setCreatedKey(null); }}
            className="bg-emerald-600 hover:bg-emerald-700 text-white"
          >
            <Plus className="h-4 w-4 mr-1.5" />
            创建密钥
          </Button>
        </div>
      </div>

      {/* Content */}
      <div className="p-4 md:p-8">
        {/* Info Card */}
        <Card className="bg-zinc-900 border-zinc-800 mb-6">
          <CardContent className="p-4">
            <div className="flex items-start gap-3">
              <Shield className="h-5 w-5 text-emerald-400 shrink-0 mt-0.5" />
              <div className="text-sm text-zinc-400 space-y-1">
                <p>API密钥允许外部应用通过 <code className="text-xs bg-zinc-800 px-1.5 py-0.5 rounded">X-API-Key</code> 请求头或 <code className="text-xs bg-zinc-800 px-1.5 py-0.5 rounded">?apiKey=</code> 参数访问API。</p>
                <p>仅管理员可创建密钥。创建后请妥善保管，密钥只在创建时显示一次完整值。</p>
              </div>
            </div>
          </CardContent>
        </Card>

        {/* API Keys List */}
        {keys.length === 0 ? (
          <Card className="bg-zinc-900 border-zinc-800">
            <CardContent className="p-12 text-center">
              <Key className="h-12 w-12 mx-auto text-zinc-600 mb-4" />
              <h3 className="text-zinc-400 font-medium mb-2">暂无API密钥</h3>
              <p className="text-zinc-500 text-sm mb-4">创建一个API密钥来开始使用外部访问功能</p>
              <Button
                onClick={() => { setCreateDialogOpen(true); setCreatedKey(null); }}
                className="bg-emerald-600 hover:bg-emerald-700 text-white"
              >
                <Plus className="h-4 w-4 mr-1.5" />
                创建密钥
              </Button>
            </CardContent>
          </Card>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {keys.map((keyItem) => {
              const perms = parsePermissions(keyItem.permissions);
              const isExpired = keyItem.expiresAt ? new Date(keyItem.expiresAt) < new Date() : false;

              return (
                <motion.div
                  key={keyItem.id}
                  initial={{ opacity: 0, y: 10 }}
                  animate={{ opacity: 1, y: 0 }}
                >
                  <Card className={`bg-zinc-900 border-zinc-800 ${!keyItem.enabled ? 'opacity-60' : ''} ${isExpired ? 'border-red-500/30' : ''}`}>
                    <CardHeader className="pb-2">
                      <div className="flex items-center justify-between">
                        <div className="flex items-center gap-2 min-w-0">
                          <Key className={`h-4 w-4 shrink-0 ${isExpired ? 'text-red-400' : keyItem.enabled ? 'text-emerald-400' : 'text-zinc-500'}`} />
                          <CardTitle className="text-white text-sm truncate">{keyItem.name}</CardTitle>
                        </div>
                        <div className="flex items-center gap-1.5 shrink-0">
                          {isExpired && (
                            <Badge className="text-[10px] bg-red-500/10 text-red-400 border-0">已过期</Badge>
                          )}
                          <Badge className={`text-[10px] border-0 ${keyItem.enabled ? 'bg-emerald-500/10 text-emerald-400' : 'bg-zinc-700 text-zinc-400'}`}>
                            {keyItem.enabled ? '启用' : '禁用'}
                          </Badge>
                        </div>
                      </div>
                    </CardHeader>
                    <CardContent>
                      <div className="space-y-3">
                        {/* Key (masked) */}
                        <div className="flex items-center gap-2 p-2 rounded bg-zinc-800/60">
                          <code className="text-xs text-zinc-400 font-mono flex-1">{keyItem.key}</code>
                          <Button
                            size="sm"
                            variant="ghost"
                            onClick={() => copyToClipboard(keyItem.key)}
                            className="h-6 w-6 p-0 text-zinc-500 hover:text-emerald-400"
                          >
                            <Copy className="h-3 w-3" />
                          </Button>
                        </div>

                        {/* Permissions */}
                        <div>
                          <p className="text-[10px] text-zinc-500 mb-1">权限范围</p>
                          <div className="flex flex-wrap gap-1">
                            {perms.length === 0 ? (
                              <span className="text-[10px] text-zinc-600">无权限</span>
                            ) : (
                              perms.map((perm) => {
                                const permInfo = AVAILABLE_PERMISSIONS.find((p) => p.id === perm);
                                return (
                                  <Badge key={perm} variant="outline" className="text-[10px] border-zinc-700 text-zinc-400">
                                    {permInfo?.label || perm}
                                  </Badge>
                                );
                              })
                            )}
                          </div>
                        </div>

                        {/* Meta info */}
                        <div className="flex items-center gap-4 text-[10px] text-zinc-500">
                          {keyItem.lastUsedAt && (
                            <span className="flex items-center gap-1">
                              <Clock className="h-3 w-3" />
                              最后使用: {timeAgo(keyItem.lastUsedAt)}
                            </span>
                          )}
                          <span>创建: {timeAgo(keyItem.createdAt)}</span>
                          {keyItem.expiresAt && (
                            <span className={isExpired ? 'text-red-400' : ''}>
                              {isExpired ? '已过期' : `过期: ${new Date(keyItem.expiresAt).toLocaleDateString('zh-CN')}`}
                            </span>
                          )}
                        </div>

                        {/* Actions */}
                        <div className="flex items-center gap-2 pt-1 border-t border-zinc-800">
                          <Button
                            size="sm"
                            variant="ghost"
                            onClick={() => toggleKeyEnabled(keyItem)}
                            className="h-7 text-xs text-zinc-400 hover:text-zinc-200"
                          >
                            {keyItem.enabled ? (
                              <><EyeOff className="h-3 w-3 mr-1" />禁用</>
                            ) : (
                              <><Eye className="h-3 w-3 mr-1" />启用</>
                            )}
                          </Button>
                          <Button
                            size="sm"
                            variant="ghost"
                            onClick={() => {
                              setEditingKey(keyItem);
                              setEditPermissions(parsePermissions(keyItem.permissions));
                              setEditDialogOpen(true);
                            }}
                            className="h-7 text-xs text-zinc-400 hover:text-zinc-200"
                          >
                            <Shield className="h-3 w-3 mr-1" />权限
                          </Button>
                          <Button
                            size="sm"
                            variant="ghost"
                            onClick={() => deleteKey(keyItem.id)}
                            className="h-7 text-xs text-zinc-400 hover:text-red-400 ml-auto"
                          >
                            <Trash2 className="h-3 w-3 mr-1" />删除
                          </Button>
                        </div>
                      </div>
                    </CardContent>
                  </Card>
                </motion.div>
              );
            })}
          </div>
        )}
      </div>

      {/* Create Key Dialog */}
      <Dialog open={createDialogOpen} onOpenChange={setCreateDialogOpen}>
        <DialogContent className="bg-zinc-900 border-zinc-800 text-white">
          <DialogHeader>
            <DialogTitle>创建 API 密钥</DialogTitle>
            <DialogDescription className="text-zinc-400">
              创建一个新的API密钥用于外部访问
            </DialogDescription>
          </DialogHeader>

          {showCreatedKey && createdKey ? (
            <div className="space-y-4">
              <div className="p-4 rounded-lg bg-emerald-500/10 border border-emerald-500/20">
                <div className="flex items-center gap-2 mb-2">
                  <CheckCircle2 className="h-5 w-5 text-emerald-400" />
                  <span className="text-sm font-medium text-emerald-400">密钥创建成功</span>
                </div>
                <p className="text-xs text-zinc-400 mb-3">请立即复制并保存此密钥，关闭后将无法再次查看完整密钥。</p>
                <div className="flex items-center gap-2 p-2 rounded bg-zinc-800">
                  <code className="text-xs text-emerald-400 font-mono break-all flex-1">{createdKey}</code>
                  <Button
                    size="sm"
                    variant="ghost"
                    onClick={() => copyToClipboard(createdKey)}
                    className="h-7 text-zinc-400 hover:text-emerald-400 shrink-0"
                  >
                    <Copy className="h-3 w-3" />
                  </Button>
                </div>
              </div>
              <DialogFooter>
                <Button
                  onClick={() => { setCreateDialogOpen(false); setShowCreatedKey(false); }}
                  className="bg-zinc-700 hover:bg-zinc-600 text-white"
                >
                  我已保存密钥
                </Button>
              </DialogFooter>
            </div>
          ) : (
            <div className="space-y-4">
              <div>
                <Label className="text-sm text-zinc-300 mb-1.5 block">密钥名称</Label>
                <Input
                  placeholder="例如：博客前端、移动应用"
                  value={newKeyName}
                  onChange={(e) => setNewKeyName(e.target.value)}
                  className="bg-zinc-800 border-zinc-700 text-zinc-300"
                />
              </div>

              <div>
                <Label className="text-sm text-zinc-300 mb-1.5 block">权限范围</Label>
                <div className="flex flex-wrap gap-2">
                  {AVAILABLE_PERMISSIONS.map((perm) => (
                    <button
                      key={perm.id}
                      onClick={() => {
                        if (perm.id === '*') {
                          setNewKeyPermissions(newKeyPermissions.includes('*') ? [] : ['*']);
                        } else {
                          const filtered = newKeyPermissions.filter((p) => p !== '*');
                          if (filtered.includes(perm.id)) {
                            setNewKeyPermissions(filtered.filter((p) => p !== perm.id));
                          } else {
                            setNewKeyPermissions([...filtered, perm.id]);
                          }
                        }
                      }}
                      className={`px-2.5 py-1 rounded text-xs border transition-colors ${
                        newKeyPermissions.includes(perm.id)
                          ? 'bg-emerald-500/15 border-emerald-500/30 text-emerald-400'
                          : 'bg-zinc-800 border-zinc-700 text-zinc-400 hover:border-zinc-600'
                      }`}
                    >
                      {perm.label}
                    </button>
                  ))}
                </div>
              </div>

              <div>
                <Label className="text-sm text-zinc-300 mb-1.5 block">过期时间 (可选)</Label>
                <Input
                  type="datetime-local"
                  value={newKeyExpiry}
                  onChange={(e) => setNewKeyExpiry(e.target.value)}
                  className="bg-zinc-800 border-zinc-700 text-zinc-300"
                />
              </div>

              <DialogFooter>
                <Button
                  variant="outline"
                  onClick={() => setCreateDialogOpen(false)}
                  className="border-zinc-700 text-zinc-300 hover:bg-zinc-800"
                >
                  取消
                </Button>
                <Button
                  onClick={createKey}
                  disabled={creating || !newKeyName.trim()}
                  className="bg-emerald-600 hover:bg-emerald-700 text-white"
                >
                  {creating ? <Loader2 className="h-4 w-4 animate-spin mr-1.5" /> : <Plus className="h-4 w-4 mr-1.5" />}
                  创建
                </Button>
              </DialogFooter>
            </div>
          )}
        </DialogContent>
      </Dialog>

      {/* Edit Permissions Dialog */}
      <Dialog open={editDialogOpen} onOpenChange={setEditDialogOpen}>
        <DialogContent className="bg-zinc-900 border-zinc-800 text-white">
          <DialogHeader>
            <DialogTitle>编辑权限 - {editingKey?.name}</DialogTitle>
            <DialogDescription className="text-zinc-400">
              配置此API密钥可以访问的资源
            </DialogDescription>
          </DialogHeader>

          <div className="space-y-4">
            <div className="flex flex-wrap gap-2">
              {AVAILABLE_PERMISSIONS.map((perm) => (
                <button
                  key={perm.id}
                  onClick={() => {
                    if (perm.id === '*') {
                      setEditPermissions(editPermissions.includes('*') ? [] : ['*']);
                    } else {
                      const filtered = editPermissions.filter((p) => p !== '*');
                      if (filtered.includes(perm.id)) {
                        setEditPermissions(filtered.filter((p) => p !== perm.id));
                      } else {
                        setEditPermissions([...filtered, perm.id]);
                      }
                    }
                  }}
                  className={`px-2.5 py-1 rounded text-xs border transition-colors ${
                    editPermissions.includes(perm.id)
                      ? 'bg-emerald-500/15 border-emerald-500/30 text-emerald-400'
                      : 'bg-zinc-800 border-zinc-700 text-zinc-400 hover:border-zinc-600'
                  }`}
                >
                  {perm.label}
                </button>
              ))}
            </div>

            <DialogFooter>
              <Button
                variant="outline"
                onClick={() => setEditDialogOpen(false)}
                className="border-zinc-700 text-zinc-300 hover:bg-zinc-800"
              >
                取消
              </Button>
              <Button
                onClick={updatePermissions}
                className="bg-emerald-600 hover:bg-emerald-700 text-white"
              >
                保存权限
              </Button>
            </DialogFooter>
          </div>
        </DialogContent>
      </Dialog>
    </AdminLayoutInner>
  );
}
