'use client';

import type { SpacerContent } from '@/types';

export function SpacerBlockRender({ content }: { content: SpacerContent }) {
  return <div style={{ height: `${content.height || 60}px` }} aria-hidden="true" />;
}
