'use client';

import { ArrowRight } from 'lucide-react';
import type { CardContent } from '@/types';

export function CardBlockRender({ content }: { content: CardContent }) {
  const pos = content.imagePosition || 'top';
  const hasImage = !!content.image && pos !== 'none';

  const Wrapper = content.link ? 'a' : 'div';
  const wrapperProps = content.link
    ? { href: content.link, target: '_blank' as const, rel: 'noopener noreferrer' }
    : {};

  const image = hasImage ? (
    <img
      src={content.image}
      alt={content.title || ''}
      loading="lazy"
      className={`object-cover w-full ${
        pos === 'left' || pos === 'right'
          ? 'h-full w-40 md:w-48 shrink-0'
          : 'aspect-[16/9]'
      }`}
    />
  ) : null;

  const horizontal = pos === 'left' || pos === 'right';

  return (
    <div className="py-4">
      <Wrapper
        {...wrapperProps}
        className={`block rounded-xl border border-border/60 bg-card overflow-hidden transition-all ${
          content.link ? 'hover:shadow-md hover:border-emerald-500/30 hover:-translate-y-0.5' : ''
        }`}
      >
        <div className={`flex ${horizontal ? 'flex-row' : 'flex-col'} h-full`}>
          {pos === 'left' && image}
          {(pos === 'top' || pos === 'none') && image}
          <div className="flex-1 p-5 flex flex-col">
            {content.title && <h3 className="font-semibold text-lg mb-1.5">{content.title}</h3>}
            {content.text && (
              <p className="text-sm text-muted-foreground leading-relaxed flex-1">{content.text}</p>
            )}
            {content.link && content.linkText && (
              <span className="mt-3 inline-flex items-center gap-1 text-sm font-medium text-emerald-600 dark:text-emerald-400">
                {content.linkText}
                <ArrowRight className="h-3.5 w-3.5" />
              </span>
            )}
          </div>
          {pos === 'right' && image}
          {pos === 'bottom' && image}
        </div>
      </Wrapper>
    </div>
  );
}
