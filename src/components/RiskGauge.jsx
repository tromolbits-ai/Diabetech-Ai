import React from 'react';

export default function RiskGauge({ probability = 0, tierLabel = 'Risiko Rendah' }) {
  const pct = Math.max(0, Math.min(100, Number(probability) || 0));
  const radius = 84;
  const circumference = Math.PI * radius;
  const dashOffset = circumference * (1 - pct / 100);
  const angleDeg = -90 + (pct / 100) * 180;

  let color = '#10b981';
  if (pct >= 75) color = '#be123c';
  else if (pct >= 50) color = '#e11d48';
  else if (pct >= 30) color = '#f59e0b';

  return (
    <div className="flex flex-col items-center justify-center py-2">
      <svg viewBox="0 0 220 132" className="w-full max-w-[260px] overflow-visible">
        <defs>
          <linearGradient id="riskArcGrad" x1="0%" y1="0%" x2="100%" y2="0%">
            <stop offset="0%" stopColor="#10b981" />
            <stop offset="35%" stopColor="#f59e0b" />
            <stop offset="70%" stopColor="#e11d48" />
            <stop offset="100%" stopColor="#be123c" />
          </linearGradient>
        </defs>

        {/* Background arc */}
        <path
          d="M 26 108 A 84 84 0 0 1 194 108"
          fill="none"
          stroke="currentColor"
          className="text-slate-200 dark:text-slate-800"
          strokeWidth="16"
          strokeLinecap="round"
        />

        {/* Colored progress arc */}
        <path
          d="M 26 108 A 84 84 0 0 1 194 108"
          fill="none"
          stroke="url(#riskArcGrad)"
          strokeWidth="16"
          strokeLinecap="round"
          strokeDasharray={circumference}
          strokeDashoffset={dashOffset}
          style={{ transition: 'stroke-dashoffset 0.6s ease' }}
        />

        {/* Needle */}
        <g transform={`translate(110, 108) rotate(${angleDeg})`}>
          <line x1="0" y1="0" x2="0" y2="-66" stroke={color} strokeWidth="3.5" strokeLinecap="round" />
          <circle cx="0" cy="0" r="6" fill={color} />
        </g>

        <text
          x="110"
          y="88"
          textAnchor="middle"
          className="fill-navy-900 text-2xl font-extrabold dark:fill-white"
        >
          {pct.toFixed(1)}%
        </text>
        <text
          x="26"
          y="126"
          textAnchor="middle"
          className="fill-slate-400 text-[10px] font-semibold"
        >
          0%
        </text>
        <text
          x="194"
          y="126"
          textAnchor="middle"
          className="fill-slate-400 text-[10px] font-semibold"
        >
          100%
        </text>
      </svg>

      <span
        className="mt-1 inline-flex items-center rounded-full px-3 py-1 text-xs font-bold text-white"
        style={{ backgroundColor: color }}
      >
        {tierLabel}
      </span>
    </div>
  );
}
