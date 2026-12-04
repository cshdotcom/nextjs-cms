'use client';

import { useEffect, useState, useCallback } from 'react';
import { useSession } from 'next-auth/react';
import { useRouter } from 'next/navigation';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger } from '@/components/ui/dialog';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { Switch } from '@/components/ui/switch';
import { Textarea } from '@/components/ui/textarea';
import { Slider } from '@/components/ui/slider';
import { AdminLayoutInner } from '@/components/admin/admin-layout';
import { SidebarConfigEditor } from '@/components/admin/sidebar-config-editor';
import { AnnouncementManager } from '@/components/admin/announcement-manager';
import { motion, AnimatePresence } from 'framer-motion';
import { toast } from 'sonner';
import {
  User, Lock, Building2, Users, Plus, Trash2, Eye, EyeOff,
  Save, Check, AlertTriangle, Shield, Loader2, Palette, Globe,
  Type, Image as ImageIcon, Layout, Monitor, FileCode, BookOpen, Mail, Send,
  Settings2, Wrench, Clock, Languages, Zap, Code2, Server,
  AlertCircle, Fingerprint, Ban, Timer, KeyRound, ChevronRight,
  Copy, Bot, Sparkles, Hash, UserCog, Drama, Trash, Megaphone
} from 'lucide-react';

interface AdminUser {
  id: string;
  username: string;
  name: string | null;
  role: string;
  createdAt: string;
}

interface SiteConfigMap {
  [key: string]: string;
}

export default function AdminSettingsPage() {
  const { data: session, status } = useSession();
  const router = useRouter();
  const isAdmin = (session?.user as { role?: string })?.role === 'superadmin';

  // Active settings tab, synced with the ?tab= URL param so deep links like
  // /admin/settings?tab=security land on the right tab.
  const SETTINGS_TABS = ['profile', 'password', 'general', 'appearance', 'advanced', 'security', 'admins', 'waf', 'email', 'ai', 'announcements'];
  const [activeTab, setActiveTab] = useState('profile');
  useEffect(() => {
    const t = new URLSearchParams(window.location.search).get('tab');
    if (t && SETTINGS_TABS.includes(t)) setActiveTab(t);
  }, []);
  const handleTabChange = (value: string) => {
    setActiveTab(value);
    const url = new URL(window.location.href);
    url.searchParams.set('tab', value);
    window.history.replaceState(null, '', url);
  };

  // Profile state
  const [profile, setProfile] = useState({ name: '', username: '' });
  const [profileLoading, setProfileLoading] = useState(false);

  // Password state
  const [passwords, setPasswords] = useState({ currentPassword: '', newPassword: '', confirmPassword: '' });
  const [showCurrentPwd, setShowCurrentPwd] = useState(false);
  const [showNewPwd, setShowNewPwd] = useState(false);
  const [passwordLoading, setPasswordLoading] = useState(false);

  // Site config state
  const [siteConfig, setSiteConfig] = useState<SiteConfigMap>({});
  const [originalConfig, setOriginalConfig] = useState<SiteConfigMap>({});
  const [configLoading, setConfigLoading] = useState(false);
  const [lastSaved, setLastSaved] = useState<Date | null>(null);
  const [hasUnsavedChanges, setHasUnsavedChanges] = useState(false);

  // Admin users state
  const [admins, setAdmins] = useState<AdminUser[]>([]);
  const [showNewAdmin, setShowNewAdmin] = useState(false);
  const [newAdmin, setNewAdmin] = useState({ username: '', password: '', name: '', role: 'admin' });
  const [adminLoading, setAdminLoading] = useState(false);
  const [resetPwdAdmin, setResetPwdAdmin] = useState<string | null>(null);
  const [adminNewPwd, setAdminNewPwd] = useState('');

  // WAF state
  const [wafSettings, setWafSettings] = useState<{
    rateLimitEnabled: boolean;
    rateLimitRequests: number;
    rateLimitWindowMs: number;
    autoBanEnabled: boolean;
    autoBanThreshold: number;
    autoBanWindowMs: number;
    autoBanDurationMs: number;
    xssDetectionEnabled: boolean;
    sqlInjectionDetectionEnabled: boolean;
    wafLoggingEnabled: boolean;
  } | null>(null);
  const [wafLoading, setWafLoading] = useState(false);
  const [wafSaving, setWafSaving] = useState(false);

  // Email state
  const [testEmailTo, setTestEmailTo] = useState('');
  const [testEmailSending, setTestEmailSending] = useState(false);

  // Security state
  const [securitySettings, setSecuritySettings] = useState({
    loginAttemptLimit: 5,
    sessionTimeout: 30,
    twoFactorEnabled: false,
    ipWhitelist: '',
    autoBlockEnabled: true,
    autoBlockThreshold: 10,
  });

  // Demo mode state
  const [demoMode, setDemoMode] = useState(false);
  const [demoLoading, setDemoLoading] = useState(false);
  const [demoCleaning, setDemoCleaning] = useState(false);
  const [demoAdminInfo, setDemoAdminInfo] = useState<{ id: string; username: string; name: string; role: string } | null>(null);

  // 2FA setup state
  const [twoFASetup, setTwoFASetup] = useState<{ secret: string; otpauthUri: string } | null>(null);
  const [twoFALoading, setTwoFALoading] = useState(false);
  const [twoFAVerifyCode, setTwoFAVerifyCode] = useState('');
  const [twoFAVerified, setTwoFAVerified] = useState(false);
  const [twoFASecretCopied, setTwoFASecretCopied] = useState(false);
  const [twoFAQrDataUrl, setTwoFAQrDataUrl] = useState<string>('');
  const [twoFAVerifying, setTwoFAVerifying] = useState(false);

  // Unsaved changes tracking
  useEffect(() => {
    const changed = Object.keys(siteConfig).some(
      (key) => siteConfig[key] !== originalConfig[key]
    ) || Object.keys(originalConfig).some(
      (key) => siteConfig[key] !== originalConfig[key]
    );
    setHasUnsavedChanges(changed);
  }, [siteConfig, originalConfig]);

  // Warn before leaving with unsaved changes
  useEffect(() => {
    const handleBeforeUnload = (e: BeforeUnloadEvent) => {
      if (hasUnsavedChanges) {
        e.preventDefault();
        e.returnValue = '';
      }
    };
    window.addEventListener('beforeunload', handleBeforeUnload);
    return () => window.removeEventListener('beforeunload', handleBeforeUnload);
  }, [hasUnsavedChanges]);

  useEffect(() => {
    if (status === 'unauthenticated') {
      router.push('/admin/login');
    }
  }, [status, router]);

  useEffect(() => {
    if (status !== 'authenticated') return;
    fetchProfile();
    fetchSiteConfig();
    if (isAdmin) fetchAdmins();
    fetchWafSettings();
    fetchDemoStatus();
  }, [status, isAdmin]);

  const fetchProfile = async () => {
    try {
      const res = await fetch('/api/admin/profile');
      if (res.ok) {
        const data = await res.json();
        setProfile({ name: data.name || '', username: data.username || '' });
      }
    } catch (err) {
      console.error('Failed to fetch profile:', err);
    }
  };

  const fetchSiteConfig = useCallback(async () => {
    try {
      const res = await fetch('/api/site-config');
      if (res.ok) {
        const data = await res.json();
        setSiteConfig(data);
        setOriginalConfig(data);
      }
    } catch (err) {
      console.error('Failed to fetch site config:', err);
    }
  }, []);

  const fetchAdmins = async () => {
    try {
      const res = await fetch('/api/admin');
      if (res.ok) {
        const data = await res.json();
        setAdmins(data);
      }
    } catch (err) {
      console.error('Failed to fetch admins:', err);
    }
  };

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
        body: JSON.stringify(profile),
      });
      if (res.ok) {
        toast.success('个人资料已保存');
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
        toast.success('密码修改成功');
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

  const saveSiteConfig = async () => {
    setConfigLoading(true);
    try {
      const res = await fetch('/api/site-config', {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ configs: siteConfig }),
      });
      if (res.ok) {
        toast.success('配置已保存成功');
        setOriginalConfig({ ...siteConfig });
        setLastSaved(new Date());
      } else {
        toast.error('保存失败');
      }
    } catch {
      toast.error('保存失败，请重试');
    } finally {
      setConfigLoading(false);
    }
  };

  const createAdmin = async () => {
    if (!newAdmin.username.trim() || !newAdmin.password.trim()) {
      toast.error('用户名和密码不能为空');
      return;
    }
    if (newAdmin.password.length < 6) {
      toast.error('密码长度至少6位');
      return;
    }
    setAdminLoading(true);
    try {
      const res = await fetch('/api/admin', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(newAdmin),
      });
      if (res.ok) {
        toast.success('管理员创建成功');
        setShowNewAdmin(false);
        setNewAdmin({ username: '', password: '', name: '', role: 'admin' });
        fetchAdmins();
      } else {
        const data = await res.json();
        toast.error(data.error || '创建失败');
      }
    } catch {
      toast.error('创建失败，请重试');
    } finally {
      setAdminLoading(false);
    }
  };

  const deleteAdmin = async (id: string) => {
    if (!confirm('确定要删除此管理员吗？此操作不可撤销。')) return;
    try {
      const res = await fetch(`/api/admin/${id}`, { method: 'DELETE' });
      if (res.ok) {
        toast.success('管理员已删除');
        fetchAdmins();
      } else {
        const data = await res.json();
        toast.error(data.error || '删除失败');
      }
    } catch {
      toast.error('删除失败');
    }
  };

  const resetAdminPassword = async (adminId: string) => {
    if (!adminNewPwd || adminNewPwd.length < 6) {
      toast.error('新密码长度至少6位');
      return;
    }
    try {
      const res = await fetch('/api/admin/change-password', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ targetAdminId: adminId, newPassword: adminNewPwd }),
      });
      if (res.ok) {
        toast.success('密码重置成功');
        setResetPwdAdmin(null);
        setAdminNewPwd('');
      } else {
        const data = await res.json();
        toast.error(data.error || '重置失败');
      }
    } catch {
      toast.error('重置失败');
    }
  };

  const fetchWafSettings = async () => {
    try {
      setWafLoading(true);
      const res = await fetch('/api/waf/settings');
      if (res.ok) {
        const data = await res.json();
        setWafSettings(data.settings);
      }
    } catch {
      // Ignore WAF settings fetch error
    } finally {
      setWafLoading(false);
    }
  };

  const fetchDemoStatus = async () => {
    try {
      const res = await fetch('/api/demo');
      if (res.ok) {
        const data = await res.json();
        setDemoMode(data.enabled);
        setDemoAdminInfo(data.demoAdmin);
      }
    } catch {
      // Ignore
    }
  };

  const toggleDemoMode = async (enable: boolean) => {
    if (!isAdmin) {
      toast.error('仅超级管理员可操作演示模式');
      return;
    }
    setDemoLoading(true);
    try {
      const res = await fetch('/api/demo', {
        method: enable ? 'POST' : 'DELETE',
      });
      if (res.ok) {
        const data = await res.json();
        setDemoMode(enable);
        setDemoAdminInfo(enable ? data.demoAdmin : null);
        toast.success(data.message);
      } else {
        const data = await res.json();
        toast.error(data.error || '操作失败');
      }
    } catch {
      toast.error('操作失败，请重试');
    } finally {
      setDemoLoading(false);
    }
  };

  const cleanupDemo = async () => {
    if (!isAdmin) {
      toast.error('仅超级管理员可清理演示数据');
      return;
    }
    setDemoCleaning(true);
    try {
      const res = await fetch('/api/demo/cleanup', { method: 'POST' });
      const data = await res.json().catch(() => null);
      if (res.ok) {
        toast.success(data?.deletedCount > 0 ? `清理完成，已删除 ${data.deletedCount} 条演示数据` : (data?.message || '清理完成'));
      } else {
        toast.error(data?.error || '清理失败');
      }
    } catch {
      toast.error('清理失败，请重试');
    } finally {
      setDemoCleaning(false);
    }
  };

  const saveWafSettings = async () => {
    if (!wafSettings) return;
    setWafSaving(true);
    try {
      const res = await fetch('/api/waf/settings', {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(wafSettings),
      });
      if (res.ok) {
        toast.success('WAF设置已保存');
        fetchWafSettings();
      } else {
        toast.error('保存WAF设置失败');
      }
    } catch {
      toast.error('保存WAF设置失败');
    } finally {
      setWafSaving(false);
    }
  };

  if (status === 'loading') {
    return (
      <div className="min-h-screen bg-zinc-950 flex items-center justify-center">
        <div className="animate-spin w-8 h-8 border-2 border-emerald-500 border-t-transparent rounded-full" />
      </div>
    );
  }

  if (!session) return null;

  const configFields = [
    { key: 'site_name', label: '网站名称', icon: Type, placeholder: '例如：智领科技', group: '基础' },
    { key: 'site_description', label: '网站描述', icon: Building2, placeholder: '简短描述您的网站', multiline: true, group: '基础' },
    { key: 'site_keywords', label: 'SEO关键词', icon: Globe, placeholder: '多个关键词用逗号分隔', group: '基础' },
    { key: 'site_url', label: '网站URL', icon: Globe, placeholder: 'https://example.com', group: '基础' },
    { key: 'site_logo_url', label: 'Logo URL', icon: Image, placeholder: 'https://example.com/logo.svg', group: '基础' },
    { key: 'site_favicon_url', label: 'Favicon URL', icon: Image, placeholder: 'https://example.com/favicon.ico', group: '基础' },
    { key: 'seo_bing_verify', label: 'Bing验证码', icon: Globe, placeholder: 'Bing网站验证meta标签值', group: '基础' },
    { key: 'seo_google_verify', label: 'Google验证码', icon: Globe, placeholder: 'Google网站验证meta标签值', group: '基础' },
    { key: 'header_custom_text', label: '顶部公告', icon: Type, placeholder: '显示在网站顶部的公告文字', group: '内容' },
    { key: 'footer_custom_text', label: '底部版权', icon: Type, placeholder: '自定义底部版权文字', group: '内容' },
    { key: 'footer_icp', label: 'ICP备案号', icon: Globe, placeholder: '京ICP备XXXXXXX号', group: '内容' },
    { key: 'footer_custom_html', label: '自定义底部HTML', icon: FileCode, placeholder: '<p>自定义底部内容</p>', multiline: true, group: '内容' },
    { key: 'footer_links', label: '底部自定义链接', icon: Globe, placeholder: 'JSON格式: [{"label":"链接名","url":"https://..."}]', multiline: true, group: '内容' },
    { key: 'contact_email', label: '联系邮箱', icon: Building2, placeholder: 'contact@example.com', group: '联系' },
    { key: 'contact_phone', label: '联系电话', icon: Building2, placeholder: '400-888-8888', group: '联系' },
    { key: 'contact_address', label: '公司地址', icon: Building2, placeholder: '北京市海淀区...', multiline: true, group: '联系' },
    { key: 'social_wechat', label: '微信公众号', icon: Building2, placeholder: '微信号', group: '社交' },
    { key: 'social_weibo', label: '微博账号', icon: Building2, placeholder: '微博账号', group: '社交' },
    { key: 'social_github', label: 'GitHub', icon: Globe, placeholder: 'https://github.com/your-org', group: '社交' },
    { key: 'social_twitter', label: 'Twitter/X', icon: Globe, placeholder: 'https://twitter.com/your-account', group: '社交' },
    { key: 'analytics_google_id', label: 'Google Analytics ID', icon: Globe, placeholder: 'G-XXXXXXXXXX', group: '分析' },
    { key: 'analytics_baidu_id', label: '百度统计ID', icon: Globe, placeholder: '百度统计代码ID', group: '分析' },
    { key: 'seo_baidu_verify', label: '百度验证码', icon: Globe, placeholder: '百度站长平台验证meta标签值', group: '基础' },
    { key: 'indexnow_api_key', label: 'IndexNow API Key', icon: Globe, placeholder: '用于即时推送URL给搜索引擎', group: 'SEO推送' },
    { key: 'indexnow_auto_submit', label: 'IndexNow 自动提交', icon: Globe, placeholder: 'true / false', group: 'SEO推送' },
    { key: 'seo_bing_api_key', label: 'Bing API Key', icon: Globe, placeholder: 'Bing Webmaster API密钥', group: 'SEO推送' },
    { key: 'seo_baidu_token', label: '百度推送Token', icon: Globe, placeholder: '百度站长平台推送token', group: 'SEO推送' },
    { key: 'sitemap_changefreq', label: 'Sitemap 更新频率', icon: Globe, placeholder: 'always / hourly / daily / weekly / monthly / yearly / never', group: '站点地图' },
    { key: 'sitemap_priority_articles', label: '文章优先级', icon: Globe, placeholder: '0.8', group: '站点地图' },
    { key: 'sitemap_priority_pages', label: '页面优先级', icon: Globe, placeholder: '0.8', group: '站点地图' },
    { key: 'sitemap_priority_categories', label: '分类优先级', icon: Globe, placeholder: '0.6', group: '站点地图' },
    { key: 'sitemap_priority_tags', label: '标签优先级', icon: Globe, placeholder: '0.5', group: '站点地图' },
    { key: 'robots_allow_crawling', label: '允许搜索引擎抓取', icon: Globe, placeholder: 'true / false', group: 'Robots.txt' },
    { key: 'robots_custom_disallow', label: '自定义禁止路径', icon: Globe, placeholder: '每行一个路径', multiline: true, group: 'Robots.txt' },
    { key: 'robots_custom_text', label: '自定义robots.txt', icon: FileCode, placeholder: '完整覆盖robots.txt内容', multiline: true, group: 'Robots.txt' },
    { key: 'comment_auto_approve', label: '自动批准评论', icon: Building2, placeholder: 'true / false', group: '评论' },
    { key: 'comment_require_login', label: '评论需要登录', icon: Lock, placeholder: 'true / false', group: '评论' },
    { key: 'comment_allow_markdown', label: '允许Markdown', icon: FileCode, placeholder: 'true / false', group: '评论' },
    { key: 'default_registration_role', label: '默认注册角色', icon: Users, placeholder: 'reader / contributor / author', group: '用户' },
    { key: 'default_registration_group', label: '默认注册用户组', icon: UserCog, placeholder: '用户组名称(如 authors)', group: '用户' },
  ];

  const groupedConfig = configFields.reduce((acc, field) => {
    if (!acc[field.group]) acc[field.group] = [];
    acc[field.group].push(field);
    return acc;
  }, {} as Record<string, typeof configFields>);

  const timezones = [
    'Asia/Shanghai', 'Asia/Tokyo', 'Asia/Seoul', 'Asia/Singapore',
    'Asia/Hong_Kong', 'Asia/Taipei', 'Asia/Kolkata', 'Asia/Dubai',
    'Europe/London', 'Europe/Paris', 'Europe/Berlin', 'Europe/Moscow',
    'America/New_York', 'America/Chicago', 'America/Denver', 'America/Los_Angeles',
    'America/Sao_Paulo', 'Australia/Sydney', 'Pacific/Auckland', 'UTC',
  ];

  const languages = [
    { value: 'zh-CN', label: '简体中文' },
    { value: 'en-US', label: 'English (US)' },
    { value: 'ja-JP', label: '日本語' },
    { value: 'ko-KR', label: '한국어' },
  ];

  const permalinkOptions = [
    { value: 'default', label: '默认', pattern: '/blog/?id=123' },
    { value: 'date', label: '日期型', pattern: '/blog/2024/01/15/post-slug' },
    { value: 'postname', label: '文章名', pattern: '/blog/post-slug' },
    { value: 'custom', label: '自定义', pattern: '自定义结构' },
  ];

  const contentWidthMap: Record<number, string> = {
    0: 'max-w-5xl (64rem)',
    50: 'max-w-6xl (72rem)',
    100: 'max-w-7xl (80rem)',
  };

  return (
    <AdminLayoutInner activeItem="settings">
      {/* Top bar */}
      <div className="sticky top-0 z-30 bg-zinc-900/80 backdrop-blur-xl border-b border-zinc-800 px-4 md:px-8 py-4">
        <div className="flex items-center justify-between">
          <div>
            <h1 className="text-xl font-bold">站点设置</h1>
            <p className="text-zinc-400 text-sm hidden sm:block">管理管理员账号、个人资料和站点配置</p>
          </div>
          <div className="flex items-center gap-3">
            {lastSaved && (
              <span className="text-xs text-zinc-500 hidden md:block">
                上次保存: {lastSaved.toLocaleTimeString('zh-CN')}
              </span>
            )}
            <AnimatePresence>
              {hasUnsavedChanges && (
                <motion.div
                  initial={{ opacity: 0, scale: 0.9 }}
                  animate={{ opacity: 1, scale: 1 }}
                  exit={{ opacity: 0, scale: 0.9 }}
                  className="flex items-center gap-2"
                >
                  <Badge className="bg-amber-500/10 text-amber-400 text-xs">
                    <AlertCircle className="h-3 w-3 mr-1" />
                    未保存的更改
                  </Badge>
                </motion.div>
              )}
            </AnimatePresence>
          </div>
        </div>
      </div>

      {/* Settings content */}
      <div className="p-4 md:p-8">
        <Tabs value={activeTab} onValueChange={handleTabChange} className="max-w-4xl">
          <TabsList className="bg-zinc-900 border border-zinc-800 mb-6 flex flex-wrap h-auto gap-1 p-1">
            <TabsTrigger value="profile" className="gap-1.5 data-[state=active]:bg-emerald-500/10 data-[state=active]:text-emerald-400 text-xs md:text-sm">
              <User className="h-3.5 w-3.5" />
              个人资料
            </TabsTrigger>
            <TabsTrigger value="password" className="gap-1.5 data-[state=active]:bg-emerald-500/10 data-[state=active]:text-emerald-400 text-xs md:text-sm">
              <Lock className="h-3.5 w-3.5" />
              修改密码
            </TabsTrigger>
            <TabsTrigger value="general" className="gap-1.5 data-[state=active]:bg-emerald-500/10 data-[state=active]:text-emerald-400 text-xs md:text-sm">
              <Settings2 className="h-3.5 w-3.5" />
              常规设置
            </TabsTrigger>
            <TabsTrigger value="appearance" className="gap-1.5 data-[state=active]:bg-emerald-500/10 data-[state=active]:text-emerald-400 text-xs md:text-sm">
              <Palette className="h-3.5 w-3.5" />
              外观设置
            </TabsTrigger>
            <TabsTrigger value="advanced" className="gap-1.5 data-[state=active]:bg-emerald-500/10 data-[state=active]:text-emerald-400 text-xs md:text-sm">
              <Wrench className="h-3.5 w-3.5" />
              高级设置
            </TabsTrigger>
            <TabsTrigger value="security" className="gap-1.5 data-[state=active]:bg-emerald-500/10 data-[state=active]:text-emerald-400 text-xs md:text-sm">
              <Shield className="h-3.5 w-3.5" />
              安全设置
            </TabsTrigger>
            {isAdmin && (
              <TabsTrigger value="admins" className="gap-1.5 data-[state=active]:bg-emerald-500/10 data-[state=active]:text-emerald-400 text-xs md:text-sm">
                <Users className="h-3.5 w-3.5" />
                管理员
              </TabsTrigger>
            )}
            <TabsTrigger value="waf" className="gap-1.5 data-[state=active]:bg-emerald-500/10 data-[state=active]:text-emerald-400 text-xs md:text-sm">
              <Shield className="h-3.5 w-3.5" />
              WAF防护
            </TabsTrigger>
            <TabsTrigger value="email" className="gap-1.5 data-[state=active]:bg-emerald-500/10 data-[state=active]:text-emerald-400 text-xs md:text-sm">
              <Mail className="h-3.5 w-3.5" />
              邮件设置
            </TabsTrigger>
            <TabsTrigger value="ai" className="gap-1.5 data-[state=active]:bg-emerald-500/10 data-[state=active]:text-emerald-400 text-xs md:text-sm">
              <Sparkles className="h-3.5 w-3.5" />
              AI配置
            </TabsTrigger>
            <TabsTrigger value="announcements" className="gap-1.5 data-[state=active]:bg-emerald-500/10 data-[state=active]:text-emerald-400 text-xs md:text-sm">
              <Megaphone className="h-3.5 w-3.5" />
              公告管理
            </TabsTrigger>
          </TabsList>

          {/* Profile Tab */}
          <TabsContent value="profile">
            <motion.div initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }}>
              <Card className="bg-zinc-900 border-zinc-800">
                <CardHeader>
                  <CardTitle className="text-white">个人资料</CardTitle>
                  <CardDescription className="text-zinc-400">修改您的显示名称和用户名</CardDescription>
                </CardHeader>
                <CardContent className="space-y-6">
                  <div className="flex items-center gap-4 md:gap-6 mb-6">
                    <div className="w-16 h-16 md:w-20 md:h-20 rounded-2xl bg-gradient-to-br from-emerald-500 to-teal-600 flex items-center justify-center text-2xl md:text-3xl font-bold text-white shadow-lg shadow-emerald-500/20 shrink-0">
                      {profile.name?.[0] || profile.username?.[0] || 'A'}
                    </div>
                    <div>
                      <h3 className="text-lg font-semibold">{profile.name || profile.username}</h3>
                      <div className="flex items-center gap-2 mt-1">
                        <Badge className={`text-xs ${isAdmin ? 'bg-amber-500/10 text-amber-400' : 'bg-zinc-800 text-zinc-400'}`}>
                          <Shield className="h-3 w-3 mr-1" />
                          {isAdmin ? '超级管理员' : '管理员'}
                        </Badge>
                      </div>
                    </div>
                  </div>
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
          </TabsContent>

          {/* Password Tab */}
          <TabsContent value="password">
            <motion.div initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }}>
              <Card className="bg-zinc-900 border-zinc-800">
                <CardHeader>
                  <CardTitle className="text-white">修改密码</CardTitle>
                  <CardDescription className="text-zinc-400">修改您的登录密码，建议使用强密码</CardDescription>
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
                    {passwords.newPassword && (
                      <div className="space-y-2">
                        <div className="flex gap-1">
                          {[1, 2, 3, 4].map((level) => (
                            <div
                              key={level}
                              className={`h-1.5 flex-1 rounded-full ${
                                passwords.newPassword.length >= level * 3
                                  ? passwords.newPassword.length >= 12
                                    ? 'bg-emerald-500'
                                    : passwords.newPassword.length >= 8
                                      ? 'bg-teal-500'
                                      : 'bg-amber-500'
                                  : 'bg-zinc-700'
                              }`}
                            />
                          ))}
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
          </TabsContent>

          {/* General Settings Tab */}
          <TabsContent value="general">
            <motion.div initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} className="space-y-6">
              <Card className="bg-zinc-900 border-zinc-800">
                <CardHeader>
                  <CardTitle className="text-white flex items-center gap-2">
                    <Settings2 className="h-5 w-5 text-emerald-400" />
                    常规设置
                  </CardTitle>
                  <CardDescription className="text-zinc-400">网站基本配置，包括语言、时区和维护模式</CardDescription>
                </CardHeader>
                <CardContent className="space-y-8">
                  {Object.entries(groupedConfig).filter(([group]) => !['外观', '邮件'].includes(group)).map(([group, fields]) => (
                    <div key={group}>
                      <h3 className="text-sm font-semibold text-emerald-400 mb-4 flex items-center gap-2">
                        <Building2 className="h-4 w-4" />
                        {group}
                      </h3>
                      <div className="space-y-5">
                        {fields.map((field) => (
                          <div key={field.key} className="grid gap-1.5 max-w-lg">
                            <Label className="text-zinc-300 flex items-center gap-2">
                              <field.icon className="h-3.5 w-3.5 text-zinc-500" />
                              {field.label}
                            </Label>
                            {field.multiline ? (
                              <Textarea
                                value={siteConfig[field.key] || ''}
                                onChange={(e) => setSiteConfig({ ...siteConfig, [field.key]: e.target.value })}
                                placeholder={field.placeholder}
                                rows={2}
                                className="bg-zinc-800 border-zinc-700 text-white"
                              />
                            ) : (
                              <Input
                                value={siteConfig[field.key] || ''}
                                onChange={(e) => setSiteConfig({ ...siteConfig, [field.key]: e.target.value })}
                                placeholder={field.placeholder}
                                className="bg-zinc-800 border-zinc-700 text-white"
                              />
                            )}
                          </div>
                        ))}
                      </div>
                    </div>
                  ))}

                  {/* Site Language */}
                  <div>
                    <h3 className="text-sm font-semibold text-emerald-400 mb-4 flex items-center gap-2">
                      <Languages className="h-4 w-4" />
                      语言与时区
                    </h3>
                    <div className="space-y-5">
                      <div className="grid gap-1.5 max-w-lg">
                        <Label className="text-zinc-300 flex items-center gap-2">
                          <Languages className="h-3.5 w-3.5 text-zinc-500" />
                          站点语言
                        </Label>
                        <select
                          value={siteConfig.site_language || 'zh-CN'}
                          onChange={(e) => setSiteConfig({ ...siteConfig, site_language: e.target.value })}
                          className="w-full max-w-lg rounded-md bg-zinc-800 border border-zinc-700 text-white px-3 py-2 text-sm"
                        >
                          {languages.map((lang) => (
                            <option key={lang.value} value={lang.value}>{lang.label}</option>
                          ))}
                        </select>
                        <p className="text-xs text-zinc-500">设置网站的前端显示语言</p>
                      </div>
                      <div className="grid gap-1.5 max-w-lg">
                        <Label className="text-zinc-300 flex items-center gap-2">
                          <Clock className="h-3.5 w-3.5 text-zinc-500" />
                          时区
                        </Label>
                        <select
                          value={siteConfig.site_timezone || 'Asia/Shanghai'}
                          onChange={(e) => setSiteConfig({ ...siteConfig, site_timezone: e.target.value })}
                          className="w-full max-w-lg rounded-md bg-zinc-800 border border-zinc-700 text-white px-3 py-2 text-sm"
                        >
                          {timezones.map((tz) => (
                            <option key={tz} value={tz}>{tz}</option>
                          ))}
                        </select>
                        <p className="text-xs text-zinc-500">影响文章发布时间、评论时间等显示</p>
                      </div>
                    </div>
                  </div>

                  {/* Maintenance Mode */}
                  <div>
                    <h3 className="text-sm font-semibold text-emerald-400 mb-4 flex items-center gap-2">
                      <AlertTriangle className="h-4 w-4" />
                      维护模式
                    </h3>
                    <div className="space-y-5">
                      <div className="flex items-center justify-between max-w-lg p-4 rounded-lg bg-zinc-800/40 border border-zinc-800">
                        <div>
                          <Label className="text-zinc-300 flex items-center gap-2">
                            <Zap className="h-3.5 w-3.5 text-zinc-500" />
                            维护模式
                          </Label>
                          <p className="text-xs text-zinc-500 mt-1">启用后，前端将显示维护页面，仅管理员可访问后台</p>
                        </div>
                        <Switch
                          checked={siteConfig.site_maintenance_mode === 'true'}
                          onCheckedChange={(v) => setSiteConfig({ ...siteConfig, site_maintenance_mode: v ? 'true' : 'false' })}
                        />
                      </div>
                      {siteConfig.site_maintenance_mode === 'true' && (
                        <motion.div
                          initial={{ opacity: 0, height: 0 }}
                          animate={{ opacity: 1, height: 'auto' }}
                          className="grid gap-1.5 max-w-lg"
                        >
                          <Label className="text-zinc-300">维护公告内容</Label>
                          <Textarea
                            value={siteConfig.site_closed_message || ''}
                            onChange={(e) => setSiteConfig({ ...siteConfig, site_closed_message: e.target.value })}
                            placeholder="网站正在维护中，请稍后再访问..."
                            rows={3}
                            className="bg-zinc-800 border-zinc-700 text-white"
                          />
                          <p className="text-xs text-zinc-500">维护模式下向访客显示的提示信息</p>
                        </motion.div>
                      )}
                    </div>
                  </div>

                  <div className="pt-4 border-t border-zinc-800 flex items-center gap-4">
                    <Button
                      onClick={saveSiteConfig}
                      disabled={configLoading}
                      className="gap-2 bg-emerald-600 hover:bg-emerald-700 text-white"
                    >
                      {configLoading ? (
                        <Loader2 className="h-4 w-4 animate-spin" />
                      ) : (
                        <Save className="h-4 w-4" />
                      )}
                      保存配置
                    </Button>
                    {lastSaved && (
                      <span className="text-xs text-zinc-500">
                        上次保存: {lastSaved.toLocaleTimeString('zh-CN')}
                      </span>
                    )}
                  </div>
                </CardContent>
              </Card>
            </motion.div>
          </TabsContent>

          {/* Appearance Tab */}
          <TabsContent value="appearance">
            <motion.div initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} className="space-y-6">
              <Card className="bg-zinc-900 border-zinc-800">
                <CardHeader>
                  <CardTitle className="text-white flex items-center gap-2">
                    <Palette className="h-5 w-5 text-emerald-400" />
                    外观设置
                  </CardTitle>
                  <CardDescription className="text-zinc-400">自定义网站的颜色、字体、布局和样式</CardDescription>
                </CardHeader>
                <CardContent className="space-y-8">
                  {/* Theme Colors */}
                  <div>
                    <h3 className="text-sm font-semibold text-emerald-400 mb-4 flex items-center gap-2">
                      <Palette className="h-4 w-4" />
                      主题色彩
                    </h3>
                    <div className="space-y-5">
                      <div className="grid gap-1.5 max-w-lg">
                        <Label className="text-zinc-300">主色调 (Primary Color)</Label>
                        <div className="flex items-center gap-3">
                          <input
                            type="color"
                            value={siteConfig.theme_primary_color || '#10b981'}
                            onChange={(e) => setSiteConfig({ ...siteConfig, theme_primary_color: e.target.value })}
                            className="w-10 h-10 rounded-lg border border-zinc-700 bg-transparent cursor-pointer"
                          />
                          <Input
                            value={siteConfig.theme_primary_color || ''}
                            onChange={(e) => setSiteConfig({ ...siteConfig, theme_primary_color: e.target.value })}
                            placeholder="#10b981"
                            className="bg-zinc-800 border-zinc-700 text-white flex-1"
                          />
                        </div>
                      </div>
                      <div className="grid gap-1.5 max-w-lg">
                        <Label className="text-zinc-300">强调色 (Accent Color)</Label>
                        <div className="flex items-center gap-3">
                          <input
                            type="color"
                            value={siteConfig.theme_accent_color || '#14b8a6'}
                            onChange={(e) => setSiteConfig({ ...siteConfig, theme_accent_color: e.target.value })}
                            className="w-10 h-10 rounded-lg border border-zinc-700 bg-transparent cursor-pointer"
                          />
                          <Input
                            value={siteConfig.theme_accent_color || ''}
                            onChange={(e) => setSiteConfig({ ...siteConfig, theme_accent_color: e.target.value })}
                            placeholder="#14b8a6"
                            className="bg-zinc-800 border-zinc-700 text-white flex-1"
                          />
                        </div>
                      </div>
                    </div>
                  </div>

                  {/* Typography */}
                  <div>
                    <h3 className="text-sm font-semibold text-emerald-400 mb-4 flex items-center gap-2">
                      <Type className="h-4 w-4" />
                      排版设置
                    </h3>
                    <div className="space-y-5">
                      <div className="grid gap-1.5 max-w-lg">
                        <Label className="text-zinc-300">字体族</Label>
                        <select
                          value={siteConfig.theme_font_family || 'sans-serif'}
                          onChange={(e) => setSiteConfig({ ...siteConfig, theme_font_family: e.target.value })}
                          className="w-full max-w-lg rounded-md bg-zinc-800 border border-zinc-700 text-white px-3 py-2 text-sm"
                        >
                          <option value="system">系统默认</option>
                          <option value="sans-serif">Sans-serif (无衬线)</option>
                          <option value="serif">Serif (衬线)</option>
                          <option value="mono">Monospace (等宽)</option>
                        </select>
                      </div>
                      <div className="grid gap-1.5 max-w-lg">
                        <Label className="text-zinc-300">字体大小</Label>
                        <select
                          value={siteConfig.theme_font_size || 'medium'}
                          onChange={(e) => setSiteConfig({ ...siteConfig, theme_font_size: e.target.value })}
                          className="w-full max-w-lg rounded-md bg-zinc-800 border border-zinc-700 text-white px-3 py-2 text-sm"
                        >
                          <option value="small">小 (14px)</option>
                          <option value="medium">中 (16px)</option>
                          <option value="large">大 (18px)</option>
                        </select>
                      </div>
                    </div>
                  </div>

                  {/* Layout */}
                  <div>
                    <h3 className="text-sm font-semibold text-emerald-400 mb-4 flex items-center gap-2">
                      <Layout className="h-4 w-4" />
                      布局设置
                    </h3>
                    <div className="space-y-5">
                      <div className="grid gap-1.5 max-w-lg">
                        <Label className="text-zinc-300">圆角大小</Label>
                        <select
                          value={siteConfig.theme_border_radius || 'medium'}
                          onChange={(e) => setSiteConfig({ ...siteConfig, theme_border_radius: e.target.value })}
                          className="w-full max-w-lg rounded-md bg-zinc-800 border border-zinc-700 text-white px-3 py-2 text-sm"
                        >
                          <option value="none">无圆角 (0)</option>
                          <option value="small">小 (0.25rem)</option>
                          <option value="medium">中 (0.625rem)</option>
                          <option value="large">大 (1rem)</option>
                          <option value="round">圆形 (9999px)</option>
                        </select>
                      </div>
                      <div className="grid gap-1.5 max-w-lg">
                        <Label className="text-zinc-300">暗色模式</Label>
                        <select
                          value={siteConfig.theme_dark_mode || 'auto'}
                          onChange={(e) => setSiteConfig({ ...siteConfig, theme_dark_mode: e.target.value })}
                          className="w-full max-w-lg rounded-md bg-zinc-800 border border-zinc-700 text-white px-3 py-2 text-sm"
                        >
                          <option value="auto">自动（跟随系统）</option>
                          <option value="light">浅色模式</option>
                          <option value="dark">深色模式</option>
                        </select>
                      </div>
                      <div className="grid gap-1.5 max-w-lg">
                        <Label className="text-zinc-300 flex items-center justify-between">
                          <span>侧边栏位置</span>
                        </Label>
                        <div className="flex items-center gap-2">
                          <Button
                            type="button"
                            variant={siteConfig.theme_sidebar_position !== 'right' ? 'default' : 'outline'}
                            size="sm"
                            onClick={() => setSiteConfig({ ...siteConfig, theme_sidebar_position: 'left' })}
                            className={siteConfig.theme_sidebar_position !== 'right' ? 'bg-emerald-600 hover:bg-emerald-700 text-white' : 'border-zinc-700 text-zinc-400'}
                          >
                            左侧
                          </Button>
                          <Button
                            type="button"
                            variant={siteConfig.theme_sidebar_position === 'right' ? 'default' : 'outline'}
                            size="sm"
                            onClick={() => setSiteConfig({ ...siteConfig, theme_sidebar_position: 'right' })}
                            className={siteConfig.theme_sidebar_position === 'right' ? 'bg-emerald-600 hover:bg-emerald-700 text-white' : 'border-zinc-700 text-zinc-400'}
                          >
                            右侧
                          </Button>
                        </div>
                      </div>
                      <div className="grid gap-1.5 max-w-lg">
                        <Label className="text-zinc-300 flex items-center justify-between">
                          <span>内容宽度</span>
                          <span className="text-xs text-zinc-500 font-normal">
                            {contentWidthMap[parseInt(siteConfig.theme_content_width || '50') as 0 | 50 | 100] || contentWidthMap[50]}
                          </span>
                        </Label>
                        <Slider
                          value={[parseInt(siteConfig.theme_content_width || '50')]}
                          onValueChange={([v]) => setSiteConfig({ ...siteConfig, theme_content_width: String(v) })}
                          min={0}
                          max={100}
                          step={50}
                          className="mt-2"
                        />
                        <div className="flex justify-between text-xs text-zinc-500">
                          <span>窄</span>
                          <span>中</span>
                          <span>宽</span>
                        </div>
                      </div>
                    </div>
                  </div>

                  {/* Preview Card */}
                  <div>
                    <h3 className="text-sm font-semibold text-emerald-400 mb-4 flex items-center gap-2">
                      <Monitor className="h-4 w-4" />
                      预览效果
                    </h3>
                    <div
                      className="max-w-lg rounded-lg border border-zinc-700 overflow-hidden"
                      style={{
                        borderRadius: siteConfig.theme_border_radius === 'none' ? '0' :
                          siteConfig.theme_border_radius === 'small' ? '0.25rem' :
                          siteConfig.theme_border_radius === 'large' ? '1rem' :
                          siteConfig.theme_border_radius === 'round' ? '9999px' : '0.625rem',
                      }}
                    >
                      <div
                        className="p-4"
                        style={{ backgroundColor: siteConfig.theme_primary_color || '#10b981' }}
                      >
                        <h4 className="text-white font-semibold text-lg" style={{
                          fontFamily: siteConfig.theme_font_family === 'system' ? 'system-ui' :
                            siteConfig.theme_font_family || 'sans-serif',
                        }}>
                          网站标题预览
                        </h4>
                        <p className="text-white/80 text-sm mt-1">这是一段预览文本，展示您的主题设置效果</p>
                      </div>
                      <div className="p-4 bg-zinc-800 space-y-3">
                        <div className="flex items-center gap-2">
                          <div
                            className="w-6 h-6 rounded-md"
                            style={{ backgroundColor: siteConfig.theme_primary_color || '#10b981' }}
                          />
                          <span className="text-zinc-300 text-sm font-medium">导航项目</span>
                        </div>
                        <div
                          className="px-3 py-1.5 text-white text-xs inline-block"
                          style={{
                            backgroundColor: siteConfig.theme_accent_color || '#14b8a6',
                            borderRadius: siteConfig.theme_border_radius === 'none' ? '0' :
                              siteConfig.theme_border_radius === 'small' ? '0.25rem' :
                              siteConfig.theme_border_radius === 'large' ? '1rem' :
                              siteConfig.theme_border_radius === 'round' ? '9999px' : '0.375rem',
                          }}
                        >
                          强调按钮
                        </div>
                        <p className="text-zinc-500 text-xs" style={{
                          fontSize: siteConfig.theme_font_size === 'small' ? '12px' :
                            siteConfig.theme_font_size === 'large' ? '16px' : '14px',
                          fontFamily: siteConfig.theme_font_family === 'system' ? 'system-ui' :
                            siteConfig.theme_font_family || 'sans-serif',
                        }}>
                          正文预览文本 — 感受不同字体和大小带来的阅读体验变化
                        </p>
                      </div>
                    </div>
                  </div>

                  <div className="pt-4 border-t border-zinc-800 flex items-center gap-4">
                    <Button
                      onClick={saveSiteConfig}
                      disabled={configLoading}
                      className="gap-2 bg-emerald-600 hover:bg-emerald-700 text-white"
                    >
                      {configLoading ? (
                        <Loader2 className="h-4 w-4 animate-spin" />
                      ) : (
                        <Save className="h-4 w-4" />
                      )}
                      保存外观设置
                    </Button>
                    {lastSaved && (
                      <span className="text-xs text-zinc-500">
                        上次保存: {lastSaved.toLocaleTimeString('zh-CN')}
                      </span>
                    )}
                  </div>
                </CardContent>
              </Card>

              {/* Sidebar Configuration */}
              <Card className="bg-zinc-900 border-zinc-800">
                <CardHeader>
                  <CardTitle className="text-white flex items-center gap-2">
                    <Layout className="h-5 w-5 text-emerald-400" />
                    侧边栏配置
                  </CardTitle>
                  <CardDescription className="text-zinc-400">配置前端页面侧边栏显示的小组件</CardDescription>
                </CardHeader>
                <CardContent className="space-y-4">
                  <SidebarConfigEditor
                    value={siteConfig.sidebar_config || ''}
                    onChange={(val) => setSiteConfig({ ...siteConfig, sidebar_config: val })}
                  />
                  <div className="pt-2">
                    <Button
                      onClick={saveSiteConfig}
                      disabled={configLoading}
                      className="gap-2 bg-emerald-600 hover:bg-emerald-700 text-white"
                    >
                      {configLoading ? <Loader2 className="h-4 w-4 animate-spin" /> : <Save className="h-4 w-4" />}
                      保存侧边栏配置
                    </Button>
                  </div>
                </CardContent>
              </Card>
            </motion.div>
          </TabsContent>

          {/* Advanced Tab */}
          <TabsContent value="advanced">
            <motion.div initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} className="space-y-6">
              <Card className="bg-zinc-900 border-zinc-800">
                <CardHeader>
                  <CardTitle className="text-white flex items-center gap-2">
                    <Wrench className="h-5 w-5 text-emerald-400" />
                    高级设置
                  </CardTitle>
                  <CardDescription className="text-zinc-400">自定义代码、永久链接、缓存和调试选项</CardDescription>
                </CardHeader>
                <CardContent className="space-y-8">
                  {/* Custom Code */}
                  <div>
                    <h3 className="text-sm font-semibold text-emerald-400 mb-4 flex items-center gap-2">
                      <Code2 className="h-4 w-4" />
                      自定义代码
                    </h3>
                    <div className="space-y-5">
                      <div className="grid gap-1.5 max-w-2xl">
                        <Label className="text-zinc-300 flex items-center gap-2">
                          <FileCode className="h-3.5 w-3.5 text-zinc-500" />
                          自定义 CSS
                        </Label>
                        <Textarea
                          value={siteConfig.theme_custom_css || ''}
                          onChange={(e) => setSiteConfig({ ...siteConfig, theme_custom_css: e.target.value })}
                          placeholder={`/* 自定义CSS样式 */\n.hero {\n  background: linear-gradient(135deg, #10b981, #14b8a6);\n}\n.card {\n  box-shadow: 0 4px 6px rgba(0,0,0,0.1);\n}`}
                          rows={6}
                          className="bg-zinc-800 border-zinc-700 text-white font-mono text-sm"
                        />
                        <p className="text-xs text-zinc-500">添加自定义CSS样式，将注入到所有页面的 &lt;head&gt; 中</p>
                      </div>
                      <div className="grid gap-1.5 max-w-2xl">
                        <Label className="text-zinc-300 flex items-center gap-2">
                          <FileCode className="h-3.5 w-3.5 text-zinc-500" />
                          自定义 JavaScript
                        </Label>
                        <Textarea
                          value={siteConfig.custom_javascript || ''}
                          onChange={(e) => setSiteConfig({ ...siteConfig, custom_javascript: e.target.value })}
                          placeholder={`// 自定义JavaScript代码（如统计代码）\n// Google Analytics 示例:\n// window.dataLayer = window.dataLayer || [];\n// function gtag(){dataLayer.push(arguments);}`}
                          rows={6}
                          className="bg-zinc-800 border-zinc-700 text-white font-mono text-sm"
                        />
                        <p className="text-xs text-zinc-500">添加自定义JavaScript，用于集成统计代码、分析工具等</p>
                      </div>
                      <div className="grid gap-1.5 max-w-2xl">
                        <Label className="text-zinc-300 flex items-center gap-2">
                          <FileCode className="h-3.5 w-3.5 text-zinc-500" />
                          自定义 Head 内容
                        </Label>
                        <Textarea
                          value={siteConfig.custom_head_content || ''}
                          onChange={(e) => setSiteConfig({ ...siteConfig, custom_head_content: e.target.value })}
                          placeholder={`<!-- 自定义Head内容 -->\n<meta name="custom-meta" content="value" />\n<link rel="preconnect" href="https://fonts.googleapis.com" />`}
                          rows={4}
                          className="bg-zinc-800 border-zinc-700 text-white font-mono text-sm"
                        />
                        <p className="text-xs text-zinc-500">添加到 &lt;head&gt; 标签内的自定义内容（meta标签、预连接等）</p>
                      </div>
                    </div>
                  </div>

                  {/* robots.txt Editor */}
                  <div>
                    <h3 className="text-sm font-semibold text-emerald-400 mb-4 flex items-center gap-2">
                      <Globe className="h-4 w-4" />
                      Robots.txt 编辑器
                    </h3>
                    <div className="grid gap-1.5 max-w-2xl">
                      <Label className="text-zinc-300">robots.txt 内容</Label>
                      <Textarea
                        value={siteConfig.robots_custom_text || ''}
                        onChange={(e) => setSiteConfig({ ...siteConfig, robots_custom_text: e.target.value })}
                        placeholder={`User-agent: *\nAllow: /\nDisallow: /admin/\nDisallow: /api/\n\nSitemap: https://example.com/sitemap.xml`}
                        rows={8}
                        className="bg-zinc-800 border-zinc-700 text-white font-mono text-sm"
                      />
                      <p className="text-xs text-zinc-500">自定义 robots.txt 文件内容，将覆盖默认生成的内容</p>
                    </div>
                  </div>

                  {/* Permalink Structure */}
                  <div>
                    <h3 className="text-sm font-semibold text-emerald-400 mb-4 flex items-center gap-2">
                      <BookOpen className="h-4 w-4" />
                      永久链接结构
                    </h3>
                    <div className="space-y-3 max-w-lg">
                      {permalinkOptions.map((option) => (
                        <label
                          key={option.value}
                          className={`flex items-center gap-3 p-3 rounded-lg border cursor-pointer transition-colors ${
                            (siteConfig.permalink_structure || 'default') === option.value
                              ? 'border-emerald-500/50 bg-emerald-500/5'
                              : 'border-zinc-800 bg-zinc-800/30 hover:border-zinc-700'
                          }`}
                        >
                          <input
                            type="radio"
                            name="permalink"
                            value={option.value}
                            checked={(siteConfig.permalink_structure || 'default') === option.value}
                            onChange={(e) => setSiteConfig({ ...siteConfig, permalink_structure: e.target.value })}
                            className="accent-emerald-500"
                          />
                          <div>
                            <p className="text-sm text-zinc-200 font-medium">{option.label}</p>
                            <p className="text-xs text-zinc-500 font-mono">{option.pattern}</p>
                          </div>
                        </label>
                      ))}
                      {(siteConfig.permalink_structure === 'custom') && (
                        <motion.div initial={{ opacity: 0, height: 0 }} animate={{ opacity: 1, height: 'auto' }} className="pl-7">
                          <Input
                            value={siteConfig.permalink_custom_pattern || ''}
                            onChange={(e) => setSiteConfig({ ...siteConfig, permalink_custom_pattern: e.target.value })}
                            placeholder="/%year%/%month%/%postname%/"
                            className="bg-zinc-800 border-zinc-700 text-white font-mono text-sm"
                          />
                          <p className="text-xs text-zinc-500 mt-1">
                            可用变量: %year%, %month%, %day%, %postname%, %category%, %id%
                          </p>
                        </motion.div>
                      )}
                    </div>
                  </div>

                  {/* Cache & Performance */}
                  <div>
                    <h3 className="text-sm font-semibold text-emerald-400 mb-4 flex items-center gap-2">
                      <Server className="h-4 w-4" />
                      缓存与性能
                    </h3>
                    <div className="space-y-5">
                      <div className="grid gap-1.5 max-w-lg">
                        <Label className="text-zinc-300 flex items-center gap-2">
                          <Timer className="h-3.5 w-3.5 text-zinc-500" />
                          缓存 TTL（秒）
                        </Label>
                        <Input
                          type="number"
                          value={siteConfig.cache_ttl || '3600'}
                          onChange={(e) => setSiteConfig({ ...siteConfig, cache_ttl: e.target.value })}
                          placeholder="3600"
                          min={0}
                          className="bg-zinc-800 border-zinc-700 text-white"
                        />
                        <p className="text-xs text-zinc-500">页面缓存过期时间，单位为秒（默认 3600 = 1小时，0 = 禁用缓存）</p>
                      </div>
                    </div>
                  </div>

                  {/* Debug Mode */}
                  <div>
                    <h3 className="text-sm font-semibold text-emerald-400 mb-4 flex items-center gap-2">
                      <Zap className="h-4 w-4" />
                      调试选项
                    </h3>
                    <div className="flex items-center justify-between max-w-lg p-4 rounded-lg bg-zinc-800/40 border border-zinc-800">
                      <div>
                        <Label className="text-zinc-300 flex items-center gap-2">
                          <BugIcon className="h-3.5 w-3.5 text-zinc-500" />
                          调试模式
                        </Label>
                        <p className="text-xs text-zinc-500 mt-1">启用后将显示详细的错误信息和SQL查询日志</p>
                      </div>
                      <Switch
                        checked={siteConfig.debug_mode === 'true'}
                        onCheckedChange={(v) => setSiteConfig({ ...siteConfig, debug_mode: v ? 'true' : 'false' })}
                      />
                    </div>
                    {siteConfig.debug_mode === 'true' && (
                      <div className="mt-3 p-3 rounded-lg bg-amber-500/10 border border-amber-500/20 max-w-lg">
                        <div className="flex items-center gap-2 text-amber-400 text-sm">
                          <AlertTriangle className="h-4 w-4" />
                          <span className="font-medium">警告：调试模式已开启</span>
                        </div>
                        <p className="text-xs text-amber-400/70 mt-1">生产环境中请关闭调试模式，以免泄露敏感信息</p>
                      </div>
                    )}
                  </div>

                  {/* Demo Mode */}
                  {isAdmin && (
                    <div>
                      <h3 className="text-sm font-semibold text-emerald-400 mb-4 flex items-center gap-2">
                        <Drama className="h-4 w-4" />
                        演示模式
                      </h3>
                      <div className="space-y-4 max-w-2xl">
                        <div className="flex items-center justify-between p-4 rounded-lg bg-zinc-800/40 border border-zinc-800">
                          <div>
                            <Label className="text-zinc-300 flex items-center gap-2">
                              <Drama className="h-3.5 w-3.5 text-zinc-500" />
                              启用演示模式
                            </Label>
                            <p className="text-xs text-zinc-500 mt-1">创建演示账号，数据每天自动清除，适合展示网站功能</p>
                          </div>
                          <Switch
                            checked={demoMode}
                            onCheckedChange={(v) => toggleDemoMode(v)}
                            disabled={demoLoading}
                          />
                        </div>

                        {demoLoading && (
                          <div className="flex items-center gap-2 text-sm text-zinc-400">
                            <Loader2 className="h-4 w-4 animate-spin" />
                            正在{demoMode ? '关闭' : '启用'}演示模式...
                          </div>
                        )}

                        {demoMode && demoAdminInfo && (
                          <motion.div
                            initial={{ opacity: 0, height: 0 }}
                            animate={{ opacity: 1, height: 'auto' }}
                            className="space-y-3"
                          >
                            <div className="p-4 rounded-lg bg-amber-500/10 border border-amber-500/20">
                              <div className="flex items-center gap-2 text-amber-400 text-sm mb-2">
                                <Drama className="h-4 w-4" />
                                <span className="font-medium">演示模式已启用</span>
                              </div>
                              <p className="text-xs text-amber-400/70">演示账号创建的数据将在24小时后自动清除</p>
                            </div>
                            <div className="p-4 rounded-lg bg-zinc-800/60 border border-zinc-700 space-y-2">
                              <h4 className="text-sm font-medium text-zinc-200">演示账号信息</h4>
                              <div className="grid grid-cols-2 gap-3 text-sm">
                                <div>
                                  <span className="text-zinc-500">用户名：</span>
                                  <span className="text-zinc-200 font-mono">{demoAdminInfo.username}</span>
                                </div>
                                <div>
                                  <span className="text-zinc-500">密码：</span>
                                  <span className="text-zinc-200 font-mono">demo123456</span>
                                </div>
                                <div>
                                  <span className="text-zinc-500">名称：</span>
                                  <span className="text-zinc-200">{demoAdminInfo.name}</span>
                                </div>
                                <div>
                                  <span className="text-zinc-500">角色：</span>
                                  <span className="text-zinc-200">{demoAdminInfo.role}</span>
                                </div>
                              </div>
                              <p className="text-xs text-zinc-500 mt-2">此账号权限受限，仅可创建和编辑内容，无法管理设置和用户</p>
                            </div>
                            <div className="flex items-center justify-between gap-4 p-4 rounded-lg bg-zinc-800/40 border border-zinc-800">
                              <div>
                                <p className="text-sm font-medium text-zinc-200">演示数据清理</p>
                                <p className="text-xs text-zinc-500 mt-1">系统每6小时自动清理一次超过24小时的演示数据，也可立即手动清理并重置演示账号资料</p>
                              </div>
                              <Button
                                variant="outline"
                                size="sm"
                                onClick={cleanupDemo}
                                disabled={demoCleaning || demoLoading}
                                className="shrink-0 gap-2 border-zinc-700 text-zinc-200 hover:bg-zinc-800 hover:text-white"
                              >
                                {demoCleaning ? (
                                  <Loader2 className="h-4 w-4 animate-spin" />
                                ) : (
                                  <Trash2 className="h-4 w-4" />
                                )}
                                立即清理演示数据
                              </Button>
                            </div>
                          </motion.div>
                        )}

                        {!demoMode && (
                          <p className="text-xs text-zinc-500">启用后将自动创建演示管理员账号（用户名: demo，密码: demo123456），其创建的所有数据每天自动清除</p>
                        )}
                      </div>
                    </div>
                  )}

                  <div className="pt-4 border-t border-zinc-800 flex items-center gap-4">
                    <Button
                      onClick={saveSiteConfig}
                      disabled={configLoading}
                      className="gap-2 bg-emerald-600 hover:bg-emerald-700 text-white"
                    >
                      {configLoading ? (
                        <Loader2 className="h-4 w-4 animate-spin" />
                      ) : (
                        <Save className="h-4 w-4" />
                      )}
                      保存高级设置
                    </Button>
                    {lastSaved && (
                      <span className="text-xs text-zinc-500">
                        上次保存: {lastSaved.toLocaleTimeString('zh-CN')}
                      </span>
                    )}
                  </div>
                </CardContent>
              </Card>
            </motion.div>
          </TabsContent>

          {/* Security Tab */}
          <TabsContent value="security">
            <motion.div initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} className="space-y-6">
              <Card className="bg-zinc-900 border-zinc-800">
                <CardHeader>
                  <CardTitle className="text-white flex items-center gap-2">
                    <Shield className="h-5 w-5 text-emerald-400" />
                    安全设置
                  </CardTitle>
                  <CardDescription className="text-zinc-400">配置登录安全、访问控制和防护策略</CardDescription>
                </CardHeader>
                <CardContent className="space-y-6 max-w-lg">
                  {/* Login Security */}
                  <div className="p-4 rounded-lg bg-zinc-800/40 space-y-4">
                    <h4 className="text-sm font-medium text-zinc-200 flex items-center gap-2">
                      <Lock className="h-4 w-4 text-emerald-400" />
                      登录安全
                    </h4>
                    <div className="flex items-center gap-3">
                      <Label className="text-xs text-zinc-500 w-28">登录尝试限制</Label>
                      <Input
                        type="number"
                        value={securitySettings.loginAttemptLimit}
                        onChange={(e) => setSecuritySettings({ ...securitySettings, loginAttemptLimit: parseInt(e.target.value) || 5 })}
                        className="h-8 w-20 text-sm bg-zinc-800 border-zinc-700 text-zinc-300"
                        min={1}
                      />
                      <span className="text-xs text-zinc-500">次失败后锁定</span>
                    </div>
                    <div className="flex items-center gap-3">
                      <Label className="text-xs text-zinc-500 w-28">会话超时</Label>
                      <Input
                        type="number"
                        value={securitySettings.sessionTimeout}
                        onChange={(e) => setSecuritySettings({ ...securitySettings, sessionTimeout: parseInt(e.target.value) || 30 })}
                        className="h-8 w-20 text-sm bg-zinc-800 border-zinc-700 text-zinc-300"
                        min={5}
                      />
                      <span className="text-xs text-zinc-500">分钟无操作自动登出</span>
                    </div>
                  </div>

                  {/* Two-Factor Auth */}
                  <div className="p-4 rounded-lg bg-zinc-800/40 space-y-4">
                    <h4 className="text-sm font-medium text-zinc-200 flex items-center gap-2">
                      <Fingerprint className="h-4 w-4 text-cyan-400" />
                      双因素认证
                    </h4>
                    <div className="flex items-center justify-between">
                      <div>
                        <p className="text-sm text-zinc-300">启用双因素认证 (2FA)</p>
                        <p className="text-xs text-zinc-500">登录时需要额外的验证码</p>
                      </div>
                      <Switch
                        checked={securitySettings.twoFactorEnabled}
                        onCheckedChange={(v) => setSecuritySettings({ ...securitySettings, twoFactorEnabled: v })}
                      />
                    </div>
                    {securitySettings.twoFactorEnabled && (
                      <motion.div
                        initial={{ opacity: 0, height: 0 }}
                        animate={{ opacity: 1, height: 'auto' }}
                        className="p-4 rounded-lg bg-cyan-500/10 border border-cyan-500/20 space-y-4"
                      >
                        {twoFAVerified ? (
                          <div className="flex items-center gap-3">
                            <div className="w-10 h-10 rounded-full bg-emerald-500/20 flex items-center justify-center">
                              <Check className="h-5 w-5 text-emerald-400" />
                            </div>
                            <div>
                              <p className="text-sm text-emerald-400 font-medium">2FA已启用并验证</p>
                              <p className="text-xs text-zinc-500">请在登录时使用验证器应用生成验证码</p>
                            </div>
                          </div>
                        ) : twoFALoading ? (
                          <div className="flex items-center justify-center py-6">
                            <Loader2 className="h-6 w-6 text-cyan-400 animate-spin" />
                            <span className="ml-2 text-sm text-zinc-400">正在生成2FA密钥...</span>
                          </div>
                        ) : twoFASetup ? (
                          <>
                            <div className="flex items-center gap-2 mb-2">
                              <Fingerprint className="h-4 w-4 text-cyan-400" />
                              <p className="text-sm text-cyan-400 font-medium">扫描二维码设置2FA</p>
                            </div>
                            {/* QR Code */}
                            <div className="flex justify-center">
                              <div className="bg-white p-3 rounded-xl">
                                {twoFAQrDataUrl ? (
                                  <img
                                    src={twoFAQrDataUrl}
                                    alt="2FA QR Code"
                                    width={200}
                                    height={200}
                                    className="rounded-lg"
                                  />
                                ) : (
                                  <div className="w-[200px] h-[200px] flex items-center justify-center">
                                    <Loader2 className="h-8 w-8 text-zinc-400 animate-spin" />
                                  </div>
                                )}
                              </div>
                            </div>
                            <p className="text-xs text-zinc-500 text-center">
                              请使用 Google Authenticator、Microsoft Authenticator 或类似应用扫描二维码
                            </p>
                            {/* Secret Key */}
                            <div className="space-y-1.5">
                              <p className="text-xs text-zinc-400">无法扫描？手动输入密钥：</p>
                              <div className="flex items-center gap-2">
                                <code className="flex-1 px-3 py-2 bg-zinc-900 rounded-md text-sm font-mono text-cyan-300 tracking-wider break-all">
                                  {twoFASetup.secret}
                                </code>
                                <Button
                                  variant="ghost"
                                  size="sm"
                                  className="h-8 w-8 p-0 text-zinc-400 hover:text-white"
                                  onClick={() => {
                                    navigator.clipboard.writeText(twoFASetup.secret);
                                    setTwoFASecretCopied(true);
                                    setTimeout(() => setTwoFASecretCopied(false), 2000);
                                  }}
                                >
                                  {twoFASecretCopied ? <Check className="h-4 w-4 text-emerald-400" /> : <Copy className="h-4 w-4" />}
                                </Button>
                              </div>
                            </div>
                            {/* Verification */}
                            <div className="space-y-2 pt-2 border-t border-cyan-500/20">
                              <p className="text-xs text-zinc-400">输入验证器应用显示的6位验证码以确认设置：</p>
                              <div className="flex items-center gap-2">
                                <Input
                                  value={twoFAVerifyCode}
                                  onChange={(e) => setTwoFAVerifyCode(e.target.value.replace(/\D/g, '').slice(0, 6))}
                                  placeholder="000000"
                                  className="h-9 w-36 text-center tracking-[0.3em] font-mono text-lg bg-zinc-900 border-zinc-700 text-white"
                                  maxLength={6}
                                />
                                <Button
                                  size="sm"
                                  disabled={twoFAVerifyCode.length !== 6 || twoFAVerifying}
                                  onClick={async () => {
                                    setTwoFAVerifying(true);
                                    try {
                                      const res = await fetch('/api/auth/2fa/verify', {
                                        method: 'POST',
                                        headers: { 'Content-Type': 'application/json' },
                                        body: JSON.stringify({ code: twoFAVerifyCode }),
                                      });
                                      if (res.ok) {
                                        const data = await res.json();
                                        if (data.verified) {
                                          setTwoFAVerified(true);
                                          toast.success('2FA验证成功，双因素认证已启用');
                                        }
                                      } else {
                                        const data = await res.json();
                                        toast.error(data.error || '验证码不正确');
                                      }
                                    } catch {
                                      toast.error('验证失败，请重试');
                                    } finally {
                                      setTwoFAVerifying(false);
                                    }
                                  }}
                                  className="bg-cyan-600 hover:bg-cyan-700 text-white"
                                >
                                  {twoFAVerifying ? <Loader2 className="h-4 w-4 animate-spin" /> : '验证'}
                                </Button>
                              </div>
                            </div>
                          </>
                        ) : (
                          <div className="text-center py-3">
                            <Button
                              size="sm"
                              onClick={async () => {
                                setTwoFALoading(true);
                                try {
                                  const res = await fetch('/api/auth/2fa/setup', { method: 'POST' });
                                  if (res.ok) {
                                    const data = await res.json();
                                    setTwoFASetup({ secret: data.secret, otpauthUri: data.otpauthUri });
                                    // Generate QR code locally
                                    const QRCode = (await import('qrcode')).default;
                                    const qrDataUrl = await QRCode.toDataURL(data.otpauthUri, {
                                      width: 200,
                                      margin: 2,
                                      color: { dark: '#000000', light: '#ffffff' },
                                    });
                                    setTwoFAQrDataUrl(qrDataUrl);
                                  } else {
                                    toast.error('生成2FA密钥失败');
                                  }
                                } catch {
                                  toast.error('生成2FA密钥失败');
                                } finally {
                                  setTwoFALoading(false);
                                }
                              }}
                              className="bg-cyan-600 hover:bg-cyan-700 text-white gap-2"
                            >
                              <Fingerprint className="h-4 w-4" />
                              生成2FA密钥
                            </Button>
                          </div>
                        )}
                      </motion.div>
                    )}
                  </div>

                  {/* IP Whitelist */}
                  <div className="p-4 rounded-lg bg-zinc-800/40 space-y-4">
                    <h4 className="text-sm font-medium text-zinc-200 flex items-center gap-2">
                      <Globe className="h-4 w-4 text-amber-400" />
                      IP 白名单
                    </h4>
                    <div className="grid gap-1.5">
                      <Label className="text-xs text-zinc-500">允许访问后台的IP地址（每行一个）</Label>
                      <Textarea
                        value={securitySettings.ipWhitelist}
                        onChange={(e) => setSecuritySettings({ ...securitySettings, ipWhitelist: e.target.value })}
                        placeholder={`127.0.0.1\n192.168.1.0/24\n10.0.0.0/8`}
                        rows={4}
                        className="bg-zinc-900 border-zinc-700 text-white font-mono text-sm"
                      />
                      <p className="text-xs text-zinc-500">留空则允许所有IP访问。支持 CIDR 格式</p>
                    </div>
                  </div>

                  {/* Auto-Block */}
                  <div className="p-4 rounded-lg bg-zinc-800/40 space-y-4">
                    <h4 className="text-sm font-medium text-zinc-200 flex items-center gap-2">
                      <Ban className="h-4 w-4 text-red-400" />
                      自动封禁
                    </h4>
                    <div className="flex items-center justify-between">
                      <div>
                        <p className="text-sm text-zinc-300">启用自动封禁</p>
                        <p className="text-xs text-zinc-500">检测到可疑行为时自动封禁IP</p>
                      </div>
                      <Switch
                        checked={securitySettings.autoBlockEnabled}
                        onCheckedChange={(v) => setSecuritySettings({ ...securitySettings, autoBlockEnabled: v })}
                      />
                    </div>
                    {securitySettings.autoBlockEnabled && (
                      <motion.div
                        initial={{ opacity: 0, height: 0 }}
                        animate={{ opacity: 1, height: 'auto' }}
                        className="flex items-center gap-3"
                      >
                        <Label className="text-xs text-zinc-500 w-28">封禁阈值</Label>
                        <Input
                          type="number"
                          value={securitySettings.autoBlockThreshold}
                          onChange={(e) => setSecuritySettings({ ...securitySettings, autoBlockThreshold: parseInt(e.target.value) || 10 })}
                          className="h-8 w-20 text-sm bg-zinc-800 border-zinc-700 text-zinc-300"
                          min={1}
                        />
                        <span className="text-xs text-zinc-500">次可疑请求后封禁</span>
                      </motion.div>
                    )}
                  </div>

                  <div className="pt-4 border-t border-zinc-800 flex items-center gap-4">
                    <Button
                      onClick={() => {
                        // Save security settings to site config
                        setSiteConfig({
                          ...siteConfig,
                          security_login_attempt_limit: String(securitySettings.loginAttemptLimit),
                          security_session_timeout: String(securitySettings.sessionTimeout),
                          security_two_factor_enabled: securitySettings.twoFactorEnabled ? 'true' : 'false',
                          security_ip_whitelist: securitySettings.ipWhitelist,
                          security_auto_block_enabled: securitySettings.autoBlockEnabled ? 'true' : 'false',
                          security_auto_block_threshold: String(securitySettings.autoBlockThreshold),
                        });
                        saveSiteConfig();
                      }}
                      disabled={configLoading}
                      className="gap-2 bg-emerald-600 hover:bg-emerald-700 text-white"
                    >
                      {configLoading ? <Loader2 className="h-4 w-4 animate-spin" /> : <Save className="h-4 w-4" />}
                      保存安全设置
                    </Button>
                  </div>
                </CardContent>
              </Card>
            </motion.div>
          </TabsContent>

          {/* Admin Users Tab */}
          {isAdmin && (
            <TabsContent value="admins">
              <motion.div initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} className="space-y-4">
                <div className="flex items-center justify-between flex-wrap gap-3">
                  <div>
                    <h3 className="text-lg font-semibold">管理员列表</h3>
                    <p className="text-zinc-400 text-sm">管理所有管理员账号</p>
                  </div>
                  <Dialog open={showNewAdmin} onOpenChange={setShowNewAdmin}>
                    <DialogTrigger asChild>
                      <Button className="gap-2 bg-emerald-600 hover:bg-emerald-700 text-white text-sm">
                        <Plus className="h-4 w-4" />
                        新建管理员
                      </Button>
                    </DialogTrigger>
                    <DialogContent className="bg-zinc-900 border-zinc-800 text-white">
                      <DialogHeader>
                        <DialogTitle>创建新管理员</DialogTitle>
                      </DialogHeader>
                      <div className="space-y-4 pt-4">
                        <div>
                          <Label className="text-zinc-300">用户名 <span className="text-red-400">*</span></Label>
                          <Input
                            value={newAdmin.username}
                            onChange={(e) => setNewAdmin({ ...newAdmin, username: e.target.value.replace(/[^a-zA-Z0-9_]/g, '') })}
                            placeholder="登录用户名"
                            className="bg-zinc-800 border-zinc-700 text-white mt-1.5"
                          />
                        </div>
                        <div>
                          <Label className="text-zinc-300">密码 <span className="text-red-400">*</span></Label>
                          <Input
                            type="password"
                            value={newAdmin.password}
                            onChange={(e) => setNewAdmin({ ...newAdmin, password: e.target.value })}
                            placeholder="至少6位密码"
                            className="bg-zinc-800 border-zinc-700 text-white mt-1.5"
                          />
                        </div>
                        <div>
                          <Label className="text-zinc-300">显示名称</Label>
                          <Input
                            value={newAdmin.name}
                            onChange={(e) => setNewAdmin({ ...newAdmin, name: e.target.value })}
                            placeholder="例如：张三"
                            className="bg-zinc-800 border-zinc-700 text-white mt-1.5"
                          />
                        </div>
                        <div>
                          <Label className="text-zinc-300">角色</Label>
                          <select
                            value={newAdmin.role}
                            onChange={(e) => setNewAdmin({ ...newAdmin, role: e.target.value })}
                            className="w-full rounded-md bg-zinc-800 border border-zinc-700 text-white px-3 py-2 text-sm mt-1.5"
                          >
                            <option value="admin">管理员</option>
                            <option value="superadmin">超级管理员</option>
                          </select>
                        </div>
                        <Button
                          onClick={createAdmin}
                          disabled={adminLoading || !newAdmin.username.trim() || !newAdmin.password.trim()}
                          className="w-full bg-emerald-600 hover:bg-emerald-700 text-white"
                        >
                          {adminLoading ? <Loader2 className="h-4 w-4 mr-2 animate-spin" /> : null}
                          创建管理员
                        </Button>
                      </div>
                    </DialogContent>
                  </Dialog>
                </div>

                <div className="space-y-3">
                  {admins.map((admin) => {
                    const isSelf = admin.id === (session.user as { adminId?: string }).adminId;
                    return (
                      <Card key={admin.id} className="bg-zinc-900 border-zinc-800">
                        <CardContent className="p-4 md:p-5">
                          <div className="flex items-center justify-between gap-3">
                            <div className="flex items-center gap-3 md:gap-4 min-w-0">
                              <div className="w-9 h-9 md:w-10 md:h-10 rounded-lg bg-zinc-800 flex items-center justify-center text-zinc-400 shrink-0 text-sm font-bold">
                                {admin.name?.[0] || admin.username[0]}
                              </div>
                              <div className="min-w-0">
                                <div className="flex items-center gap-2 flex-wrap">
                                  <h3 className="font-semibold text-sm md:text-base truncate">{admin.name || admin.username}</h3>
                                  <Badge className={`text-xs ${admin.role === 'superadmin' ? 'bg-amber-500/10 text-amber-400' : 'bg-zinc-800 text-zinc-400'}`}>
                                    {admin.role === 'superadmin' ? '超级管理员' : '管理员'}
                                  </Badge>
                                  {isSelf && (
                                    <Badge variant="outline" className="text-xs border-emerald-500/30 text-emerald-400">当前</Badge>
                                  )}
                                </div>
                                <p className="text-xs md:text-sm text-zinc-500">
                                  @{admin.username} · {new Date(admin.createdAt).toLocaleDateString('zh-CN')}
                                </p>
                              </div>
                            </div>

                            <div className="flex items-center gap-1 md:gap-2 shrink-0">
                              <Button
                                variant="ghost"
                                size="sm"
                                onClick={() => {
                                  setResetPwdAdmin(resetPwdAdmin === admin.id ? null : admin.id);
                                  setAdminNewPwd('');
                                }}
                                className="text-zinc-400 hover:text-emerald-400 h-8 w-8 md:h-auto md:w-auto p-0 md:p-2"
                                title="重置密码"
                              >
                                <Lock className="h-4 w-4" />
                              </Button>
                              {!isSelf && (
                                <Button
                                  variant="ghost"
                                  size="sm"
                                  onClick={() => deleteAdmin(admin.id)}
                                  className="text-zinc-400 hover:text-red-400 h-8 w-8 md:h-auto md:w-auto p-0 md:p-2"
                                  title="删除"
                                >
                                  <Trash2 className="h-4 w-4" />
                                </Button>
                              )}
                            </div>
                          </div>

                          {/* Reset password form */}
                          {resetPwdAdmin === admin.id && (
                            <motion.div
                              initial={{ opacity: 0, height: 0 }}
                              animate={{ opacity: 1, height: 'auto' }}
                              className="mt-4 pt-4 border-t border-zinc-800"
                            >
                              <div className="flex items-center gap-2 md:gap-3 max-w-md">
                                <Input
                                  type="password"
                                  value={adminNewPwd}
                                  onChange={(e) => setAdminNewPwd(e.target.value)}
                                  placeholder="输入新密码（至少6位）"
                                  className="bg-zinc-800 border-zinc-700 text-white text-sm"
                                />
                                <Button
                                  onClick={() => resetAdminPassword(admin.id)}
                                  size="sm"
                                  disabled={!adminNewPwd || adminNewPwd.length < 6}
                                  className="bg-emerald-600 hover:bg-emerald-700 text-white shrink-0 text-sm"
                                >
                                  确认
                                </Button>
                                <Button
                                  variant="ghost"
                                  size="sm"
                                  onClick={() => { setResetPwdAdmin(null); setAdminNewPwd(''); }}
                                  className="text-zinc-400 shrink-0 text-sm"
                                >
                                  取消
                                </Button>
                              </div>
                            </motion.div>
                          )}
                        </CardContent>
                      </Card>
                    );
                  })}
                </div>
              </motion.div>
            </TabsContent>
          )}

          {/* WAF Settings Tab */}
          <TabsContent value="waf">
            <motion.div initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} className="space-y-6">
              <Card className="bg-zinc-900 border-zinc-800">
                <CardHeader>
                  <div className="flex items-center justify-between">
                    <div>
                      <CardTitle className="text-white flex items-center gap-2">
                        <Shield className="h-5 w-5 text-emerald-400" />
                        WAF 防火墙设置
                      </CardTitle>
                      <CardDescription className="text-zinc-400">配置Web应用防火墙，保护网站免受恶意攻击</CardDescription>
                    </div>
                    <Button
                      size="sm"
                      variant="outline"
                      onClick={fetchWafSettings}
                      disabled={wafLoading}
                      className="border-zinc-700 text-zinc-400 hover:bg-zinc-800"
                    >
                      {wafLoading ? <Loader2 className="h-3 w-3 animate-spin" /> : '刷新'}
                    </Button>
                  </div>
                </CardHeader>
                <CardContent>
                  {wafSettings ? (
                    <div className="space-y-6 max-w-lg">
                      {/* Rate Limiting */}
                      <div className="p-4 rounded-lg bg-zinc-800/40 space-y-3">
                        <h4 className="text-sm font-medium text-zinc-200 flex items-center gap-2">
                          <AlertTriangle className="h-4 w-4 text-amber-400" />
                          频率限制
                        </h4>
                        <div className="flex items-center justify-between">
                          <Label className="text-sm text-zinc-300">启用频率限制</Label>
                          <Switch
                            checked={wafSettings.rateLimitEnabled}
                            onCheckedChange={(v) => setWafSettings({ ...wafSettings, rateLimitEnabled: v })}
                          />
                        </div>
                        <div className="flex items-center gap-3">
                          <Label className="text-xs text-zinc-500 w-24">最大请求数</Label>
                          <Input
                            type="number"
                            value={wafSettings.rateLimitRequests}
                            onChange={(e) => setWafSettings({ ...wafSettings, rateLimitRequests: parseInt(e.target.value) || 100 })}
                            className="h-8 w-24 text-sm bg-zinc-800 border-zinc-700 text-zinc-300"
                          />
                          <span className="text-xs text-zinc-500">次/分钟</span>
                        </div>
                      </div>

                      {/* Auto Ban */}
                      <div className="p-4 rounded-lg bg-zinc-800/40 space-y-3">
                        <h4 className="text-sm font-medium text-zinc-200 flex items-center gap-2">
                          <Shield className="h-4 w-4 text-red-400" />
                          自动封禁
                        </h4>
                        <div className="flex items-center justify-between">
                          <Label className="text-sm text-zinc-300">启用自动封禁</Label>
                          <Switch
                            checked={wafSettings.autoBanEnabled}
                            onCheckedChange={(v) => setWafSettings({ ...wafSettings, autoBanEnabled: v })}
                          />
                        </div>
                        <div className="flex items-center gap-3">
                          <Label className="text-xs text-zinc-500 w-24">失败次数阈值</Label>
                          <Input
                            type="number"
                            value={wafSettings.autoBanThreshold}
                            onChange={(e) => setWafSettings({ ...wafSettings, autoBanThreshold: parseInt(e.target.value) || 5 })}
                            className="h-8 w-24 text-sm bg-zinc-800 border-zinc-700 text-zinc-300"
                          />
                          <span className="text-xs text-zinc-500">次后封禁</span>
                        </div>
                        <div className="flex items-center gap-3">
                          <Label className="text-xs text-zinc-500 w-24">封禁时长</Label>
                          <Input
                            type="number"
                            value={Math.round(wafSettings.autoBanDurationMs / 60000)}
                            onChange={(e) => setWafSettings({ ...wafSettings, autoBanDurationMs: (parseInt(e.target.value) || 60) * 60000 })}
                            className="h-8 w-24 text-sm bg-zinc-800 border-zinc-700 text-zinc-300"
                          />
                          <span className="text-xs text-zinc-500">分钟</span>
                        </div>
                      </div>

                      {/* Pattern Detection */}
                      <div className="p-4 rounded-lg bg-zinc-800/40 space-y-3">
                        <h4 className="text-sm font-medium text-zinc-200 flex items-center gap-2">
                          <Shield className="h-4 w-4 text-cyan-400" />
                          攻击检测
                        </h4>
                        <div className="flex items-center justify-between">
                          <Label className="text-sm text-zinc-300">SQL注入检测</Label>
                          <Switch
                            checked={wafSettings.sqlInjectionDetectionEnabled}
                            onCheckedChange={(v) => setWafSettings({ ...wafSettings, sqlInjectionDetectionEnabled: v })}
                          />
                        </div>
                        <div className="flex items-center justify-between">
                          <Label className="text-sm text-zinc-300">XSS攻击检测</Label>
                          <Switch
                            checked={wafSettings.xssDetectionEnabled}
                            onCheckedChange={(v) => setWafSettings({ ...wafSettings, xssDetectionEnabled: v })}
                          />
                        </div>
                        <div className="flex items-center justify-between">
                          <Label className="text-sm text-zinc-300">WAF日志记录</Label>
                          <Switch
                            checked={wafSettings.wafLoggingEnabled}
                            onCheckedChange={(v) => setWafSettings({ ...wafSettings, wafLoggingEnabled: v })}
                          />
                        </div>
                      </div>

                      <Button
                        onClick={saveWafSettings}
                        disabled={wafSaving}
                        className="gap-2 bg-emerald-600 hover:bg-emerald-700 text-white"
                      >
                        {wafSaving ? <Loader2 className="h-4 w-4 animate-spin" /> : <Save className="h-4 w-4" />}
                        保存WAF设置
                      </Button>
                    </div>
                  ) : (
                    <div className="text-center py-8">
                      {wafLoading ? (
                        <div className="flex flex-col items-center gap-2">
                          <Loader2 className="h-6 w-6 animate-spin text-emerald-500" />
                          <p className="text-zinc-400 text-sm">加载WAF设置...</p>
                        </div>
                      ) : (
                        <Button
                          variant="outline"
                          onClick={fetchWafSettings}
                          className="border-zinc-700 text-zinc-300 hover:bg-zinc-800"
                        >
                          加载WAF设置
                        </Button>
                      )}
                    </div>
                  )}
                </CardContent>
              </Card>

              <Card className="bg-zinc-900 border-zinc-800">
                <CardContent className="p-4">
                  <div className="flex items-start gap-3">
                    <AlertTriangle className="h-5 w-5 text-amber-400 shrink-0 mt-0.5" />
                    <div className="text-sm text-zinc-400 space-y-1">
                      <p>WAF（Web应用防火墙）可帮助防御常见的Web攻击，包括SQL注入、XSS跨站脚本等。</p>
                      <p>更详细的WAF管理和IP黑名单操作，请访问 <a href="/admin/analytics" className="text-emerald-400 hover:underline">访问统计 → WAF防护</a> 页面。</p>
                    </div>
                  </div>
                </CardContent>
              </Card>
            </motion.div>
          </TabsContent>

          {/* Email Settings Tab */}
          <TabsContent value="email">
            <motion.div initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} className="space-y-6">
              <Card className="bg-zinc-900 border-zinc-800">
                <CardHeader>
                  <CardTitle className="text-white flex items-center gap-2">
                    <Mail className="h-5 w-5 text-emerald-400" />
                    邮件服务设置
                  </CardTitle>
                  <CardDescription className="text-zinc-400">配置SMTP邮件发送服务，用于发送验证邮件、密码重置等通知</CardDescription>
                </CardHeader>
                <CardContent className="space-y-5">
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                    <div>
                      <Label className="text-zinc-300">SMTP服务器</Label>
                      <Input
                        value={siteConfig.smtp_host || ''}
                        onChange={(e) => setSiteConfig({ ...siteConfig, smtp_host: e.target.value })}
                        placeholder="smtp.example.com"
                        className="bg-zinc-800 border-zinc-700 text-white mt-1.5"
                      />
                    </div>
                    <div>
                      <Label className="text-zinc-300">SMTP端口</Label>
                      <Input
                        value={siteConfig.smtp_port || ''}
                        onChange={(e) => setSiteConfig({ ...siteConfig, smtp_port: e.target.value })}
                        placeholder="465 (SSL) / 587 (TLS)"
                        className="bg-zinc-800 border-zinc-700 text-white mt-1.5"
                      />
                    </div>
                    <div>
                      <Label className="text-zinc-300">SMTP用户名</Label>
                      <Input
                        value={siteConfig.smtp_user || ''}
                        onChange={(e) => setSiteConfig({ ...siteConfig, smtp_user: e.target.value })}
                        placeholder="noreply@example.com"
                        className="bg-zinc-800 border-zinc-700 text-white mt-1.5"
                      />
                    </div>
                    <div>
                      <Label className="text-zinc-300">SMTP密码</Label>
                      <Input
                        type="password"
                        value={siteConfig.smtp_pass || ''}
                        onChange={(e) => setSiteConfig({ ...siteConfig, smtp_pass: e.target.value })}
                        placeholder="••••••••"
                        className="bg-zinc-800 border-zinc-700 text-white mt-1.5"
                      />
                    </div>
                    <div>
                      <Label className="text-zinc-300">发件人名称</Label>
                      <Input
                        value={siteConfig.smtp_from_name || ''}
                        onChange={(e) => setSiteConfig({ ...siteConfig, smtp_from_name: e.target.value })}
                        placeholder="网站名称"
                        className="bg-zinc-800 border-zinc-700 text-white mt-1.5"
                      />
                    </div>
                    <div>
                      <Label className="text-zinc-300">发件人邮箱</Label>
                      <Input
                        value={siteConfig.smtp_from || ''}
                        onChange={(e) => setSiteConfig({ ...siteConfig, smtp_from: e.target.value })}
                        placeholder="noreply@example.com"
                        className="bg-zinc-800 border-zinc-700 text-white mt-1.5"
                      />
                    </div>
                  </div>

                  <div className="flex items-center gap-3">
                    <Switch
                      checked={siteConfig.smtp_secure !== 'false'}
                      onCheckedChange={(v) => setSiteConfig({ ...siteConfig, smtp_secure: v ? 'true' : 'false' })}
                    />
                    <Label className="text-zinc-300">启用SSL/TLS加密连接</Label>
                    <p className="text-xs text-zinc-500 ml-2">端口465通常使用SSL，端口587通常使用TLS</p>
                  </div>

                  <div className="p-4 bg-zinc-800/50 rounded-lg border border-zinc-700">
                    <div className="flex items-center gap-2 mb-2">
                      <div className={`h-2.5 w-2.5 rounded-full ${siteConfig.smtp_host ? 'bg-emerald-500' : 'bg-zinc-600'}`} />
                      <span className="text-sm text-zinc-300">
                        {siteConfig.smtp_host ? 'SMTP已配置' : 'SMTP未配置'}
                      </span>
                    </div>
                    {!siteConfig.smtp_host && (
                      <p className="text-xs text-zinc-500">未配置SMTP时，邮件将输出到控制台日志而非实际发送</p>
                    )}
                  </div>

                  <div className="pt-4 border-t border-zinc-800 flex items-center gap-3">
                    <Button
                      onClick={saveSiteConfig}
                      disabled={configLoading}
                      className="gap-2 bg-emerald-600 hover:bg-emerald-700 text-white"
                    >
                      {configLoading ? <Loader2 className="h-4 w-4 animate-spin" /> : <Save className="h-4 w-4" />}
                      保存邮件设置
                    </Button>
                  </div>
                </CardContent>
              </Card>

              {/* Test Email */}
              <Card className="bg-zinc-900 border-zinc-800">
                <CardHeader>
                  <CardTitle className="text-white flex items-center gap-2">
                    <Send className="h-5 w-5 text-emerald-400" />
                    发送测试邮件
                  </CardTitle>
                  <CardDescription className="text-zinc-400">发送测试邮件以验证SMTP配置是否正确</CardDescription>
                </CardHeader>
                <CardContent className="space-y-4">
                  <div className="flex items-center gap-3 max-w-lg">
                    <Input
                      type="email"
                      value={testEmailTo}
                      onChange={(e) => setTestEmailTo(e.target.value)}
                      placeholder="输入接收测试邮件的邮箱地址"
                      className="bg-zinc-800 border-zinc-700 text-white"
                    />
                    <Button
                      onClick={async () => {
                        if (!testEmailTo) {
                          toast.error('请输入邮箱地址');
                          return;
                        }
                        setTestEmailSending(true);
                        try {
                          const res = await fetch('/api/email/test', {
                            method: 'POST',
                            headers: { 'Content-Type': 'application/json' },
                            body: JSON.stringify({ to: testEmailTo }),
                          });
                          const data = await res.json();
                          if (res.ok && data.success) {
                            toast.success('测试邮件已发送，请检查收件箱');
                          } else {
                            toast.error(data.error || '发送测试邮件失败');
                          }
                        } catch {
                          toast.error('发送测试邮件失败');
                        } finally {
                          setTestEmailSending(false);
                        }
                      }}
                      disabled={testEmailSending || !testEmailTo}
                      className="gap-2 bg-emerald-600 hover:bg-emerald-700 text-white shrink-0"
                    >
                      {testEmailSending ? <Loader2 className="h-4 w-4 animate-spin" /> : <Send className="h-4 w-4" />}
                      发送
                    </Button>
                  </div>
                  <p className="text-xs text-zinc-500">测试邮件将从配置的SMTP服务器发送，请确保先保存邮件设置</p>
                </CardContent>
              </Card>
            </motion.div>
          </TabsContent>

          {/* AI Configuration Tab */}
          <TabsContent value="ai">
            <motion.div initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} className="space-y-6">
              <Card className="bg-zinc-900 border-zinc-800">
                <CardHeader>
                  <CardTitle className="text-white flex items-center gap-2">
                    <Sparkles className="h-5 w-5 text-emerald-400" />
                    AI 模型配置
                  </CardTitle>
                  <CardDescription className="text-zinc-400">配置AI助手和文章编辑器中AI功能使用的模型参数，配置将全局生效</CardDescription>
                </CardHeader>
                <CardContent className="space-y-6">
                  {/* Global Default Provider */}
                  <div>
                    <h3 className="text-sm font-semibold text-emerald-400 mb-4 flex items-center gap-2">
                      <Bot className="h-4 w-4" />
                      默认AI服务提供商
                    </h3>
                    <div className="space-y-5">
                      <div className="grid gap-1.5 max-w-lg">
                        <Label className="text-zinc-300 flex items-center gap-2">
                          <Bot className="h-3.5 w-3.5 text-zinc-500" />
                          服务提供商
                        </Label>
                        <select
                          value={siteConfig.ai_provider || 'zhipu'}
                          onChange={(e) => {
                            const provider = e.target.value;
                            const baseUrls: Record<string, string> = {
                              openai: 'https://api.openai.com/v1',
                              zhipu: 'https://open.bigmodel.cn/api/paas/v4',
                              deepseek: 'https://api.deepseek.com/v1',
                              doubao: 'https://ark.cn-beijing.volces.com/api/v3',
                              wenxin: 'https://aip.baidubce.com/rpc/2.0/ai_custom/v1/wenxinworkshop',
                            };
                            setSiteConfig({
                              ...siteConfig,
                              ai_provider: provider,
                              ai_base_url: provider === 'custom' ? (siteConfig.ai_base_url || '') : (baseUrls[provider] || ''),
                            });
                          }}
                          className="w-full rounded-md bg-zinc-800 border border-zinc-700 text-white px-3 py-2 text-sm"
                        >
                          <option value="openai">OpenAI</option>
                          <option value="zhipu">智谱AI (GLM)</option>
                          <option value="deepseek">DeepSeek</option>
                          <option value="doubao">豆包大模型</option>
                          <option value="wenxin">文心一言</option>
                          <option value="custom">自定义 OpenAI 兼容</option>
                        </select>
                      </div>

                      {/* Custom Base URL */}
                      {(siteConfig.ai_provider === 'custom' || !siteConfig.ai_provider) && (
                        <div className="grid gap-1.5 max-w-lg">
                          <Label className="text-zinc-300 flex items-center gap-2">
                            <Globe className="h-3.5 w-3.5 text-zinc-500" />
                            Base URL
                          </Label>
                          <Input
                            value={siteConfig.ai_base_url || ''}
                            onChange={(e) => setSiteConfig({ ...siteConfig, ai_base_url: e.target.value })}
                            placeholder="https://api.example.com/v1"
                            className="bg-zinc-800 border-zinc-700 text-white"
                          />
                          <p className="text-xs text-zinc-500">自定义API的Base URL，需兼容OpenAI接口格式</p>
                        </div>
                      )}

                      {/* Global API Key */}
                      <div className="grid gap-1.5 max-w-lg">
                        <Label className="text-zinc-300 flex items-center gap-2">
                          <KeyRound className="h-3.5 w-3.5 text-zinc-500" />
                          默认 API Key
                        </Label>
                        <div className="relative">
                          <Input
                            type={showCurrentPwd ? 'text' : 'password'}
                            value={siteConfig.ai_api_key || ''}
                            onChange={(e) => setSiteConfig({ ...siteConfig, ai_api_key: e.target.value })}
                            placeholder="sk-..."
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
                        <p className="text-xs text-zinc-500">默认API密钥，各模型可单独设置密钥覆盖</p>
                      </div>

                      {/* Default Model Name */}
                      <div className="grid gap-1.5 max-w-lg">
                        <Label className="text-zinc-300 flex items-center gap-2">
                          <Bot className="h-3.5 w-3.5 text-zinc-500" />
                          默认模型名称
                        </Label>
                        <Input
                          value={siteConfig.ai_model || ''}
                          onChange={(e) => setSiteConfig({ ...siteConfig, ai_model: e.target.value })}
                          placeholder="例如：glm-4-flash, gpt-3.5-turbo, deepseek-chat"
                          className="bg-zinc-800 border-zinc-700 text-white"
                        />
                        <p className="text-xs text-zinc-500">默认文本生成模型，各用途可单独设置模型覆盖</p>
                      </div>
                    </div>
                  </div>

                  <div className="border-t border-zinc-800 pt-6">
                    <h3 className="text-sm font-semibold text-emerald-400 mb-4 flex items-center gap-2">
                      <Settings2 className="h-4 w-4" />
                      按用途配置模型
                    </h3>
                    <p className="text-xs text-zinc-500 mb-4">为不同用途指定独立的提供商、模型和API Key。留空则使用上方默认配置。</p>

                    {/* Text Model Config */}
                    <div className="p-4 rounded-lg bg-zinc-800/40 space-y-3 mb-4">
                      <h4 className="text-sm font-medium text-zinc-200 flex items-center gap-2">
                        <Bot className="h-4 w-4 text-emerald-400" />
                        文本生成模型
                      </h4>
                      <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                        <div className="grid gap-1">
                          <Label className="text-xs text-zinc-500">提供商</Label>
                          <select
                            value={siteConfig.ai_text_provider || ''}
                            onChange={(e) => setSiteConfig({ ...siteConfig, ai_text_provider: e.target.value })}
                            className="w-full rounded-md bg-zinc-800 border border-zinc-700 text-white px-3 py-1.5 text-sm"
                          >
                            <option value="">使用默认</option>
                            <option value="openai">OpenAI</option>
                            <option value="zhipu">智谱AI</option>
                            <option value="deepseek">DeepSeek</option>
                            <option value="doubao">豆包</option>
                            <option value="wenxin">文心一言</option>
                            <option value="custom">自定义</option>
                          </select>
                        </div>
                        <div className="grid gap-1">
                          <Label className="text-xs text-zinc-500">模型名称</Label>
                          <Input
                            value={siteConfig.ai_text_model || ''}
                            onChange={(e) => setSiteConfig({ ...siteConfig, ai_text_model: e.target.value })}
                            placeholder="默认模型"
                            className="bg-zinc-800 border-zinc-700 text-white text-sm h-8"
                          />
                        </div>
                        <div className="grid gap-1">
                          <Label className="text-xs text-zinc-500">API Key</Label>
                          <Input
                            type="password"
                            value={siteConfig.ai_text_api_key || ''}
                            onChange={(e) => setSiteConfig({ ...siteConfig, ai_text_api_key: e.target.value })}
                            placeholder="默认Key"
                            className="bg-zinc-800 border-zinc-700 text-white text-sm h-8"
                          />
                        </div>
                        {siteConfig.ai_text_provider === 'custom' && (
                          <div className="grid gap-1">
                            <Label className="text-xs text-zinc-500">Base URL</Label>
                            <Input
                              value={siteConfig.ai_text_base_url || ''}
                              onChange={(e) => setSiteConfig({ ...siteConfig, ai_text_base_url: e.target.value })}
                              placeholder="https://..."
                              className="bg-zinc-800 border-zinc-700 text-white text-sm h-8"
                            />
                          </div>
                        )}
                      </div>
                    </div>

                    {/* Image Model Config */}
                    <div className="p-4 rounded-lg bg-zinc-800/40 space-y-3 mb-4">
                      <h4 className="text-sm font-medium text-zinc-200 flex items-center gap-2">
                        <ImageIcon className="h-4 w-4 text-purple-400" />
                        图像生成模型
                      </h4>
                      <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                        <div className="grid gap-1">
                          <Label className="text-xs text-zinc-500">提供商</Label>
                          <select
                            value={siteConfig.ai_image_provider || ''}
                            onChange={(e) => setSiteConfig({ ...siteConfig, ai_image_provider: e.target.value })}
                            className="w-full rounded-md bg-zinc-800 border border-zinc-700 text-white px-3 py-1.5 text-sm"
                          >
                            <option value="">使用默认</option>
                            <option value="openai">OpenAI</option>
                            <option value="zhipu">智谱AI</option>
                            <option value="deepseek">DeepSeek</option>
                            <option value="doubao">豆包</option>
                            <option value="wenxin">文心一言</option>
                            <option value="custom">自定义</option>
                          </select>
                        </div>
                        <div className="grid gap-1">
                          <Label className="text-xs text-zinc-500">模型名称</Label>
                          <Input
                            value={siteConfig.ai_image_model || ''}
                            onChange={(e) => setSiteConfig({ ...siteConfig, ai_image_model: e.target.value })}
                            placeholder="例如：dall-e-3, cogview-3"
                            className="bg-zinc-800 border-zinc-700 text-white text-sm h-8"
                          />
                        </div>
                        <div className="grid gap-1">
                          <Label className="text-xs text-zinc-500">API Key</Label>
                          <Input
                            type="password"
                            value={siteConfig.ai_image_api_key || ''}
                            onChange={(e) => setSiteConfig({ ...siteConfig, ai_image_api_key: e.target.value })}
                            placeholder="默认Key"
                            className="bg-zinc-800 border-zinc-700 text-white text-sm h-8"
                          />
                        </div>
                        {siteConfig.ai_image_provider === 'custom' && (
                          <div className="grid gap-1">
                            <Label className="text-xs text-zinc-500">Base URL</Label>
                            <Input
                              value={siteConfig.ai_image_base_url || ''}
                              onChange={(e) => setSiteConfig({ ...siteConfig, ai_image_base_url: e.target.value })}
                              placeholder="https://..."
                              className="bg-zinc-800 border-zinc-700 text-white text-sm h-8"
                            />
                          </div>
                        )}
                      </div>
                    </div>

                    {/* Vision Model Config */}
                    <div className="p-4 rounded-lg bg-zinc-800/40 space-y-3 mb-4">
                      <h4 className="text-sm font-medium text-zinc-200 flex items-center gap-2">
                        <Eye className="h-4 w-4 text-cyan-400" />
                        视觉理解模型
                      </h4>
                      <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                        <div className="grid gap-1">
                          <Label className="text-xs text-zinc-500">提供商</Label>
                          <select
                            value={siteConfig.ai_vision_provider || ''}
                            onChange={(e) => setSiteConfig({ ...siteConfig, ai_vision_provider: e.target.value })}
                            className="w-full rounded-md bg-zinc-800 border border-zinc-700 text-white px-3 py-1.5 text-sm"
                          >
                            <option value="">使用默认</option>
                            <option value="openai">OpenAI</option>
                            <option value="zhipu">智谱AI</option>
                            <option value="deepseek">DeepSeek</option>
                            <option value="doubao">豆包</option>
                            <option value="wenxin">文心一言</option>
                            <option value="custom">自定义</option>
                          </select>
                        </div>
                        <div className="grid gap-1">
                          <Label className="text-xs text-zinc-500">模型名称</Label>
                          <Input
                            value={siteConfig.ai_vision_model || ''}
                            onChange={(e) => setSiteConfig({ ...siteConfig, ai_vision_model: e.target.value })}
                            placeholder="例如：gpt-4o, glm-4v"
                            className="bg-zinc-800 border-zinc-700 text-white text-sm h-8"
                          />
                        </div>
                        <div className="grid gap-1">
                          <Label className="text-xs text-zinc-500">API Key</Label>
                          <Input
                            type="password"
                            value={siteConfig.ai_vision_api_key || ''}
                            onChange={(e) => setSiteConfig({ ...siteConfig, ai_vision_api_key: e.target.value })}
                            placeholder="默认Key"
                            className="bg-zinc-800 border-zinc-700 text-white text-sm h-8"
                          />
                        </div>
                        {siteConfig.ai_vision_provider === 'custom' && (
                          <div className="grid gap-1">
                            <Label className="text-xs text-zinc-500">Base URL</Label>
                            <Input
                              value={siteConfig.ai_vision_base_url || ''}
                              onChange={(e) => setSiteConfig({ ...siteConfig, ai_vision_base_url: e.target.value })}
                              placeholder="https://..."
                              className="bg-zinc-800 border-zinc-700 text-white text-sm h-8"
                            />
                          </div>
                        )}
                      </div>
                    </div>

                    {/* Speech Model Config */}
                    <div className="p-4 rounded-lg bg-zinc-800/40 space-y-3 mb-4">
                      <h4 className="text-sm font-medium text-zinc-200 flex items-center gap-2">
                        <Code2 className="h-4 w-4 text-amber-400" />
                        语音模型
                      </h4>
                      <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                        <div className="grid gap-1">
                          <Label className="text-xs text-zinc-500">提供商</Label>
                          <select
                            value={siteConfig.ai_speech_provider || ''}
                            onChange={(e) => setSiteConfig({ ...siteConfig, ai_speech_provider: e.target.value })}
                            className="w-full rounded-md bg-zinc-800 border border-zinc-700 text-white px-3 py-1.5 text-sm"
                          >
                            <option value="">使用默认</option>
                            <option value="openai">OpenAI</option>
                            <option value="zhipu">智谱AI</option>
                            <option value="deepseek">DeepSeek</option>
                            <option value="doubao">豆包</option>
                            <option value="wenxin">文心一言</option>
                            <option value="custom">自定义</option>
                          </select>
                        </div>
                        <div className="grid gap-1">
                          <Label className="text-xs text-zinc-500">模型名称</Label>
                          <Input
                            value={siteConfig.ai_speech_model || ''}
                            onChange={(e) => setSiteConfig({ ...siteConfig, ai_speech_model: e.target.value })}
                            placeholder="例如：tts-1, whisper-1"
                            className="bg-zinc-800 border-zinc-700 text-white text-sm h-8"
                          />
                        </div>
                        <div className="grid gap-1">
                          <Label className="text-xs text-zinc-500">API Key</Label>
                          <Input
                            type="password"
                            value={siteConfig.ai_speech_api_key || ''}
                            onChange={(e) => setSiteConfig({ ...siteConfig, ai_speech_api_key: e.target.value })}
                            placeholder="默认Key"
                            className="bg-zinc-800 border-zinc-700 text-white text-sm h-8"
                          />
                        </div>
                        {siteConfig.ai_speech_provider === 'custom' && (
                          <div className="grid gap-1">
                            <Label className="text-xs text-zinc-500">Base URL</Label>
                            <Input
                              value={siteConfig.ai_speech_base_url || ''}
                              onChange={(e) => setSiteConfig({ ...siteConfig, ai_speech_base_url: e.target.value })}
                              placeholder="https://..."
                              className="bg-zinc-800 border-zinc-700 text-white text-sm h-8"
                            />
                          </div>
                        )}
                      </div>
                    </div>
                  </div>

                  <div className="border-t border-zinc-800 pt-6">
                    <h3 className="text-sm font-semibold text-emerald-400 mb-4 flex items-center gap-2">
                      <Zap className="h-4 w-4" />
                      生成参数
                    </h3>
                    <div className="space-y-5">
                      {/* Temperature */}
                      <div className="grid gap-1.5 max-w-lg">
                        <Label className="text-zinc-300 flex items-center gap-2">
                          <Zap className="h-3.5 w-3.5 text-zinc-500" />
                          Temperature (创造性)
                        </Label>
                        <div className="flex items-center gap-4">
                          <Slider
                            value={[parseFloat(siteConfig.ai_temperature || '0.7')]}
                            onValueChange={([v]) => setSiteConfig({ ...siteConfig, ai_temperature: v.toString() })}
                            min={0}
                            max={2}
                            step={0.1}
                            className="flex-1"
                          />
                          <span className="text-sm text-zinc-300 w-10 text-right">{siteConfig.ai_temperature || '0.7'}</span>
                        </div>
                        <p className="text-xs text-zinc-500">值越高，回答越有创造性；值越低，回答越精确保守</p>
                      </div>

                      {/* Max Tokens */}
                      <div className="grid gap-1.5 max-w-lg">
                        <Label className="text-zinc-300 flex items-center gap-2">
                          <Hash className="h-3.5 w-3.5 text-zinc-500" />
                          Max Tokens (最大输出长度)
                        </Label>
                        <Input
                          type="number"
                          value={siteConfig.ai_max_tokens || '2048'}
                          onChange={(e) => setSiteConfig({ ...siteConfig, ai_max_tokens: e.target.value })}
                          placeholder="2048"
                          className="bg-zinc-800 border-zinc-700 text-white"
                        />
                        <p className="text-xs text-zinc-500">单次回复的最大token数量，推荐1024-4096</p>
                      </div>

                      {/* System Prompt */}
                      <div className="grid gap-1.5 max-w-lg">
                        <Label className="text-zinc-300 flex items-center gap-2">
                          <FileCode className="h-3.5 w-3.5 text-zinc-500" />
                          系统提示词
                        </Label>
                        <Textarea
                          value={siteConfig.ai_system_prompt || ''}
                          onChange={(e) => setSiteConfig({ ...siteConfig, ai_system_prompt: e.target.value })}
                          placeholder="你是一个智能助手，帮助用户解答问题。请用中文回答。"
                          rows={3}
                          className="bg-zinc-800 border-zinc-700 text-white"
                        />
                        <p className="text-xs text-zinc-500">AI助手的基础行为指令，所有对话都会携带此提示</p>
                      </div>
                    </div>
                  </div>

                  {/* Info box */}
                  <div className="p-3 rounded-lg bg-emerald-500/5 border border-emerald-500/20">
                    <div className="flex items-start gap-2">
                      <Sparkles className="h-4 w-4 text-emerald-400 mt-0.5 shrink-0" />
                      <div className="text-xs text-zinc-400">
                        <p className="font-medium text-emerald-400 mb-1">统一配置说明</p>
                        <p>此处的AI配置将在AI助手页面和文章编辑器的AI功能中全局生效。支持为文本生成、图像生成、视觉理解、语音等用途分别指定不同的提供商、模型和API Key。各用途留空的字段将使用上方默认配置。</p>
                      </div>
                    </div>
                  </div>

                  <div className="pt-4 border-t border-zinc-800 flex items-center gap-4">
                    <Button
                      onClick={saveSiteConfig}
                      disabled={configLoading}
                      className="gap-2 bg-emerald-600 hover:bg-emerald-700 text-white"
                    >
                      {configLoading ? <Loader2 className="h-4 w-4 animate-spin" /> : <Save className="h-4 w-4" />}
                      保存AI配置
                    </Button>
                    {lastSaved && (
                      <span className="text-xs text-zinc-500">
                        上次保存: {lastSaved.toLocaleTimeString('zh-CN')}
                      </span>
                    )}
                  </div>
                </CardContent>
              </Card>
            </motion.div>
          </TabsContent>

          {/* Announcements Tab */}
          <TabsContent value="announcements">
            <motion.div initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} className="space-y-6">
              <AnnouncementManager />
            </motion.div>
          </TabsContent>
        </Tabs>
      </div>
    </AdminLayoutInner>
  );
}

// Inline SVG icons for components not in lucide-react
function BugIcon({ className }: { className?: string }) {
  return (
    <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" className={className}>
      <path d="m8 2 1.88 1.88M14.12 3.88 16 2M9 7.13v-1a3.003 3.003 0 1 1 6 0v1" /><path d="M12 20c-3.3 0-6-2.7-6-6v-3a4 4 0 0 1 4-4h4a4 4 0 0 1 4 4v3c0 3.3-2.7 6-6 6" /><path d="M12 20v-9" /><path d="M6.53 9C4.6 8.8 3 7.1 3 5" /><path d="M6 13H2" /><path d="M3 21c0-2.1 1.7-3.9 3.8-4" /><path d="M20.97 5c0 2.1-1.6 3.8-3.5 4" /><path d="M22 13h-4" /><path d="M17.2 17c2.1.1 3.8 1.9 3.8 4" />
    </svg>
  );
}
