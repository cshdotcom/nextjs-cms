'use client';

import React, { useState, useCallback } from 'react';
import ReactMarkdown from 'react-markdown';
import remarkGfm from 'remark-gfm';
import remarkMath from 'remark-math';
import remarkFootnotes from 'remark-footnotes';
import rehypeKatex from 'rehype-katex';
import rehypeHighlight from 'rehype-highlight';
import rehypeRaw from 'rehype-raw';
import 'katex/dist/katex.min.css';
import 'highlight.js/styles/github-dark.css';
import { MermaidRenderer } from './mermaid-renderer';

interface MarkdownRendererProps {
  content: string;
  className?: string;
}

function CodeBlockWithCopy({ className, children, ...props }: React.ComponentPropsWithoutRef<'code'> & { className?: string }) {
  const [copied, setCopied] = useState(false);
  const match = /language-(\w+)/.exec(className || '');
  const language = match ? match[1] : '';
  const codeString = String(children).replace(/\n$/, '');

  const handleCopy = useCallback(async () => {
    try {
      await navigator.clipboard.writeText(codeString);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    } catch {
      // Fallback for older browsers
      const textarea = document.createElement('textarea');
      textarea.value = codeString;
      textarea.style.position = 'fixed';
      textarea.style.opacity = '0';
      document.body.appendChild(textarea);
      textarea.select();
      document.execCommand('copy');
      document.body.removeChild(textarea);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    }
  }, [codeString]);

  // Handle Mermaid diagrams
  if (language === 'mermaid') {
    return <MermaidRenderer chart={codeString} />;
  }

  // Inline code vs block code
  const isInline = !className;
  if (isInline) {
    return <code className={className} {...props}>{children}</code>;
  }

  return (
    <div className="relative group/code">
      <div className="flex items-center justify-between bg-zinc-800 px-4 py-1.5 rounded-t-lg border-b border-zinc-700 text-xs">
        <span className="text-zinc-400 font-mono">{language || 'code'}</span>
        <button
          onClick={handleCopy}
          className="text-zinc-500 hover:text-zinc-300 flex items-center gap-1 transition-all duration-200 opacity-0 group-hover/code:opacity-100"
          title="复制代码"
        >
          {copied ? (
            <>
              <svg className="h-3.5 w-3.5 text-emerald-400" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M5 13l4 4L19 7" /></svg>
              <span className="text-emerald-400">已复制!</span>
            </>
          ) : (
            <>
              <svg className="h-3.5 w-3.5" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M8 16H6a2 2 0 01-2-2V6a2 2 0 012-2h8a2 2 0 012 2v2m-6 12h8a2 2 0 002-2v-8a2 2 0 00-2-2h-8a2 2 0 00-2 2v8a2 2 0 002 2z" /></svg>
              <span>复制</span>
            </>
          )}
        </button>
      </div>
      <code className={className} {...props}>{children}</code>
    </div>
  );
}

export function MarkdownRenderer({ content, className = '' }: MarkdownRendererProps) {
  return (
    <div className={`prose prose-sm dark:prose-invert max-w-none
      prose-headings:font-bold
      prose-a:text-emerald-600 dark:prose-a:text-emerald-400
      prose-code:bg-muted prose-code:px-1 prose-code:py-0.5 prose-code:rounded prose-code:text-sm prose-code:before:content-none prose-code:after:content-none
      prose-pre:bg-zinc-900 prose-pre:text-zinc-100 prose-pre:rounded-b-lg prose-pre:rounded-t-none prose-pre:border prose-pre:border-zinc-700 prose-pre:border-t-0
      prose-blockquote:border-emerald-500
      prose-table:border-collapse
      prose-th:bg-muted prose-th:px-3 prose-th:py-2 prose-th:border prose-th:border-border
      prose-td:px-3 prose-td:py-2 prose-td:border prose-td:border-border
      prose-img:rounded-lg ${className}`}
    >
      <ReactMarkdown
        remarkPlugins={[remarkGfm, remarkMath, [remarkFootnotes, { inlineNotes: true }]]}
        rehypePlugins={[rehypeKatex, rehypeHighlight, rehypeRaw]}
        components={{
          code: CodeBlockWithCopy as any,
          // Make tables responsive
          table({ children, ...props }) {
            return (
              <div className="overflow-x-auto my-4">
                <table {...props}>{children}</table>
              </div>
            );
          },
          // Style images
          img({ src, alt, ...props }) {
            return (
              <img
                src={src}
                alt={alt || ''}
                loading="lazy"
                className="rounded-lg max-w-full h-auto"
                {...props}
              />
            );
          },
        }}
      >
        {content}
      </ReactMarkdown>
    </div>
  );
}
