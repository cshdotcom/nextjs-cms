'use client';

import type { HeadingContent } from '@/types';
import type { CSSProperties } from 'react';

const sizeMap: Record<number, string> = {
  1: 'text-3xl md:text-4xl font-bold',
  2: 'text-2xl md:text-3xl font-bold',
  3: 'text-xl md:text-2xl font-semibold',
  4: 'text-lg md:text-xl font-semibold',
};

export function HeadingBlockRender({ content }: { content: HeadingContent }) {
  if (!content.text) return null;
  const level = Math.min(Math.max(content.level || 2, 1), 4) as 1 | 2 | 3 | 4;
  const Tag = `h${level}` as 'h1' | 'h2' | 'h3' | 'h4';
  const style: CSSProperties = {
    textAlign: (content.align as CSSProperties['textAlign']) || 'left',
  };
  const id =
    content.id ||
    content.text
      .toLowerCase()
      .replace(/[^\w\u4e00-\u9fa5]+/g, '-')
      .replace(/^-+|-+$/g, '');

  return (
    <Tag id={id || undefined} className={`my-4 scroll-mt-24 ${sizeMap[level]}`} style={style}>
      {content.text}
    </Tag>
  );
}
