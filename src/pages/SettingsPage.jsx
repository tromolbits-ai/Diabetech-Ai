import React, { useEffect, useState } from 'react';
import {
  Activity,
  CheckCircle2,
  Cpu,
  Database,
  Globe,
  Moon,
  RefreshCw,
  RotateCcw,
  Sun,
} from 'lucide-react';
import StatCard from '../components/StatCard.jsx';
import { computeOverview } from '../services/dataEngine.js';

export default function SettingsPage({
  darkMode,
  onToggleDarkMode,
  records,
  metadata,
  defaultPageSize,
  onChangePageSize,
  onRefreshData,
}) {
  const [health, setHealth] = useState(null);
  const [showCaptions, setShowCaptions] = useState(
    () => localStorage.getItem('diabetech-chart-captions') !== 'false'
  );
  const [statusMsg, setStatusMsg] = useState('');

  const ov = computeOverview(records);

  useEffect(() => {
    fetch('/api/health')
      .then((r) => (r.ok ? r.json() : null))
      .then(setHealth)
      .catch(() => setHealth(null));
  }, []);

  const handleToggleCaptions = (val) => {
    setShowCaptions(val);
    localStorage.setItem('diabetech-chart-captions', String(val));
    setStatusMsg('Preferensi keterangan grafik diperbarui.');
  };

  const handleReset = () => {
    if (darkMode) onToggleDarkMode();
    onChangePageSize(20);
    handleToggleCaptions(true);
    setStatusMsg('Pengaturan dikembalikan ke konfigurasi default.');
  };

  return (
    <div className="space-y-6">
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <StatCard title="Status Dataset" value="Aktif & Valid" subtext={`${ov.dataset_file} (${ov.total_rows.toLocaleString()} baris)`} icon={Database} accent="cyan" />
        <StatCard title="Status Model ML" value="4 Model Siap" subtext={`Terbaik: ${metadata.best_model.name}`} icon={Cpu} accent="emerald" />
        <StatCard title="Akses Dashboard" value="Publik (Terbuka)" subtext="Tanpa login • Langsung akses" icon={Globe} accent="navy" />
        <StatCard
          title="Vercel Serverless"
          value={health?.status === 'healthy' ? 'Connected' : 'Local / Static'}
          subtext="API Health & Env Integrations"
          icon={Activity}
          accent="amber"
        />
      </div>

      {statusMsg && (
        <div className="flex items-center gap-2 rounded-2xl border border-emerald-200 bg-emerald-50 px-4 py-3 text-xs font-semibold text-emerald-800 dark:border-emerald-800 dark:bg-emerald-950/40 dark:text-emerald-300">
          <CheckCircle2 className="h-4 w-4" /> {statusMsg}
        </div>
      )}

      <div className="grid gap-6 lg:grid-cols-2">
        <div className="rounded-2xl border border-slate-200/80 bg-white p-6 shadow-soft dark:border-slate-800 dark:bg-[#0b172a] space-y-5">
          <h2 className="text-base font-bold text-navy-900 dark:text-white">
            Pengaturan Tampilan &amp; Preferensi
          </h2>

          <div className="flex items-center justify-between rounded-xl bg-slate-50 p-3.5 dark:bg-slate-900/70">
            <div>
              <div className="text-xs font-bold text-navy-900 dark:text-white">Tema Dashboard</div>
              <div className="text-[11px] text-slate-500">Pilih antara Light Mode dan Dark Mode</div>
            </div>
            <button
              type="button"
              onClick={onToggleDarkMode}
              className="inline-flex items-center gap-2 rounded-xl bg-navy-900 px-3.5 py-2 text-xs font-bold text-white dark:bg-cyan-600"
            >
              {darkMode ? <Sun className="h-3.5 w-3.5" /> : <Moon className="h-3.5 w-3.5" />}
              {darkMode ? 'Dark Mode' : 'Light Mode'}
            </button>
          </div>

          <div>
            <label className="text-xs font-bold text-navy-900 dark:text-white">
              Jumlah Baris Default Tabel Dataset
            </label>
            <select
              value={defaultPageSize}
              onChange={(e) => {
                onChangePageSize(Number(e.target.value));
                setStatusMsg('Preferensi jumlah baris tabel diperbarui.');
              }}
              className="mt-1.5 w-full rounded-xl border border-slate-200 bg-slate-50 px-3 py-2.5 text-xs dark:border-slate-700 dark:bg-slate-900"
            >
              {[10, 20, 50, 100].map((n) => (
                <option key={n} value={n}>{n} baris per halaman</option>
              ))}
            </select>
          </div>

          <label className="flex items-center gap-2.5 text-xs font-medium text-slate-700 dark:text-slate-300">
            <input
              type="checkbox"
              checked={showCaptions}
              onChange={(e) => handleToggleCaptions(e.target.checked)}
              className="accent-cyan-500"
            />
            Tampilkan keterangan interpretasi di bawah grafik
          </label>

          <div className="grid grid-cols-2 gap-3 pt-2">
            <button
              type="button"
              onClick={async () => {
                await onRefreshData?.();
                setStatusMsg('Dataset asli & artefak ML berhasil dimuat ulang.');
              }}
              className="inline-flex items-center justify-center gap-1.5 rounded-xl bg-cyan-600 py-2.5 text-xs font-bold text-white hover:bg-cyan-500"
            >
              <RefreshCw className="h-3.5 w-3.5" /> Refresh Dataset
            </button>
            <button
              type="button"
              onClick={handleReset}
              className="inline-flex items-center justify-center gap-1.5 rounded-xl border border-slate-200 bg-slate-50 py-2.5 text-xs font-bold text-slate-700 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200"
            >
              <RotateCcw className="h-3.5 w-3.5" /> Reset Pengaturan
            </button>
          </div>
        </div>

        <div className="rounded-2xl border border-slate-200/80 bg-white p-6 shadow-soft dark:border-slate-800 dark:bg-[#0b172a] space-y-3 text-xs">
          <h2 className="text-base font-bold text-navy-900 dark:text-white">
            Informasi Aplikasi &amp; Integrasi Vercel
          </h2>
          <p><b>Aplikasi:</b> DIABETECH AI v2.0.0 (Vercel Full-Stack Edition)</p>
          <p><b>Judul Penelitian:</b> Visualisasi dan Klasifikasi Risiko Diabetes Menggunakan Algoritma Support Vector Machine, Naive Bayes, Decision Tree, dan Random Forest.</p>
          <p><b>Dataset Asli:</b> <code>{ov.relative_path}</code> ({ov.total_rows.toLocaleString()} baris × {ov.total_columns} kolom)</p>
          <p><b>Distribusi Kelas:</b> Outcome 0 = {ov.outcome_0_count.toLocaleString()} ({ov.outcome_0_pct}%) | Outcome 1 = {ov.outcome_1_count.toLocaleString()} ({ov.outcome_1_pct}%)</p>
          <p><b>Training ML Terakhir:</b> <code>{metadata.trained_at}</code> (Random State {metadata.random_state})</p>
          <hr className="border-slate-200 dark:border-slate-800" />
          <p>
            <b>OpenAI / Gemini Opsional:</b>{' '}
            {health?.integrations?.openai_configured || health?.integrations?.gemini_configured
              ? 'Terkonfigurasi via Vercel Environment Variables'
              : 'Tidak dikonfigurasi (Engine Statistik Lokal Aktif)'}
          </p>
          <p>
            <b>Supabase PostgreSQL Opsional:</b>{' '}
            {health?.integrations?.supabase_configured
              ? 'Terkonfigurasi (Penyimpanan Cloud Permanen)'
              : 'Menggunakan localStorage browser (tambahkan SUPABASE_URL & SUPABASE_KEY di Vercel untuk cloud sync)'}
          </p>
        </div>
      </div>
    </div>
  );
}
