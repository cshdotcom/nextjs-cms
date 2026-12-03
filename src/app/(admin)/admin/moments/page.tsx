'use client';

import { useEffect, useState } from 'react';
import { useSession } from 'next-auth/react';
import { useRouter } from 'next/navigation';
import { Button } from '@/components/ui/button';
import { Textarea } from '@/components/ui/textarea';
import { Card, CardContent } from '@/components/ui/card';
import { AdminLayoutInner } from '@/components/admin/admin-layout';
import { motion } from 'framer-motion';
import { toast } from 'sonner';
import { Clock, Trash2, Loader2, Send, Image as ImageIcon, Globe, Lock, Users } from 'lucide-react';

interface MomentItem {
  id: string;
  content: string;
  media?: string;
  status: string;
  visibility: string;
  createdAt: string;
}

const visibilityOptions = [
  { value: 'public', label: '公开', icon: Globe, description: '所有人可见' },
  { value: 'workspace', label: '工作区', icon: Users, description: '仅团队成员可见' },
  { value: 'private', label: '私密', icon: Lock, description: '仅自己可见' },
];

export default function MomentsPage() {
  const { data: session, status } = useSession();
  const router = useRouter();
  const [moments, setMoments] = useState<MomentItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [newContent, setNewContent] = useState('');
  const [newVisibility, setNewVisibility] = useState('public');
  const [submitting, setSubmitting] = useState(false);

  useEffect(() => { if (status === 'unauthenticated') router.push('/admin/login'); }, [status, router]);
  useEffect(() => { if (status === 'authenticated') fetchMoments(); }, [status]);

  const fetchMoments = async () => {
    try {
      const res = await fetch('/api/moments');
      if (res.ok) {
        const data = await res.json();
        setMoments(Array.isArray(data) ? data : data.data || []);
      }
    } catch { toast.error('加载失败'); }
    finally { setLoading(false); }
  };

  const createMoment = async () => {
    if (!newContent.trim()) return;
    setSubmitting(true);
    try {
      const res = await fetch('/api/moments', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          content: newContent,
          status: 'published',
          visibility: newVisibility,
        }),
      });
      if (res.ok) { toast.success('发布成功'); setNewContent(''); fetchMoments(); }
      else toast.error('发布失败');
    } catch { toast.error('发布失败'); }
    finally { setSubmitting(false); }
  };

  const updateVisibility = async (id: string, visibility: string) => {
    try {
      const res = await fetch(`/api/moments/${id}`, {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ visibility }),
      });
      if (res.ok) {
        toast.success('可见性已更新');
        fetchMoments();
      }
    } catch { toast.error('更新失败'); }
  };

  const deleteMoment = async (id: string) => {
    if (!confirm('确定删除？')) return;
    try {
      const res = await fetch(`/api/moments/${id}`, { method: 'DELETE' });
      if (res.ok) { toast.success('已删除'); fetchMoments(); }
    } catch { toast.error('删除失败'); }
  };

  const getVisibilityInfo = (value: string) => {
    return visibilityOptions.find(v => v.value === value) || visibilityOptions[0];
  };

  if (status === 'loading' || loading) {
    return <div className="min-h-screen bg-zinc-950 flex items-center justify-center"><div className="animate-spin w-10 h-10 border-2 border-emerald-500 border-t-transparent rounded-full" /></div>;
  }

  return (
    <AdminLayoutInner activeItem="moments">
      <div className="sticky top-0 z-30 bg-zinc-900/80 backdrop-blur-xl border-b border-zinc-800 px-4 md:px-8 py-4 flex items-center justify-between">
        <div>
          <h1 className="text-xl font-bold">瞬间</h1>
          <p className="text-zinc-400 text-sm hidden sm:block">发布短内容，类似微博、朋友圈</p>
        </div>
      </div>

      <div className="p-4 md:p-8 max-w-2xl">
        <Card className="bg-zinc-900 border-zinc-800 mb-8">
          <CardContent className="p-4">
            <Textarea
              value={newContent}
              onChange={e => setNewContent(e.target.value)}
              placeholder="分享你此刻的想法..."
              rows={3}
              className="bg-zinc-800 border-zinc-700 text-white mb-3"
            />
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2">
                <Button variant="ghost" size="sm" className="text-zinc-400 gap-1 text-xs">
                  <ImageIcon className="h-3.5 w-3.5" />图片
                </Button>
                {/* Visibility selector */}
                <div className="flex items-center gap-1 ml-2">
                  {visibilityOptions.map(opt => (
                    <Button
                      key={opt.value}
                      variant="ghost"
                      size="sm"
                      onClick={() => setNewVisibility(opt.value)}
                      className={`gap-1 text-xs h-7 px-2 ${
                        newVisibility === opt.value
                          ? 'text-emerald-400 bg-emerald-500/10'
                          : 'text-zinc-500 hover:text-zinc-300'
                      }`}
                      title={opt.description}
                    >
                      <opt.icon className="h-3 w-3" />
                      <span className="hidden sm:inline">{opt.label}</span>
                    </Button>
                  ))}
                </div>
              </div>
              <Button
                onClick={createMoment}
                disabled={submitting || !newContent.trim()}
                className="gap-2 bg-emerald-600 hover:bg-emerald-700 text-white text-sm"
              >
                {submitting ? <Loader2 className="h-4 w-4 animate-spin" /> : <Send className="h-4 w-4" />}
                发布
              </Button>
            </div>
          </CardContent>
        </Card>

        <div className="space-y-4">
          {moments.length === 0 ? (
            <div className="text-center py-16 text-zinc-500">
              <Clock className="h-12 w-12 mx-auto mb-4 opacity-30" />
              <p className="text-lg font-medium">暂无瞬间</p>
              <p className="text-sm">发布你的第一条瞬间吧</p>
            </div>
          ) : moments.map((moment, idx) => {
            const visInfo = getVisibilityInfo(moment.visibility);
            return (
              <motion.div key={moment.id} initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: idx * 0.05 }}>
                <Card className="bg-zinc-900 border-zinc-800 hover:border-zinc-700 transition-colors">
                  <CardContent className="p-4">
                    <div className="flex items-start gap-3">
                      <div className="w-10 h-10 rounded-full bg-gradient-to-br from-emerald-500 to-teal-600 flex items-center justify-center text-sm font-bold text-white shrink-0">
                        {session?.user?.name?.[0] || 'Z'}
                      </div>
                      <div className="flex-1 min-w-0">
                        <div className="flex items-center gap-2 mb-1 flex-wrap">
                          <span className="font-medium text-sm">{session?.user?.name || '管理员'}</span>
                          <span className="text-xs text-zinc-500">{new Date(moment.createdAt).toLocaleString('zh-CN')}</span>
                          <span className={`inline-flex items-center gap-1 text-[10px] px-1.5 py-0.5 rounded-full ${
                            moment.visibility === 'public'
                              ? 'bg-emerald-500/10 text-emerald-400'
                              : moment.visibility === 'workspace'
                              ? 'bg-amber-500/10 text-amber-400'
                              : 'bg-zinc-700 text-zinc-400'
                          }`}>
                            <visInfo.icon className="h-2.5 w-2.5" />
                            {visInfo.label}
                          </span>
                        </div>
                        <p className="text-sm text-zinc-300 leading-relaxed whitespace-pre-wrap">{moment.content}</p>
                        <div className="flex items-center gap-2 mt-2">
                          {/* Visibility toggle buttons */}
                          {visibilityOptions.map(opt => (
                            <button
                              key={opt.value}
                              onClick={() => updateVisibility(moment.id, opt.value)}
                              className={`text-[10px] flex items-center gap-0.5 px-1.5 py-0.5 rounded transition-colors ${
                                moment.visibility === opt.value
                                  ? opt.value === 'public'
                                    ? 'bg-emerald-500/20 text-emerald-400'
                                    : opt.value === 'workspace'
                                    ? 'bg-amber-500/20 text-amber-400'
                                    : 'bg-zinc-700 text-zinc-300'
                                  : 'text-zinc-600 hover:text-zinc-400'
                              }`}
                              title={opt.description}
                            >
                              <opt.icon className="h-2.5 w-2.5" />
                            </button>
                          ))}
                          <Button variant="ghost" size="sm" onClick={() => deleteMoment(moment.id)} className="text-zinc-500 hover:text-red-400 h-7 text-xs gap-1 ml-auto">
                            <Trash2 className="h-3 w-3" />删除
                          </Button>
                        </div>
                      </div>
                    </div>
                  </CardContent>
                </Card>
              </motion.div>
            );
          })}
        </div>
      </div>
    </AdminLayoutInner>
  );
}
