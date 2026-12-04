'use client';

import type { ButtonContent } from '@/types';

const styleMap: Record<string, string> = {
  primary:
    'bg-emerald-600 hover:bg-emerald-700 text-white shadow-sm shadow-emerald-600/20',
  secondary: 'bg-primary text-primary-foreground hover:bg-primary/90',
  outline: 'border border-border bg-transparent hover:bg-muted text-foreground',
  ghost: 'bg-transparent hover:bg-muted text-foreground',
  destructive: 'bg-red-600 hover:bg-red-700 text-white shadow-sm',
};

const sizeMap: Record<string, string> = {
  sm: 'h-8 px-3 text-xs',
  md: 'h-10 px-5 text-sm',
  lg: 'h-12 px-7 text-base',
};

export function ButtonBlockRender({ content }: { content: ButtonContent }) {
  if (!content.text) return null;

  const alignClass =
    content.align === 'center' ? 'justify-center' : content.align === 'right' ? 'justify-end' : 'justify-start';

  const classes = `inline-flex items-center justify-center gap-2 rounded-lg font-medium transition-colors whitespace-nowrap ${
    styleMap[content.style] || styleMap.primary
  } ${sizeMap[content.size] || sizeMap.md} ${content.fullWidth ? 'w-full' : ''}`;

  return (
    <div className={`py-6 flex ${alignClass}`}>
      <a
        href={content.url || '#'}
        target={content.openInNewTab ? '_blank' : undefined}
        rel={content.openInNewTab ? 'noopener noreferrer' : undefined}
        className={classes}
      >
        {content.text}
      </a>
    </div>
  );
}
