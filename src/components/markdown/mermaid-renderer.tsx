'use client';

import { useEffect, useRef } from 'react';

interface MermaidRendererProps {
  chart: string;
}

export function MermaidRenderer({ chart }: MermaidRendererProps) {
  const containerRef = useRef<HTMLDivElement>(null);
  const idRef = useRef(`mermaid-${Math.random().toString(36).slice(2, 9)}`);

  useEffect(() => {
    const renderChart = async () => {
      if (!containerRef.current) return;
      try {
        const mermaid = (await import('mermaid')).default;
        mermaid.initialize({
          startOnLoad: false,
          theme: 'dark',
          themeVariables: {
            primaryColor: '#10b981',
            primaryTextColor: '#fff',
            primaryBorderColor: '#374151',
            lineColor: '#6b7280',
            secondaryColor: '#1f2937',
            tertiaryColor: '#111827',
            background: '#18181b',
            mainBkg: '#1f2937',
            nodeBorder: '#374151',
            clusterBkg: '#1f2937',
            titleColor: '#e5e7eb',
            edgeLabelBackground: '#1f2937',
          },
          fontFamily: 'ui-sans-serif, system-ui, sans-serif',
        });

        const { svg } = await mermaid.render(idRef.current, chart);
        if (containerRef.current) {
          containerRef.current.innerHTML = svg;
        }
      } catch (error) {
        console.error('Mermaid render error:', error);
        if (containerRef.current) {
          containerRef.current.innerHTML = `<pre class="text-red-400 text-xs p-3 bg-red-500/10 rounded-lg">Mermaid 渲染错误: ${(error as Error).message}</pre>`;
        }
      }
    };

    renderChart();
  }, [chart]);

  return <div ref={containerRef} className="mermaid-container my-4 overflow-x-auto" />;
}
