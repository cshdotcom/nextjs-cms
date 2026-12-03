'use client';

import { useEffect, useState } from 'react';
import { useSession } from 'next-auth/react';
import { useRouter } from 'next/navigation';
import { AdminLayoutInner } from '@/components/admin/admin-layout';
import { Card, CardContent } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Badge } from '@/components/ui/badge';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger } from '@/components/ui/dialog';
import { Switch } from '@/components/ui/switch';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Checkbox } from '@/components/ui/checkbox';
import { motion } from 'framer-motion';
import { toast } from 'sonner';
import { Link2, Plus, Trash2, Edit3, Globe, ExternalLink, Loader2, ArrowUp, ArrowDown, LayoutGrid, List, HeartPulse, Eye, EyeOff, ShieldCheck, XCircle, CheckCircle2 } from 'lucide-react';

interface FriendLink {
  id: string;
  name: string;
  url: string;
  logo?: string;
  description?: string;
  sortOrder: number;
  visible: boolean;
  group: string;
  createdAt: string;
}

export default function FriendLinksPage() {
  const { data: session, status } = useSession();
  const router = useRouter();
  const [links, setLinks] = useState<FriendLink[]>([]);
  const [loading, setLoading] = useState(true);
  const [showAdd, setShowAdd] = useState(false);
  const [editing, setEditing] = useState<FriendLink | null>(null);
  const [form, setForm] = useState({ name: '', url: '', logo: '', description: '', group: 'default', visible: true, sortOrder: 0 });
  const [saving, setSaving] = useState(false);
  const [movingId, setMovingId] = useState<string | null>(null);
  const [viewMode, setViewMode] = useState<'list' | 'card'>('list');
  const [selectedIds, setSelectedIds] = useState<Set<string>>(new Set());
  const [healthChecking, setHealthChecking] = useState<Record<string, boolean>>({});
  const [healthResults, setHealthResults] = useState<Record<string, { ok: boolean; status?: number; error?: string }>>({});
  const [groupFilter, setGroupFilter] = useState<string>('all');
  const [newGroupName, setNewGroupName] = useState('');

  useEffect(() => {
    if (status === 'unauthenticated') router.push('/admin/login');
  }, [status, router]);

  useEffect(() => {
    if (status !== 'authenticated') return;
    fetchLinks();
  }, [status]);

  const fetchLinks = async () => {
    try {
      const res = await fetch('/api/friend-links');
      if (res.ok) setLinks(await res.json());
    } catch {} finally {
      setLoading(false);
    }
  };

  const saveLink = async () => {
    if (!form.name.trim() || !form.url.trim()) {
      toast.error('名称和URL不能为空');
      return;
    }
    setSaving(true);
    try {
      const url = editing ? `/api/friend-links/${editing.id}` : '/api/friend-links';
      const method = editing ? 'PUT' : 'POST';
      const res = await fetch(url, {
        method,
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(form),
      });
      if (res.ok) {
        toast.success(editing ? '已更新' : '已添加');
        setShowAdd(false);
        setEditing(null);
        setForm({ name: '', url: '', logo: '', description: '', group: 'default', visible: true, sortOrder: 0 });
        fetchLinks();
      } else {
        toast.error('保存失败');
      }
    } catch {
      toast.error('保存失败');
    } finally {
      setSaving(false);
    }
  };

  const deleteLink = async (id: string) => {
    if (!confirm('确定删除此友情链接？')) return;
    try {
      const res = await fetch(`/api/friend-links/${id}`, { method: 'DELETE' });
      if (res.ok) { toast.success('已删除'); fetchLinks(); }
    } catch { toast.error('删除失败'); }
  };

  const startEdit = (link: FriendLink) => {
    setEditing(link);
    setForm({ name: link.name, url: link.url, logo: link.logo || '', description: link.description || '', group: link.group, visible: link.visible, sortOrder: link.sortOrder });
    setShowAdd(true);
  };

  const moveLink = async (link: FriendLink, direction: 'up' | 'down') => {
    setMovingId(link.id);
    const sameGroupLinks = links.filter(l => l.group === link.group).sort((a, b) => a.sortOrder - b.sortOrder);
    const currentIdx = sameGroupLinks.findIndex(l => l.id === link.id);

    if (direction === 'up' && currentIdx <= 0) { setMovingId(null); return; }
    if (direction === 'down' && currentIdx >= sameGroupLinks.length - 1) { setMovingId(null); return; }

    const swapIdx = direction === 'up' ? currentIdx - 1 : currentIdx + 1;
    const swapLink = sameGroupLinks[swapIdx];

    try {
      await Promise.all([
        fetch(`/api/friend-links/${link.id}`, {
          method: 'PUT',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ sortOrder: swapLink.sortOrder }),
        }),
        fetch(`/api/friend-links/${swapLink.id}`, {
          method: 'PUT',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ sortOrder: link.sortOrder }),
        }),
      ]);
      fetchLinks();
    } catch {
      toast.error('排序失败');
    } finally {
      setMovingId(null);
    }
  };

  const checkLinkHealth = async (link: FriendLink) => {
    setHealthChecking(prev => ({ ...prev, [link.id]: true }));
    try {
      const controller = new AbortController();
      const timeout = setTimeout(() => controller.abort(), 10000);
      const res = await fetch(link.url, { method: 'HEAD', mode: 'no-cors', signal: controller.signal });
      clearTimeout(timeout);
      setHealthResults(prev => ({
        ...prev,
        [link.id]: { ok: true, status: res.status },
      }));
      toast.success(`${link.name} 可访问`);
    } catch (err) {
      setHealthResults(prev => ({
        ...prev,
        [link.id]: { ok: false, error: '无法访问' },
      }));
      toast.error(`${link.name} 无法访问`);
    } finally {
      setHealthChecking(prev => ({ ...prev, [link.id]: false }));
    }
  };

  const toggleSelect = (id: string) => {
    setSelectedIds(prev => {
      const next = new Set(prev);
      if (next.has(id)) next.delete(id);
      else next.add(id);
      return next;
    });
  };

  const toggleSelectAll = () => {
    if (selectedIds.size === filteredLinks.length) {
      setSelectedIds(new Set());
    } else {
      setSelectedIds(new Set(filteredLinks.map(l => l.id)));
    }
  };

  const batchDelete = async () => {
    if (!confirm(`确定删除选中的 ${selectedIds.size} 个链接？`)) return;
    try {
      await Promise.all([...selectedIds].map(id => fetch(`/api/friend-links/${id}`, { method: 'DELETE' })));
      toast.success(`已删除 ${selectedIds.size} 个链接`);
      setSelectedIds(new Set());
      fetchLinks();
    } catch { toast.error('批量删除失败'); }
  };

  const batchToggleVisibility = async (visible: boolean) => {
    try {
      await Promise.all([...selectedIds].map(id =>
        fetch(`/api/friend-links/${id}`, {
          method: 'PUT',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ visible }),
        })
      ));
      toast.success(`已${visible ? '显示' : '隐藏'} ${selectedIds.size} 个链接`);
      setSelectedIds(new Set());
      fetchLinks();
    } catch { toast.error('批量操作失败'); }
  };

  const groups = [...new Set(links.map(l => l.group))];
  const filteredLinks = groupFilter === 'all' ? links : links.filter(l => l.group === groupFilter);

  if (status === 'loading' || loading) {
    return (
      <div className="min-h-screen bg-zinc-950 flex items-center justify-center">
        <div className="animate-spin w-10 h-10 border-2 border-emerald-500 border-t-transparent rounded-full" />
      </div>
    );
  }

  return (
    <AdminLayoutInner activeItem="friend-links">
      <div className="sticky top-0 z-30 bg-zinc-900/80 backdrop-blur-xl border-b border-zinc-800 px-4 md:px-8 py-4 flex items-center justify-between">
        <div>
          <h1 className="text-xl font-bold flex items-center gap-2">
            <Link2 className="h-5 w-5 text-emerald-400" /> 友情链接
          </h1>
          <p className="text-zinc-400 text-sm">管理网站友情链接，支持分组和排序</p>
        </div>
        <div className="flex items-center gap-2">
          {/* View Mode Toggle */}
          <div className="flex items-center border border-zinc-700 rounded-md overflow-hidden">
            <Button
              variant="ghost"
              size="sm"
              onClick={() => setViewMode('list')}
              className={`rounded-none h-8 w-8 p-0 ${viewMode === 'list' ? 'bg-emerald-500/10 text-emerald-400' : 'text-zinc-500'}`}
            >
              <List className="h-4 w-4" />
            </Button>
            <Button
              variant="ghost"
              size="sm"
              onClick={() => setViewMode('card')}
              className={`rounded-none h-8 w-8 p-0 ${viewMode === 'card' ? 'bg-emerald-500/10 text-emerald-400' : 'text-zinc-500'}`}
            >
              <LayoutGrid className="h-4 w-4" />
            </Button>
          </div>

          <Dialog open={showAdd} onOpenChange={(open) => { setShowAdd(open); if (!open) { setEditing(null); setForm({ name: '', url: '', logo: '', description: '', group: 'default', visible: true, sortOrder: 0 }); } }}>
            <DialogTrigger asChild>
              <Button className="gap-2 bg-emerald-600 hover:bg-emerald-700 text-white text-sm">
                <Plus className="h-4 w-4" /> 添加链接
              </Button>
            </DialogTrigger>
            <DialogContent className="bg-zinc-900 border-zinc-800 text-white">
              <DialogHeader><DialogTitle>{editing ? '编辑链接' : '添加友情链接'}</DialogTitle></DialogHeader>
              <div className="space-y-4 pt-4">
                <div className="grid grid-cols-2 gap-3">
                  <div>
                    <Label className="text-zinc-300 text-sm">名称 *</Label>
                    <Input value={form.name} onChange={e => setForm({ ...form, name: e.target.value })} placeholder="网站名称" className="bg-zinc-800 border-zinc-700 text-white mt-1.5" />
                  </div>
                  <div>
                    <Label className="text-zinc-300 text-sm">URL *</Label>
                    <Input value={form.url} onChange={e => setForm({ ...form, url: e.target.value })} placeholder="https://example.com" className="bg-zinc-800 border-zinc-700 text-white mt-1.5" />
                  </div>
                </div>
                <div className="grid grid-cols-2 gap-3">
                  <div>
                    <Label className="text-zinc-300 text-sm">Logo URL</Label>
                    <Input value={form.logo} onChange={e => setForm({ ...form, logo: e.target.value })} placeholder="https://example.com/logo.png" className="bg-zinc-800 border-zinc-700 text-white mt-1.5" />
                    {form.logo && (
                      <div className="mt-2 w-12 h-12 rounded-lg bg-zinc-800 overflow-hidden border border-zinc-700">
                        <img src={form.logo} alt="Logo预览" className="w-full h-full object-cover" onError={(e) => { (e.target as HTMLImageElement).style.display = 'none'; }} />
                      </div>
                    )}
                  </div>
                  <div>
                    <Label className="text-zinc-300 text-sm">分组</Label>
                    <Select value={form.group} onValueChange={v => setForm({ ...form, group: v })}>
                      <SelectTrigger className="bg-zinc-800 border-zinc-700 text-white mt-1.5">
                        <SelectValue placeholder="选择分组" />
                      </SelectTrigger>
                      <SelectContent className="bg-zinc-800 border-zinc-700">
                        {groups.map(g => (
                          <SelectItem key={g} value={g} className="text-white">{g === 'default' ? '默认分组' : g}</SelectItem>
                        ))}
                      </SelectContent>
                    </Select>
                    <div className="flex items-center gap-1.5 mt-1.5">
                      <Input
                        value={newGroupName}
                        onChange={e => setNewGroupName(e.target.value)}
                        placeholder="新分组名"
                        className="bg-zinc-800 border-zinc-700 text-white text-xs h-7 flex-1"
                      />
                      <Button
                        variant="ghost"
                        size="sm"
                        className="text-xs text-emerald-400 h-7 px-2"
                        onClick={() => { if (newGroupName.trim()) { setForm({ ...form, group: newGroupName.trim() }); setNewGroupName(''); } }}
                      >
                        添加
                      </Button>
                    </div>
                  </div>
                </div>
                <div>
                  <Label className="text-zinc-300 text-sm">描述</Label>
                  <Input value={form.description} onChange={e => setForm({ ...form, description: e.target.value })} placeholder="网站简短描述" className="bg-zinc-800 border-zinc-700 text-white mt-1.5" />
                </div>
                <div className="grid grid-cols-2 gap-3">
                  <div>
                    <Label className="text-zinc-300 text-sm">排序权重</Label>
                    <Input type="number" value={form.sortOrder} onChange={e => setForm({ ...form, sortOrder: Number(e.target.value) })} placeholder="0" className="bg-zinc-800 border-zinc-700 text-white mt-1.5" />
                    <p className="text-[10px] text-zinc-600 mt-1">数值越小越靠前</p>
                  </div>
                  <div className="flex items-end gap-2 pb-1">
                    <Switch checked={form.visible} onCheckedChange={v => setForm({ ...form, visible: v })} />
                    <Label className="text-zinc-300 text-sm">显示</Label>
                  </div>
                </div>
                <Button onClick={saveLink} disabled={saving} className="w-full bg-emerald-600 hover:bg-emerald-700 text-white">
                  {saving ? <><Loader2 className="h-4 w-4 mr-2 animate-spin" />保存中...</> : '保存'}
                </Button>
              </div>
            </DialogContent>
          </Dialog>
        </div>
      </div>

      <div className="p-4 md:p-8">
        {/* Group Filter + Batch Actions */}
        <div className="flex items-center gap-3 mb-4 flex-wrap">
          <div className="flex items-center gap-1.5">
            <Button variant="ghost" size="sm" onClick={() => setGroupFilter('all')} className={`text-xs h-7 ${groupFilter === 'all' ? 'bg-emerald-500/10 text-emerald-400' : 'text-zinc-500'}`}>
              全部
            </Button>
            {groups.map(g => (
              <Button key={g} variant="ghost" size="sm" onClick={() => setGroupFilter(g)} className={`text-xs h-7 ${groupFilter === g ? 'bg-emerald-500/10 text-emerald-400' : 'text-zinc-500'}`}>
                {g === 'default' ? '默认分组' : g}
              </Button>
            ))}
          </div>
          <div className="flex-1" />
          {selectedIds.size > 0 && (
            <div className="flex items-center gap-2 p-2 rounded-lg bg-emerald-500/10 border border-emerald-500/20">
              <span className="text-xs text-emerald-400">已选 {selectedIds.size} 项</span>
              <Button variant="ghost" size="sm" onClick={() => batchToggleVisibility(true)} className="text-xs text-zinc-400 hover:text-white h-6">
                <Eye className="h-3 w-3 mr-1" />显示
              </Button>
              <Button variant="ghost" size="sm" onClick={() => batchToggleVisibility(false)} className="text-xs text-zinc-400 hover:text-white h-6">
                <EyeOff className="h-3 w-3 mr-1" />隐藏
              </Button>
              <Button variant="ghost" size="sm" onClick={batchDelete} className="text-xs text-red-400 hover:text-red-300 h-6">
                <Trash2 className="h-3 w-3 mr-1" />删除
              </Button>
              <Button variant="ghost" size="sm" onClick={() => setSelectedIds(new Set())} className="text-xs text-zinc-500 h-6">
                取消
              </Button>
            </div>
          )}
        </div>

        {links.length === 0 ? (
          <div className="text-center py-20">
            <Link2 className="h-12 w-12 mx-auto text-zinc-600 mb-4" />
            <p className="text-lg font-medium text-zinc-400">暂无友情链接</p>
            <p className="text-sm text-zinc-500 mt-1">添加链接来与其他网站建立友链</p>
          </div>
        ) : viewMode === 'card' ? (
          /* Card View */
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
            {filteredLinks.sort((a, b) => a.sortOrder - b.sortOrder).map((link, idx) => (
              <motion.div key={link.id} initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: idx * 0.03 }}>
                <Card className={`bg-zinc-900 border-zinc-800 hover:border-zinc-700 transition-colors ${selectedIds.has(link.id) ? 'ring-1 ring-emerald-500/50' : ''}`}>
                  <CardContent className="p-4">
                    <div className="flex items-start gap-3">
                      <Checkbox checked={selectedIds.has(link.id)} onCheckedChange={() => toggleSelect(link.id)} className="mt-1" />
                      {/* Logo / Cover Image */}
                      <div className="w-12 h-12 rounded-lg bg-zinc-800 flex items-center justify-center shrink-0 overflow-hidden border border-zinc-700">
                        {link.logo ? <img src={link.logo} alt="" className="w-full h-full object-cover" /> : <Globe className="h-5 w-5 text-zinc-500" />}
                      </div>
                      <div className="flex-1 min-w-0">
                        <div className="flex items-center gap-2">
                          <h3 className="font-semibold text-sm truncate">{link.name}</h3>
                          {!link.visible && <Badge variant="secondary" className="text-[10px]">隐藏</Badge>}
                        </div>
                        <a href={link.url} target="_blank" rel="noopener noreferrer" className="text-xs text-emerald-400 hover:underline flex items-center gap-1 truncate mt-0.5">
                          {link.url} <ExternalLink className="h-3 w-3 shrink-0" />
                        </a>
                        {link.description && <p className="text-xs text-zinc-500 mt-1 line-clamp-2">{link.description}</p>}
                        <div className="flex items-center gap-2 mt-2">
                          <Badge variant="outline" className="text-[9px] border-zinc-700 text-zinc-500">
                            {link.group === 'default' ? '默认' : link.group}
                          </Badge>
                          {healthResults[link.id] && (
                            <Badge variant="outline" className={`text-[9px] ${healthResults[link.id].ok ? 'border-emerald-500/30 text-emerald-400' : 'border-red-500/30 text-red-400'}`}>
                              {healthResults[link.id].ok ? <><ShieldCheck className="h-2.5 w-2.5 mr-0.5" />正常</> : <><XCircle className="h-2.5 w-2.5 mr-0.5" />异常</>}
                            </Badge>
                          )}
                        </div>
                      </div>
                    </div>
                    <div className="flex items-center gap-1 mt-3 pt-2 border-t border-zinc-800">
                      <Button variant="ghost" size="sm" onClick={() => checkLinkHealth(link)} disabled={healthChecking[link.id]} className="text-xs text-zinc-400 hover:text-emerald-400 h-7 px-2">
                        {healthChecking[link.id] ? <Loader2 className="h-3 w-3 mr-1 animate-spin" /> : <HeartPulse className="h-3 w-3 mr-1" />}
                        检测
                      </Button>
                      <Button variant="ghost" size="sm" onClick={() => startEdit(link)} className="text-xs text-zinc-400 hover:text-white h-7 px-2">
                        <Edit3 className="h-3 w-3 mr-1" />编辑
                      </Button>
                      <Button variant="ghost" size="sm" onClick={() => deleteLink(link.id)} className="text-xs text-zinc-400 hover:text-red-400 h-7 px-2">
                        <Trash2 className="h-3 w-3 mr-1" />删除
                      </Button>
                    </div>
                  </CardContent>
                </Card>
              </motion.div>
            ))}
          </div>
        ) : (
          /* List View */
          <div className="space-y-2">
            {/* Select All */}
            <div className="flex items-center gap-3 p-2 rounded-lg bg-zinc-900/50 border border-zinc-800/50">
              <Checkbox
                checked={selectedIds.size === filteredLinks.length && filteredLinks.length > 0}
                onCheckedChange={toggleSelectAll}
              />
              <span className="text-xs text-zinc-500">全选 ({filteredLinks.length} 个链接)</span>
            </div>
            {groups.map(group => {
              const groupLinks = (groupFilter === 'all' || groupFilter === group)
                ? links.filter(l => l.group === group).sort((a, b) => a.sortOrder - b.sortOrder)
                : [];
              if (groupLinks.length === 0) return null;
              return (
                <div key={group} className="mb-4">
                  <div className="flex items-center gap-2 mb-2">
                    <h2 className="text-sm font-semibold text-zinc-400 uppercase tracking-wider">
                      {group === 'default' ? '默认分组' : group}
                    </h2>
                    <Badge variant="outline" className="text-[10px] border-zinc-700 text-zinc-500">
                      {groupLinks.length} 个链接
                    </Badge>
                  </div>
                  <div className="space-y-1.5">
                    {groupLinks.map((link, idx) => (
                      <motion.div key={link.id} initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: idx * 0.03 }}>
                        <Card className={`bg-zinc-900 border-zinc-800 hover:border-zinc-700 transition-colors ${selectedIds.has(link.id) ? 'ring-1 ring-emerald-500/50' : ''}`}>
                          <CardContent className="p-3">
                            <div className="flex items-center gap-3">
                              {/* Select */}
                              <Checkbox checked={selectedIds.has(link.id)} onCheckedChange={() => toggleSelect(link.id)} />

                              {/* Sort controls */}
                              <div className="flex flex-col gap-0.5 shrink-0">
                                <Button variant="ghost" size="sm" onClick={() => moveLink(link, 'up')} disabled={movingId === link.id || idx === 0} className="text-zinc-600 hover:text-emerald-400 h-5 w-5 p-0">
                                  <ArrowUp className="h-3 w-3" />
                                </Button>
                                <Button variant="ghost" size="sm" onClick={() => moveLink(link, 'down')} disabled={movingId === link.id} className="text-zinc-600 hover:text-emerald-400 h-5 w-5 p-0">
                                  <ArrowDown className="h-3 w-3" />
                                </Button>
                              </div>

                              {/* Logo Preview */}
                              <div className="w-9 h-9 rounded-lg bg-zinc-800 flex items-center justify-center shrink-0 overflow-hidden border border-zinc-700">
                                {link.logo ? <img src={link.logo} alt="" className="w-full h-full object-cover" /> : <Globe className="h-4 w-4 text-zinc-500" />}
                              </div>

                              {/* Info */}
                              <div className="flex-1 min-w-0">
                                <div className="flex items-center gap-2">
                                  <h3 className="font-semibold text-sm truncate">{link.name}</h3>
                                  {!link.visible && <Badge variant="secondary" className="text-[10px]">隐藏</Badge>}
                                  {healthResults[link.id] && (
                                    <Badge variant="outline" className={`text-[9px] ${healthResults[link.id].ok ? 'border-emerald-500/30 text-emerald-400' : 'border-red-500/30 text-red-400'}`}>
                                      {healthResults[link.id].ok ? <CheckCircle2 className="h-2.5 w-2.5 mr-0.5 inline" /> : <XCircle className="h-2.5 w-2.5 mr-0.5 inline" />}
                                      {healthResults[link.id].ok ? '正常' : '异常'}
                                    </Badge>
                                  )}
                                  <span className="text-[10px] text-zinc-600">#{link.sortOrder}</span>
                                </div>
                                <a href={link.url} target="_blank" rel="noopener noreferrer" className="text-xs text-emerald-400 hover:underline flex items-center gap-1 truncate mt-0.5">
                                  {link.url} <ExternalLink className="h-3 w-3 shrink-0" />
                                </a>
                                {link.description && <p className="text-xs text-zinc-500 mt-0.5 line-clamp-1">{link.description}</p>}
                              </div>

                              {/* Actions */}
                              <div className="flex items-center gap-1 shrink-0">
                                <Button variant="ghost" size="sm" onClick={() => checkLinkHealth(link)} disabled={healthChecking[link.id]} className="text-zinc-400 hover:text-emerald-400 h-7 w-7 p-0" title="健康检测">
                                  {healthChecking[link.id] ? <Loader2 className="h-3.5 w-3.5 animate-spin" /> : <HeartPulse className="h-3.5 w-3.5" />}
                                </Button>
                                <Button variant="ghost" size="sm" onClick={() => startEdit(link)} className="text-zinc-400 hover:text-white h-7 w-7 p-0">
                                  <Edit3 className="h-3.5 w-3.5" />
                                </Button>
                                <Button variant="ghost" size="sm" onClick={() => deleteLink(link.id)} className="text-zinc-400 hover:text-red-400 h-7 w-7 p-0">
                                  <Trash2 className="h-3.5 w-3.5" />
                                </Button>
                              </div>
                            </div>
                          </CardContent>
                        </Card>
                      </motion.div>
                    ))}
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </div>
    </AdminLayoutInner>
  );
}
