'use client';

import { useMemo } from 'react';
import katex from 'katex';
import 'katex/dist/katex.min.css';
import type { MathContent } from '@/types';

export function MathBlockRender({ content }: { content: MathContent }) {
  const latex = content.latex || '';

  const { html, error } = useMemo(() => {
    if (!latex) return { html: '', error: false };
    try {
      return {
        html: katex.renderToString(latex, {
          displayMode: content.display !== false,
          throwOnError: false,
          strict: false,
          output: 'html',
        }),
        error: false,
      };
    } catch {
      return { html: latex, error: true };
    }
  }, [latex, content.display]);

  if (!latex) return null;

  return (
    <div className="my-6">
      <div
        className={`overflow-x-auto rounded-xl border border-border/50 bg-muted/30 px-6 py-5 text-foreground ${
          error ? 'font-mono text-sm text-red-500' : ''
        }`}
        dangerouslySetInnerHTML={{ __html: html }}
      />
      {content.caption && (
        <p className="mt-2 text-center text-xs text-muted-foreground">{content.caption}</p>
      )}
    </div>
  );
}
