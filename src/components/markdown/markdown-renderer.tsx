'use client';

import React, { useState, useCallback, useRef, useMemo } from 'react';
import ReactMarkdown from 'react-markdown';
import remarkGfm from 'remark-gfm';
import remarkMath from 'remark-math';
import remarkFootnotes from 'remark-footnotes';
import rehypeKatex from 'rehype-katex';
import rehypeHighlight from 'rehype-highlight';
import rehypeRaw from 'rehype-raw';
import 'katex/dist/katex.min.css';
import 'highlight.js/styles/github-dark.css';
import { AnimatePresence } from 'framer-motion';
import { MermaidRenderer } from './mermaid-renderer';
import { ImageLightbox } from '@/components/image-lightbox';

interface MarkdownRendererProps {
  content: string;
  className?: string;
}

/** Recursively extract plain text from react-markdown children */
function extractText(children: React.ReactNode): string {
  if (typeof children === 'string' || typeof children === 'number') return String(children);
  if (Array.isArray(children)) return children.map(extractText).join('');
  if (React.isValidElement<{ children?: React.ReactNode }>(children)) {
    return extractText(children.props.children);
  }
  return '';
}

function slugify(text: string): string {
  return text
    .toLowerCase()
    .replace(/[^\w\u4e00-\u9fa5]+/g, '-')
    .replace(/^-+|-+$/g, '');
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
  const containerRef = useRef<HTMLDivElement>(null);
  const [lightbox, setLightbox] = useState<{ src: string; alt: string; images: string[]; index: number } | null>(null);

  // Unique-id registry for heading anchors, precomputed from the markdown
  // source (ATX headings) so duplicate headings get stable -2/-3 suffixes
  // without any render-time mutation.
  const headingIds = useMemo(() => {
    const map = new Map<number, string>(); // source line -> anchor id
    const used = new Set<string>();
    const re = /^#{1,6}\s+(.+)$/gm;
    let m: RegExpExecArray | null;
    while ((m = re.exec(content)) !== null) {
      const line = content.slice(0, m.index).split('\n').length;
      const text = m[1].replace(/[#*`_~]/g, '').trim();
      const base = slugify(text) || `heading-${map.size + 1}`;
      let id = base;
      let n = 2;
      while (used.has(id)) id = `${base}-${n++}`;
      used.add(id);
      map.set(line, id);
    }
    return map;
  }, [content]);

  const openLightbox = useCallback((img: HTMLImageElement) => {
    const container = img.closest('.article-content, .prose') || containerRef.current;
    const images = container
      ? Array.from(container.querySelectorAll('img')).map((el) => (el as HTMLImageElement).src)
      : [img.src];
    const index = Math.max(images.indexOf(img.src), 0);
    setLightbox({ src: img.src, alt: img.alt || '', images, index });
  }, []);

  const heading = useCallback(
    (Tag: 'h1' | 'h2' | 'h3' | 'h4' | 'h5' | 'h6') =>
      function HeadingRenderer({ node, children, ...props }: React.ComponentPropsWithoutRef<'h1'> & { node?: { position?: { start?: { line?: number } } } }) {
        const text = extractText(children).trim();
        const line = node?.position?.start?.line;
        const id = (line !== undefined && headingIds.get(line)) || slugify(text) || undefined;
        return (
          <Tag id={id} className="scroll-mt-24" {...props}>
            {children}
          </Tag>
        );
      },
    [headingIds],
  );

  return (
    <div
      ref={containerRef}
      className={`prose prose-sm dark:prose-invert max-w-none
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
          // Images open in the lightbox on click
          img({ src, alt, ...props }) {
            return (
              <img
                src={src}
                alt={alt || ''}
                loading="lazy"
                className="rounded-lg max-w-full h-auto cursor-zoom-in"
                onClick={(e) => openLightbox(e.currentTarget)}
                {...props}
              />
            );
          },
          h1: heading('h1'),
          h2: heading('h2'),
          h3: heading('h3'),
          h4: heading('h4'),
          h5: heading('h5'),
          h6: heading('h6'),
        }}
      >
        {content}
      </ReactMarkdown>
      <AnimatePresence>
        {lightbox && (
          <ImageLightbox
            src={lightbox.src}
            alt={lightbox.alt}
            images={lightbox.images}
            currentIndex={lightbox.index}
            onClose={() => setLightbox(null)}
            onNavigate={(index) =>
              setLightbox((prev) =>
                prev ? { ...prev, index, src: prev.images[index] ?? prev.src } : prev,
              )
            }
          />
        )}
      </AnimatePresence>
    </div>
  );
}
