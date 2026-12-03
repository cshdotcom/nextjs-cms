'use client';

import type { DividerContent } from '@/types';

const styleMap: Record<string, string> = {
  solid: 'border-solid',
  dashed: 'border-dashed',
  dotted: 'border-dotted',
  gradient: 'border-transparent bg-gradient-to-r from-transparent via-emerald-500 to-transparent',
};

export function DividerBlockRender({ content }: { content: DividerContent }) {
  const style = styleMap[content.style] || styleMap.gradient;
  const isGradient = content.style === 'gradient';
  const isCentered = content.width === 'centered';

  return (
    <div className={`py-4 flex ${isCentered ? 'justify-center' : ''}`}>
      <hr
        className={`${isGradient ? 'h-px' : 'border-t'} ${style} ${isCentered ? 'w-1/2 max-w-md' : 'w-full'}`}
        aria-hidden="true"
      />
    </div>
  );
}
