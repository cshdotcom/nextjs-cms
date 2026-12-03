'use client';

import { motion } from 'framer-motion';
import type { MarkdownContent } from '@/types';
import ReactMarkdown from 'react-markdown';
import remarkGfm from 'remark-gfm';
import remarkMath from 'remark-math';
import remarkFootnotes from 'remark-footnotes';
import rehypeKatex from 'rehype-katex';
import rehypeHighlight from 'rehype-highlight';
import rehypeRaw from 'rehype-raw';
import 'katex/dist/katex.min.css';
import 'highlight.js/styles/github-dark.css';
import { useEffect, useRef, useState, useCallback } from 'react';
import { Copy, Check } from 'lucide-react';

// Copy button for code blocks
function CopyButton({ text }: { text: string }) {
  const [copied, setCopied] = useState(false);

  const handleCopy = useCallback(async () => {
    try {
      await navigator.clipboard.writeText(text);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    } catch {
      // Fallback for older browsers
      const textarea = document.createElement('textarea');
      textarea.value = text;
      document.body.appendChild(textarea);
      textarea.select();
      document.execCommand('copy');
      document.body.removeChild(textarea);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    }
  }, [text]);

  return (
    <button
      onClick={handleCopy}
      className="absolute top-2 right-2 p-1.5 rounded-md bg-zinc-700/50 text-zinc-400 hover:text-white hover:bg-zinc-600 transition-colors opacity-0 group-hover:opacity-100"
      title={copied ? '已复制' : '复制代码'}
    >
      {copied ? <Check className="h-3.5 w-3.5 text-emerald-400" /> : <Copy className="h-3.5 w-3.5" />}
    </button>
  );
}

// Mermaid diagram component - renders Mermaid diagrams client-side
function MermaidDiagram({ code }: { code: string }) {
  const containerRef = useRef<HTMLDivElement>(null);
  const [error, setError] = useState<string | null>(null);
  const [svg, setSvg] = useState<string>('');
  const [rendering, setRendering] = useState(true);

  useEffect(() => {
    let cancelled = false;
    let retryCount = 0;
    const maxRetries = 2;

    async function renderDiagram() {
      try {
        const mermaid = (await import('mermaid')).default;
        mermaid.initialize({
          startOnLoad: false,
          theme: 'default',
          securityLevel: 'loose',
          fontFamily: 'inherit',
          themeVariables: {
            fontSize: '14px',
          },
        });

        // Use a unique ID for each render attempt
        const id = `mermaid-${Date.now()}-${Math.random().toString(36).slice(2, 9)}`;
        const { svg: renderedSvg } = await mermaid.render(id, code);
        if (!cancelled) {
          setSvg(renderedSvg);
          setError(null);
          setRendering(false);
        }
      } catch (err) {
        if (!cancelled) {
          if (retryCount < maxRetries) {
            retryCount++;
            // Retry with a small delay
            setTimeout(renderDiagram, 500);
          } else {
            const errorMessage = err instanceof Error ? err.message : '图表渲染失败';
            // Clean up mermaid error messages that might contain HTML
            const cleanError = errorMessage.replace(/<[^>]*>/g, '').substring(0, 200);
            setError(cleanError);
            setSvg('');
            setRendering(false);
          }
        }
      }
    }

    if (code.trim()) {
      setRendering(true);
      renderDiagram();
    } else {
      setRendering(false);
    }

    return () => { cancelled = true; };
  }, [code]);

  if (error) {
    return (
      <div className="p-4 rounded-lg bg-red-50 dark:bg-red-900/20 border border-red-200 dark:border-red-800 text-red-600 dark:text-red-400 text-sm my-4">
        <p className="font-medium mb-1">Mermaid 图表渲染错误</p>
        <pre className="text-xs overflow-auto whitespace-pre-wrap">{error}</pre>
      </div>
    );
  }

  if (rendering) {
    return (
      <div className="p-4 rounded-lg bg-muted/50 border border-border flex items-center justify-center min-h-[100px] my-4">
        <div className="flex items-center gap-2">
          <div className="animate-spin w-4 h-4 border-2 border-emerald-500 border-t-transparent rounded-full" />
          <span className="text-sm text-muted-foreground">加载图表...</span>
        </div>
      </div>
    );
  }

  return (
    <div
      ref={containerRef}
      className="mermaid-container overflow-x-auto py-4 my-4 flex justify-center"
      dangerouslySetInnerHTML={{ __html: svg }}
    />
  );
}

export function MarkdownBlockRender({ content }: { content: MarkdownContent }) {
  return (
    <section className="py-12 md:py-16 bg-background">
      <div className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8">
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={{ once: true }}
          className="prose prose-lg dark:prose-invert max-w-none
            prose-headings:font-bold prose-headings:tracking-tight
            prose-h1:text-4xl prose-h1:mb-4 prose-h1:mt-8
            prose-h2:text-3xl prose-h2:mb-3 prose-h2:mt-6
            prose-h3:text-2xl prose-h3:mb-2 prose-h3:mt-5
            prose-h4:text-xl prose-h4:mb-2 prose-h4:mt-4
            prose-p:leading-relaxed prose-p:mb-4
            prose-a:text-emerald-600 dark:prose-a:text-emerald-400 prose-a:no-underline hover:prose-a:underline
            prose-code:bg-muted prose-code:px-1.5 prose-code:py-0.5 prose-code:rounded prose-code:text-sm prose-code:before:content-none prose-code:after:content-none
            prose-pre:bg-zinc-900 prose-pre:text-zinc-100 prose-pre:rounded-xl prose-pre:shadow-lg prose-pre:border prose-pre:border-zinc-800 prose-pre:my-6
            prose-blockquote:border-emerald-500 prose-blockquote:bg-emerald-50/50 dark:prose-blockquote:bg-emerald-900/10 prose-blockquote:rounded-r-lg prose-blockquote:py-1
            prose-table:border-collapse prose-table:w-full prose-table:my-6
            prose-th:bg-muted prose-th:px-4 prose-th:py-3 prose-th:border prose-th:border-border prose-th:text-left prose-th:font-semibold
            prose-td:px-4 prose-td:py-3 prose-td:border prose-td:border-border
            prose-img:rounded-xl prose-img:shadow-md prose-img:my-6
            prose-hr:border-border prose-hr:my-8
            prose-li:marker:text-emerald-500
            prose-ul:my-4 prose-ol:my-4
            prose-li:my-1
            prose-footnotes:text-sm"
        >
          <ReactMarkdown
            remarkPlugins={[remarkGfm, remarkMath, [remarkFootnotes, { inlineNotes: true }]]}
            rehypePlugins={[rehypeKatex, rehypeHighlight, rehypeRaw]}
            components={{
              // Custom code block renderer with Mermaid support and copy button
              code({ className, children, ...props }) {
                const match = /language-(\w+)/.exec(className || '');
                const language = match ? match[1] : '';
                const codeString = String(children).replace(/\n$/, '');

                // Mermaid diagram support
                if (language === 'mermaid') {
                  return <MermaidDiagram code={codeString} />;
                }

                // Inline code (no language class)
                if (!className) {
                  return (
                    <code className="bg-muted px-1.5 py-0.5 rounded text-sm font-mono" {...props}>
                      {children}
                    </code>
                  );
                }

                // Fenced code block - let rehype-highlight handle it
                return (
                  <code className={className} {...props}>
                    {children}
                  </code>
                );
              },
              // Wrap pre elements with copy button
              pre({ children }) {
                const codeElement = children as React.ReactElement;
                const codeContent = codeElement?.props?.children
                  ? String(codeElement.props.children).replace(/\n$/, '')
                  : '';

                return (
                  <div className="relative group">
                    {children}
                    <CopyButton text={codeContent} />
                  </div>
                );
              },
              // Better table styling
              table({ children }) {
                return (
                  <div className="overflow-x-auto my-6">
                    <table className="min-w-full border-collapse border border-border rounded-lg overflow-hidden">
                      {children}
                    </table>
                  </div>
                );
              },
              // Better blockquote styling
              blockquote({ children }) {
                return (
                  <blockquote className="border-l-4 border-emerald-500 bg-emerald-50/50 dark:bg-emerald-900/10 rounded-r-lg py-2 px-4 my-4">
                    {children}
                  </blockquote>
                );
              },
              // Task list checkbox support
              input({ type, checked, ...props }) {
                if (type === 'checkbox') {
                  return (
                    <input
                      type="checkbox"
                      checked={checked}
                      disabled
                      className="mr-2 h-4 w-4 rounded border-border text-emerald-500 focus:ring-emerald-500"
                      {...props}
                    />
                  );
                }
                return <input type={type} {...props} />;
              },
              // Better link styling with external indicator
              a({ href, children }) {
                const isExternal = href?.startsWith('http');
                return (
                  <a
                    href={href}
                    target={isExternal ? '_blank' : undefined}
                    rel={isExternal ? 'noopener noreferrer' : undefined}
                    className="text-emerald-600 dark:text-emerald-400 hover:underline"
                  >
                    {children}
                    {isExternal && (
                      <span className="inline-block ml-0.5 text-xs opacity-60">↗</span>
                    )}
                  </a>
                );
              },
              // Image with caption support
              img({ src, alt }) {
                return (
                  <figure className="my-6">
                    <img
                      src={src}
                      alt={alt || ''}
                      className="rounded-xl shadow-md w-full"
                      loading="lazy"
                    />
                    {alt && (
                      <figcaption className="text-center text-sm text-muted-foreground mt-2">
                        {alt}
                      </figcaption>
                    )}
                  </figure>
                );
              },
            }}
          >
            {content.content}
          </ReactMarkdown>
        </motion.div>
      </div>
    </section>
  );
}
