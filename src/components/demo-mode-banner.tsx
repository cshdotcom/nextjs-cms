'use client';

import { useState, useEffect } from 'react';
import { X } from 'lucide-react';

export function DemoModeBanner() {
  const [visible, setVisible] = useState(false);
  const [demoEnabled, setDemoEnabled] = useState(false);

  useEffect(() => {
    // Check if banner was dismissed this session
    const dismissed = sessionStorage.getItem('demo_banner_dismissed');
    if (dismissed) return;

    // Check demo mode status
    fetch('/api/demo')
      .then((res) => res.ok ? res.json() : null)
      .then((data) => {
        if (data?.enabled) {
          setDemoEnabled(true);
          setVisible(true);
        }
      })
      .catch(() => {
        // Silently ignore
      });
  }, []);

  if (!visible || !demoEnabled) return null;

  return (
    <div className="sticky top-0 z-[100] bg-amber-500 text-amber-950 px-4 py-2 text-center text-sm font-medium flex items-center justify-center gap-2">
      <span>🎭 演示模式 - 数据每天自动清除</span>
      <button
        onClick={() => {
          setVisible(false);
          sessionStorage.setItem('demo_banner_dismissed', 'true');
        }}
        className="absolute right-3 top-1/2 -translate-y-1/2 p-0.5 rounded hover:bg-amber-600/30 transition-colors"
        aria-label="关闭提示"
      >
        <X className="h-4 w-4" />
      </button>
    </div>
  );
}
