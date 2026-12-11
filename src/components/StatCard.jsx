import React from 'react';

export default function StatCard({
  title,
  value,
  subtext,
  icon: Icon,
  accent = 'cyan',
  badge,
}) {
  const accentMap = {
    cyan: 'bg-cyan-50 text-cyan-600 dark:bg-cyan-500/15 dark:text-cyan-400',
    navy: 'bg-sky-50 text-navy-800 dark:bg-sky-500/15 dark:text-sky-300',
    emerald: 'bg-emerald-50 text-emerald-600 dark:bg-emerald-500/15 dark:text-emerald-400',
    amber: 'bg-amber-50 text-amber-600 dark:bg-amber-500/15 dark:text-amber-400',
    rose: 'bg-rose-50 text-rose-600 dark:bg-rose-500/15 dark:text-rose-400',
    indigo: 'bg-indigo-50 text-indigo-600 dark:bg-indigo-500/15 dark:text-indigo-400',
  };

  return (
    <div className="group relative overflow-hidden rounded-2xl border border-slate-200/80 bg-white p-5 shadow-soft transition-all duration-200 hover:-translate-y-0.5 hover:border-cyan-300/70 hover:shadow-card dark:border-slate-800 dark:bg-[#0b172a] dark:hover:border-cyan-700/60">
      <div className="flex items-start justify-between gap-3">
        <div>
          <p className="text-xs font-medium uppercase tracking-wider text-slate-500 dark:text-slate-400">
            {title}
          </p>
          <p className="mt-2 text-2xl font-bold tracking-tight text-navy-900 dark:text-white">
            {value}
          </p>
        </div>
        {Icon && (
          <div className={`flex h-11 w-11 shrink-0 items-center justify-center rounded-xl ${accentMap[accent] || accentMap.cyan}`}>
            <Icon className="h-5 w-5" />
          </div>
        )}
      </div>
      {(subtext || badge) && (
        <div className="mt-3 flex items-center justify-between gap-2">
          {subtext && <p className="text-xs text-slate-500 dark:text-slate-400">{subtext}</p>}
          {badge && (
            <span className="inline-flex items-center rounded-full bg-cyan-50 px-2.5 py-0.5 text-[11px] font-semibold text-cyan-700 dark:bg-cyan-500/15 dark:text-cyan-300">
              {badge}
            </span>
          )}
        </div>
      )}
    </div>
  );
}
