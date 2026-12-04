'use client';

import type { ChartsContent, ChartItem } from '@/types';

const PALETTE = ['#10b981', '#14b8a6', '#0ea5e9', '#f59e0b', '#8b5cf6', '#ec4899', '#ef4444', '#22c55e'];

const W = 600;
const H = 300;
const PAD = { top: 20, right: 20, bottom: 40, left: 50 };

function fmt(n: number): string {
  if (Math.abs(n) >= 1_000_000) return `${(n / 1_000_000).toFixed(1)}M`;
  if (Math.abs(n) >= 1_000) return `${(n / 1_000).toFixed(1)}K`;
  return String(Math.round(n * 100) / 100);
}

function BarChart({ data, showValues }: { data: ChartItem[]; showValues?: boolean }) {
  const max = Math.max(...data.map((d) => d.value), 0) || 1;
  const innerW = W - PAD.left - PAD.right;
  const innerH = H - PAD.top - PAD.bottom;
  const band = innerW / data.length;
  const barW = Math.min(band * 0.6, 64);

  return (
    <svg viewBox={`0 0 ${W} ${H}`} className="w-full h-auto" role="img" aria-label="柱状图">
      {/* Grid lines */}
      {[0, 0.25, 0.5, 0.75, 1].map((t) => (
        <g key={t}>
          <line
            x1={PAD.left} x2={W - PAD.right}
            y1={PAD.top + innerH * (1 - t)} y2={PAD.top + innerH * (1 - t)}
            stroke="currentColor" strokeOpacity={0.1}
          />
          <text x={PAD.left - 8} y={PAD.top + innerH * (1 - t) + 4} textAnchor="end" fontSize="11" fill="currentColor" fillOpacity={0.5}>
            {fmt(max * t)}
          </text>
        </g>
      ))}
      {data.map((d, i) => {
        const h = (d.value / max) * innerH;
        const x = PAD.left + band * i + (band - barW) / 2;
        const y = PAD.top + innerH - h;
        return (
          <g key={i}>
            <rect x={x} y={y} width={barW} height={Math.max(h, 0)} rx={4} fill={d.color || PALETTE[i % PALETTE.length]} />
            {showValues && (
              <text x={x + barW / 2} y={y - 6} textAnchor="middle" fontSize="11" fill="currentColor" fillOpacity={0.7}>
                {fmt(d.value)}
              </text>
            )}
            <text x={x + barW / 2} y={H - PAD.bottom + 20} textAnchor="middle" fontSize="12" fill="currentColor" fillOpacity={0.6}>
              {d.label}
            </text>
          </g>
        );
      })}
    </svg>
  );
}

function LineChart({ data, showValues }: { data: ChartItem[]; showValues?: boolean }) {
  const max = Math.max(...data.map((d) => d.value), 0) || 1;
  const min = Math.min(...data.map((d) => d.value), 0);
  const range = max - min || 1;
  const innerW = W - PAD.left - PAD.right;
  const innerH = H - PAD.top - PAD.bottom;
  const step = data.length > 1 ? innerW / (data.length - 1) : 0;

  const points = data.map((d, i) => ({
    x: PAD.left + step * i,
    y: PAD.top + innerH - ((d.value - min) / range) * innerH,
  }));
  const path = points.map((p, i) => `${i === 0 ? 'M' : 'L'} ${p.x} ${p.y}`).join(' ');
  const area = `${path} L ${points[points.length - 1]?.x || PAD.left} ${PAD.top + innerH} L ${points[0]?.x || PAD.left} ${PAD.top + innerH} Z`;

  return (
    <svg viewBox={`0 0 ${W} ${H}`} className="w-full h-auto" role="img" aria-label="折线图">
      {[0, 0.25, 0.5, 0.75, 1].map((t) => (
        <g key={t}>
          <line
            x1={PAD.left} x2={W - PAD.right}
            y1={PAD.top + innerH * t} y2={PAD.top + innerH * t}
            stroke="currentColor" strokeOpacity={0.1}
          />
          <text x={PAD.left - 8} y={PAD.top + innerH * t + 4} textAnchor="end" fontSize="11" fill="currentColor" fillOpacity={0.5}>
            {fmt(max - range * t)}
          </text>
        </g>
      ))}
      <path d={area} fill={PALETTE[0]} fillOpacity={0.1} />
      <path d={path} fill="none" stroke={PALETTE[0]} strokeWidth={2.5} strokeLinejoin="round" strokeLinecap="round" />
      {points.map((p, i) => (
        <g key={i}>
          <circle cx={p.x} cy={p.y} r={4} fill={PALETTE[0]} stroke="var(--background)" strokeWidth={2} />
          {showValues && (
            <text x={p.x} y={p.y - 10} textAnchor="middle" fontSize="11" fill="currentColor" fillOpacity={0.7}>
              {fmt(data[i].value)}
            </text>
          )}
          <text x={p.x} y={H - PAD.bottom + 20} textAnchor="middle" fontSize="12" fill="currentColor" fillOpacity={0.6}>
            {data[i].label}
          </text>
        </g>
      ))}
    </svg>
  );
}

function PieChart({ data, showValues }: { data: ChartItem[]; showValues?: boolean }) {
  const total = data.reduce((s, d) => s + Math.max(d.value, 0), 0) || 1;
  const cx = W / 2;
  const cy = H / 2;
  const r = Math.min(W, H) / 2 - 50;

  const fracs = data.map((d) => Math.max(d.value, 0) / total);
  // Cumulative start fraction for each slice (pure computation, no mutation)
  const starts = fracs.map((_, i) => fracs.slice(0, i).reduce((a, b) => a + b, 0));

  const slices = data.map((d, i) => {
    const frac = fracs[i];
    const a0 = -Math.PI / 2 + starts[i] * Math.PI * 2;
    const a1 = a0 + frac * Math.PI * 2;
    const largeArc = frac > 0.5 ? 1 : 0;
    const x0 = cx + r * Math.cos(a0);
    const y0 = cy + r * Math.sin(a0);
    const x1 = cx + r * Math.cos(a1);
    const y1 = cy + r * Math.sin(a1);
    const mid = (a0 + a1) / 2;
    const labelR = r * 0.65;
    return {
      path: `M ${cx} ${cy} L ${x0} ${y0} A ${r} ${r} 0 ${largeArc} 1 ${x1} ${y1} Z`,
      color: d.color || PALETTE[i % PALETTE.length],
      labelX: cx + labelR * Math.cos(mid),
      labelY: cy + labelR * Math.sin(mid),
      item: d,
      frac,
    };
  });

  return (
    <svg viewBox={`0 0 ${W} ${H}`} className="w-full h-auto" role="img" aria-label="饼图">
      {slices.map((s, i) => (
        <g key={i}>
          <path d={s.path} fill={s.color} stroke="var(--background)" strokeWidth={2} />
          {s.frac > 0.06 && (
            <text x={s.labelX} y={s.labelY} textAnchor="middle" fontSize="12" fill="#fff" fontWeight={600}>
              {showValues ? `${s.item.label} ${Math.round(s.frac * 100)}%` : `${Math.round(s.frac * 100)}%`}
            </text>
          )}
        </g>
      ))}
    </svg>
  );
}

export function ChartsBlockRender({ content }: { content: ChartsContent }) {
  const data = (Array.isArray(content.data) ? content.data : []).filter((d) => d && d.label !== undefined);

  if (data.length === 0) return null;

  return (
    <div className="py-6">
      <div className="rounded-xl border border-border/60 bg-card p-5 md:p-6">
        {content.title && <h3 className="font-semibold mb-4 text-center">{content.title}</h3>}
        <div className="text-foreground">
          {content.chartType === 'pie' ? (
            <PieChart data={data} showValues={content.showValues} />
          ) : content.chartType === 'line' ? (
            <LineChart data={data} showValues={content.showValues} />
          ) : (
            <BarChart data={data} showValues={content.showValues} />
          )}
        </div>
        {content.showLegend !== false && (
          <ul className="flex flex-wrap justify-center gap-x-5 gap-y-2 mt-3">
            {data.map((d, i) => (
              <li key={i} className="flex items-center gap-1.5 text-xs text-muted-foreground">
                <span
                  className="w-2.5 h-2.5 rounded-sm inline-block"
                  style={{ backgroundColor: d.color || PALETTE[i % PALETTE.length] }}
                />
                {d.label}
              </li>
            ))}
          </ul>
        )}
      </div>
    </div>
  );
}
