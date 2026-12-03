'use client';

import { useEffect } from 'react';
import { Button } from '@/components/ui/button';
import { AlertTriangle, RefreshCw, ArrowLeft, Home } from 'lucide-react';

export default function AdminError({
  error,
  reset,
}: {
  error: Error & { digest?: string };
  reset: () => void;
}) {
  useEffect(() => {
    console.error('Admin page error:', error);
  }, [error]);

  return (
    <div className="min-h-screen bg-zinc-950 flex items-center justify-center p-4">
      <div className="max-w-md w-full text-center">
        <div className="w-20 h-20 mx-auto rounded-2xl bg-red-500/10 text-red-500 flex items-center justify-center mb-6">
          <AlertTriangle className="h-10 w-10" />
        </div>
        <h1 className="text-2xl font-bold text-white mb-3">管理页面出错</h1>
        <p className="text-zinc-400 text-sm mb-2">
          管理后台发生了错误，请尝试以下操作：
        </p>
        {error?.message && (
          <pre className="text-xs bg-zinc-900 border border-zinc-800 p-3 rounded-lg mb-6 text-red-400 overflow-auto max-h-32">
            {error.message}
          </pre>
        )}
        <div className="flex flex-col sm:flex-row gap-3 justify-center">
          <Button
            variant="outline"
            onClick={() => window.history.back()}
            className="gap-2 border-zinc-700 text-zinc-300 hover:bg-zinc-800"
          >
            <ArrowLeft className="h-4 w-4" />
            返回上页
          </Button>
          <Button
            onClick={reset}
            className="gap-2 bg-emerald-600 hover:bg-emerald-700 text-white"
          >
            <RefreshCw className="h-4 w-4" />
            重试
          </Button>
          <Button
            variant="outline"
            onClick={() => window.location.href = '/admin'}
            className="gap-2 border-zinc-700 text-zinc-300 hover:bg-zinc-800"
          >
            <Home className="h-4 w-4" />
            管理后台
          </Button>
        </div>
      </div>
    </div>
  );
}
