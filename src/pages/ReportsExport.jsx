import React from 'react';
import {
  BarChart3,
  Cpu,
  Database,
  FileDown,
  FileSpreadsheet,
  FileText,
  History,
  Printer,
  Sparkles,
} from 'lucide-react';
import {
  downloadDatasetCsv,
  downloadDatasetPdf,
  downloadInsightPdf,
  downloadInsightsCsv,
  downloadMlEvaluationCsv,
  downloadMlPdf,
  downloadPredictionsCsv,
  downloadPredictionsPdf,
  downloadStatisticsCsv,
  downloadStatisticsPdf,
  downloadVisualizationPdf,
  downloadVisualizationSummaryCsv,
} from '../services/reportGenerator.js';

export default function ReportsExport({ records, metadata, predictionHistory = [] }) {
  const packages = [
    {
      title: '1. Dataset Report',
      tag: 'DATA ASLI',
      icon: Database,
      desc: 'Data mentah asli data_kel_visdat.csv (3.000 baris × 9 kolom) beserta ringkasan struktur variabel.',
      onCsv: () => downloadDatasetCsv(records),
      onPdf: () => downloadDatasetPdf(records),
    },
    {
      title: '2. Statistical Analysis Report',
      tag: 'STATISTIK',
      icon: FileSpreadsheet,
      desc: 'Statistik deskriptif lengkap (Mean, Median, Std, Q1, Q3, Min, Max) dan korelasi Pearson terhadap Outcome.',
      onCsv: () => downloadStatisticsCsv(records),
      onPdf: () => downloadStatisticsPdf(records),
    },
    {
      title: '3. Visualization Report',
      tag: 'SEGMEN',
      icon: BarChart3,
      desc: 'Rekapitulasi distribusi segmen Usia, Kategori WHO BMI, Kadar Glukosa, dan Tekanan Darah per Outcome.',
      onCsv: () => downloadVisualizationSummaryCsv(records),
      onPdf: () => downloadVisualizationPdf(records),
    },
    {
      title: '4. Machine Learning Report',
      tag: 'BENCHMARK ML',
      icon: Cpu,
      desc: 'Evaluasi lengkap SVM, Naive Bayes, Decision Tree, Random Forest (Hold-out 20%, 10-Fold CV, Confusion Matrix).',
      onCsv: () => downloadMlEvaluationCsv(metadata),
      onPdf: () => downloadMlPdf(metadata),
    },
    {
      title: '5. Prediction Report',
      tag: 'RIWAYAT',
      icon: History,
      desc: 'Rekapitulasi riwayat prediksi risiko pasien beserta perbandingan hasil keempat algoritma.',
      onCsv: () => downloadPredictionsCsv(predictionHistory),
      onPdf: () => downloadPredictionsPdf(predictionHistory),
    },
    {
      title: '6. AI Insight Report',
      tag: 'INSIGHT',
      icon: Sparkles,
      desc: '9 bagian analisis otomatis dan kesimpulan penelitian dari AI Insight Generator.',
      onCsv: () => downloadInsightsCsv(records, metadata),
      onPdf: () => downloadInsightPdf(records, metadata),
    },
  ];

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4 rounded-2xl bg-gradient-to-r from-navy-900 via-navy-800 to-cyan-700 p-6 text-white shadow-card">
        <div>
          <h2 className="text-xl font-bold">Reports &amp; Export Center (6 Paket)</h2>
          <p className="mt-1 text-xs text-cyan-100">
            Seluruh laporan CSV dan PDF dihasilkan secara real-time di browser dari data aktual penelitian DIABETECH AI.
          </p>
        </div>
        <button
          type="button"
          onClick={() => window.print()}
          className="no-print inline-flex items-center gap-2 rounded-xl bg-cyan-400 px-4 py-2.5 text-xs font-extrabold text-navy-950 shadow-lg hover:bg-cyan-300"
        >
          <Printer className="h-4 w-4" /> Print Halaman
        </button>
      </div>

      <div className="grid gap-5 md:grid-cols-2 lg:grid-cols-3">
        {packages.map((p) => {
          const Icon = p.icon;
          return (
            <div
              key={p.title}
              className="flex flex-col justify-between rounded-2xl border border-slate-200/80 bg-white p-5 shadow-soft dark:border-slate-800 dark:bg-[#0b172a]"
            >
              <div>
                <div className="flex items-center justify-between gap-2">
                  <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-cyan-50 text-cyan-600 dark:bg-cyan-500/15 dark:text-cyan-400">
                    <Icon className="h-5 w-5" />
                  </div>
                  <span className="rounded-full bg-slate-100 px-2.5 py-0.5 text-[10px] font-bold text-slate-600 dark:bg-slate-800 dark:text-cyan-300">
                    {p.tag}
                  </span>
                </div>
                <h3 className="mt-4 text-sm font-bold text-navy-900 dark:text-white">{p.title}</h3>
                <p className="mt-1.5 text-xs leading-relaxed text-slate-500 dark:text-slate-400">{p.desc}</p>
              </div>

              <div className="mt-5 grid grid-cols-2 gap-2.5">
                <button
                  type="button"
                  onClick={p.onCsv}
                  className="inline-flex items-center justify-center gap-1.5 rounded-xl border border-slate-200 bg-slate-50 px-3 py-2 text-xs font-bold text-navy-900 transition hover:border-cyan-400 hover:bg-cyan-50 dark:border-slate-700 dark:bg-slate-800 dark:text-white"
                >
                  <FileDown className="h-3.5 w-3.5 text-cyan-600" /> CSV
                </button>
                <button
                  type="button"
                  onClick={p.onPdf}
                  className="inline-flex items-center justify-center gap-1.5 rounded-xl bg-navy-900 px-3 py-2 text-xs font-bold text-white transition hover:bg-cyan-600 dark:bg-cyan-600 dark:hover:bg-cyan-500"
                >
                  <FileText className="h-3.5 w-3.5" /> PDF
                </button>
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
}
