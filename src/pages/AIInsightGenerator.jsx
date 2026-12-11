import React, { useEffect, useMemo, useState } from 'react';
import {
  Check,
  Copy,
  FileDown,
  Flame,
  Loader2,
  Sparkles,
} from 'lucide-react';
import {
  Bar,
  BarChart,
  CartesianGrid,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import ChartCard from '../components/ChartCard.jsx';
import StatCard from '../components/StatCard.jsx';
import { computeCorrelation } from '../services/dataEngine.js';
import { buildLocalInsights, generateAllInsights } from '../services/insightEngine.js';
import { downloadInsightPdf, downloadInsightsCsv } from '../services/reportGenerator.js';

export default function AIInsightGenerator({ records, metadata }) {
  const [insight, setInsight] = useState(() => buildLocalInsights(records, metadata));
  const [loading, setLoading] = useState(false);
  const [copied, setCopied] = useState(false);
  const [filterMode, setFilterMode] = useState('all');

  const { ranking } = useMemo(() => computeCorrelation(records), [records]);

  useEffect(() => {
    setInsight(buildLocalInsights(records, metadata));
  }, [records, metadata]);

  const handleGenerate = async () => {
    setLoading(true);
    try {
      const fresh = await generateAllInsights(records, metadata);
      setInsight(fresh);
    } finally {
      setLoading(false);
    }
  };

  const handleCopy = () => {
    const text = insight.sections
      .map((s) => `${s.title}\n${s.summary}\n${s.narrative}`)
      .join('\n\n');
    navigator.clipboard.writeText(text);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  const visibleSections = insight.sections.filter((s) => {
    if (filterMode === 'data') return s.id <= 6;
    if (filterMode === 'ml') return s.id >= 7;
    return true;
  });

  return (
    <div className="space-y-6">
      {/* Banner */}
      <div className="rounded-2xl bg-gradient-to-r from-navy-900 via-navy-800 to-cyan-700 p-6 text-white shadow-card">
        <div className="flex flex-wrap items-center justify-between gap-4">
          <div className="max-w-2xl">
            <span className="inline-flex items-center gap-1.5 rounded-full bg-white/10 px-3 py-1 text-[11px] font-semibold text-cyan-200">
              <Sparkles className="h-3.5 w-3.5" /> Automated Research Intelligence • {insight.mode}
            </span>
            <h2 className="mt-2.5 text-xl font-bold">AI Insight Generator (9 Bagian)</h2>
            <p className="mt-1 text-xs text-cyan-100">
              Analisis penelitian otomatis dari dataset asli <code>data_kel_visdat.csv</code>, hotspot klinis, korelasi, dan benchmark 4 model ML.
            </p>
          </div>
          <div className="flex flex-wrap gap-2">
            <button
              type="button"
              disabled={loading}
              onClick={handleGenerate}
              className="inline-flex items-center gap-2 rounded-xl bg-cyan-400 px-4 py-2.5 text-xs font-extrabold text-navy-950 shadow-lg hover:bg-cyan-300 disabled:opacity-60"
            >
              {loading ? <Loader2 className="h-4 w-4 animate-spin" /> : <Sparkles className="h-4 w-4" />}
              Generate AI Insights
            </button>
            <button
              type="button"
              onClick={() => downloadInsightPdf(records, metadata)}
              className="inline-flex items-center gap-1.5 rounded-xl border border-white/20 bg-white/10 px-3.5 py-2.5 text-xs font-semibold hover:bg-white/20"
            >
              <FileDown className="h-4 w-4" /> PDF
            </button>
            <button
              type="button"
              onClick={() => downloadInsightsCsv(records, metadata)}
              className="inline-flex items-center gap-1.5 rounded-xl border border-white/20 bg-white/10 px-3.5 py-2.5 text-xs font-semibold hover:bg-white/20"
            >
              <FileDown className="h-4 w-4" /> CSV
            </button>
            <button
              type="button"
              onClick={handleCopy}
              className="inline-flex items-center gap-1.5 rounded-xl border border-white/20 bg-white/10 px-3.5 py-2.5 text-xs font-semibold hover:bg-white/20"
            >
              {copied ? <Check className="h-4 w-4 text-emerald-300" /> : <Copy className="h-4 w-4" />}
              {copied ? 'Tersalin' : 'Salin'}
            </button>
          </div>
        </div>
      </div>

      {insight.executive_highlight && (
        <div className="rounded-2xl border border-cyan-200 bg-cyan-50/70 p-4 text-xs leading-relaxed text-navy-900 dark:border-cyan-800 dark:bg-cyan-950/30 dark:text-cyan-100">
          <b>Ringkasan Eksekutif AI:</b> {insight.executive_highlight}
        </div>
      )}

      {/* Hotspot & Correlation Chart */}
      <div className="grid gap-6 lg:grid-cols-12">
        <div className="lg:col-span-5 flex flex-col justify-center">
          <StatCard
            title="Hotspot Risiko Klinis Tertinggi"
            value={`${insight.hotspot.rate}%`}
            subtext={`Kombinasi Glucose ${insight.hotspot.glucoseCat} + BMI ${insight.hotspot.bmiCat} (${insight.hotspot.positive}/${insight.hotspot.total} kasus)`}
            icon={Flame}
            accent="rose"
            badge="HOTSPOT"
          />
        </div>
        <ChartCard title="Peringkat Korelasi Fitur terhadap Outcome" className="lg:col-span-7" fileName="insight-corr.png">
          <div className="h-[220px]">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={[...ranking].reverse()} layout="vertical" margin={{ left: 30 }}>
                <CartesianGrid strokeDasharray="3 3" opacity={0.25} />
                <XAxis type="number" tick={{ fontSize: 10 }} />
                <YAxis type="category" dataKey="feature" width={130} tick={{ fontSize: 10 }} />
                <Tooltip />
                <Bar dataKey="correlation" name="Korelasi (r)" fill="#06b6d4" radius={[0, 6, 6, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </ChartCard>
      </div>

      {/* Filter Tabs */}
      <div className="flex flex-wrap gap-2">
        {[
          { id: 'all', label: 'Semua (9 Bagian)' },
          { id: 'data', label: 'Data & Klinis (1–6)' },
          { id: 'ml', label: 'Hotspot, ML & Kesimpulan (7–9)' },
        ].map((f) => (
          <button
            key={f.id}
            type="button"
            onClick={() => setFilterMode(f.id)}
            className={`rounded-xl px-4 py-2 text-xs font-bold transition ${
              filterMode === f.id
                ? 'bg-navy-900 text-white dark:bg-cyan-600'
                : 'border border-slate-200 bg-white text-slate-600 dark:border-slate-800 dark:bg-[#0b172a] dark:text-slate-300'
            }`}
          >
            {f.label}
          </button>
        ))}
      </div>

      {/* Insight Sections */}
      <div className="grid gap-5 md:grid-cols-2">
        {visibleSections.map((sec) => (
          <div
            key={sec.id}
            className="rounded-2xl border border-slate-200/80 bg-white p-5 shadow-soft dark:border-slate-800 dark:bg-[#0b172a]"
          >
            <h3 className="text-sm font-bold text-navy-900 dark:text-cyan-300">{sec.title}</h3>
            <p className="mt-2 text-xs font-medium text-slate-800 dark:text-slate-200">{sec.summary}</p>
            <div className="mt-3 grid grid-cols-2 gap-2 sm:grid-cols-3">
              {Object.entries(sec.stats).map(([k, v]) => (
                <div key={k} className="rounded-xl bg-slate-50 px-3 py-2 dark:bg-slate-900/70">
                  <div className="text-[10px] text-slate-400">{k}</div>
                  <div className="text-xs font-bold text-navy-900 dark:text-white">{v}</div>
                </div>
              ))}
            </div>
            <p className="mt-3 text-xs leading-relaxed text-slate-600 dark:text-slate-400">{sec.narrative}</p>
          </div>
        ))}
      </div>
    </div>
  );
}
