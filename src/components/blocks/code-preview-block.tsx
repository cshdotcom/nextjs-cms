'use client';

import { useState } from 'react';
import { CodeXml, Eye } from 'lucide-react';

export function CodePreviewBlockRender({ content }: { content: Record<string, unknown> }) {
  const c = content as { title?: string; htmlCode: string; cssCode?: string; jsCode?: string };
  const [view, setView] = useState<'code' | 'preview'>('preview');

  const srcDoc = `
    <!DOCTYPE html>
    <html>
    <head><style>body{margin:0;font-family:sans-serif}${c.cssCode || ''}</style></head>
    <body>${c.htmlCode || ''}${c.jsCode ? `<script>${c.jsCode}</script>` : ''}</body>
    </html>
  `;

  return (
    <div className="py-8">
      {c.title && <h2 className="text-2xl font-bold mb-6 text-center">{c.title}</h2>}
      <div className="max-w-4xl mx-auto border border-border rounded-xl overflow-hidden">
        <div className="flex items-center gap-2 p-2 bg-muted/50 border-b border-border">
          <button
            onClick={() => setView('code')}
            className={`flex items-center gap-1.5 px-3 py-1.5 rounded-md text-xs font-medium transition-colors ${view === 'code' ? 'bg-emerald-500/10 text-emerald-600 dark:text-emerald-400' : 'text-muted-foreground hover:text-foreground'}`}
          >
            <CodeXml className="h-3.5 w-3.5" /> 代码
          </button>
          <button
            onClick={() => setView('preview')}
            className={`flex items-center gap-1.5 px-3 py-1.5 rounded-md text-xs font-medium transition-colors ${view === 'preview' ? 'bg-emerald-500/10 text-emerald-600 dark:text-emerald-400' : 'text-muted-foreground hover:text-foreground'}`}
          >
            <Eye className="h-3.5 w-3.5" /> 预览
          </button>
        </div>
        {view === 'code' ? (
          <div className="p-4 bg-zinc-950 text-zinc-100 text-sm font-mono overflow-x-auto space-y-3 max-h-96 overflow-y-auto">
            {c.htmlCode && (
              <div>
                <p className="text-emerald-400 text-xs mb-1">HTML</p>
                <pre className="whitespace-pre-wrap">{c.htmlCode}</pre>
              </div>
            )}
            {c.cssCode && (
              <div>
                <p className="text-cyan-400 text-xs mb-1">CSS</p>
                <pre className="whitespace-pre-wrap">{c.cssCode}</pre>
              </div>
            )}
            {c.jsCode && (
              <div>
                <p className="text-amber-400 text-xs mb-1">JS</p>
                <pre className="whitespace-pre-wrap">{c.jsCode}</pre>
              </div>
            )}
          </div>
        ) : (
          <iframe srcDoc={srcDoc} className="w-full bg-white" style={{ height: '300px', border: 'none' }} sandbox="allow-scripts" title="Code Preview" />
        )}
      </div>
    </div>
  );
}
