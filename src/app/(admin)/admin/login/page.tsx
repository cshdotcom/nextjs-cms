'use client';

import { useState, useEffect, useCallback, Suspense } from 'react';
import { signIn } from 'next-auth/react';
import { useRouter, useSearchParams } from 'next/navigation';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Checkbox } from '@/components/ui/checkbox';
import { motion, AnimatePresence } from 'framer-motion';
import { Lock, User, AlertCircle, Loader2, Eye, EyeOff, ShieldAlert, Clock, WifiOff, Info } from 'lucide-react';

export default function AdminLoginPage() {
  return (
    <Suspense fallback={
      <div className="min-h-screen flex items-center justify-center bg-gradient-to-br from-zinc-900 via-zinc-800 to-zinc-900 p-4">
        <div className="animate-spin w-10 h-10 border-2 border-emerald-500 border-t-transparent rounded-full" />
      </div>
    }>
      <AdminLoginContent />
    </Suspense>
  );
}

function AdminLoginContent() {
  const [username, setUsername] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [rememberMe, setRememberMe] = useState(false);
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);
  const [loginReason, setLoginReason] = useState<string | null>(null);
  const [lockoutRemaining, setLockoutRemaining] = useState<number>(0);
  const [isNetworkError, setIsNetworkError] = useState(false);
  const [attemptCount, setAttemptCount] = useState(0);
  const [showDebugInfo, setShowDebugInfo] = useState(false);
  const [debugInfo, setDebugInfo] = useState<{ dbAccessible: boolean; adminExists: boolean; nextauthUrl: string } | null>(null);
  const [mounted, setMounted] = useState(false);
  const router = useRouter();
  const searchParams = useSearchParams();

  // Lockout countdown timer
  useEffect(() => {
    if (lockoutRemaining <= 0) return;

    const timer = setInterval(() => {
      setLockoutRemaining((prev) => {
        if (prev <= 1000) {
          clearInterval(timer);
          return 0;
        }
        return prev - 1000;
      });
    }, 1000);

    return () => clearInterval(timer);
  }, [lockoutRemaining]);

  // Load saved username from localStorage on mount
  useEffect(() => {
    setMounted(true);
    try {
      const savedUsername = localStorage.getItem('cms_admin_username');
      const savedRememberMe = localStorage.getItem('cms_admin_remember_me');
      if (savedUsername && savedRememberMe === 'true') {
        setUsername(savedUsername);
        setRememberMe(true);
      }
    } catch {
      // localStorage not available
    }
  }, []);

  useEffect(() => {
    const reason = searchParams.get('reason');
    const errorParam = searchParams.get('error');
    const callbackUrl = searchParams.get('callbackUrl');

    if (reason === 'idle') {
      setLoginReason('由于长时间未操作，会话已自动过期，请重新登录');
    } else if (reason === 'expired') {
      setLoginReason('登录会话已过期，请重新登录');
    }

    // Handle NextAuth error params
    if (errorParam) {
      switch (errorParam) {
        case 'SessionRequired':
          setLoginReason('请先登录后再访问管理后台');
          break;
        case 'Configuration':
          setError('系统配置错误，请联系管理员');
          break;
        default:
          setError('登录过程中发生错误，请重试');
      }
    }

    if (callbackUrl) {
      // Store the callback URL for redirect after login
    }
  }, [searchParams]);

  // Fetch debug info
  const fetchDebugInfo = useCallback(async () => {
    try {
      const res = await fetch('/api/auth/status');
      if (res.ok) {
        const data = await res.json();
        setDebugInfo(data);
      }
    } catch {
      // Silently fail
    }
  }, []);

  useEffect(() => {
    if (showDebugInfo) {
      fetchDebugInfo();
    }
  }, [showDebugInfo, fetchDebugInfo]);

  const formatLockdownTime = (ms: number): string => {
    const totalSeconds = Math.ceil(ms / 1000);
    const minutes = Math.floor(totalSeconds / 60);
    const seconds = totalSeconds % 60;
    return `${minutes}分${seconds.toString().padStart(2, '0')}秒`;
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    setIsNetworkError(false);

    if (!username.trim() || !password.trim()) {
      setError('请输入用户名和密码');
      return;
    }

    if (password.length < 6) {
      setError('密码长度至少6位');
      return;
    }

    if (lockoutRemaining > 0) {
      setError(`账号已被锁定，请${formatLockdownTime(lockoutRemaining)}后重试`);
      return;
    }

    setLoading(true);

    try {
      const callbackUrl = searchParams.get('callbackUrl') || '/admin';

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
            if (data.locked) {
              setLockoutRemaining(15 * 60 * 1000);
              setAttemptCount(5);
            } else if (typeof data.attemptsLeft === 'number') {
              setAttemptCount(5 - data.attemptsLeft);
            }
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
        // Parse the error for lockout information
        const errorMsg = result.error;

        if (errorMsg.includes('尝试次数过多') || errorMsg.includes('锁定')) {
          // Account is locked, start countdown (15 minutes)
          setLockoutRemaining(15 * 60 * 1000);
          setAttemptCount(5);
          setError(errorMsg);
        } else if (errorMsg.includes('还剩')) {
          // Near lockout warning
          const match = errorMsg.match(/还剩(\d+)次/);
          if (match) {
            setAttemptCount(5 - parseInt(match[1]));
          }
          setError(errorMsg);
        } else {
          setAttemptCount((prev) => prev + 1);
          setError(errorMsg || '用户名或密码错误');
        }
      } else if (result?.ok) {
        // Successful login - persist username for "remember me"
        try {
          if (rememberMe) {
            localStorage.setItem('cms_admin_username', username);
            localStorage.setItem('cms_admin_remember_me', 'true');
          } else {
            localStorage.removeItem('cms_admin_username');
            localStorage.removeItem('cms_admin_remember_me');
          }
        } catch {
          // localStorage not available
        }
        // Redirect to callback URL
        // Use window.location for a full page reload to ensure session is fresh
        window.location.href = callbackUrl;
      } else {
        // Unknown result - could be a network issue
        setIsNetworkError(true);
        setError('登录响应异常，请检查网络连接后重试');
      }
    } catch (err) {
      setIsNetworkError(true);
      if (err instanceof TypeError && err.message.includes('fetch')) {
        setError('网络连接失败，请检查您的网络连接');
      } else {
        setError('登录失败，请稍后重试');
      }
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen flex items-center justify-center bg-gradient-to-br from-zinc-900 via-zinc-800 to-zinc-900 p-4">
      {/* Background decoration */}
      <div className="absolute inset-0 overflow-hidden pointer-events-none">
        <div className="absolute -top-40 -right-40 w-80 h-80 bg-emerald-500/10 rounded-full blur-3xl" />
        <div className="absolute -bottom-40 -left-40 w-96 h-96 bg-teal-500/5 rounded-full blur-3xl" />
      </div>

      <motion.div
        initial={{ opacity: 0, y: 20, scale: 0.95 }}
        animate={{ opacity: 1, y: 0, scale: 1 }}
        transition={{ duration: 0.5 }}
        className="relative w-full max-w-md"
      >
        <div className="bg-zinc-900/80 backdrop-blur-xl border border-zinc-700/50 rounded-2xl p-6 md:p-8 shadow-2xl">
          {/* Logo */}
          <div className="flex flex-col items-center mb-6 md:mb-8">
            <div className="w-12 h-12 md:w-14 md:h-14 rounded-xl bg-gradient-to-br from-emerald-500 to-teal-600 flex items-center justify-center mb-4 shadow-lg shadow-emerald-500/20">
              <Lock className="h-6 w-6 md:h-7 md:w-7 text-white" />
            </div>
            <h1 className="text-xl md:text-2xl font-bold text-white">管理后台</h1>
            <p className="text-zinc-400 text-sm mt-1">请输入管理员账号登录</p>
          </div>

          {/* Session expired notice */}
          <AnimatePresence>
            {loginReason && (
              <motion.div
                initial={{ opacity: 0, y: -10 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: -10 }}
                className="flex items-start gap-2 p-3 mb-4 rounded-lg bg-amber-500/10 border border-amber-500/20 text-amber-400 text-sm"
              >
                <Clock className="h-4 w-4 shrink-0 mt-0.5" />
                <span>{loginReason}</span>
              </motion.div>
            )}
          </AnimatePresence>

          {/* Lockout warning */}
          <AnimatePresence>
            {lockoutRemaining > 0 && (
              <motion.div
                initial={{ opacity: 0, y: -10 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: -10 }}
                className="flex items-start gap-2 p-3 mb-4 rounded-lg bg-red-500/10 border border-red-500/30 text-red-400 text-sm"
              >
                <ShieldAlert className="h-4 w-4 shrink-0 mt-0.5" />
                <div>
                  <p className="font-medium">账号已被临时锁定</p>
                  <p className="text-red-400/80 mt-1">
                    剩余锁定时间: <span className="font-mono font-bold">{formatLockdownTime(lockoutRemaining)}</span>
                  </p>
                  <p className="text-red-400/60 text-xs mt-1">
                    由于连续{MAX_LOGIN_ATTEMPTS_DISPLAY}次登录失败，为保护账号安全，请等待锁定解除后重试
                  </p>
                </div>
              </motion.div>
            )}
          </AnimatePresence>

          {/* Error message */}
          <AnimatePresence>
            {error && lockoutRemaining <= 0 && (
              <motion.div
                initial={{ opacity: 0, y: -10 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: -10 }}
                className="flex items-start gap-2 p-3 mb-4 rounded-lg bg-red-500/10 border border-red-500/20 text-red-400 text-sm"
              >
                {isNetworkError ? (
                  <WifiOff className="h-4 w-4 shrink-0 mt-0.5" />
                ) : (
                  <AlertCircle className="h-4 w-4 shrink-0 mt-0.5" />
                )}
                <div>
                  <span>{error}</span>
                  {attemptCount >= 3 && attemptCount < 5 && (
                    <p className="text-red-400/60 text-xs mt-1">
                      多次登录失败将导致账号被临时锁定
                    </p>
                  )}
                </div>
              </motion.div>
            )}
          </AnimatePresence>

          {/* Login form */}
          <form onSubmit={handleSubmit} className="space-y-5">
            <div className="space-y-2">
              <Label className="text-zinc-300 text-sm">用户名</Label>
              <div className="relative">
                <User className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-zinc-500" />
                <Input
                  value={username}
                  onChange={(e) => setUsername(e.target.value)}
                  placeholder="请输入用户名"
                  className="pl-10 bg-zinc-800/50 border-zinc-700 text-white placeholder:text-zinc-500 focus:border-emerald-500"
                  autoComplete="username"
                  disabled={lockoutRemaining > 0}
                  required
                />
              </div>
            </div>

            <div className="space-y-2">
              <Label className="text-zinc-300 text-sm">密码</Label>
              <div className="relative">
                <Lock className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-zinc-500" />
                <Input
                  type={showPassword ? 'text' : 'password'}
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder="请输入密码"
                  className="pl-10 pr-10 bg-zinc-800/50 border-zinc-700 text-white placeholder:text-zinc-500 focus:border-emerald-500"
                  autoComplete="current-password"
                  disabled={lockoutRemaining > 0}
                  required
                />
                <button
                  type="button"
                  onClick={() => setShowPassword(!showPassword)}
                  className="absolute right-3 top-1/2 -translate-y-1/2 text-zinc-500 hover:text-zinc-300"
                >
                  {showPassword ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
                </button>
              </div>
            </div>

            {/* Remember me checkbox */}
            <div className="flex items-center justify-between">
              <div className="flex items-center space-x-2">
                <Checkbox
                  id="remember-me"
                  checked={rememberMe}
                  onCheckedChange={(checked) => setRememberMe(checked === true)}
                  className="border-zinc-600 data-[state=checked]:bg-emerald-600 data-[state=checked]:border-emerald-600"
                />
                <Label
                  htmlFor="remember-me"
                  className="text-zinc-400 text-sm cursor-pointer select-none"
                >
                  记住我（30天内免登录）
                </Label>
              </div>
            </div>

            <Button
              type="submit"
              disabled={loading || lockoutRemaining > 0}
              className="w-full bg-gradient-to-r from-emerald-600 to-teal-600 hover:from-emerald-700 hover:to-teal-700 text-white h-11 text-base font-semibold shadow-lg shadow-emerald-500/20 disabled:opacity-50 disabled:cursor-not-allowed"
            >
              {loading ? (
                <>
                  <Loader2 className="h-4 w-4 mr-2 animate-spin" />
                  登录中...
                </>
              ) : lockoutRemaining > 0 ? (
                <>
                  <ShieldAlert className="h-4 w-4 mr-2" />
                  账号已锁定
                </>
              ) : (
                <>
                  <ShieldAlert className="h-4 w-4 mr-2" />
                  安全登录
                </>
              )}
            </Button>
          </form>

          {/* Debug toggle */}
          <div className="mt-4 flex justify-center">
            <button
              type="button"
              onClick={() => setShowDebugInfo(!showDebugInfo)}
              className="text-zinc-600 hover:text-zinc-400 text-xs flex items-center gap-1 transition-colors"
            >
              <Info className="h-3 w-3" />
              登录诊断
            </button>
          </div>

          {/* Debug info panel */}
          <AnimatePresence>
            {showDebugInfo && (
              <motion.div
                initial={{ opacity: 0, height: 0 }}
                animate={{ opacity: 1, height: 'auto' }}
                exit={{ opacity: 0, height: 0 }}
                className="overflow-hidden"
              >
                <div className="mt-2 p-3 rounded-lg bg-zinc-800/50 border border-zinc-700/50 text-xs space-y-1.5">
                  <p className="text-zinc-400 font-medium mb-2">系统诊断信息</p>
                  {debugInfo ? (
                    <>
                      <div className="flex items-center justify-between">
                        <span className="text-zinc-500">数据库连接</span>
                        <span className={debugInfo.dbAccessible ? 'text-emerald-400' : 'text-red-400'}>
                          {debugInfo.dbAccessible ? '✓ 正常' : '✗ 异常'}
                        </span>
                      </div>
                      <div className="flex items-center justify-between">
                        <span className="text-zinc-500">管理员账户</span>
                        <span className={debugInfo.adminExists ? 'text-emerald-400' : 'text-red-400'}>
                          {debugInfo.adminExists ? '✓ 存在' : '✗ 不存在'}
                        </span>
                      </div>
                      <div className="flex items-center justify-between">
                        <span className="text-zinc-500">认证URL</span>
                        <span className="text-zinc-400 font-mono text-[10px]">{debugInfo.nextauthUrl}</span>
                      </div>
                    </>
                  ) : (
                    <p className="text-zinc-500">加载中...</p>
                  )}
                </div>
              </motion.div>
            )}
          </AnimatePresence>

          <div className="mt-4 text-center">
            <p className="text-zinc-500 text-xs">
              默认账号: admin / admin123
            </p>
            <p className="text-zinc-600 text-[10px] mt-1">
              {rememberMe ? '记住我: 30天内免登录' : '会话超时: 30分钟无操作自动登出'} | 登录锁定: 5次失败后锁定15分钟
            </p>
            <p className="text-zinc-400 text-sm mt-3">
              还没有账号？{' '}
              <a
                href="/admin/register"
                className="text-emerald-400 hover:text-emerald-300 font-medium transition-colors"
              >
                注册账号
              </a>
            </p>
          </div>
        </div>
      </motion.div>
    </div>
  );
}

const MAX_LOGIN_ATTEMPTS_DISPLAY = 5;
