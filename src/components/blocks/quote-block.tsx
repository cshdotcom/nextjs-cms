'use client';

import { Quote as QuoteIcon } from 'lucide-react';
import type { QuoteContent } from '@/types';

export function QuoteBlockRender({ content }: { content: QuoteContent }) {
  if (!content.text) return null;
  const isCentered = content.align === 'center';

  return (
    <figure className={`my-6 py-2 ${isCentered ? 'text-center' : ''}`}>
      <div className="relative rounded-xl border border-border/50 bg-muted/30 px-6 py-5 md:px-8">
        <QuoteIcon
          className={`h-8 w-8 text-emerald-500/40 absolute ${isCentered ? 'left-1/2 -translate-x-1/2 -top-4' : '-top-3 left-5'}`}
          aria-hidden="true"
        />
        <blockquote className="text-base md:text-lg font-medium leading-relaxed text-foreground/90">
          {content.text}
        </blockquote>
        {(content.author || content.source) && (
          <figcaption className={`mt-3 text-sm text-muted-foreground flex items-center gap-1.5 ${isCentered ? 'justify-center' : ''}`}>
            {content.author && <span className="font-medium text-foreground/80">— {content.author}</span>}
            {content.author && content.source && <span aria-hidden="true">·</span>}
            {content.source &&
              (content.sourceUrl ? (
                <a
                  href={content.sourceUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="hover:text-emerald-600 dark:hover:text-emerald-400 transition-colors"
                >
                  {content.source}
                </a>
              ) : (
                <span>{content.source}</span>
              ))}
          </figcaption>
        )}
      </div>
    </figure>
  );
}
