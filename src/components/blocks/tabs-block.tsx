'use client';

import { useState } from 'react';

export function TabsBlockRender({ content }: { content: Record<string, unknown> }) {
  const c = content as { title?: string; tabs: { title: string; content: string }[]; style: 'underline' | 'pills' | 'bordered' };
  const [activeTab, setActiveTab] = useState(0);

  if (!c.tabs || c.tabs.length === 0) return null;

  return (
    <div className="py-8">
      {c.title && <h2 className="text-2xl font-bold mb-6 text-center">{c.title}</h2>}
      <div className={c.style === 'bordered' ? 'border border-border rounded-xl p-4' : ''}>
        <div className={`flex gap-1 ${c.style === 'pills' ? 'bg-muted/50 p-1 rounded-lg' : 'border-b border-border'}`}>
          {c.tabs.map((tab, i) => (
            <button
              key={i}
              onClick={() => setActiveTab(i)}
              className={`px-4 py-2 text-sm font-medium transition-colors ${
                c.style === 'pills'
                  ? activeTab === i
                    ? 'bg-emerald-500 text-white rounded-md shadow-sm'
                    : 'text-muted-foreground hover:text-foreground rounded-md'
                  : c.style === 'bordered'
                  ? activeTab === i
                    ? 'text-emerald-600 dark:text-emerald-400 border-b-2 border-emerald-500 -mb-px'
                    : 'text-muted-foreground hover:text-foreground border-b-2 border-transparent -mb-px'
                  : activeTab === i
                  ? 'text-emerald-600 dark:text-emerald-400 border-b-2 border-emerald-500 -mb-px'
                  : 'text-muted-foreground hover:text-foreground border-b-2 border-transparent -mb-px'
              }`}
            >
              {tab.title}
            </button>
          ))}
        </div>
        <div className="pt-4">
          <p className="text-muted-foreground leading-relaxed">{c.tabs[activeTab]?.content}</p>
        </div>
      </div>
    </div>
  );
}
