import React, { useRef } from 'react';
import { Download, Info } from 'lucide-react';
import { downloadChartAsPng } from '../utils/chartExport.js';

export default function ChartCard({
  title,
  subtitle,
  caption,
  fileName = 'diabetech-chart.png',
  controls,
  children,
  className = '',
  showDownload = true,
}) {
  const chartRef = useRef(null);
  const showCaptions = localStorage.getItem('diabetech-chart-captions') !== 'false';

  return (
    <div
      className={`rounded-2xl border border-slate-200/80 bg-white p-5 shadow-soft transition-all duration-200 hover:shadow-card dark:border-slate-800 dark:bg-[#0b172a] ${className}`}
    >
      <div className="mb-4 flex flex-wrap items-start justify-between gap-3">
        <div>
          <h3 className="text-base font-semibold text-navy-900 dark:text-white">{title}</h3>
          {subtitle && (
            <p className="mt-0.5 text-xs text-slate-500 dark:text-slate-400">{subtitle}</p>
          )}
        </div>
        <div className="flex items-center gap-2">
          {controls}
          {showDownload && (
            <button
              type="button"
              onClick={() => downloadChartAsPng(chartRef.current, fileName)}
              title="Download Chart PNG"
              className="inline-flex items-center gap-1.5 rounded-xl border border-slate-200 bg-slate-50 px-2.5 py-1.5 text-xs font-medium text-slate-600 transition hover:border-cyan-400 hover:bg-cyan-50 hover:text-cyan-700 dark:border-slate-700 dark:bg-slate-800/70 dark:text-slate-300 dark:hover:border-cyan-500 dark:hover:text-cyan-300"
            >
              <Download className="h-3.5 w-3.5" />
              <span className="hidden sm:inline">PNG</span>
            </button>
          )}
        </div>
      </div>

      <div ref={chartRef} className="w-full">
        {children}
      </div>

      {caption && showCaptions && (
        <div className="mt-3 flex items-start gap-2 rounded-xl bg-slate-50 px-3 py-2 text-xs text-slate-600 dark:bg-slate-900/60 dark:text-slate-400">
          <Info className="mt-0.5 h-3.5 w-3.5 shrink-0 text-cyan-600 dark:text-cyan-400" />
          <span>{caption}</span>
        </div>
      )}
    </div>
  );
}
