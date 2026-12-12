import React, { useMemo, useState } from 'react';
import {
  Activity,
  ArrowRight,
  BarChart3,
  Bot,
  BrainCircuit,
  CheckCircle2,
  Cpu,
  Database,
  Flame,
  RotateCcw,
  Search,
  Sparkles,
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
import ChartCard from '../components/ChartCard.jsx';
import StatCard from '../components/StatCard.jsx';
import {
  computeClinicalRiskMatrix,
  computeCorrelation,
  computeOverview,
} from '../services/dataEngine.js';

export default function HomePage({ records, metadata, onNavigate }) {
  const [outcomeFilter, setOutcomeFilter] = useState('all');
  const [glucoseFilter, setGlucoseFilter] = useState('all');
  const [bmiFilter, setBmiFilter] = useState('all');

  const filteredRecords = useMemo(() => {
    return records.filter((r) => {
      if (outcomeFilter === '0' && r.Outcome !== 0) return false;
      if (outcomeFilter === '1' && r.Outcome !== 1) return false;
      if (glucoseFilter === 'normal' && r.Glucose >= 100) return false;
      if (glucoseFilter === 'prediabetes' && (r.Glucose < 100 || r.Glucose >= 126)) return false;
      if (glucoseFilter === 'high' && r.Glucose < 126) return false;
      if (bmiFilter === 'normal' && r.BMI >= 25) return false;
      if (bmiFilter === 'overweight' && (r.BMI < 25 || r.BMI >= 30)) return false;
      if (bmiFilter === 'obese' && r.BMI < 30) return false;
      return true;
    });
  }, [records, outcomeFilter, glucoseFilter, bmiFilter]);

  const ov = useMemo(() => computeOverview(filteredRecords), [filteredRecords]);
  const { ranking } = useMemo(() => computeCorrelation(filteredRecords), [filteredRecords]);
  const riskMatrix = useMemo(() => computeClinicalRiskMatrix(records), [records]);
  const best = metadata.best_model;

  const resetQuickFilter = () => {
    setOutcomeFilter('all');
    setGlucoseFilter('all');
    setBmiFilter('all');
  };

  const pieData = [
    { name: 'Outcome 0 (Non-Diabetes)', value: ov.outcome_0_count, pct: ov.outcome_0_pct },
    { name: 'Outcome 1 (Diabetes)', value: ov.outcome_1_count, pct: ov.outcome_1_pct },
  ];

  const modelBarData = metadata.models.map((m) => ({
    name: m.short_name,
    Accuracy: m.test_metrics.accuracy,
    'F1-Score': m.test_metrics.f1_score,
  }));

  const heroFeatures = [
    {
      title: '3.000 Data Klinis',
      sub: '0 missing & 0 duplikat',
      icon: Database,
      color: 'text-cyan-300',
      target: 'dataset',
    },
    {
      title: '4 Pipeline ML',
      sub: 'SVM, NB, DT & Random Forest',
      icon: Cpu,
      color: 'text-sky-300',
      target: 'ml-performance',
    },
    {
      title: 'Skrining Real-Time',
      sub: 'Gauge, What-If & Batch CSV',
      icon: BrainCircuit,
      color: 'text-emerald-300',
      target: 'prediction',
    },
    {
      title: 'AI Insight & PDF',
      sub: '9 bagian laporan otomatis',
      icon: Sparkles,
      color: 'text-amber-300',
      target: 'insight',
    },
  ];

  const quickChips = [
    { label: `SVM (RBF) • ${metadata.models[0]?.test_metrics?.accuracy}%`, target: 'ml-performance' },
    { label: `Random Forest • ${metadata.models[3]?.test_metrics?.accuracy}%`, target: 'ml-performance' },
    { label: 'Prediksi Risiko AI', target: 'prediction' },
    { label: 'AI Assistant Chatbot', target: 'assistant' },
  ];

  const moduleTiles = [
    { id: 'overview', title: 'Overview Dashboard', desc: 'Filter usia, glukosa & BMI real-time', icon: BarChart3, accent: 'from-cyan-500 to-sky-600' },
    { id: 'exploration', title: 'Data Exploration', desc: 'Pencarian & statistik deskriptif dinamis', icon: Search, accent: 'from-sky-500 to-blue-600' },
    { id: 'visualization', title: 'Data Visualization', desc: 'Matriks risiko klinis, box plot & heatmap', icon: Activity, accent: 'from-teal-500 to-emerald-600' },
    { id: 'ml-performance', title: 'ML Performance', desc: 'ROC, PR curve, confusion matrix & 10-Fold CV', icon: Cpu, accent: 'from-indigo-500 to-violet-600' },
    { id: 'prediction', title: 'AI Risk Prediction', desc: 'Prediksi 4 model, What-If & batch CSV', icon: BrainCircuit, accent: 'from-rose-500 to-pink-600' },
    { id: 'assistant', title: 'AI Assistant', desc: 'Tanya dataset atau simulasi lewat chat', icon: Bot, accent: 'from-amber-500 to-orange-600' },
  ];

  return (
    <div className="pb-12">
      {/* Full-Bleed Reference Hero Section with Opacity Backdrop & Curved Wave */}
      <section className="relative overflow-hidden bg-[#061326] text-white">
        <img
          src="/images/dashboard-bg.jpeg"
          alt="DIABETECH AI Background"
          className="pointer-events-none absolute inset-0 h-full w-full object-cover object-center opacity-60"
        />
        <div className="pointer-events-none absolute inset-0 bg-gradient-to-b from-[#061326]/75 via-[#091c38]/55 to-[#061326]/88" />

        <div className="relative z-10 mx-auto max-w-[1320px] px-4 pt-5 pb-20 sm:px-6 sm:pt-7 sm:pb-24">
          {/* Top Status Strip (matching reference top floating pills) */}
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div className="inline-flex items-center gap-2 rounded-full border border-white/15 bg-navy-950/65 px-3.5 py-1.5 text-[11px] font-semibold text-slate-100 backdrop-blur-md">
              <CheckCircle2 className="h-3.5 w-3.5 text-emerald-400" />
              <span>{records.length.toLocaleString()} Data Klinis</span>
              <span className="text-slate-400">•</span>
              <span className="text-cyan-300">0 Missing &amp; 0 Duplikat</span>
            </div>

            <div className="inline-flex items-center gap-2 rounded-full border border-white/15 bg-navy-950/65 px-3.5 py-1.5 text-[11px] font-semibold text-slate-100 backdrop-blur-md">
              <span className="h-2 w-2 animate-pulse rounded-full bg-cyan-400" />
              <span>Model Terbaik: {best.short_name}</span>
              <span className="rounded-md bg-white/15 px-2 py-0.5 text-[10px] font-bold text-amber-300">
                Acc {best.test_metrics.accuracy}% • AUC {best.test_metrics.roc_auc}%
              </span>
            </div>
          </div>

          {/* Left-Aligned Context Pills */}
          <div className="mt-7 flex flex-wrap items-center justify-start gap-2.5 sm:mt-9">
            <div className="inline-flex items-center gap-2 rounded-full border border-white/20 bg-navy-950/65 px-3.5 py-1.5 text-xs font-semibold text-white backdrop-blur-md">
              <img
                src="/images/logo-teknokrat.png"
                alt="Universitas Teknokrat Indonesia"
                className="h-4 w-4 rounded-full bg-white object-contain p-[1px]"
              />
              <img
                src="/images/logo-icon.png"
                alt="DIABETECH"
                className="h-4 w-4 rounded-full bg-white object-contain"
              />
              <span>Diabetech AI • Riset Visualisasi Data</span>
            </div>
            <div className="inline-flex items-center gap-2 rounded-full border border-white/20 bg-navy-950/65 px-3.5 py-1.5 text-xs font-medium text-slate-200 backdrop-blur-md">
              <span>Dataset:</span>
              <span className="font-semibold text-amber-300">data_kel_visdat.csv (9 Kolom)</span>
            </div>
          </div>

          {/* Left-Aligned Hero Headline */}
          <div className="mt-5 max-w-4xl text-left">
            <h1 className="text-3xl font-extrabold leading-[1.14] tracking-tight text-white drop-shadow-sm sm:text-5xl">
              Analisis Risiko Diabetes
              <br />
              dengan{' '}
              <span className="text-cyan-300">Visualisasi Cerdas &amp;</span>
              <br />
              <span className="text-amber-300">Machine Learning</span>
            </h1>

            <p className="mt-4 max-w-2xl text-xs leading-relaxed text-slate-100/90 sm:text-sm">
              Eksplorasi {records.length.toLocaleString()} observasi klinis asli, bandingkan akurasi algoritma{' '}
              <b>Support Vector Machine</b>, <b>Naive Bayes</b>, <b>Decision Tree</b>, dan{' '}
              <b>Random Forest</b>, serta lakukan skrining risiko diabetes real-time dalam satu platform.
            </p>
          </div>

          {/* Quick-Access Highlight Pills */}
          <div className="mt-6 flex flex-wrap items-center justify-start gap-2">
            <span className="text-xs font-semibold text-amber-300">✨ Modul Unggulan:</span>
            {quickChips.map((chip) => (
              <button
                key={chip.label}
                type="button"
                onClick={() => onNavigate(chip.target)}
                className="inline-flex items-center gap-1.5 rounded-full border border-white/20 bg-navy-950/65 px-3.5 py-1.5 text-xs font-semibold text-white backdrop-blur-md transition hover:border-cyan-400 hover:bg-cyan-500/25"
              >
                <span>{chip.label}</span>
                <ArrowRight className="h-3 w-3 text-cyan-300" />
              </button>
            ))}
          </div>

          {/* 4 Left-Aligned Glassmorphism Feature Cards */}
          <div className="mt-7 grid max-w-4xl grid-cols-2 gap-3 lg:grid-cols-4">
            {heroFeatures.map((f) => {
              const Icon = f.icon;
              return (
                <button
                  key={f.title}
                  type="button"
                  onClick={() => onNavigate(f.target)}
                  className="rounded-2xl border border-white/20 bg-white/12 px-4 py-3.5 text-left backdrop-blur-md transition hover:-translate-y-0.5 hover:border-cyan-300/60 hover:bg-white/20"
                >
                  <div className={`inline-flex items-center justify-start gap-1.5 text-xs font-bold ${f.color}`}>
                    <Icon className="h-3.5 w-3.5" />
                    <span>{f.title}</span>
                  </div>
                  <div className="mt-1 text-[11px] text-slate-200">{f.sub}</div>
                </button>
              );
            })}
          </div>
        </div>

        {/* Bottom Curved Wave Divider */}
        <div className="pointer-events-none absolute bottom-0 left-0 right-0 overflow-hidden leading-none">
          <svg
            viewBox="0 0 1440 72"
            preserveAspectRatio="none"
            className="block h-10 w-full sm:h-14 fill-slate-50 dark:fill-[#060d1a]"
          >
            <path d="M0,32 C320,76 620,6 960,36 C1200,58 1350,42 1440,26 L1440,72 L0,72 Z" />
          </svg>
        </div>
      </section>

      {/* Main Content Container Below Wave */}
      <div className="relative z-20 mx-auto -mt-5 max-w-[1320px] space-y-6 px-4 sm:px-6">
        {/* Floating Quick Filter Pill Card (matching reference search/filter bar) */}
        <div className="rounded-2xl border border-slate-200/90 bg-white p-3.5 shadow-card dark:border-slate-800 dark:bg-[#0b172a]">
          <div className="grid gap-3 md:grid-cols-12 md:items-center">
            <div className="md:col-span-4">
              <select
                value={outcomeFilter}
                onChange={(e) => setOutcomeFilter(e.target.value)}
                className="w-full rounded-xl border border-slate-200 bg-slate-50 px-3.5 py-2.5 text-xs font-semibold text-slate-700 outline-none focus:border-cyan-500 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-200"
              >
                <option value="all">Semua Status Outcome (3.000 Data)</option>
                <option value="0">Outcome 0 — Tidak Terindikasi Diabetes</option>
                <option value="1">Outcome 1 — Terindikasi Diabetes</option>
              </select>
            </div>

            <div className="md:col-span-3">
              <select
                value={glucoseFilter}
                onChange={(e) => setGlucoseFilter(e.target.value)}
                className="w-full rounded-xl border border-slate-200 bg-slate-50 px-3.5 py-2.5 text-xs font-semibold text-slate-700 outline-none focus:border-cyan-500 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-200"
              >
                <option value="all">Seluruh Kadar Glukosa</option>
                <option value="normal">Normal (&lt;100 mg/dL)</option>
                <option value="prediabetes">Prediabetes (100–125 mg/dL)</option>
                <option value="high">Tinggi (&gt;=126 mg/dL)</option>
              </select>
            </div>

            <div className="md:col-span-3">
              <select
                value={bmiFilter}
                onChange={(e) => setBmiFilter(e.target.value)}
                className="w-full rounded-xl border border-slate-200 bg-slate-50 px-3.5 py-2.5 text-xs font-semibold text-slate-700 outline-none focus:border-cyan-500 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-200"
              >
                <option value="all">Seluruh Kategori BMI</option>
                <option value="normal">Normal (&lt;25 kg/m²)</option>
                <option value="overweight">Overweight (25–29.9 kg/m²)</option>
                <option value="obese">Obesitas (&gt;=30 kg/m²)</option>
              </select>
            </div>

            <div className="flex gap-2 md:col-span-2">
              <button
                type="button"
                onClick={resetQuickFilter}
                className="inline-flex w-full items-center justify-center gap-1.5 rounded-xl border border-slate-200 bg-white px-3 py-2.5 text-xs font-bold text-slate-700 transition hover:border-cyan-400 hover:text-cyan-700 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200"
              >
                <RotateCcw className="h-3.5 w-3.5" /> Reset Filter
              </button>
            </div>
          </div>
        </div>

        {/* 4 Live Dynamic KPI Cards */}
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
          <StatCard
            title="Observasi Tampil"
            value={ov.total_rows.toLocaleString()}
            subtext={`Dari ${records.length.toLocaleString()} total data asli`}
            icon={Database}
            accent="cyan"
          />
          <StatCard
            title="Prevalensi Diabetes"
            value={`${ov.outcome_1_pct}%`}
            subtext={`${ov.outcome_1_count.toLocaleString()} Outcome 1 | ${ov.outcome_0_count.toLocaleString()} Outcome 0`}
            icon={Activity}
            accent="rose"
          />
          <StatCard
            title="Rata-Rata Glucose / BMI"
            value={`${ov.mean_glucose} mg/dL`}
            subtext={`Mean BMI: ${ov.mean_bmi} kg/m² • Usia: ${ov.mean_age} thn`}
            icon={Sparkles}
            accent="navy"
          />
          <StatCard
            title="Hotspot Risiko Klinis"
            value={`${riskMatrix.hotspot.rate}%`}
            subtext={`${riskMatrix.hotspot.glucoseCat} × ${riskMatrix.hotspot.bmiCat}`}
            icon={Flame}
            accent="amber"
          />
        </div>

        {/* Live Analytics Row */}
        <div className="grid gap-6 lg:grid-cols-12">
          <ChartCard
            title="Proporsi Outcome Populasi"
            subtitle={`${ov.total_rows.toLocaleString()} observasi aktif`}
            fileName="dashboard-outcome-donut.png"
            className="lg:col-span-4"
          >
            <div className="h-[240px]">
              <ResponsiveContainer width="100%" height="100%">
                <PieChart>
                  <Pie
                    data={pieData}
                    dataKey="value"
                    nameKey="name"
                    cx="50%"
                    cy="50%"
                    innerRadius={54}
                    outerRadius={86}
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
            title="Performa 4 Algoritma ML"
            subtitle="Hold-out Test Accuracy vs F1-Score (%)"
            fileName="dashboard-ml-compare.png"
            className="lg:col-span-4"
          >
            <div className="h-[240px]">
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={modelBarData}>
                  <CartesianGrid strokeDasharray="3 3" opacity={0.2} />
                  <XAxis dataKey="name" tick={{ fontSize: 10 }} />
                  <YAxis domain={[60, 100]} unit="%" tick={{ fontSize: 10 }} />
                  <Tooltip />
                  <Legend />
                  <Bar dataKey="Accuracy" fill="#0f2942" radius={[4, 4, 0, 0]} />
                  <Bar dataKey="F1-Score" fill="#06b6d4" radius={[4, 4, 0, 0]} />
                </BarChart>
              </ResponsiveContainer>
            </div>
          </ChartCard>

          <div className="rounded-2xl border border-slate-200/80 bg-white p-5 shadow-soft dark:border-slate-800 dark:bg-[#0b172a] lg:col-span-4">
            <div className="flex items-center justify-between">
              <div>
                <h3 className="text-base font-semibold text-navy-900 dark:text-white">
                  Top Prediktor Diabetes
                </h3>
                <p className="text-xs text-slate-500 dark:text-slate-400">
                  Korelasi Pearson pada data aktif
                </p>
              </div>
              <button
                type="button"
                onClick={() => onNavigate('visualization')}
                className="text-xs font-semibold text-cyan-600 hover:underline dark:text-cyan-400"
              >
                Lihat Semua →
              </button>
            </div>
            <div className="mt-4 space-y-3.5">
              {ranking.slice(0, 5).map((r) => {
                const pct = Math.min(100, Math.round(r.absCorrelation * 100));
                return (
                  <div key={r.feature}>
                    <div className="flex items-center justify-between text-xs">
                      <span className="font-semibold text-navy-900 dark:text-slate-200">
                        {r.feature}
                      </span>
                      <span className="font-bold text-cyan-700 dark:text-cyan-300">
                        r = {r.correlation} ({r.strength})
                      </span>
                    </div>
                    <div className="mt-1.5 h-2 w-full overflow-hidden rounded-full bg-slate-100 dark:bg-slate-800">
                      <div
                        className="h-full rounded-full bg-gradient-to-r from-cyan-500 to-sky-600"
                        style={{ width: `${pct}%` }}
                      />
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        </div>

        {/* All Modules Bento Shortcut Grid */}
        <div>
          <div className="mb-3 flex items-center justify-between">
            <h2 className="text-sm font-bold text-navy-900 dark:text-white">
              Eksplorasi Modul DIABETECH AI
            </h2>
            <button
              type="button"
              onClick={() => onNavigate('prediction')}
              className="inline-flex items-center gap-1.5 rounded-full bg-gradient-to-r from-cyan-500 to-sky-600 px-4 py-1.5 text-xs font-bold text-white shadow-sm hover:opacity-95"
            >
              <Sparkles className="h-3.5 w-3.5" /> Mulai Prediksi Sekarang
            </button>
          </div>
          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {moduleTiles.map((t) => {
              const Icon = t.icon;
              return (
                <button
                  key={t.id}
                  type="button"
                  onClick={() => onNavigate(t.id)}
                  className="group flex items-center gap-4 rounded-2xl border border-slate-200/80 bg-white p-4 text-left shadow-soft transition-all hover:-translate-y-0.5 hover:border-cyan-400 hover:shadow-card dark:border-slate-800 dark:bg-[#0b172a] dark:hover:border-cyan-600"
                >
                  <div
                    className={`flex h-12 w-12 shrink-0 items-center justify-center rounded-2xl bg-gradient-to-br ${t.accent} text-white shadow-md`}
                  >
                    <Icon className="h-5 w-5" />
                  </div>
                  <div className="min-w-0 flex-1">
                    <h3 className="text-sm font-bold text-navy-900 dark:text-white">{t.title}</h3>
                    <p className="mt-0.5 truncate text-xs text-slate-500 dark:text-slate-400">{t.desc}</p>
                  </div>
                  <ArrowRight className="h-4 w-4 shrink-0 text-slate-400 transition group-hover:translate-x-1 group-hover:text-cyan-600" />
                </button>
              );
            })}
          </div>
        </div>

        <p className="pt-2 text-left text-xs text-slate-400">
          DIABETECH AI • Edukasi &amp; Riset Akademik Visualisasi Data • Bukan pengganti diagnosis medis resmi.
        </p>
      </div>
    </div>
  );
}
