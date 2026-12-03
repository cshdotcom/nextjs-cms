'use client';

import { useState } from 'react';
import { Info, AlertTriangle, XCircle, CheckCircle, X } from 'lucide-react';

export function AlertBlockRender({ content }: { content: Record<string, unknown> }) {
  const c = content as { type: 'info' | 'warning' | 'error' | 'success'; title?: string; content: string; dismissible?: boolean };
  const [dismissed, setDismissed] = useState(false);

  if (dismissed) return null;

  const config: Record<string, { icon: React.ElementType; bg: string; border: string; text: string; iconColor: string }> = {
    info: { icon: Info, bg: 'bg-blue-500/5', border: 'border-blue-500/20', text: 'text-blue-700 dark:text-blue-400', iconColor: 'text-blue-500' },
    warning: { icon: AlertTriangle, bg: 'bg-amber-500/5', border: 'border-amber-500/20', text: 'text-amber-700 dark:text-amber-400', iconColor: 'text-amber-500' },
    error: { icon: XCircle, bg: 'bg-red-500/5', border: 'border-red-500/20', text: 'text-red-700 dark:text-red-400', iconColor: 'text-red-500' },
    success: { icon: CheckCircle, bg: 'bg-emerald-500/5', border: 'border-emerald-500/20', text: 'text-emerald-700 dark:text-emerald-400', iconColor: 'text-emerald-500' },
  };

  const style = config[c.type] || config.info;
  const Icon = style.icon;

  return (
    <div className={`flex items-start gap-3 p-4 rounded-lg border ${style.border} ${style.bg} my-4`}>
      <Icon className={`h-5 w-5 ${style.iconColor} shrink-0 mt-0.5`} />
      <div className="flex-1 min-w-0">
        {c.title && <p className={`font-semibold text-sm ${style.text}`}>{c.title}</p>}
        <p className={`text-sm ${c.title ? 'mt-1' : ''} ${style.text} opacity-90`}>{c.content}</p>
      </div>
      {c.dismissible && (
        <button onClick={() => setDismissed(true)} className="text-muted-foreground hover:text-foreground shrink-0">
          <X className="h-4 w-4" />
        </button>
      )}
    </div>
  );
}
