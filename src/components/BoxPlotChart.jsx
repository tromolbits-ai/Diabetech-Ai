import React, { useState } from 'react';

export default function BoxPlotChart({ boxplotData, attributeName = 'Value' }) {
  const [hovered, setHovered] = useState(null);

  if (!boxplotData) return null;

  const groups = [
    { key: 'overall', label: 'Keseluruhan', color: '#0284c7', fill: 'rgba(2,132,199,0.22)', stats: boxplotData.overall },
    { key: 'outcome_0', label: 'Outcome 0 (Non-Diabetes)', color: '#06b6d4', fill: 'rgba(6,182,212,0.24)', stats: boxplotData.outcome_0 },
    { key: 'outcome_1', label: 'Outcome 1 (Diabetes)', color: '#e11d48', fill: 'rgba(225,29,72,0.20)', stats: boxplotData.outcome_1 },
  ].filter((g) => g.stats);

  if (!groups.length) return null;

  const allMins = groups.map((g) => g.stats.min);
  const allMaxs = groups.map((g) => g.stats.max);
  const minVal = Math.min(...allMins);
  const maxVal = Math.max(...allMaxs);
  const span = maxVal - minVal || 1;
  const pad = span * 0.08;
  const domainMin = minVal - pad;
  const domainMax = maxVal + pad;

  const width = 640;
  const height = 270;
  const marginLeft = 65;
  const marginRight = 24;
  const marginTop = 24;
  const marginBottom = 46;
  const plotW = width - marginLeft - marginRight;
  const plotH = height - marginTop - marginBottom;

  const yScale = (val) => {
    const ratio = (val - domainMin) / (domainMax - domainMin);
    return marginTop + plotH - ratio * plotH;
  };

  const ticks = Array.from({ length: 5 }, (_, i) => {
    const v = domainMin + ((domainMax - domainMin) * i) / 4;
    return { val: v, y: yScale(v) };
  });

  const colWidth = plotW / groups.length;

  return (
    <div className="relative w-full">
      <svg viewBox={`0 0 ${width} ${height}`} className="h-[260px] w-full overflow-visible">
        {ticks.map((t, idx) => (
          <g key={idx}>
            <line
              x1={marginLeft}
              x2={width - marginRight}
              y1={t.y}
              y2={t.y}
              stroke="currentColor"
              className="text-slate-200 dark:text-slate-800"
              strokeDasharray="3 3"
            />
            <text
              x={marginLeft - 10}
              y={t.y + 4}
              textAnchor="end"
              className="fill-slate-500 text-[11px] dark:fill-slate-400"
            >
              {Math.abs(t.val) >= 10 ? t.val.toFixed(0) : t.val.toFixed(2)}
            </text>
          </g>
        ))}

        {groups.map((g, idx) => {
          const s = g.stats;
          const cx = marginLeft + colWidth * idx + colWidth / 2;
          const boxW = Math.min(54, colWidth * 0.42);
          const yMin = yScale(s.lower_whisker);
          const yMax = yScale(s.upper_whisker);
          const yQ1 = yScale(s.q1);
          const yQ3 = yScale(s.q3);
          const yMed = yScale(s.median);
          const yMean = yScale(s.mean);
          const yAbsMin = yScale(s.min);
          const yAbsMax = yScale(s.max);

          return (
            <g
              key={g.key}
              className="cursor-pointer transition-opacity"
              onMouseEnter={() => setHovered(g)}
              onMouseLeave={() => setHovered(null)}
            >
              <line x1={cx} x2={cx} y1={yMax} y2={yMin} stroke={g.color} strokeWidth={2} />
              <line x1={cx - 12} x2={cx + 12} y1={yMax} y2={yMax} stroke={g.color} strokeWidth={2} />
              <line x1={cx - 12} x2={cx + 12} y1={yMin} y2={yMin} stroke={g.color} strokeWidth={2} />

              {s.max > s.upper_whisker && (
                <circle cx={cx} cy={yAbsMax} r={3.5} fill="none" stroke={g.color} strokeWidth={1.5} />
              )}
              {s.min < s.lower_whisker && (
                <circle cx={cx} cy={yAbsMin} r={3.5} fill="none" stroke={g.color} strokeWidth={1.5} />
              )}

              <rect
                x={cx - boxW / 2}
                y={yQ3}
                width={boxW}
                height={Math.max(4, yQ1 - yQ3)}
                rx={6}
                fill={g.fill}
                stroke={g.color}
                strokeWidth={2.2}
              />

              <line
                x1={cx - boxW / 2}
                x2={cx + boxW / 2}
                y1={yMed}
                y2={yMed}
                stroke="#f59e0b"
                strokeWidth={2.8}
              />

              <circle cx={cx} cy={yMean} r={4} fill="#ec4899" stroke="#ffffff" strokeWidth={1.2} />

              <text
                x={cx}
                y={height - 16}
                textAnchor="middle"
                className="fill-slate-600 text-[11px] font-medium dark:fill-slate-300"
              >
                {g.label} (n={s.count.toLocaleString()})
              </text>
            </g>
          );
        })}
      </svg>

      <div className="mt-1 flex flex-wrap items-center justify-center gap-4 text-[11px] text-slate-500 dark:text-slate-400">
        <span className="inline-flex items-center gap-1.5">
          <span className="h-0.5 w-4 bg-amber-500" /> Median
        </span>
        <span className="inline-flex items-center gap-1.5">
          <span className="h-2.5 w-2.5 rounded-full bg-pink-500" /> Mean
        </span>
        <span className="inline-flex items-center gap-1.5">
          <span className="h-3 w-3 rounded border border-cyan-500 bg-cyan-500/20" /> Kotak IQR (Q1–Q3)
        </span>
      </div>

      {hovered && (
        <div className="mt-2 rounded-xl border border-cyan-200 bg-white/95 px-3.5 py-2.5 text-xs shadow-lg backdrop-blur dark:border-cyan-800 dark:bg-slate-900/95">
          <div className="font-semibold text-navy-900 dark:text-cyan-300">
            {attributeName} — {hovered.label}
          </div>
          <div className="mt-1.5 grid grid-cols-3 gap-x-4 gap-y-1 text-slate-600 dark:text-slate-300 sm:grid-cols-6">
            <span>Min: <b>{hovered.stats.min}</b></span>
            <span>Q1: <b>{hovered.stats.q1}</b></span>
            <span>Median: <b>{hovered.stats.median}</b></span>
            <span>Mean: <b>{hovered.stats.mean}</b></span>
            <span>Q3: <b>{hovered.stats.q3}</b></span>
            <span>Max: <b>{hovered.stats.max}</b></span>
          </div>
        </div>
      )}
    </div>
  );
}
