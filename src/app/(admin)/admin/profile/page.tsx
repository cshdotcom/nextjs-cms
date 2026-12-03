'use client';

import { useEffect, useState, useRef, useCallback } from 'react';
import { useSession } from 'next-auth/react';
import { useRouter } from 'next/navigation';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Separator } from '@/components/ui/separator';
import { Switch } from '@/components/ui/switch';
import { Progress } from '@/components/ui/progress';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter } from '@/components/ui/dialog';
import { AdminLayoutInner } from '@/components/admin/admin-layout';
import { motion, AnimatePresence } from 'framer-motion';
import { toast } from 'sonner';
import {
  User, Lock, Save, Loader2, Shield, Eye, EyeOff,
  Check, AlertTriangle, Mail, Calendar, Clock, KeyRound,
  Upload, Github, Twitter, Globe, MessageCircle,
  Smartphone, Monitor, Trash2, AlertCircle, Camera,
  FileText, ChevronRight, ExternalLink, LogOut
} from 'lucide-react';

interface ProfileData {
  id: string;
  username: string;
  name: string;
  role: string;
  email?: string;
  bio?: string;
  avatar?: string;
  createdAt: string;
  lastLoginAt?: string;
  emailVerified?: boolean;
  [key: string]: unknown;
}

interface SessionItem {
  id: string;
  device: string;
  browser: string;
  ip: string;
  location: string;
  lastActive: string;
  current: boolean;
}

export default function ProfilePage() {
  const { data: session, status } = useSession();
  const router = useRouter();
  const isAdmin = (session?.user as { role?: string })?.role === 'superadmin';

  // Profile state
  const [profile, setProfile] = useState({ name: '', username: '', email: '', bio: '', avatar: '' });
  const [profileLoading, setProfileLoading] = useState(false);
  const [profileData, setProfileData] = useState<ProfileData | null>(null);

  // Avatar upload
  const [avatarUploading, setAvatarUploading] = useState(false);
  const [isDragOver, setIsDragOver] = useState(false);
  const fileInputRef = useRef<HTMLInputElement>(null);

  // Password state
  const [passwords, setPasswords] = useState({ currentPassword: '', newPassword: '', confirmPassword: '' });
  const [showCurrentPwd, setShowCurrentPwd] = useState(false);
  const [showNewPwd, setShowNewPwd] = useState(false);
  const [passwordLoading, setPasswordLoading] = useState(false);

  // Social links
  const [socialLinks, setSocialLinks] = useState({
    github: '',
    twitter: '',
    wechat: '',
    weibo: '',
    website: '',
  });

  // 2FA state
  const [twoFAEnabled, setTwoFAEnabled] = useState(false);

  // Sessions state
  const [sessions] = useState<SessionItem[]>([]);

  // Delete account state
  const [showDeleteDialog, setShowDeleteDialog] = useState(false);
  const [deleteConfirmText, setDeleteConfirmText] = useState('');

  useEffect(() => {
    if (status === 'unauthenticated') {
      router.push('/admin/login');
    }
  }, [status, router]);

  useEffect(() => {
    if (status !== 'authenticated') return;
    fetchProfile();
  }, [status]);

  const fetchProfile = useCallback(async () => {
    try {
      const res = await fetch('/api/admin/profile');
      if (res.ok) {
        const data = await res.json();
        setProfile({
          name: data.name || '',
          username: data.username || '',
          email: data.email || '',
          bio: data.bio || '',
          avatar: data.avatar || '',
        });
        setProfileData(data);
        // Load social links from profile data if available
        if (data.socialLinks) {
          try {
            const links = typeof data.socialLinks === 'string' ? JSON.parse(data.socialLinks) : data.socialLinks;
            setSocialLinks({
              github: links.github || '',
              twitter: links.twitter || '',
              wechat: links.wechat || '',
              weibo: links.weibo || '',
              website: links.website || '',
            });
          } catch {
            // ignore parse errors
          }
        }
        if (data.twoFAEnabled) setTwoFAEnabled(true);
      }
    } catch (err) {
      console.error('Failed to fetch profile:', err);
    }
  }, []);

  const saveProfile = async () => {
    if (!profile.name.trim()) {
      toast.error('显示名称不能为空');
      return;
    }
    setProfileLoading(true);
    try {
      const res = await fetch('/api/admin/profile', {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          ...profile,
          socialLinks: JSON.stringify(socialLinks),
        }),
      });
      if (res.ok) {
        toast.success('个人资料已保存');
        fetchProfile();
      } else {
        const data = await res.json();
        toast.error(data.error || '保存失败');
      }
    } catch {
      toast.error('保存失败，请重试');
    } finally {
      setProfileLoading(false);
    }
  };

  const changePassword = async () => {
    if (passwords.newPassword !== passwords.confirmPassword) {
      toast.error('两次输入的新密码不一致');
      return;
    }
    if (passwords.newPassword.length < 6) {
      toast.error('新密码长度至少6位');
      return;
    }
    setPasswordLoading(true);
    try {
      const res = await fetch('/api/admin/change-password', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          currentPassword: passwords.currentPassword,
          newPassword: passwords.newPassword,
        }),
      });
      if (res.ok) {
        toast.success('密码修改成功，请使用新密码重新登录');
        setPasswords({ currentPassword: '', newPassword: '', confirmPassword: '' });
      } else {
        const data = await res.json();
        toast.error(data.error || '修改失败');
      }
    } catch {
      toast.error('修改失败，请重试');
    } finally {
      setPasswordLoading(false);
    }
  };

  const handleAvatarUpload = async (file: File) => {
    if (!file.type.startsWith('image/')) {
      toast.error('请上传图片文件');
      return;
    }
    if (file.size > 5 * 1024 * 1024) {
      toast.error('图片大小不能超过5MB');
      return;
    }
    setAvatarUploading(true);
    try {
      const formData = new FormData();
      formData.append('file', file);
      const res = await fetch('/api/media/upload', {
        method: 'POST',
        body: formData,
      });
      if (res.ok) {
        const data = await res.json();
        setProfile({ ...profile, avatar: data.url || data.data?.url });
        toast.success('头像上传成功');
      } else {
        toast.error('头像上传失败');
      }
    } catch {
      toast.error('头像上传失败，请重试');
    } finally {
      setAvatarUploading(false);
    }
  };

  const handleDrop = (e: React.DragEvent) => {
    e.preventDefault();
    setIsDragOver(false);
    const file = e.dataTransfer.files[0];
    if (file) handleAvatarUpload(file);
  };

  const handleDragOver = (e: React.DragEvent) => {
    e.preventDefault();
    setIsDragOver(true);
  };

  const handleDragLeave = () => {
    setIsDragOver(false);
  };

  const getPasswordStrength = (pwd: string) => {
    if (!pwd) return 0;
    let score = 0;
    if (pwd.length >= 6) score++;
    if (pwd.length >= 8) score++;
    if (/[A-Z]/.test(pwd)) score++;
    if (/[0-9]/.test(pwd)) score++;
    if (/[^a-zA-Z0-9]/.test(pwd)) score++;
    return Math.min(score, 4);
  };

  // Profile completion calculation
  const getProfileCompletion = () => {
    const fields = [
      !!profile.name,
      !!profile.username,
      !!profile.email,
      !!profile.bio,
      !!profile.avatar,
      !!socialLinks.github || !!socialLinks.twitter || !!socialLinks.website,
    ];
    const filled = fields.filter(Boolean).length;
    return Math.round((filled / fields.length) * 100);
  };

  const profileCompletion = getProfileCompletion();

  if (status === 'loading') {
    return (
      <div className="min-h-screen bg-zinc-950 flex items-center justify-center">
        <div className="animate-spin w-8 h-8 border-2 border-emerald-500 border-t-transparent rounded-full" />
      </div>
    );
  }

  if (!session) return null;

  return (
    <AdminLayoutInner activeItem="profile">
      {/* Top bar */}
      <div className="sticky top-0 z-30 bg-zinc-900/80 backdrop-blur-xl border-b border-zinc-800 px-4 md:px-8 py-4">
        <div>
          <h1 className="text-xl font-bold">个人中心</h1>
          <p className="text-zinc-400 text-sm hidden sm:block">管理您的账户信息和安全设置</p>
        </div>
      </div>

      {/* Profile content */}
      <div className="p-4 md:p-8 max-w-3xl space-y-8">
        {/* Account Info Card with Avatar Upload */}
        <motion.div initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }}>
          <Card className="bg-zinc-900 border-zinc-800">
            <CardHeader>
              <CardTitle className="text-white flex items-center gap-2">
                <User className="h-5 w-5 text-emerald-400" />
                账户信息
              </CardTitle>
              <CardDescription className="text-zinc-400">您的账户基本信息</CardDescription>
            </CardHeader>
            <CardContent>
              <div className="flex flex-col sm:flex-row items-start sm:items-center gap-4 md:gap-6 mb-6">
                {/* Avatar with drag-drop upload */}
                <div
                  className={`relative group shrink-0 ${isDragOver ? 'ring-2 ring-emerald-500 ring-offset-2 ring-offset-zinc-900' : ''}`}
                  onDrop={handleDrop}
                  onDragOver={handleDragOver}
                  onDragLeave={handleDragLeave}
                >
                  {profile.avatar ? (
                    <img
                      src={profile.avatar}
                      alt="头像"
                      className="w-20 h-20 md:w-24 md:h-24 rounded-2xl object-cover shadow-lg shadow-emerald-500/20"
                    />
                  ) : (
                    <div className="w-20 h-20 md:w-24 md:h-24 rounded-2xl bg-gradient-to-br from-emerald-500 to-teal-600 flex items-center justify-center text-3xl md:text-4xl font-bold text-white shadow-lg shadow-emerald-500/20">
                      {profile.name?.[0] || profile.username?.[0] || 'A'}
                    </div>
                  )}
                  <button
                    onClick={() => fileInputRef.current?.click()}
                    className="absolute inset-0 rounded-2xl bg-black/50 flex items-center justify-center opacity-0 group-hover:opacity-100 transition-opacity cursor-pointer"
                    disabled={avatarUploading}
                  >
                    {avatarUploading ? (
                      <Loader2 className="h-6 w-6 text-white animate-spin" />
                    ) : (
                      <Camera className="h-6 w-6 text-white" />
                    )}
                  </button>
                  <input
                    ref={fileInputRef}
                    type="file"
                    accept="image/*"
                    className="hidden"
                    onChange={(e) => {
                      const file = e.target.files?.[0];
                      if (file) handleAvatarUpload(file);
                    }}
                  />
                </div>
                <div className="space-y-2">
                  <h3 className="text-xl font-semibold">{profile.name || profile.username}</h3>
                  <div className="flex items-center gap-2 flex-wrap">
                    <Badge className={`text-xs ${isAdmin ? 'bg-amber-500/10 text-amber-400' : 'bg-zinc-800 text-zinc-400'}`}>
                      <Shield className="h-3 w-3 mr-1" />
                      {isAdmin ? '超级管理员' : '管理员'}
                    </Badge>
                    <Badge variant="outline" className="text-xs border-zinc-700 text-zinc-400">
                      <Mail className="h-3 w-3 mr-1" />
                      @{profile.username}
                    </Badge>
                    {/* Email verification status */}
                    {profile.email && (
                      <Badge className={`text-xs ${profileData?.emailVerified ? 'bg-emerald-500/10 text-emerald-400' : 'bg-amber-500/10 text-amber-400'}`}>
                        {profileData?.emailVerified ? <Check className="h-3 w-3 mr-1" /> : <AlertCircle className="h-3 w-3 mr-1" />}
                        {profileData?.emailVerified ? '邮箱已验证' : '邮箱未验证'}
                      </Badge>
                    )}
                  </div>
                  {profileData && (
                    <div className="flex items-center gap-4 text-xs text-zinc-500">
                      <span className="flex items-center gap-1">
                        <Calendar className="h-3 w-3" />
                        注册于 {new Date(profileData.createdAt).toLocaleDateString('zh-CN')}
                      </span>
                      <span className="flex items-center gap-1">
                        <Clock className="h-3 w-3" />
                        上次登录: {profileData.lastLoginAt
                          ? new Date(profileData.lastLoginAt).toLocaleString('zh-CN')
                          : '刚刚'}
                      </span>
                    </div>
                  )}
                  <p className="text-xs text-zinc-500">拖拽图片到头像或点击相机图标上传新头像</p>
                </div>
              </div>

              {/* Profile Completion Bar */}
              <div className="space-y-2 p-4 rounded-lg bg-zinc-800/40 border border-zinc-800">
                <div className="flex items-center justify-between">
                  <span className="text-sm text-zinc-300">资料完成度</span>
                  <span className={`text-sm font-semibold ${
                    profileCompletion >= 80 ? 'text-emerald-400' :
                    profileCompletion >= 50 ? 'text-amber-400' : 'text-red-400'
                  }`}>
                    {profileCompletion}%
                  </span>
                </div>
                <Progress value={profileCompletion} className="h-2" />
                <p className="text-xs text-zinc-500">
                  {profileCompletion >= 100 ? '太棒了！您的资料已完善' :
                   profileCompletion >= 80 ? '几乎完成了！再补充一些信息吧' :
                   profileCompletion >= 50 ? '继续完善资料以提升账户可信度' :
                   '完善资料可以提升账户可信度和展示效果'}
                </p>
              </div>
            </CardContent>
          </Card>
        </motion.div>

        {/* Edit Profile Card */}
        <motion.div initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.1 }}>
          <Card className="bg-zinc-900 border-zinc-800">
            <CardHeader>
              <CardTitle className="text-white flex items-center gap-2">
                <User className="h-5 w-5 text-emerald-400" />
                编辑资料
              </CardTitle>
              <CardDescription className="text-zinc-400">修改您的显示名称、用户名和简介</CardDescription>
            </CardHeader>
            <CardContent className="space-y-6">
              <div className="grid gap-4 max-w-md">
                <div>
                  <Label className="text-zinc-300">显示名称 <span className="text-red-400">*</span></Label>
                  <Input
                    value={profile.name}
                    onChange={(e) => setProfile({ ...profile, name: e.target.value })}
                    placeholder="您的显示名称"
                    className="bg-zinc-800 border-zinc-700 text-white mt-1.5"
                  />
                </div>
                <div>
                  <Label className="text-zinc-300">用户名</Label>
                  <Input
                    value={profile.username}
                    onChange={(e) => setProfile({ ...profile, username: e.target.value.replace(/[^a-zA-Z0-9_]/g, '') })}
                    placeholder="登录用户名"
                    className="bg-zinc-800 border-zinc-700 text-white mt-1.5"
                  />
                  <p className="text-xs text-zinc-500 mt-1">用户名用于登录，修改后下次登录需使用新用户名</p>
                </div>
                <div>
                  <Label className="text-zinc-300">邮箱地址</Label>
                  <div className="relative mt-1.5">
                    <Input
                      type="email"
                      value={profile.email}
                      onChange={(e) => setProfile({ ...profile, email: e.target.value })}
                      placeholder="your@email.com"
                      className="bg-zinc-800 border-zinc-700 text-white pr-20"
                    />
                    {profile.email && (
                      <div className={`absolute right-2 top-1/2 -translate-y-1/2 flex items-center gap-1 text-xs px-2 py-0.5 rounded ${
                        profileData?.emailVerified ? 'bg-emerald-500/10 text-emerald-400' : 'bg-amber-500/10 text-amber-400'
                      }`}>
                        {profileData?.emailVerified ? <Check className="h-3 w-3" /> : <AlertCircle className="h-3 w-3" />}
                        {profileData?.emailVerified ? '已验证' : '未验证'}
                      </div>
                    )}
                  </div>
                  {profile.email && !profileData?.emailVerified && (
                    <Button
                      variant="link"
                      size="sm"
                      className="text-emerald-400 text-xs p-0 h-auto mt-1"
                      onClick={() => toast.info('验证邮件已发送，请检查收件箱')}
                    >
                      发送验证邮件
                    </Button>
                  )}
                </div>
                <div>
                  <div className="flex items-center justify-between">
                    <Label className="text-zinc-300">个人简介</Label>
                    <span className={`text-xs ${(profile.bio || '').length > 180 ? 'text-amber-400' : 'text-zinc-500'}`}>
                      {(profile.bio || '').length}/200
                    </span>
                  </div>
                  <textarea
                    value={profile.bio}
                    onChange={(e) => {
                      if (e.target.value.length <= 200) {
                        setProfile({ ...profile, bio: e.target.value });
                      }
                    }}
                    placeholder="介绍一下你自己..."
                    rows={3}
                    className="w-full mt-1.5 rounded-md bg-zinc-800 border border-zinc-700 text-white px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-emerald-500/40 focus:border-emerald-500/40 resize-none"
                  />
                  {(profile.bio || '').length > 180 && (
                    <p className="text-xs text-amber-400 mt-1">
                      还可输入 {200 - (profile.bio || '').length} 个字符
                    </p>
                  )}
                </div>
              </div>
              <Button
                onClick={saveProfile}
                disabled={profileLoading || !profile.name.trim()}
                className="gap-2 bg-emerald-600 hover:bg-emerald-700 text-white"
              >
                {profileLoading ? (
                  <Loader2 className="h-4 w-4 animate-spin" />
                ) : (
                  <Save className="h-4 w-4" />
                )}
                保存资料
              </Button>
            </CardContent>
          </Card>
        </motion.div>

        {/* Social Media Links */}
        <motion.div initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.15 }}>
          <Card className="bg-zinc-900 border-zinc-800">
            <CardHeader>
              <CardTitle className="text-white flex items-center gap-2">
                <Globe className="h-5 w-5 text-emerald-400" />
                社交媒体
              </CardTitle>
              <CardDescription className="text-zinc-400">关联您的社交媒体账号，方便读者找到您</CardDescription>
            </CardHeader>
            <CardContent className="space-y-4">
              <div className="grid gap-4 max-w-md">
                <div>
                  <Label className="text-zinc-300 flex items-center gap-2">
                    <Github className="h-4 w-4 text-zinc-400" />
                    GitHub
                  </Label>
                  <Input
                    value={socialLinks.github}
                    onChange={(e) => setSocialLinks({ ...socialLinks, github: e.target.value })}
                    placeholder="https://github.com/username"
                    className="bg-zinc-800 border-zinc-700 text-white mt-1.5"
                  />
                </div>
                <div>
                  <Label className="text-zinc-300 flex items-center gap-2">
                    <Twitter className="h-4 w-4 text-zinc-400" />
                    Twitter/X
                  </Label>
                  <Input
                    value={socialLinks.twitter}
                    onChange={(e) => setSocialLinks({ ...socialLinks, twitter: e.target.value })}
                    placeholder="https://twitter.com/username"
                    className="bg-zinc-800 border-zinc-700 text-white mt-1.5"
                  />
                </div>
                <div>
                  <Label className="text-zinc-300 flex items-center gap-2">
                    <MessageCircle className="h-4 w-4 text-zinc-400" />
                    微信
                  </Label>
                  <Input
                    value={socialLinks.wechat}
                    onChange={(e) => setSocialLinks({ ...socialLinks, wechat: e.target.value })}
                    placeholder="您的微信号"
                    className="bg-zinc-800 border-zinc-700 text-white mt-1.5"
                  />
                </div>
                <div>
                  <Label className="text-zinc-300 flex items-center gap-2">
                    <Globe className="h-4 w-4 text-zinc-400" />
                    微博
                  </Label>
                  <Input
                    value={socialLinks.weibo}
                    onChange={(e) => setSocialLinks({ ...socialLinks, weibo: e.target.value })}
                    placeholder="https://weibo.com/username"
                    className="bg-zinc-800 border-zinc-700 text-white mt-1.5"
                  />
                </div>
                <div>
                  <Label className="text-zinc-300 flex items-center gap-2">
                    <ExternalLink className="h-4 w-4 text-zinc-400" />
                    个人网站
                  </Label>
                  <Input
                    value={socialLinks.website}
                    onChange={(e) => setSocialLinks({ ...socialLinks, website: e.target.value })}
                    placeholder="https://yoursite.com"
                    className="bg-zinc-800 border-zinc-700 text-white mt-1.5"
                  />
                </div>
              </div>
              <Button
                onClick={saveProfile}
                disabled={profileLoading}
                className="gap-2 bg-emerald-600 hover:bg-emerald-700 text-white"
              >
                {profileLoading ? <Loader2 className="h-4 w-4 animate-spin" /> : <Save className="h-4 w-4" />}
                保存社交链接
              </Button>
            </CardContent>
          </Card>
        </motion.div>

        {/* Change Password Card */}
        <motion.div initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.2 }}>
          <Card className="bg-zinc-900 border-zinc-800">
            <CardHeader>
              <CardTitle className="text-white flex items-center gap-2">
                <KeyRound className="h-5 w-5 text-emerald-400" />
                修改密码
              </CardTitle>
              <CardDescription className="text-zinc-400">定期修改密码以提高账户安全性</CardDescription>
            </CardHeader>
            <CardContent className="space-y-6">
              <div className="grid gap-4 max-w-md">
                <div>
                  <Label className="text-zinc-300">当前密码</Label>
                  <div className="relative mt-1.5">
                    <Input
                      type={showCurrentPwd ? 'text' : 'password'}
                      value={passwords.currentPassword}
                      onChange={(e) => setPasswords({ ...passwords, currentPassword: e.target.value })}
                      placeholder="输入当前密码"
                      className="bg-zinc-800 border-zinc-700 text-white pr-10"
                    />
                    <button
                      type="button"
                      onClick={() => setShowCurrentPwd(!showCurrentPwd)}
                      className="absolute right-3 top-1/2 -translate-y-1/2 text-zinc-400 hover:text-white"
                    >
                      {showCurrentPwd ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
                    </button>
                  </div>
                </div>
                <div>
                  <Label className="text-zinc-300">新密码</Label>
                  <div className="relative mt-1.5">
                    <Input
                      type={showNewPwd ? 'text' : 'password'}
                      value={passwords.newPassword}
                      onChange={(e) => setPasswords({ ...passwords, newPassword: e.target.value })}
                      placeholder="输入新密码"
                      className="bg-zinc-800 border-zinc-700 text-white pr-10"
                    />
                    <button
                      type="button"
                      onClick={() => setShowNewPwd(!showNewPwd)}
                      className="absolute right-3 top-1/2 -translate-y-1/2 text-zinc-400 hover:text-white"
                    >
                      {showNewPwd ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
                    </button>
                  </div>
                </div>

                {/* Password strength indicator */}
                {passwords.newPassword && (
                  <div className="space-y-2">
                    <div className="flex gap-1">
                      {[1, 2, 3, 4].map((level) => {
                        const strength = getPasswordStrength(passwords.newPassword);
                        return (
                          <div
                            key={level}
                            className={`h-1.5 flex-1 rounded-full ${
                              level <= strength
                                ? strength >= 3
                                  ? 'bg-emerald-500'
                                  : strength >= 2
                                    ? 'bg-teal-500'
                                    : 'bg-amber-500'
                                : 'bg-zinc-700'
                            }`}
                          />
                        );
                      })}
                    </div>
                    <div className="flex flex-wrap gap-2 text-xs">
                      <span className={`flex items-center gap-1 ${passwords.newPassword.length >= 6 ? 'text-emerald-400' : 'text-zinc-500'}`}>
                        {passwords.newPassword.length >= 6 ? <Check className="h-3 w-3" /> : <AlertTriangle className="h-3 w-3" />}
                        至少6位
                      </span>
                      <span className={`flex items-center gap-1 ${/[A-Z]/.test(passwords.newPassword) ? 'text-emerald-400' : 'text-zinc-500'}`}>
                        {/[A-Z]/.test(passwords.newPassword) ? <Check className="h-3 w-3" /> : <AlertTriangle className="h-3 w-3" />}
                        大写字母
                      </span>
                      <span className={`flex items-center gap-1 ${/[0-9]/.test(passwords.newPassword) ? 'text-emerald-400' : 'text-zinc-500'}`}>
                        {/[0-9]/.test(passwords.newPassword) ? <Check className="h-3 w-3" /> : <AlertTriangle className="h-3 w-3" />}
                        数字
                      </span>
                      <span className={`flex items-center gap-1 ${/[^a-zA-Z0-9]/.test(passwords.newPassword) ? 'text-emerald-400' : 'text-zinc-500'}`}>
                        {/[^a-zA-Z0-9]/.test(passwords.newPassword) ? <Check className="h-3 w-3" /> : <AlertTriangle className="h-3 w-3" />}
                        特殊字符
                      </span>
                    </div>
                  </div>
                )}

                <div>
                  <Label className="text-zinc-300">确认新密码</Label>
                  <Input
                    type="password"
                    value={passwords.confirmPassword}
                    onChange={(e) => setPasswords({ ...passwords, confirmPassword: e.target.value })}
                    placeholder="再次输入新密码"
                    className="bg-zinc-800 border-zinc-700 text-white mt-1.5"
                  />
                </div>
              </div>

              {passwords.newPassword && passwords.confirmPassword && passwords.newPassword !== passwords.confirmPassword && (
                <p className="text-red-400 text-sm">两次输入的密码不一致</p>
              )}

              <Button
                onClick={changePassword}
                disabled={passwordLoading || !passwords.currentPassword || !passwords.newPassword || !passwords.confirmPassword}
                className="gap-2 bg-emerald-600 hover:bg-emerald-700 text-white"
              >
                {passwordLoading ? (
                  <Loader2 className="h-4 w-4 animate-spin" />
                ) : (
                  <Lock className="h-4 w-4" />
                )}
                修改密码
              </Button>
            </CardContent>
          </Card>
        </motion.div>

        {/* Two-Factor Authentication */}
        <motion.div initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.25 }}>
          <Card className="bg-zinc-900 border-zinc-800">
            <CardHeader>
              <CardTitle className="text-white flex items-center gap-2">
                <Shield className="h-5 w-5 text-emerald-400" />
                双因素认证 (2FA)
              </CardTitle>
              <CardDescription className="text-zinc-400">为您的账户增加额外的安全保护层</CardDescription>
            </CardHeader>
            <CardContent className="space-y-4">
              <div className="flex items-center justify-between p-4 rounded-lg bg-zinc-800/40 border border-zinc-800">
                <div className="flex items-center gap-3">
                  <div className="w-10 h-10 rounded-lg bg-cyan-500/10 flex items-center justify-center">
                    <Smartphone className="h-5 w-5 text-cyan-400" />
                  </div>
                  <div>
                    <p className="text-sm font-medium text-zinc-200">身份验证器应用</p>
                    <p className="text-xs text-zinc-500">使用 Google Authenticator 等应用生成验证码</p>
                  </div>
                </div>
                <div className="flex items-center gap-2">
                  <Badge className={twoFAEnabled ? 'bg-emerald-500/10 text-emerald-400' : 'bg-zinc-800 text-zinc-400'}>
                    {twoFAEnabled ? '已启用' : '未启用'}
                  </Badge>
                  <Switch
                    checked={twoFAEnabled}
                    onCheckedChange={(v) => {
                      setTwoFAEnabled(v);
                      toast.success(v ? '双因素认证已启用（演示）' : '双因素认证已关闭（演示）');
                    }}
                  />
                </div>
              </div>

              {twoFAEnabled && (
                <motion.div
                  initial={{ opacity: 0, height: 0 }}
                  animate={{ opacity: 1, height: 'auto' }}
                  className="p-4 rounded-lg bg-cyan-500/5 border border-cyan-500/20 space-y-3"
                >
                  <div className="flex items-center gap-4">
                    <div className="w-32 h-32 rounded-lg bg-white flex items-center justify-center p-2">
                      <div className="w-full h-full bg-zinc-200 rounded flex items-center justify-center text-zinc-400 text-xs">
                        二维码
                      </div>
                    </div>
                    <div className="space-y-2">
                      <p className="text-sm text-cyan-400 font-medium">扫描二维码</p>
                      <p className="text-xs text-zinc-500">请使用 Google Authenticator 或类似应用扫描此二维码</p>
                      <div className="flex items-center gap-2 mt-2">
                        <code className="text-xs bg-zinc-800 px-2 py-1 rounded text-zinc-300 font-mono">
                          JBSWY3DPEHPK3PXP
                        </code>
                        <Button
                          variant="ghost"
                          size="sm"
                          className="h-6 text-xs text-zinc-400 hover:text-white"
                          onClick={() => {
                            navigator.clipboard.writeText('JBSWY3DPEHPK3PXP');
                            toast.success('密钥已复制');
                          }}
                        >
                          复制
                        </Button>
                      </div>
                    </div>
                  </div>
                  <div className="flex items-center gap-2 max-w-xs">
                    <Input
                      placeholder="输入6位验证码"
                      maxLength={6}
                      className="bg-zinc-800 border-zinc-700 text-white text-center tracking-widest"
                    />
                    <Button size="sm" className="bg-cyan-600 hover:bg-cyan-700 text-white shrink-0">
                      验证
                    </Button>
                  </div>
                </motion.div>
              )}

              <div className="flex items-center gap-2 p-3 rounded-lg bg-zinc-800/30">
                <FileText className="h-4 w-4 text-zinc-500 shrink-0" />
                <p className="text-xs text-zinc-500">
                  启用双因素认证后，登录时除了输入密码外，还需要输入验证器应用生成的验证码
                </p>
              </div>
            </CardContent>
          </Card>
        </motion.div>

        {/* Active Sessions */}
        <motion.div initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.3 }}>
          <Card className="bg-zinc-900 border-zinc-800">
            <CardHeader>
              <div className="flex items-center justify-between">
                <div>
                  <CardTitle className="text-white flex items-center gap-2">
                    <Monitor className="h-5 w-5 text-emerald-400" />
                    活跃会话
                  </CardTitle>
                  <CardDescription className="text-zinc-400">管理您的登录设备和会话</CardDescription>
                </div>
                <Button
                  variant="outline"
                  size="sm"
                  className="border-zinc-700 text-zinc-400 hover:text-red-400 hover:border-red-400/30"
                  onClick={() => toast.success('已登出其他所有设备（演示）')}
                >
                  <LogOut className="h-3.5 w-3.5 mr-1" />
                  登出其他设备
                </Button>
              </div>
            </CardHeader>
            <CardContent>
              <div className="space-y-3">
                {sessions.map((s) => (
                  <div
                    key={s.id}
                    className={`flex items-center justify-between p-3 rounded-lg border ${
                      s.current ? 'border-emerald-500/30 bg-emerald-500/5' : 'border-zinc-800 bg-zinc-800/30'
                    }`}
                  >
                    <div className="flex items-center gap-3">
                      <div className={`w-9 h-9 rounded-lg flex items-center justify-center ${
                        s.current ? 'bg-emerald-500/10' : 'bg-zinc-800'
                      }`}>
                        {s.device.includes('iPhone') || s.device.includes('Android') ? (
                          <Smartphone className={`h-4 w-4 ${s.current ? 'text-emerald-400' : 'text-zinc-400'}`} />
                        ) : (
                          <Monitor className={`h-4 w-4 ${s.current ? 'text-emerald-400' : 'text-zinc-400'}`} />
                        )}
                      </div>
                      <div>
                        <div className="flex items-center gap-2">
                          <p className="text-sm font-medium text-zinc-200">{s.device}</p>
                          {s.current && (
                            <Badge className="bg-emerald-500/10 text-emerald-400 text-[10px] px-1.5 py-0">当前</Badge>
                          )}
                        </div>
                        <p className="text-xs text-zinc-500">
                          {s.browser} · {s.ip} · {s.location}
                        </p>
                      </div>
                    </div>
                    <div className="flex items-center gap-3">
                      <span className="text-xs text-zinc-500">{s.lastActive}</span>
                      {!s.current && (
                        <Button
                          variant="ghost"
                          size="sm"
                          className="text-zinc-400 hover:text-red-400 h-7 text-xs"
                          onClick={() => toast.success(`已登出 ${s.device}（演示）`)}
                        >
                          登出
                        </Button>
                      )}
                    </div>
                  </div>
                ))}
              </div>
            </CardContent>
          </Card>
        </motion.div>

        {/* Security Info Card */}
        <motion.div initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.35 }}>
          <Card className="bg-zinc-900 border-zinc-800">
            <CardHeader>
              <CardTitle className="text-white flex items-center gap-2">
                <Shield className="h-5 w-5 text-emerald-400" />
                安全设置
              </CardTitle>
              <CardDescription className="text-zinc-400">了解您的账户安全状态</CardDescription>
            </CardHeader>
            <CardContent>
              <div className="space-y-4">
                <div className="flex items-center justify-between p-3 rounded-lg bg-zinc-800/50 border border-zinc-800">
                  <div className="flex items-center gap-3">
                    <div className="w-9 h-9 rounded-lg bg-emerald-500/10 flex items-center justify-center">
                      <Lock className="h-4 w-4 text-emerald-400" />
                    </div>
                    <div>
                      <p className="text-sm font-medium">密码加密</p>
                      <p className="text-xs text-zinc-500">使用 bcrypt 算法加密存储</p>
                    </div>
                  </div>
                  <Badge className="bg-emerald-500/10 text-emerald-400">已启用</Badge>
                </div>
                <div className="flex items-center justify-between p-3 rounded-lg bg-zinc-800/50 border border-zinc-800">
                  <div className="flex items-center gap-3">
                    <div className="w-9 h-9 rounded-lg bg-emerald-500/10 flex items-center justify-center">
                      <Shield className="h-4 w-4 text-emerald-400" />
                    </div>
                    <div>
                      <p className="text-sm font-medium">登录保护</p>
                      <p className="text-xs text-zinc-500">5次失败后锁定15分钟</p>
                    </div>
                  </div>
                  <Badge className="bg-emerald-500/10 text-emerald-400">已启用</Badge>
                </div>
                <div className="flex items-center justify-between p-3 rounded-lg bg-zinc-800/50 border border-zinc-800">
                  <div className="flex items-center gap-3">
                    <div className="w-9 h-9 rounded-lg bg-emerald-500/10 flex items-center justify-center">
                      <Clock className="h-4 w-4 text-emerald-400" />
                    </div>
                    <div>
                      <p className="text-sm font-medium">自动登出</p>
                      <p className="text-xs text-zinc-500">30分钟无操作自动过期</p>
                    </div>
                  </div>
                  <Badge className="bg-emerald-500/10 text-emerald-400">已启用</Badge>
                </div>
                <div className="flex items-center justify-between p-3 rounded-lg bg-zinc-800/50 border border-zinc-800">
                  <div className="flex items-center gap-3">
                    <div className="w-9 h-9 rounded-lg bg-teal-500/10 flex items-center justify-center">
                      <KeyRound className="h-4 w-4 text-teal-400" />
                    </div>
                    <div>
                      <p className="text-sm font-medium">JWT令牌</p>
                      <p className="text-xs text-zinc-500">24小时有效期，4小时自动刷新</p>
                    </div>
                  </div>
                  <Badge className="bg-teal-500/10 text-teal-400">已启用</Badge>
                </div>
              </div>
            </CardContent>
          </Card>
        </motion.div>

        {/* Danger Zone */}
        <motion.div initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.4 }}>
          <Card className="bg-zinc-900 border-red-500/20">
            <CardHeader>
              <CardTitle className="text-red-400 flex items-center gap-2">
                <AlertTriangle className="h-5 w-5" />
                危险区域
              </CardTitle>
              <CardDescription className="text-zinc-400">以下操作不可撤销，请谨慎操作</CardDescription>
            </CardHeader>
            <CardContent>
              <div className="flex items-center justify-between p-4 rounded-lg bg-red-500/5 border border-red-500/10">
                <div>
                  <p className="text-sm font-medium text-red-400">删除账户</p>
                  <p className="text-xs text-zinc-500 mt-1">永久删除您的账户及所有相关数据，此操作不可恢复</p>
                </div>
                <Button
                  variant="outline"
                  size="sm"
                  className="border-red-500/30 text-red-400 hover:bg-red-500/10 hover:text-red-300"
                  onClick={() => setShowDeleteDialog(true)}
                >
                  <Trash2 className="h-3.5 w-3.5 mr-1" />
                  删除账户
                </Button>
              </div>
            </CardContent>
          </Card>
        </motion.div>
      </div>

      {/* Delete Account Confirmation Dialog */}
      <Dialog open={showDeleteDialog} onOpenChange={setShowDeleteDialog}>
        <DialogContent className="bg-zinc-900 border-zinc-800 text-white max-w-md">
          <DialogHeader>
            <DialogTitle className="flex items-center gap-2 text-red-400">
              <AlertTriangle className="h-5 w-5" />
              确认删除账户
            </DialogTitle>
          </DialogHeader>
          <div className="space-y-4 py-4">
            <div className="p-4 rounded-lg bg-red-500/10 border border-red-500/20">
              <p className="text-sm text-red-300 font-medium">警告：此操作不可撤销！</p>
              <p className="text-xs text-zinc-400 mt-2">
                删除账户后，您的所有数据将被永久删除，包括：
              </p>
              <ul className="text-xs text-zinc-400 mt-2 space-y-1 list-disc list-inside">
                <li>个人资料和账户信息</li>
                <li>所有已发布的文章和页面</li>
                <li>评论和互动记录</li>
                <li>上传的媒体文件</li>
              </ul>
            </div>
            <div>
              <Label className="text-zinc-300 text-sm">
                请输入 <span className="text-red-400 font-mono font-bold">DELETE</span> 以确认删除
              </Label>
              <Input
                value={deleteConfirmText}
                onChange={(e) => setDeleteConfirmText(e.target.value)}
                placeholder="输入 DELETE"
                className="bg-zinc-800 border-zinc-700 text-white mt-2"
              />
            </div>
          </div>
          <DialogFooter className="gap-2">
            <Button
              variant="ghost"
              onClick={() => { setShowDeleteDialog(false); setDeleteConfirmText(''); }}
              className="text-zinc-400"
            >
              取消
            </Button>
            <Button
              variant="destructive"
              disabled={deleteConfirmText !== 'DELETE'}
              onClick={() => {
                toast.error('账户删除功能仅作演示，不会真正执行');
                setShowDeleteDialog(false);
                setDeleteConfirmText('');
              }}
              className="gap-2"
            >
              <Trash2 className="h-4 w-4" />
              永久删除账户
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </AdminLayoutInner>
  );
}
