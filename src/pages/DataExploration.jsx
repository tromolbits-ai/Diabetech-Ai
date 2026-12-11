import React, { useMemo, useState } from 'react';
import {
  Activity,
  Database,
  Download,
  Percent,
  RotateCcw,
  Search,
  UserCheck,
} from 'lucide-react';
import {
  Bar,
  BarChart,
  CartesianGrid,
  Legend,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import BoxPlotChart from '../components/BoxPlotChart.jsx';
import ChartCard from '../components/ChartCard.jsx';
import StatCard from '../components/StatCard.jsx';
import {
  ALL_COLUMNS,
  computeBoxplot,
  computeDescriptiveStats,
  computeHistogram,
  computeOverview,
  FEATURE_COLUMNS,
} from '../services/dataEngine.js';
import { downloadCsv, downloadDatasetCsv } from '../services/reportGenerator.js';

export default function DataExploration({ records }) {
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

  const [search, setSearch] = useState('');
  const [outcome, setOutcome] = useState('all');
  const [minAge, setMinAge] = useState(bounds.minAge);
  const [maxAge, setMaxAge] = useState(bounds.maxAge);
  const [minGlu, setMinGlu] = useState(bounds.minGlu);
  const [maxGlu, setMaxGlu] = useState(bounds.maxGlu);
  const [minBmi, setMinBmi] = useState(bounds.minBmi);
  const [maxBmi, setMaxBmi] = useState(bounds.maxBmi);
  const [previewLimit, setPreviewLimit] = useState(50);
  const [selectedFeat, setSelectedFeat] = useState('Glucose');

  const resetAll = () => {
    setSearch('');
    setOutcome('all');
    setMinAge(bounds.minAge);
    setMaxAge(bounds.maxAge);
    setMinGlu(bounds.minGlu);
    setMaxGlu(bounds.maxGlu);
    setMinBmi(bounds.minBmi);
    setMaxBmi(bounds.maxBmi);
  };

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return records.filter((r) => {
      if (outcome === '0' && r.Outcome !== 0) return false;
      if (outcome === '1' && r.Outcome !== 1) return false;
      if (r.Age < minAge || r.Age > maxAge) return false;
      if (r.Glucose < minGlu || r.Glucose > maxGlu) return false;
      if (r.BMI < minBmi || r.BMI > maxBmi) return false;
      if (q) {
        const hit = ALL_COLUMNS.some((c) => String(r[c]).toLowerCase().includes(q));
        if (!hit) return false;
      }
      return true;
    });
  }, [records, search, outcome, minAge, maxAge, minGlu, maxGlu, minBmi, maxBmi]);

  const ov = useMemo(() => computeOverview(filtered), [filtered]);
  const stats = useMemo(() => computeDescriptiveStats(filtered), [filtered]);
  const histData = useMemo(() => computeHistogram(filtered, selectedFeat, 18), [filtered, selectedFeat]);
  const boxData = useMemo(() => computeBoxplot(filtered, selectedFeat), [filtered, selectedFeat]);

  const coveragePct = records.length ? ((filtered.length / records.length) * 100).toFixed(1) : '0';

  return (
    <div className="space-y-6">
      {/* Filter Controls */}
      <div className="rounded-2xl border border-slate-200/80 bg-white p-5 shadow-soft dark:border-slate-800 dark:bg-[#0b172a]">
        <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
          <div>
            <h2 className="text-base font-bold text-navy-900 dark:text-white">
              Eksplorasi &amp; Penyaringan Data Multikriteria
            </h2>
            <p className="text-xs text-slate-500 dark:text-slate-400">
              Saring observasi secara real-time untuk mengamati perubahan statistik deskriptif dan distribusi fitur.
            </p>
          </div>
          <button
            type="button"
            onClick={resetAll}
            className="inline-flex items-center gap-1.5 rounded-xl border border-slate-200 bg-slate-50 px-3 py-2 text-xs font-semibold text-slate-600 hover:border-cyan-400 hover:text-cyan-700 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-300"
          >
            <RotateCcw className="h-3.5 w-3.5" /> Reset Filter
          </button>
        </div>

        <div className="grid gap-4 md:grid-cols-3">
          <div>
            <label className="text-xs font-semibold text-slate-600 dark:text-slate-300">
              Cari Nilai di Seluruh Kolom
            </label>
            <div className="relative mt-1.5">
              <Search className="absolute left-3 top-2.5 h-4 w-4 text-slate-400" />
              <input
                type="text"
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                placeholder="Ketik angka, misal 179 atau 38.0..."
                className="w-full rounded-xl border border-slate-200 bg-slate-50 py-2 pl-9 pr-3 text-xs outline-none focus:border-cyan-500 dark:border-slate-700 dark:bg-slate-900"
              />
            </div>
          </div>

          <div>
            <label className="text-xs font-semibold text-slate-600 dark:text-slate-300">
              Filter Outcome
            </label>
            <select
              value={outcome}
              onChange={(e) => setOutcome(e.target.value)}
              className="mt-1.5 w-full rounded-xl border border-slate-200 bg-slate-50 px-3 py-2 text-xs outline-none focus:border-cyan-500 dark:border-slate-700 dark:bg-slate-900"
            >
              <option value="all">Semua</option>
              <option value="0">0 (Tidak Diabetes)</option>
              <option value="1">1 (Diabetes)</option>
            </select>
          </div>

          <div>
            <label className="text-xs font-semibold text-slate-600 dark:text-slate-300">
              Jumlah Baris Preview
            </label>
            <select
              value={previewLimit}
              onChange={(e) => setPreviewLimit(Number(e.target.value))}
              className="mt-1.5 w-full rounded-xl border border-slate-200 bg-slate-50 px-3 py-2 text-xs outline-none focus:border-cyan-500 dark:border-slate-700 dark:bg-slate-900"
            >
              {[20, 50, 100, 300, records.length].map((n) => (
                <option key={n} value={n}>
                  {n === records.length ? `Semua (${n.toLocaleString()})` : `${n} baris`}
                </option>
              ))}
            </select>
          </div>
        </div>

        <div className="mt-4 grid gap-4 md:grid-cols-3">
          <div>
            <label className="text-xs font-semibold text-slate-600 dark:text-slate-300">
              Age (Tahun): {minAge} – {maxAge}
            </label>
            <div className="mt-1.5 grid grid-cols-2 gap-2">
              <input type="number" value={minAge} onChange={(e) => setMinAge(Number(e.target.value) || 0)} className="rounded-xl border border-slate-200 bg-slate-50 px-2.5 py-1.5 text-xs dark:border-slate-700 dark:bg-slate-900" />
              <input type="number" value={maxAge} onChange={(e) => setMaxAge(Number(e.target.value) || 120)} className="rounded-xl border border-slate-200 bg-slate-50 px-2.5 py-1.5 text-xs dark:border-slate-700 dark:bg-slate-900" />
            </div>
          </div>
          <div>
            <label className="text-xs font-semibold text-slate-600 dark:text-slate-300">
              Glucose (mg/dL): {minGlu} – {maxGlu}
            </label>
            <div className="mt-1.5 grid grid-cols-2 gap-2">
              <input type="number" value={minGlu} onChange={(e) => setMinGlu(Number(e.target.value) || 0)} className="rounded-xl border border-slate-200 bg-slate-50 px-2.5 py-1.5 text-xs dark:border-slate-700 dark:bg-slate-900" />
              <input type="number" value={maxGlu} onChange={(e) => setMaxGlu(Number(e.target.value) || 300)} className="rounded-xl border border-slate-200 bg-slate-50 px-2.5 py-1.5 text-xs dark:border-slate-700 dark:bg-slate-900" />
            </div>
          </div>
          <div>
            <label className="text-xs font-semibold text-slate-600 dark:text-slate-300">
              BMI (kg/m²): {minBmi} – {maxBmi}
            </label>
            <div className="mt-1.5 grid grid-cols-2 gap-2">
              <input type="number" step="0.5" value={minBmi} onChange={(e) => setMinBmi(Number(e.target.value) || 0)} className="rounded-xl border border-slate-200 bg-slate-50 px-2.5 py-1.5 text-xs dark:border-slate-700 dark:bg-slate-900" />
              <input type="number" step="0.5" value={maxBmi} onChange={(e) => setMaxBmi(Number(e.target.value) || 80)} className="rounded-xl border border-slate-200 bg-slate-50 px-2.5 py-1.5 text-xs dark:border-slate-700 dark:bg-slate-900" />
            </div>
          </div>
        </div>
      </div>

      {/* 5 Dynamic KPIs */}
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-5">
        <StatCard title="Baris Terfilter" value={filtered.length.toLocaleString()} subtext={`dari ${records.length.toLocaleString()}`} icon={Database} accent="cyan" />
        <StatCard title="Outcome 1 (Terfilter)" value={ov.outcome_1_count.toLocaleString()} subtext={`${ov.outcome_1_pct}% proporsi`} icon={UserCheck} accent="rose" />
        <StatCard title="Mean Glucose" value={ov.mean_glucose} subtext="mg/dL (terfilter)" icon={Activity} accent="navy" />
        <StatCard title="Mean BMI" value={ov.mean_bmi} subtext="kg/m² (terfilter)" icon={Activity} accent="emerald" />
        <StatCard title="Cakupan Filter" value={`${coveragePct}%`} subtext={`Missing: ${ov.missing_values}`} icon={Percent} accent="amber" />
      </div>

      {/* Data Preview + Exports */}
      <div className="rounded-2xl border border-slate-200/80 bg-white p-5 shadow-soft dark:border-slate-800 dark:bg-[#0b172a]">
        <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
          <h3 className="text-sm font-bold text-navy-900 dark:text-white">
            Tabel Preview Dataset ({Math.min(previewLimit, filtered.length).toLocaleString()} dari {filtered.length.toLocaleString()} baris)
          </h3>
          <div className="flex flex-wrap gap-2">
            <button
              type="button"
              disabled={!filtered.length}
              onClick={() => downloadCsv(filtered, 'data_kel_visdat_filtered.csv', ALL_COLUMNS)}
              className="inline-flex items-center gap-1.5 rounded-xl bg-cyan-600 px-3.5 py-2 text-xs font-bold text-white hover:bg-cyan-500 disabled:opacity-40"
            >
              <Download className="h-3.5 w-3.5" /> CSV Terfilter ({filtered.length.toLocaleString()})
            </button>
            <button
              type="button"
              onClick={() => downloadDatasetCsv(records)}
              className="inline-flex items-center gap-1.5 rounded-xl border border-slate-200 bg-slate-50 px-3.5 py-2 text-xs font-semibold text-slate-700 hover:border-cyan-400 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200"
            >
              <Download className="h-3.5 w-3.5" /> CSV Penuh
            </button>
          </div>
        </div>

        <div className="max-h-[340px] overflow-auto rounded-xl border border-slate-200/80 dark:border-slate-800">
          <table className="w-full text-left text-xs">
            <thead className="sticky top-0 bg-slate-100 text-slate-600 dark:bg-slate-900 dark:text-slate-300">
              <tr>
                <th className="px-3 py-2.5">#</th>
                {ALL_COLUMNS.map((c) => (
                  <th key={c} className="px-3 py-2.5">{c}</th>
                ))}
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 dark:divide-slate-800/70">
              {filtered.slice(0, previewLimit).map((r) => (
                <tr key={r.id} className="hover:bg-cyan-50/40 dark:hover:bg-slate-800/40">
                  <td className="px-3 py-2 text-slate-400">{r.id}</td>
                  {ALL_COLUMNS.map((c) => (
                    <td key={c} className="px-3 py-2">
                      {c === 'Outcome' ? (
                        <span
                          className={`rounded-full px-2 py-0.5 text-[11px] font-bold ${
                            r[c] === 1
                              ? 'bg-rose-100 text-rose-700 dark:bg-rose-950/60 dark:text-rose-300'
                              : 'bg-cyan-100 text-cyan-700 dark:bg-cyan-950/60 dark:text-cyan-300'
                          }`}
                        >
                          {r[c]}
                        </span>
                      ) : (
                        r[c]
                      )}
                    </td>
                  ))}
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>

      {filtered.length > 0 && (
        <>
          {/* Dynamic Descriptive Stats */}
          <div className="rounded-2xl border border-slate-200/80 bg-white p-5 shadow-soft dark:border-slate-800 dark:bg-[#0b172a]">
            <h3 className="mb-3 text-sm font-bold text-navy-900 dark:text-white">
              Statistik Deskriptif Dinamis (n = {filtered.length.toLocaleString()})
            </h3>
            <div className="overflow-x-auto">
              <table className="w-full text-left text-xs">
                <thead>
                  <tr className="border-b border-slate-200 text-slate-500 dark:border-slate-800">
                    <th className="py-2 pr-3">Atribut</th>
                    <th className="py-2 pr-3">Mean</th>
                    <th className="py-2 pr-3">Median</th>
                    <th className="py-2 pr-3">Std Dev</th>
                    <th className="py-2 pr-3">Min</th>
                    <th className="py-2 pr-3">Q1</th>
                    <th className="py-2 pr-3">Q3</th>
                    <th className="py-2 pr-3">IQR</th>
                    <th className="py-2 pr-3">Max</th>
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
                      <td className="py-2 pr-3">{s.std}</td>
                      <td className="py-2 pr-3">{s.min}</td>
                      <td className="py-2 pr-3">{s.q1}</td>
                      <td className="py-2 pr-3">{s.q3}</td>
                      <td className="py-2 pr-3">{s.iqr}</td>
                      <td className="py-2 pr-3">{s.max}</td>
                      <td className="py-2 pr-3 text-cyan-700 dark:text-cyan-400">{s.mean_outcome_0 ?? '-'}</td>
                      <td className="py-2 text-rose-600 dark:text-rose-400">{s.mean_outcome_1 ?? '-'}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>

          {/* Feature Distribution */}
          <div className="grid gap-6 lg:grid-cols-2">
            <ChartCard
              title={`Histogram: ${selectedFeat}`}
              subtitle="Distribusi pada data terfilter"
              fileName={`explore-hist-${selectedFeat}.png`}
              controls={
                <select
                  value={selectedFeat}
                  onChange={(e) => setSelectedFeat(e.target.value)}
                  className="rounded-xl border border-slate-200 bg-slate-50 px-2.5 py-1 text-xs font-medium dark:border-slate-700 dark:bg-slate-800"
                >
                  {FEATURE_COLUMNS.map((c) => (
                    <option key={c} value={c}>{c}</option>
                  ))}
                </select>
              }
            >
              <div className="h-[270px]">
                <ResponsiveContainer width="100%" height="100%">
                  <BarChart data={histData}>
                    <CartesianGrid strokeDasharray="3 3" opacity={0.25} />
                    <XAxis dataKey="bin" tick={{ fontSize: 10 }} interval={2} />
                    <YAxis tick={{ fontSize: 11 }} />
                    <Tooltip />
                    <Legend />
                    <Bar dataKey="outcome0" name="Outcome 0" stackId="a" fill="#06b6d4" />
                    <Bar dataKey="outcome1" name="Outcome 1" stackId="a" fill="#e11d48" />
                  </BarChart>
                </ResponsiveContainer>
              </div>
            </ChartCard>

            <ChartCard
              title={`Box Plot: ${selectedFeat}`}
              subtitle="Sebaran kuartil dan outlier pada data terfilter"
              fileName={`explore-box-${selectedFeat}.png`}
            >
              <BoxPlotChart boxplotData={boxData} attributeName={selectedFeat} />
            </ChartCard>
          </div>
        </>
      )}
    </div>
  );
}
