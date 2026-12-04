'use client';

import { useState, useCallback } from 'react';
import type { CodeContent } from '@/types';

const LANGUAGES = [
  'javascript', 'typescript', 'python', 'java', 'go', 'rust', 'c', 'cpp', 'csharp',
  'php', 'ruby', 'swift', 'kotlin', 'sql', 'html', 'css', 'json', 'yaml',
  'markdown', 'bash', 'shell', 'tsx', 'jsx',
];

export function CodeBlockRender({ content }: { content: CodeContent }) {
  const [copied, setCopied] = useState(false);
  const code = content.code || '';

  const handleCopy = useCallback(async () => {
    try {
      await navigator.clipboard.writeText(code);
    } catch {
      const textarea = document.createElement('textarea');
      textarea.value = code;
      textarea.style.position = 'fixed';
      textarea.style.opacity = '0';
      document.body.appendChild(textarea);
      textarea.select();
      document.execCommand('copy');
      document.body.removeChild(textarea);
    }
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  }, [code]);

  if (!code) return null;

  const language = content.language || '';
  const lines = code.replace(/\n$/, '').split('\n');

  return (
    <div className="my-6 rounded-xl overflow-hidden border border-zinc-700 dark:border-zinc-700 bg-zinc-900 not-prose">
      <div className="flex items-center justify-between bg-zinc-800 px-4 py-1.5 border-b border-zinc-700 text-xs">
        <span className="text-zinc-400 font-mono">{content.title || language || 'code'}</span>
        <button
          onClick={handleCopy}
          className="text-zinc-500 hover:text-zinc-300 flex items-center gap-1 transition-colors"
          title="复制代码"
        >
          {copied ? (
            <span className="text-emerald-400">已复制!</span>
          ) : (
            <span>复制</span>
          )}
        </button>
      </div>
      <div className="overflow-x-auto">
        <pre className="p-4 text-sm leading-relaxed text-zinc-100">
          <code>
            {content.showLineNumbers ? (
              lines.map((line, i) => (
                <span key={i} className="table-row">
                  <span className="table-cell select-none pr-4 text-right text-zinc-600 w-8">{i + 1}</span>
                  <span className="table-cell whitespace-pre">{line}</span>
                  {'\n'}
                </span>
              ))
            ) : (
              code
            )}
          </code>
        </pre>
      </div>
    </div>
  );
}

export { LANGUAGES };
