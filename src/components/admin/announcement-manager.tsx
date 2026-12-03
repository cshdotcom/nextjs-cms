'use client';

import { useState, useEffect } from 'react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Switch } from '@/components/ui/switch';
import { Textarea } from '@/components/ui/textarea';
import { motion, AnimatePresence } from 'framer-motion';
import { toast } from 'sonner';
import {
  Plus, Trash2, Edit3, Check, X, Megaphone, Loader2, AlertTriangle, Info, AlertCircle
} from 'lucide-react';
import { useSession } from 'next-auth/react';

interface Announcement {
  id: string;
  title: string;
  content: string;
  type: string;
  active: boolean;
  createdById: string;
  createdAt: string;
  expiresAt: string | null;
  createdBy: { id: string; name: string; username: string };
}

const TYPE_CONFIG: Record<string, { label: string; icon: React.ComponentType<{ className?: string }>; color: string; badgeClass: string }> = {
  info: { label: '信息', icon: Info, color: 'text-sky-400', badgeClass: 'bg-sky-500/10 text-sky-400' },
  warning: { label: '警告', icon: AlertTriangle, color: 'text-amber-400', badgeClass: 'bg-amber-500/10 text-amber-400' },
  urgent: { label: '紧急', icon: AlertCircle, color: 'text-red-400', badgeClass: 'bg-red-500/10 text-red-400' },
};

export function AnnouncementManager() {
  const { data: session } = useSession();
  const isAdmin = (session?.user as { role?: string })?.role === 'superadmin';
  const [announcements, setAnnouncements] = useState<Announcement[]>([]);
  const [loading, setLoading] = useState(true);
  const [showForm, setShowForm] = useState(false);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [form, setForm] = useState({
    title: '',
    content: '',
    type: 'info',
    active: true,
    expiresAt: '',
  });
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    fetchAnnouncements();
  }, []);

  const fetchAnnouncements = async () => {
    try {
      setLoading(true);
      const res = await fetch('/api/announcements');
      if (res.ok) {
        const data = await res.json();
        setAnnouncements(data.data || []);
      }
    } catch {
      // Ignore
    } finally {
      setLoading(false);
    }
  };

  const resetForm = () => {
    setForm({ title: '', content: '', type: 'info', active: true, expiresAt: '' });
    setEditingId(null);
    setShowForm(false);
  };

  const handleEdit = (announcement: Announcement) => {
    setForm({
      title: announcement.title,
      content: announcement.content,
      type: announcement.type,
      active: announcement.active,
      expiresAt: announcement.expiresAt ? new Date(announcement.expiresAt).toISOString().slice(0, 16) : '',
    });
    setEditingId(announcement.id);
    setShowForm(true);
  };

  const handleSave = async () => {
    if (!form.title.trim() || !form.content.trim()) {
      toast.error('标题和内容不能为空');
      return;
    }
    setSaving(true);
    try {
      const body = {
        ...form,
        ...(editingId ? { id: editingId } : {}),
        expiresAt: form.expiresAt || null,
      };
      const res = await fetch('/api/announcements', {
        method: editingId ? 'PUT' : 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(body),
      });
      if (res.ok) {
        toast.success(editingId ? '公告已更新' : '公告已创建');
        resetForm();
        fetchAnnouncements();
      } else {
        const data = await res.json();
        toast.error(data.error || '操作失败');
      }
    } catch {
      toast.error('操作失败');
    } finally {
      setSaving(false);
    }
  };

  const handleDelete = async (id: string) => {
    if (!confirm('确定要删除此公告吗？')) return;
    try {
      const res = await fetch(`/api/announcements?id=${id}`, { method: 'DELETE' });
      if (res.ok) {
        toast.success('公告已删除');
        fetchAnnouncements();
      } else {
        toast.error('删除失败');
      }
    } catch {
      toast.error('删除失败');
    }
  };

  const handleToggleActive = async (announcement: Announcement) => {
    try {
      const res = await fetch('/api/announcements', {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ id: announcement.id, active: !announcement.active }),
      });
      if (res.ok) {
        fetchAnnouncements();
      }
    } catch {
      // Ignore
    }
  };

  if (!isAdmin) return null;

  return (
    <Card className="bg-zinc-900 border-zinc-800">
      <CardHeader>
        <div className="flex items-center justify-between">
          <div>
            <CardTitle className="text-white flex items-center gap-2">
              <Megaphone className="h-5 w-5 text-emerald-400" />
              公告管理
            </CardTitle>
            <CardDescription className="text-zinc-400">创建和管理系统公告，向所有管理员广播消息</CardDescription>
          </div>
          {!showForm && (
            <Button
              onClick={() => { resetForm(); setShowForm(true); }}
              className="gap-2 bg-emerald-600 hover:bg-emerald-700 text-white"
              size="sm"
            >
              <Plus className="h-4 w-4" />
              新建公告
            </Button>
          )}
        </div>
      </CardHeader>
      <CardContent className="space-y-4">
        {/* Create/Edit Form */}
        <AnimatePresence>
          {showForm && (
            <motion.div
              initial={{ opacity: 0, height: 0 }}
              animate={{ opacity: 1, height: 'auto' }}
              exit={{ opacity: 0, height: 0 }}
              className="overflow-hidden"
            >
              <div className="p-4 rounded-lg bg-zinc-800/40 border border-zinc-700 space-y-4">
                <div className="flex items-center justify-between">
                  <h4 className="text-sm font-medium text-zinc-200">
                    {editingId ? '编辑公告' : '新建公告'}
                  </h4>
                  <Button variant="ghost" size="icon" onClick={resetForm} className="h-8 w-8 text-zinc-400 hover:text-white">
                    <X className="h-4 w-4" />
                  </Button>
                </div>

                <div className="grid gap-3">
                  <div>
                    <Label className="text-zinc-300 text-sm">标题</Label>
                    <Input
                      value={form.title}
                      onChange={(e) => setForm({ ...form, title: e.target.value })}
                      placeholder="公告标题"
                      className="bg-zinc-900 border-zinc-700 text-white mt-1.5"
                    />
                  </div>
                  <div>
                    <Label className="text-zinc-300 text-sm">内容</Label>
                    <Textarea
                      value={form.content}
                      onChange={(e) => setForm({ ...form, content: e.target.value })}
                      placeholder="公告内容"
                      rows={3}
                      className="bg-zinc-900 border-zinc-700 text-white mt-1.5"
                    />
                  </div>
                  <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                    <div>
                      <Label className="text-zinc-300 text-sm">类型</Label>
                      <select
                        value={form.type}
                        onChange={(e) => setForm({ ...form, type: e.target.value })}
                        className="w-full mt-1.5 rounded-md bg-zinc-900 border border-zinc-700 text-white px-3 py-2 text-sm"
                      >
                        <option value="info">信息</option>
                        <option value="warning">警告</option>
                        <option value="urgent">紧急</option>
                      </select>
                    </div>
                    <div>
                      <Label className="text-zinc-300 text-sm">过期时间</Label>
                      <Input
                        type="datetime-local"
                        value={form.expiresAt}
                        onChange={(e) => setForm({ ...form, expiresAt: e.target.value })}
                        className="bg-zinc-900 border-zinc-700 text-white mt-1.5"
                      />
                    </div>
                    <div className="flex items-end">
                      <div className="flex items-center gap-2 p-2">
                        <Switch
                          checked={form.active}
                          onCheckedChange={(v) => setForm({ ...form, active: v })}
                        />
                        <Label className="text-zinc-300 text-sm">启用</Label>
                      </div>
                    </div>
                  </div>
                </div>

                <div className="flex items-center gap-2">
                  <Button
                    onClick={handleSave}
                    disabled={saving || !form.title.trim() || !form.content.trim()}
                    className="gap-2 bg-emerald-600 hover:bg-emerald-700 text-white"
                    size="sm"
                  >
                    {saving ? <Loader2 className="h-4 w-4 animate-spin" /> : <Check className="h-4 w-4" />}
                    {editingId ? '更新公告' : '创建公告'}
                  </Button>
                  <Button variant="ghost" size="sm" onClick={resetForm} className="text-zinc-400">
                    取消
                  </Button>
                </div>
              </div>
            </motion.div>
          )}
        </AnimatePresence>

        {/* Announcement List */}
        {loading ? (
          <div className="flex items-center justify-center py-8 text-zinc-500">
            <Loader2 className="h-6 w-6 animate-spin" />
          </div>
        ) : announcements.length === 0 ? (
          <div className="flex flex-col items-center justify-center py-8 text-zinc-500">
            <Megaphone className="h-8 w-8 mb-2 opacity-30" />
            <p className="text-sm">暂无公告</p>
          </div>
        ) : (
          <div className="space-y-2 max-h-96 overflow-y-auto">
            {announcements.map((announcement) => {
              const typeConfig = TYPE_CONFIG[announcement.type] || TYPE_CONFIG.info;
              const TypeIcon = typeConfig.icon;

              return (
                <div
                  key={announcement.id}
                  className={`flex items-start gap-3 p-3 rounded-lg border transition-colors ${
                    announcement.active
                      ? 'bg-zinc-800/60 border-zinc-700'
                      : 'bg-zinc-800/20 border-zinc-800 opacity-60'
                  }`}
                >
                  <div className={`mt-0.5 shrink-0 ${typeConfig.color}`}>
                    <TypeIcon className="h-4 w-4" />
                  </div>
                  <div className="flex-1 min-w-0">
                    <div className="flex items-center gap-2 mb-1">
                      <span className="text-sm font-medium text-zinc-200 truncate">{announcement.title}</span>
                      <Badge className={`text-[10px] px-1.5 py-0 ${typeConfig.badgeClass}`}>
                        {typeConfig.label}
                      </Badge>
                      {!announcement.active && (
                        <Badge className="text-[10px] px-1.5 py-0 bg-zinc-700 text-zinc-400">已停用</Badge>
                      )}
                    </div>
                    <p className="text-xs text-zinc-500 line-clamp-2">{announcement.content}</p>
                    <div className="flex items-center gap-3 mt-1.5 text-[10px] text-zinc-600">
                      <span>{announcement.createdBy?.name || '未知'}</span>
                      <span>{new Date(announcement.createdAt).toLocaleDateString('zh-CN')}</span>
                      {announcement.expiresAt && (
                        <span>过期: {new Date(announcement.expiresAt).toLocaleDateString('zh-CN')}</span>
                      )}
                    </div>
                  </div>
                  <div className="flex items-center gap-1 shrink-0">
                    <Switch
                      checked={announcement.active}
                      onCheckedChange={() => handleToggleActive(announcement)}
                      className="scale-75"
                    />
                    <button
                      onClick={() => handleEdit(announcement)}
                      className="p-1 rounded text-zinc-500 hover:text-emerald-400 transition-colors"
                      title="编辑"
                    >
                      <Edit3 className="h-3.5 w-3.5" />
                    </button>
                    <button
                      onClick={() => handleDelete(announcement.id)}
                      className="p-1 rounded text-zinc-500 hover:text-red-400 transition-colors"
                      title="删除"
                    >
                      <Trash2 className="h-3.5 w-3.5" />
                    </button>
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </CardContent>
    </Card>
  );
}
