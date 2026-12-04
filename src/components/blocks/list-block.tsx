'use client';

import type { ListContent } from '@/types';

export function ListBlockRender({ content }: { content: ListContent }) {
  const items = Array.isArray(content.items) ? content.items.filter(Boolean) : [];
  if (items.length === 0) return null;

  const listClasses = 'space-y-2 text-sm md:text-base text-foreground/90 my-4 marker:text-emerald-600 dark:marker:text-emerald-400';

  if (content.ordered) {
    return (
      <ol className={`${listClasses} list-decimal pl-6 marker:font-semibold`} start={content.start || 1}>
        {items.map((item, i) => (
          <li key={i} className="leading-relaxed">
            {item}
          </li>
        ))}
      </ol>
    );
  }

  return (
    <ul className={`${listClasses} list-disc pl-6`}>
      {items.map((item, i) => (
        <li key={i} className="leading-relaxed">
          {item}
        </li>
      ))}
    </ul>
  );
}
