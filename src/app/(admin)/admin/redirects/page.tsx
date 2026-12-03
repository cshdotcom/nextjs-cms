'use client';

import { useEffect, useState, useRef } from 'react';
import { useSession } from 'next-auth/react';
import { useRouter } from 'next/navigation';
import { AdminLayoutInner } from '@/components/admin/admin-layout';
import { Card, CardContent } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Badge } from '@/components/ui/badge';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger } from '@/components/ui/dialog';
import { Switch } from '@/components/ui/switch';
import { Checkbox } from '@/components/ui/checkbox';
import { motion } from 'framer-motion';
import { toast } from 'sonner';
import { ArrowRightLeft, Plus, Trash2, Edit3, Loader2, Download, Upload, Play, ShieldCheck, XCircle, CheckCircle2, Zap } from 'lucide-react';

interface RedirectItem {
  id: string;
  fromPath: string;
  toPath: string;
  statusCode: number;
  enabled: boolean;
  hitCount?: number;
  createdAt: string;
}

const STATUS_CODES = [
  { value: 301, label: '301 永久重定向', desc: '搜索引擎会转移权重', color: 'text-emerald-400 border-emerald-500/30 bg-emerald-500/5' },
  { value: 302, label: '302 临时重定向', desc: '搜索引擎保留原URL', color: 'text-amber-400 border-amber-500/30 bg-amber-500/5' },
  { value: 307, label: '307 临时重定向', desc: 'HTTP/1.1 临时重定向', color: 'text-blue-400 border-blue-500/30 bg-blue-500/5' },
  { value: 308, label: '308 永久重定向', desc: 'HTTP/1.1 永久重定向', color: 'text-purple-400 border-purple-500/30 bg-purple-500/5' },
];

function getStatusInfo(code: number) {
  return STATUS_CODES.find(s => s.value === code) || STATUS_CODES[0];
}

export default function RedirectsPage() {
  const { data: session, status } = useSession();
  const router = useRouter();
  const [redirects, setRedirects] = useState<RedirectItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [showAdd, setShowAdd] = useState(false);
  const [editing, setEditing] = useState<RedirectItem | null>(null);
  const [form, setForm] = useState({ fromPath: '', toPath: '', statusCode: 301, enabled: true });
  const [saving, setSaving] = useState(false);
  const [selectedIds, setSelectedIds] = useState<Set<string>>(new Set());
  const [testingId, setTestingId] = useState<string | null>(null);
  const [testResults, setTestResults] = useState<Record<string, { ok: boolean; status?: number; message?: string }>>({});
  const fileInputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    if (status === 'unauthenticated') router.push('/admin/login');
  }, [status, router]);

  useEffect(() => {
    if (status !== 'authenticated') return;
    fetchRedirects();
  }, [status]);

  const fetchRedirects = async () => {
    try {
      const res = await fetch('/api/redirects');
      if (res.ok) {
        const data = await res.json();
        setRedirects(Array.isArray(data) ? data : data.data || []);
      }
    } catch {} finally {
      setLoading(false);
    }
  };

  const saveRedirect = async () => {
    if (!form.fromPath.trim() || !form.toPath.trim()) {
      toast.error('源路径和目标路径不能为空');
      return;
    }
    setSaving(true);
    try {
      const url = editing ? `/api/redirects/${editing.id}` : '/api/redirects';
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
        setForm({ fromPath: '', toPath: '', statusCode: 301, enabled: true });
        fetchRedirects();
      } else {
        toast.error('保存失败');
      }
    } catch {
      toast.error('保存失败');
    } finally {
      setSaving(false);
    }
  };

  const deleteRedirect = async (id: string) => {
    if (!confirm('确定删除此重定向规则？')) return;
    try {
      const res = await fetch(`/api/redirects/${id}`, { method: 'DELETE' });
      if (res.ok) { toast.success('已删除'); fetchRedirects(); }
    } catch { toast.error('删除失败'); }
  };

  const startEdit = (item: RedirectItem) => {
    setEditing(item);
    setForm({ fromPath: item.fromPath, toPath: item.toPath, statusCode: item.statusCode, enabled: item.enabled });
    setShowAdd(true);
  };

  const testRedirect = async (item: RedirectItem) => {
    setTestingId(item.id);
    try {
      const res = await fetch(item.fromPath, { redirect: 'manual' });
      const location = res.headers.get('location');
      const ok = location === item.toPath || res.status === item.statusCode;
      setTestResults(prev => ({
        ...prev,
        [item.id]: {
          ok,
          status: res.status,
          message: ok ? `重定向正确 (${res.status})` : `期望 ${item.statusCode} → ${item.toPath}，实际 ${res.status} → ${location || '无'}`,
        },
      }));
      toast[ok ? 'success' : 'error'](ok ? '重定向测试通过' : '重定向测试失败');
    } catch (err) {
      setTestResults(prev => ({
        ...prev,
        [item.id]: { ok: false, message: '测试请求失败' },
      }));
      toast.error('重定向测试失败');
    } finally {
      setTestingId(null);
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
    if (selectedIds.size === redirects.length) {
      setSelectedIds(new Set());
    } else {
      setSelectedIds(new Set(redirects.map(r => r.id)));
    }
  };

  const batchDelete = async () => {
    if (!confirm(`确定删除选中的 ${selectedIds.size} 条规则？`)) return;
    try {
      await Promise.all([...selectedIds].map(id => fetch(`/api/redirects/${id}`, { method: 'DELETE' })));
      toast.success(`已删除 ${selectedIds.size} 条规则`);
      setSelectedIds(new Set());
      fetchRedirects();
    } catch { toast.error('批量删除失败'); }
  };

  const exportCSV = () => {
    const header = 'fromPath,toPath,statusCode,enabled\n';
    const rows = redirects.map(r => `${r.fromPath},${r.toPath},${r.statusCode},${r.enabled}`).join('\n');
    const csv = header + rows;
    const blob = new Blob([csv], { type: 'text/csv' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `redirects_${new Date().toISOString().split('T')[0]}.csv`;
    a.click();
    URL.revokeObjectURL(url);
    toast.success(`已导出 ${redirects.length} 条规则`);
  };

  const importCSV = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    const text = await file.text();
    const lines = text.split('\n').filter(l => l.trim());
    if (lines.length < 2) { toast.error('CSV 文件格式错误'); return; }

    const header = lines[0].toLowerCase();
    if (!header.includes('frompath') || !header.includes('topath')) {
      toast.error('CSV 必须包含 fromPath 和 toPath 列');
      return;
    }

    let imported = 0;
    let errors = 0;
    for (let i = 1; i < lines.length; i++) {
      const parts = lines[i].split(',').map(p => p.trim());
      if (parts.length < 2) continue;
      try {
        const res = await fetch('/api/redirects', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            fromPath: parts[0],
            toPath: parts[1],
            statusCode: parseInt(parts[2]) || 301,
            enabled: parts[3] !== 'false',
          }),
        });
        if (res.ok) imported++;
        else errors++;
      } catch { errors++; }
    }

    toast.success(`导入完成: ${imported} 成功, ${errors} 失败`);
    fetchRedirects();
    if (fileInputRef.current) fileInputRef.current.value = '';
  };

  if (status === 'loading' || loading) {
    return (
      <div className="min-h-screen bg-zinc-950 flex items-center justify-center">
        <div className="animate-spin w-10 h-10 border-2 border-emerald-500 border-t-transparent rounded-full" />
      </div>
    );
  }

  return (
    <AdminLayoutInner activeItem="redirects">
      <div className="sticky top-0 z-30 bg-zinc-900/80 backdrop-blur-xl border-b border-zinc-800 px-4 md:px-8 py-4 flex items-center justify-between">
        <div>
          <h1 className="text-xl font-bold flex items-center gap-2">
            <ArrowRightLeft className="h-5 w-5 text-emerald-400" /> 重定向管理
          </h1>
          <p className="text-zinc-400 text-sm">管理301/302/307/308重定向规则，防止死链接</p>
        </div>
        <div className="flex items-center gap-2">
          {/* Import/Export */}
          <Button variant="outline" size="sm" onClick={exportCSV} className="gap-1.5 border-zinc-700 text-zinc-400 hover:text-white text-xs" disabled={redirects.length === 0}>
            <Download className="h-3.5 w-3.5" />导出CSV
          </Button>
          <label>
            <Button variant="outline" size="sm" className="gap-1.5 border-zinc-700 text-zinc-400 hover:text-white text-xs" asChild>
              <span><Upload className="h-3.5 w-3.5" />导入CSV</span>
            </Button>
            <input ref={fileInputRef} type="file" accept=".csv" onChange={importCSV} className="hidden" />
          </label>

          <Dialog open={showAdd} onOpenChange={(open) => { setShowAdd(open); if (!open) { setEditing(null); setForm({ fromPath: '', toPath: '', statusCode: 301, enabled: true }); } }}>
            <DialogTrigger asChild>
              <Button className="gap-2 bg-emerald-600 hover:bg-emerald-700 text-white text-sm">
                <Plus className="h-4 w-4" /> 添加规则
              </Button>
            </DialogTrigger>
            <DialogContent className="bg-zinc-900 border-zinc-800 text-white">
              <DialogHeader><DialogTitle>{editing ? '编辑规则' : '添加重定向规则'}</DialogTitle></DialogHeader>
              <div className="space-y-4 pt-4">
                <div>
                  <label className="text-zinc-300 text-sm">源路径 *</label>
                  <Input value={form.fromPath} onChange={e => setForm({ ...form, fromPath: e.target.value })} placeholder="/old-path" className="bg-zinc-800 border-zinc-700 text-white mt-1.5" />
                </div>
                <div>
                  <label className="text-zinc-300 text-sm">目标路径 *</label>
                  <Input value={form.toPath} onChange={e => setForm({ ...form, toPath: e.target.value })} placeholder="/new-path" className="bg-zinc-800 border-zinc-700 text-white mt-1.5" />
                </div>
                <div>
                  <label className="text-zinc-300 text-sm">状态码</label>
                  <div className="grid grid-cols-2 gap-2 mt-1.5">
                    {STATUS_CODES.map(sc => (
                      <button
                        key={sc.value}
                        type="button"
                        onClick={() => setForm({ ...form, statusCode: sc.value })}
                        className={`p-2.5 rounded-lg border text-left transition-all ${
                          form.statusCode === sc.value
                            ? `${sc.color} border-current`
                            : 'border-zinc-700 bg-zinc-800/50 text-zinc-400 hover:border-zinc-600'
                        }`}
                      >
                        <p className="text-sm font-medium">{sc.value}</p>
                        <p className="text-[10px] opacity-70">{sc.desc}</p>
                      </button>
                    ))}
                  </div>
                </div>
                <div className="flex items-center gap-2">
                  <Switch checked={form.enabled} onCheckedChange={v => setForm({ ...form, enabled: v })} />
                  <span className="text-sm text-zinc-300">启用</span>
                </div>
                <Button onClick={saveRedirect} disabled={saving} className="w-full bg-emerald-600 hover:bg-emerald-700 text-white">
                  {saving ? <><Loader2 className="h-4 w-4 mr-2 animate-spin" />保存中...</> : '保存'}
                </Button>
              </div>
            </DialogContent>
          </Dialog>
        </div>
      </div>

      <div className="p-4 md:p-8">
        {/* Batch Actions */}
        {selectedIds.size > 0 && (
          <div className="flex items-center gap-2 p-2 rounded-lg bg-emerald-500/10 border border-emerald-500/20 mb-4">
            <span className="text-xs text-emerald-400">已选 {selectedIds.size} 项</span>
            <Button variant="ghost" size="sm" onClick={batchDelete} className="text-xs text-red-400 hover:text-red-300 h-6">
              <Trash2 className="h-3 w-3 mr-1" />批量删除
            </Button>
            <Button variant="ghost" size="sm" onClick={() => setSelectedIds(new Set())} className="text-xs text-zinc-500 h-6">
              取消选择
            </Button>
          </div>
        )}

        {redirects.length === 0 ? (
          <div className="text-center py-20">
            <ArrowRightLeft className="h-12 w-12 mx-auto text-zinc-600 mb-4" />
            <p className="text-lg font-medium text-zinc-400">暂无重定向规则</p>
            <p className="text-sm text-zinc-500 mt-1">添加规则来防止死链接，或导入CSV文件</p>
          </div>
        ) : (
          <div className="space-y-2">
            {/* Select All */}
            <div className="flex items-center gap-3 p-2 rounded-lg bg-zinc-900/50 border border-zinc-800/50">
              <Checkbox checked={selectedIds.size === redirects.length && redirects.length > 0} onCheckedChange={toggleSelectAll} />
              <span className="text-xs text-zinc-500">全选 ({redirects.length} 条规则)</span>
            </div>

            {redirects.map((item, idx) => {
              const statusInfo = getStatusInfo(item.statusCode);
              return (
                <motion.div key={item.id} initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: idx * 0.03 }}>
                  <Card className={`bg-zinc-900 border-zinc-800 hover:border-zinc-700 transition-colors ${selectedIds.has(item.id) ? 'ring-1 ring-emerald-500/50' : ''}`}>
                    <CardContent className="p-4">
                      <div className="flex items-center gap-3">
                        <Checkbox checked={selectedIds.has(item.id)} onCheckedChange={() => toggleSelect(item.id)} />

                        {/* Status Badge */}
                        <div className={`px-2.5 py-1 rounded-md border text-xs font-medium shrink-0 ${statusInfo.color}`}>
                          {item.statusCode}
                        </div>

                        {/* Paths */}
                        <div className="flex-1 min-w-0 flex items-center gap-2">
                          <span className="text-sm font-mono truncate text-zinc-300">{item.fromPath}</span>
                          <ArrowRightLeft className="h-4 w-4 text-zinc-600 shrink-0" />
                          <span className="text-sm font-mono truncate text-emerald-400">{item.toPath}</span>
                        </div>

                        {/* Badges */}
                        <div className="flex items-center gap-2 shrink-0">
                          {!item.enabled && (
                            <Badge variant="secondary" className="text-[10px]">禁用</Badge>
                          )}
                          {testResults[item.id] && (
                            <Badge variant="outline" className={`text-[9px] ${testResults[item.id].ok ? 'border-emerald-500/30 text-emerald-400' : 'border-red-500/30 text-red-400'}`}>
                              {testResults[item.id].ok ? <><CheckCircle2 className="h-2.5 w-2.5 mr-0.5 inline" />通过</> : <><XCircle className="h-2.5 w-2.5 mr-0.5 inline" />失败</>}
                            </Badge>
                          )}
                          {item.hitCount !== undefined && item.hitCount > 0 && (
                            <Badge variant="outline" className="text-[9px] border-zinc-600 text-zinc-400">
                              <Zap className="h-2.5 w-2.5 mr-0.5 inline" />{item.hitCount}
                            </Badge>
                          )}
                        </div>

                        {/* Actions */}
                        <div className="flex items-center gap-1 shrink-0">
                          <Button variant="ghost" size="sm" onClick={() => testRedirect(item)} disabled={testingId === item.id} className="text-zinc-400 hover:text-emerald-400 h-8 w-8 p-0" title="测试重定向">
                            {testingId === item.id ? <Loader2 className="h-4 w-4 animate-spin" /> : <Play className="h-4 w-4" />}
                          </Button>
                          <Button variant="ghost" size="sm" onClick={() => startEdit(item)} className="text-zinc-400 hover:text-white h-8 w-8 p-0">
                            <Edit3 className="h-4 w-4" />
                          </Button>
                          <Button variant="ghost" size="sm" onClick={() => deleteRedirect(item.id)} className="text-zinc-400 hover:text-red-400 h-8 w-8 p-0">
                            <Trash2 className="h-4 w-4" />
                          </Button>
                        </div>
                      </div>

                      {/* Test Result Detail */}
                      {testResults[item.id] && !testResults[item.id].ok && testResults[item.id].message && (
                        <div className="mt-2 p-2 rounded bg-red-500/5 border border-red-500/20">
                          <p className="text-xs text-red-400">{testResults[item.id].message}</p>
                        </div>
                      )}
                    </CardContent>
                  </Card>
                </motion.div>
              );
            })}
          </div>
        )}

        {/* Help Info */}
        <Card className="bg-zinc-900 border-zinc-800 mt-6">
          <CardContent className="p-4">
            <h3 className="text-sm font-medium text-zinc-300 mb-2">状态码说明</h3>
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-3">
              {STATUS_CODES.map(sc => (
                <div key={sc.value} className={`p-3 rounded-lg border ${sc.color}`}>
                  <p className="text-sm font-medium">{sc.value}</p>
                  <p className="text-xs mt-0.5 opacity-70">{sc.desc}</p>
                </div>
              ))}
            </div>
            <p className="text-[10px] text-zinc-600 mt-3">
              CSV 导入格式：fromPath,toPath,statusCode,enabled（第一行为表头）
            </p>
          </CardContent>
        </Card>
      </div>
    </AdminLayoutInner>
  );
}
