'use client';

import { useState, useEffect, Suspense } from 'react';
import { signIn } from 'next-auth/react';
import { useRouter, useSearchParams } from 'next/navigation';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Checkbox } from '@/components/ui/checkbox';
import { motion, AnimatePresence } from 'framer-motion';
import { Lock, User, AlertCircle, Loader2, Eye, EyeOff, Clock, WifiOff, ArrowLeft, UserPlus } from 'lucide-react';
import { SiteHeader } from '@/components/preview/site-header';
import { SiteFooter } from '@/components/preview/site-footer';

export default function UserLoginPage() {
  return (
    <Suspense fallback={
      <div className="min-h-screen flex flex-col bg-background">
        <SiteHeader />
        <div className="flex-1 flex items-center justify-center">
          <div className="animate-spin w-10 h-10 border-2 border-emerald-500 border-t-transparent rounded-full" />
        </div>
        <SiteFooter />
      </div>
    }>
      <UserLoginContent />
    </Suspense>
  );
}

function UserLoginContent() {
  const [username, setUsername] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [rememberMe, setRememberMe] = useState(false);
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);
  const [loginReason, setLoginReason] = useState<string | null>(null);
  const [mounted, setMounted] = useState(false);
  const [siteName, setSiteName] = useState('智领科技');
  const router = useRouter();
  const searchParams = useSearchParams();

  useEffect(() => {
    setMounted(true);
    try {
      const savedUsername = localStorage.getItem('cms_user_username');
      const savedRememberMe = localStorage.getItem('cms_user_remember_me');
      if (savedUsername && savedRememberMe === 'true') {
        setUsername(savedUsername);
        setRememberMe(true);
      }
    } catch { /* ignore */ }
  }, []);

  useEffect(() => {
    const reason = searchParams.get('reason');
    const errorParam = searchParams.get('error');
    const callbackUrl = searchParams.get('callbackUrl');

    if (reason === 'idle') {
      setLoginReason('由于长时间未操作，会话已过期，请重新登录');
    } else if (reason === 'expired') {
      setLoginReason('登录会话已过期，请重新登录');
    } else if (callbackUrl) {
      setLoginReason('请先登录后继续操作');
    }

    if (errorParam) {
      switch (errorParam) {
        case 'SessionRequired':
          setLoginReason('请先登录后再访问该页面');
          break;
        case 'Configuration':
          setError('系统配置错误，请联系管理员');
          break;
        default:
          setError('登录过程中发生错误，请重试');
      }
    }
  }, [searchParams]);

  // Load site name
  useEffect(() => {
    async function loadConfig() {
      try {
        const res = await fetch('/api/site-config');
        if (res.ok) {
          const data = await res.json();
          if (data.site_name) setSiteName(data.site_name);
        }
      } catch { /* ignore */ }
    }
    loadConfig();
  }, []);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');

    if (!username.trim() || !password.trim()) {
      setError('请输入用户名和密码');
      return;
    }

    setLoading(true);

    try {
      const callbackUrl = searchParams.get('callbackUrl') || '/user';

      // Pre-check credentials so we can show meaningful Chinese error
      // messages (NextAuth v4 collapses credentials errors client-side).
      // If the check endpoint itself is unreachable, fall through to signIn.
      try {
        const check = await fetch('/api/auth/check-credentials', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ username, password }),
        });
        if (check.ok) {
          const data = await check.json();
          if (!data.ok) {
            setError(data.error || '用户名或密码错误');
            return;
          }
        }
      } catch {
        // Fall through to signIn as a fallback
      }

      const result = await signIn('credentials', {
        username,
        password,
        rememberMe: rememberMe ? 'true' : 'false',
        redirect: false,
        callbackUrl,
      });

      if (result?.error) {
        setError(result.error || '用户名或密码错误');
      } else if (result?.ok) {
        try {
          if (rememberMe) {
            localStorage.setItem('cms_user_username', username);
            localStorage.setItem('cms_user_remember_me', 'true');
          } else {
            localStorage.removeItem('cms_user_username');
            localStorage.removeItem('cms_user_remember_me');
          }
        } catch { /* ignore */ }
        window.location.href = callbackUrl;
      } else {
        setError('登录响应异常，请检查网络连接后重试');
      }
    } catch {
      setError('登录失败，请稍后重试');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen flex flex-col bg-background">
      <SiteHeader />

      <main className="flex-1 flex items-center justify-center py-12 px-4">
        {/* Background decoration */}
        <div className="absolute inset-0 overflow-hidden pointer-events-none">
          <div className="absolute -top-40 -right-40 w-80 h-80 bg-emerald-500/5 dark:bg-emerald-500/10 rounded-full blur-3xl" />
          <div className="absolute -bottom-40 -left-40 w-96 h-96 bg-teal-500/5 dark:bg-teal-500/5 rounded-full blur-3xl" />
          <div className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 w-[600px] h-[600px] bg-emerald-500/3 dark:bg-emerald-500/5 rounded-full blur-3xl" />
        </div>

        <motion.div
          initial={{ opacity: 0, y: 20, scale: 0.98 }}
          animate={{ opacity: 1, y: 0, scale: 1 }}
          transition={{ duration: 0.5 }}
          className="relative w-full max-w-md"
        >
          <div className="bg-card/80 backdrop-blur-xl border border-border/60 rounded-2xl p-6 md:p-8 shadow-xl">
            {/* Back button */}
            <button
              onClick={() => router.back()}
              className="flex items-center gap-1.5 text-sm text-muted-foreground hover:text-foreground transition-colors mb-6"
            >
              <ArrowLeft className="h-4 w-4" />
              返回
            </button>

            {/* Logo & Title */}
            <div className="flex flex-col items-center mb-6 md:mb-8">
              <div className="w-14 h-14 md:w-16 md:h-16 rounded-2xl bg-gradient-to-br from-emerald-500 to-teal-600 flex items-center justify-center mb-4 shadow-lg shadow-emerald-500/20">
                <User className="h-7 w-7 md:h-8 md:w-8 text-white" />
              </div>
              <h1 className="text-xl md:text-2xl font-bold">欢迎回来</h1>
              <p className="text-muted-foreground text-sm mt-1">登录您的{siteName}账号</p>
            </div>

            {/* Session expired notice */}
            <AnimatePresence>
              {loginReason && (
                <motion.div
                  initial={{ opacity: 0, y: -10 }}
                  animate={{ opacity: 1, y: 0 }}
                  exit={{ opacity: 0, y: -10 }}
                  className="flex items-start gap-2 p-3 mb-4 rounded-lg bg-amber-50 dark:bg-amber-500/10 border border-amber-200 dark:border-amber-500/20 text-amber-700 dark:text-amber-400 text-sm"
                >
                  <Clock className="h-4 w-4 shrink-0 mt-0.5" />
                  <span>{loginReason}</span>
                </motion.div>
              )}
            </AnimatePresence>

            {/* Error message */}
            <AnimatePresence>
              {error && (
                <motion.div
                  initial={{ opacity: 0, y: -10 }}
                  animate={{ opacity: 1, y: 0 }}
                  exit={{ opacity: 0, y: -10 }}
                  className="flex items-start gap-2 p-3 mb-4 rounded-lg bg-red-50 dark:bg-red-500/10 border border-red-200 dark:border-red-500/20 text-red-700 dark:text-red-400 text-sm"
                >
                  <AlertCircle className="h-4 w-4 shrink-0 mt-0.5" />
                  <span>{error}</span>
                </motion.div>
              )}
            </AnimatePresence>

            {/* Login form */}
            <form onSubmit={handleSubmit} className="space-y-5">
              <div className="space-y-2">
                <Label className="text-sm">用户名</Label>
                <div className="relative">
                  <User className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
                  <Input
                    value={username}
                    onChange={(e) => setUsername(e.target.value)}
                    placeholder="请输入用户名"
                    className="pl-10"
                    autoComplete="username"
                    required
                  />
                </div>
              </div>

              <div className="space-y-2">
                <Label className="text-sm">密码</Label>
                <div className="relative">
                  <Lock className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
                  <Input
                    type={showPassword ? 'text' : 'password'}
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    placeholder="请输入密码"
                    className="pl-10 pr-10"
                    autoComplete="current-password"
                    required
                  />
                  <button
                    type="button"
                    onClick={() => setShowPassword(!showPassword)}
                    className="absolute right-3 top-1/2 -translate-y-1/2 text-muted-foreground hover:text-foreground transition-colors"
                  >
                    {showPassword ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
                  </button>
                </div>
              </div>

              {/* Remember me & forgot password */}
              <div className="flex items-center justify-between">
                <div className="flex items-center space-x-2">
                  <Checkbox
                    id="remember-me"
                    checked={rememberMe}
                    onCheckedChange={(checked) => setRememberMe(checked === true)}
                  />
                  <Label
                    htmlFor="remember-me"
                    className="text-muted-foreground text-sm cursor-pointer select-none"
                  >
                    记住我
                  </Label>
                </div>
                <a
                  href="/admin/login"
                  className="text-sm text-emerald-600 dark:text-emerald-400 hover:underline"
                >
                  管理员登录
                </a>
              </div>

              <Button
                type="submit"
                disabled={loading}
                className="w-full bg-gradient-to-r from-emerald-600 to-teal-600 hover:from-emerald-700 hover:to-teal-700 text-white h-11 text-base font-semibold shadow-lg shadow-emerald-500/20"
              >
                {loading ? (
                  <>
                    <Loader2 className="h-4 w-4 mr-2 animate-spin" />
                    登录中...
                  </>
                ) : (
                  <>
                    <Lock className="h-4 w-4 mr-2" />
                    登录
                  </>
                )}
              </Button>
            </form>

            {/* Register link */}
            <div className="mt-6 text-center">
              <p className="text-muted-foreground text-sm">
                还没有账号？{' '}
                <a
                  href="/register"
                  className="text-emerald-600 dark:text-emerald-400 hover:text-emerald-700 dark:hover:text-emerald-300 font-medium transition-colors"
                >
                  注册账号
                </a>
              </p>
            </div>
          </div>
        </motion.div>
      </main>

      <SiteFooter />
    </div>
  );
}
