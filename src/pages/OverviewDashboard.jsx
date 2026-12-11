import React, { useMemo, useState } from 'react';
import {
  Activity,
  Award,
  Database,
  Percent,
  RotateCcw,
  SlidersHorizontal,
  UserCheck,
  UserX,
} from 'lucide-react';
import {
  Bar,
  BarChart,
  CartesianGrid,
  Cell,
  Legend,
  Pie,
  PieChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import BoxPlotChart from '../components/BoxPlotChart.jsx';
import ChartCard from '../components/ChartCard.jsx';
import StatCard from '../components/StatCard.jsx';
import {
  computeBoxplot,
  computeCorrelation,
  computeDescriptiveStats,
  computeGroupSummaries,
  computeHistogram,
  computeOverview,
} from '../services/dataEngine.js';

export default function OverviewDashboard({ records, metadata, onNavigate }) {
  const bounds = useMemo(() => {
    const ages = records.map((r) => r.Age);
    const glus = records.map((r) => r.Glucose);
    const bmis = records.map((r) => r.BMI);
    return {
      minAge: Math.min(...ages),
      maxAge: Math.max(...ages),
      minGlu: Math.min(...glus),
      maxGlu: Math.max(...glus),
      minBmi: Math.min(...bmis),
      maxBmi: Math.max(...bmis),
    };
  }, [records]);

  const [outcomeFilter, setOutcomeFilter] = useState('all');
  const [maxAge, setMaxAge] = useState(bounds.maxAge);
  const [minAge, setMinAge] = useState(bounds.minAge);
  const [minGlu, setMinGlu] = useState(bounds.minGlu);
  const [maxGlu, setMaxGlu] = useState(bounds.maxGlu);
  const [minBmi, setMinBmi] = useState(bounds.minBmi);
  const [maxBmi, setMaxBmi] = useState(bounds.maxBmi);
  const [boxAttr, setBoxAttr] = useState('Glucose');

  const resetFilters = () => {
    setOutcomeFilter('all');
    setMinAge(bounds.minAge);
    setMaxAge(bounds.maxAge);
    setMinGlu(bounds.minGlu);
    setMaxGlu(bounds.maxGlu);
    setMinBmi(bounds.minBmi);
    setMaxBmi(bounds.maxBmi);
  };

  const filtered = useMemo(() => {
    return records.filter((r) => {
      if (outcomeFilter === '0' && r.Outcome !== 0) return false;
      if (outcomeFilter === '1' && r.Outcome !== 1) return false;
      if (r.Age < minAge || r.Age > maxAge) return false;
      if (r.Glucose < minGlu || r.Glucose > maxGlu) return false;
      if (r.BMI < minBmi || r.BMI > maxBmi) return false;
      return true;
    });
  }, [records, outcomeFilter, minAge, maxAge, minGlu, maxGlu, minBmi, maxBmi]);

  const ov = useMemo(() => computeOverview(filtered), [filtered]);
  const gluHist = useMemo(() => computeHistogram(filtered, 'Glucose', 16), [filtered]);
  const boxData = useMemo(() => computeBoxplot(filtered, boxAttr), [filtered, boxAttr]);
  const groups = useMemo(() => computeGroupSummaries(filtered), [filtered]);
  const { ranking } = useMemo(() => computeCorrelation(filtered), [filtered]);
  const stats = useMemo(() => computeDescriptiveStats(filtered), [filtered]);

  const pieData = [
    { name: 'Outcome 0 (Non-Diabetes)', value: ov.outcome_0_count, pct: ov.outcome_0_pct },
    { name: 'Outcome 1 (Diabetes)', value: ov.outcome_1_count, pct: ov.outcome_1_pct },
  ];

  const isFiltered = filtered.length < records.length;

  return (
    <div className="space-y-6">
      {/* Overview Hero Strip with Opacity Backdrop */}
      <div className="relative overflow-hidden rounded-2xl border border-cyan-500/20 bg-navy-950 p-5 text-white shadow-card">
        <img
          src="/images/dashboard-bg.jpeg"
          alt="Overview Backdrop"
          className="pointer-events-none absolute inset-0 h-full w-full object-cover object-right opacity-35"
        />
        <div className="pointer-events-none absolute inset-0 bg-gradient-to-r from-[#061326] via-[#0a1f3d]/90 to-transparent" />
        <div className="relative z-10 flex flex-wrap items-center justify-between gap-4">
          <div>
            <span className="inline-flex items-center gap-1.5 rounded-full bg-cyan-500/20 px-3 py-0.5 text-[11px] font-semibold text-cyan-200">
              Overview Analytics • Real-Time Filtering
            </span>
            <h2 className="mt-2 text-lg font-bold sm:text-xl">
              Overview Dashboard — Populasi Klinis &amp; Statistik Diabetes
            </h2>
            <p className="mt-0.5 text-xs text-cyan-100/90">
              Saring Outcome, Age, Glucose, dan BMI untuk memperbarui seluruh KPI, grafik distribusi, dan korelasi.
            </p>
          </div>
          <div className="rounded-xl border border-white/15 bg-white/10 px-4 py-2 text-right backdrop-blur-sm">
            <div className="text-[10px] uppercase tracking-wider text-cyan-200">Populasi Aktif</div>
            <div className="text-lg font-extrabold text-white">
              {filtered.length.toLocaleString()} <span className="text-xs font-normal text-slate-300">/ {records.length.toLocaleString()}</span>
            </div>
          </div>
        </div>
      </div>

      {/* Dynamic Filter Toolbar */}
      <div className="rounded-2xl border border-slate-200/80 bg-white p-5 shadow-soft dark:border-slate-800 dark:bg-[#0b172a]">
        <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-2">
            <SlidersHorizontal className="h-4 w-4 text-cyan-600 dark:text-cyan-400" />
            <h2 className="text-sm font-bold text-navy-900 dark:text-white">
              Filter Dinamis Dashboard
            </h2>
            <span className="rounded-full bg-cyan-50 px-2.5 py-0.5 text-[11px] font-semibold text-cyan-700 dark:bg-cyan-500/15 dark:text-cyan-300">
              {filtered.length.toLocaleString()} / {records.length.toLocaleString()} baris
            </span>
          </div>
          <button
            type="button"
            onClick={resetFilters}
            className="inline-flex items-center gap-1.5 rounded-xl border border-slate-200 bg-slate-50 px-3 py-1.5 text-xs font-semibold text-slate-600 hover:border-cyan-400 hover:text-cyan-700 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-300"
          >
            <RotateCcw className="h-3.5 w-3.5" /> Reset Filter
          </button>
        </div>

        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
          <div>
            <label className="text-xs font-semibold text-slate-600 dark:text-slate-300">
              Status Outcome
            </label>
            <select
              value={outcomeFilter}
              onChange={(e) => setOutcomeFilter(e.target.value)}
              className="mt-1.5 w-full rounded-xl border border-slate-200 bg-slate-50 px-3 py-2 text-xs text-slate-800 outline-none focus:border-cyan-500 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-100"
            >
              <option value="all">Semua (Outcome 0 &amp; 1)</option>
              <option value="0">0 (Non-Diabetes)</option>
              <option value="1">1 (Diabetes)</option>
            </select>
          </div>

          <div>
            <label className="text-xs font-semibold text-slate-600 dark:text-slate-300">
              Rentang Usia: {minAge}–{maxAge} thn
            </label>
            <div className="mt-1.5 grid grid-cols-2 gap-2">
              <input
                type="number"
                value={minAge}
                min={bounds.minAge}
                max={maxAge}
                onChange={(e) => setMinAge(Number(e.target.value) || bounds.minAge)}
                className="rounded-xl border border-slate-200 bg-slate-50 px-2.5 py-2 text-xs dark:border-slate-700 dark:bg-slate-900"
              />
              <input
                type="number"
                value={maxAge}
                min={minAge}
                max={bounds.maxAge}
                onChange={(e) => setMaxAge(Number(e.target.value) || bounds.maxAge)}
                className="rounded-xl border border-slate-200 bg-slate-50 px-2.5 py-2 text-xs dark:border-slate-700 dark:bg-slate-900"
              />
            </div>
          </div>

          <div>
            <label className="text-xs font-semibold text-slate-600 dark:text-slate-300">
              Rentang Glucose: {minGlu}–{maxGlu} mg/dL
            </label>
            <div className="mt-1.5 grid grid-cols-2 gap-2">
              <input
                type="number"
                value={minGlu}
                min={bounds.minGlu}
                max={maxGlu}
                onChange={(e) => setMinGlu(Number(e.target.value) || 0)}
                className="rounded-xl border border-slate-200 bg-slate-50 px-2.5 py-2 text-xs dark:border-slate-700 dark:bg-slate-900"
              />
              <input
                type="number"
                value={maxGlu}
                min={minGlu}
                max={bounds.maxGlu}
                onChange={(e) => setMaxGlu(Number(e.target.value) || bounds.maxGlu)}
                className="rounded-xl border border-slate-200 bg-slate-50 px-2.5 py-2 text-xs dark:border-slate-700 dark:bg-slate-900"
              />
            </div>
          </div>

          <div>
            <label className="text-xs font-semibold text-slate-600 dark:text-slate-300">
              Rentang BMI: {minBmi}–{maxBmi} kg/m²
            </label>
            <div className="mt-1.5 grid grid-cols-2 gap-2">
              <input
                type="number"
                step="0.5"
                value={minBmi}
                min={bounds.minBmi}
                max={maxBmi}
                onChange={(e) => setMinBmi(Number(e.target.value) || 0)}
                className="rounded-xl border border-slate-200 bg-slate-50 px-2.5 py-2 text-xs dark:border-slate-700 dark:bg-slate-900"
              />
              <input
                type="number"
                step="0.5"
                value={maxBmi}
                min={minBmi}
                max={bounds.maxBmi}
                onChange={(e) => setMaxBmi(Number(e.target.value) || bounds.maxBmi)}
                className="rounded-xl border border-slate-200 bg-slate-50 px-2.5 py-2 text-xs dark:border-slate-700 dark:bg-slate-900"
              />
            </div>
          </div>
        </div>
      </div>

      {filtered.length === 0 ? (
        <div className="rounded-2xl border border-amber-200 bg-amber-50 p-6 text-sm text-amber-800 dark:border-amber-800 dark:bg-amber-950/40 dark:text-amber-200">
          Tidak ada observasi yang cocok dengan filter saat ini. Silakan klik Reset Filter.
        </div>
      ) : (
        <>
          {/* 5 Dynamic KPI Cards */}
          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-5">
            <StatCard
              title="Dataset Tampil"
              value={ov.total_rows.toLocaleString()}
              subtext={isFiltered ? `Dari ${records.length.toLocaleString()} baris` : `${ov.total_columns} kolom asli`}
              icon={Database}
              accent="cyan"
            />
            <StatCard
              title="Diabetes Indicated"
              value={ov.outcome_1_count.toLocaleString()}
              subtext="Outcome = 1"
              icon={UserCheck}
              accent="rose"
            />
            <StatCard
              title="No Diabetes"
              value={ov.outcome_0_count.toLocaleString()}
              subtext="Outcome = 0"
              icon={UserX}
              accent="emerald"
            />
            <StatCard
              title="Prevalensi"
              value={`${ov.outcome_1_pct}%`}
              subtext={`Rasio ${ov.imbalance_ratio}:1`}
              icon={Percent}
              accent="amber"
            />
            <StatCard
              title="Mean Glucose / BMI"
              value={ov.mean_glucose}
              subtext={`BMI rata-rata ${ov.mean_bmi} kg/m²`}
              icon={Activity}
              accent="navy"
            />
          </div>

          {/* Charts Row 1 */}
          <div className="grid gap-6 lg:grid-cols-2">
            <ChartCard
              title="Distribusi Outcome Diabetes"
              subtitle="Proporsi Outcome 0 vs Outcome 1 pada populasi terpilih"
              fileName="overview-outcome-donut.png"
              caption={`Non-Diabetes: ${ov.outcome_0_pct}% | Diabetes: ${ov.outcome_1_pct}%`}
            >
              <div className="h-[290px]">
                <ResponsiveContainer width="100%" height="100%">
                  <PieChart>
                    <Pie
                      data={pieData}
                      dataKey="value"
                      nameKey="name"
                      cx="50%"
                      cy="50%"
                      innerRadius={62}
                      outerRadius={98}
                      paddingAngle={4}
                    >
                      <Cell fill="#06b6d4" />
                      <Cell fill="#e11d48" />
                    </Pie>
                    <Tooltip formatter={(v, _n, p) => [`${v.toLocaleString()} (${p.payload.pct}%)`, 'Jumlah']} />
                    <Legend />
                  </PieChart>
                </ResponsiveContainer>
              </div>
            </ChartCard>

            <ChartCard
              title="Distribusi Kadar Glucose (mg/dL)"
              subtitle="Perbandingan histogram Outcome 0 vs Outcome 1"
              fileName="overview-glucose-hist.png"
              caption="Kadar Glucose >=126 mg/dL berasosiasi kuat dengan lonjakan kasus Outcome 1."
            >
              <div className="h-[290px]">
                <ResponsiveContainer width="100%" height="100%">
                  <BarChart data={gluHist}>
                    <CartesianGrid strokeDasharray="3 3" opacity={0.25} />
                    <XAxis dataKey="bin" tick={{ fontSize: 10 }} interval={2} />
                    <YAxis tick={{ fontSize: 11 }} />
                    <Tooltip />
                    <Legend />
                    <Bar dataKey="outcome0" name="Outcome 0" stackId="a" fill="#06b6d4" />
                    <Bar dataKey="outcome1" name="Outcome 1" stackId="a" fill="#e11d48" radius={[4, 4, 0, 0]} />
                  </BarChart>
                </ResponsiveContainer>
              </div>
            </ChartCard>
          </div>

          {/* Charts Row 2 */}
          <div className="grid gap-6 lg:grid-cols-2">
            <ChartCard
              title={`Box Plot: ${boxAttr} per Outcome`}
              subtitle="Perbandingan median, IQR, dan rentang nilai antar kelas"
              fileName={`overview-boxplot-${boxAttr}.png`}
              controls={
                <select
                  value={boxAttr}
                  onChange={(e) => setBoxAttr(e.target.value)}
                  className="rounded-xl border border-slate-200 bg-slate-50 px-2.5 py-1 text-xs font-medium dark:border-slate-700 dark:bg-slate-800"
                >
                  {['Glucose', 'BMI', 'Age', 'BloodPressure', 'Insulin', 'Pregnancies', 'SkinThickness', 'DiabetesPedigreeFunction'].map(
                    (c) => (
                      <option key={c} value={c}>{c}</option>
                    )
                  )}
                </select>
              }
            >
              <BoxPlotChart boxplotData={boxData} attributeName={boxAttr} />
            </ChartCard>

            <ChartCard
              title="Prevalensi Diabetes per Kategori Glukosa & Usia"
              subtitle="Persentase kasus Outcome 1 pada setiap segmen klinis"
              fileName="overview-segment-rates.png"
            >
              <div className="h-[290px]">
                <ResponsiveContainer width="100%" height="100%">
                  <BarChart data={groups.ageGroups}>
                    <CartesianGrid strokeDasharray="3 3" opacity={0.25} />
                    <XAxis dataKey="category" tick={{ fontSize: 11 }} />
                    <YAxis unit="%" tick={{ fontSize: 11 }} />
                    <Tooltip formatter={(v) => [`${v}%`, 'Prevalensi Diabetes']} />
                    <Bar dataKey="diabetesRate" name="Prevalensi (%)" fill="#0284c7" radius={[6, 6, 0, 0]} />
                  </BarChart>
                </ResponsiveContainer>
              </div>
            </ChartCard>
          </div>

          {/* Bottom Summary: Top Correlations + ML Best Model */}
          <div className="grid gap-6 lg:grid-cols-12">
            <div className="rounded-2xl border border-slate-200/80 bg-white p-5 shadow-soft dark:border-slate-800 dark:bg-[#0b172a] lg:col-span-7">
              <h3 className="text-sm font-bold text-navy-900 dark:text-white">
                Statistik Deskriptif Ringkas ({filtered.length.toLocaleString()} baris)
              </h3>
              <div className="mt-3 overflow-x-auto">
                <table className="w-full text-left text-xs">
                  <thead>
                    <tr className="border-b border-slate-200 text-slate-500 dark:border-slate-800">
                      <th className="py-2 pr-3">Atribut</th>
                      <th className="py-2 pr-3">Mean</th>
                      <th className="py-2 pr-3">Median</th>
                      <th className="py-2 pr-3">Min–Max</th>
                      <th className="py-2 pr-3">Mean O=0</th>
                      <th className="py-2">Mean O=1</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100 dark:divide-slate-800/70">
                    {stats.map((s) => (
                      <tr key={s.attribute}>
                        <td className="py-2 pr-3 font-semibold text-navy-900 dark:text-cyan-300">{s.attribute}</td>
                        <td className="py-2 pr-3">{s.mean}</td>
                        <td className="py-2 pr-3">{s.median}</td>
                        <td className="py-2 pr-3">{s.min} – {s.max}</td>
                        <td className="py-2 pr-3 text-cyan-700 dark:text-cyan-400">{s.mean_outcome_0 ?? '-'}</td>
                        <td className="py-2 text-rose-600 dark:text-rose-400">{s.mean_outcome_1 ?? '-'}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>

            <div className="rounded-2xl border border-slate-200/80 bg-white p-5 shadow-soft dark:border-slate-800 dark:bg-[#0b172a] lg:col-span-5">
              <h3 className="text-sm font-bold text-navy-900 dark:text-white">
                Top Korelasi &amp; Model ML Terbaik
              </h3>
              <div className="mt-3 space-y-2.5">
                {ranking.slice(0, 4).map((r) => (
                  <div key={r.feature} className="flex items-center justify-between rounded-xl bg-slate-50 px-3 py-2 text-xs dark:bg-slate-900/70">
                    <span className="font-semibold text-navy-900 dark:text-slate-200">{r.feature}</span>
                    <span className="rounded-full bg-cyan-50 px-2.5 py-0.5 font-bold text-cyan-700 dark:bg-cyan-500/15 dark:text-cyan-300">
                      r = {r.correlation} ({r.strength})
                    </span>
                  </div>
                ))}
              </div>
              <div className="mt-4 rounded-xl bg-gradient-to-r from-navy-900 to-cyan-700 p-4 text-white">
                <div className="flex items-center gap-2 text-xs font-bold text-emerald-300">
                  <Award className="h-4 w-4" /> Model Terbaik: {metadata.best_model.name}
                </div>
                <p className="mt-1 text-xs text-cyan-100">
                  Accuracy {metadata.best_model.test_metrics.accuracy}% • Recall {metadata.best_model.test_metrics.recall}% • F1 {metadata.best_model.test_metrics.f1_score}% • ROC-AUC {metadata.best_model.test_metrics.roc_auc}%
                </p>
                <button
                  type="button"
                  onClick={() => onNavigate('ml-performance')}
                  className="mt-3 rounded-lg bg-white/15 px-3 py-1.5 text-[11px] font-bold hover:bg-white/25"
                >
                  Lihat Detail ML Performance →
                </button>
              </div>
            </div>
          </div>
        </>
      )}
    </div>
  );
}
