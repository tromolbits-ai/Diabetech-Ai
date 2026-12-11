import React, { useMemo, useState } from 'react';
import {
  Activity,
  Database,
  Download,
  History,
  Percent,
  Trash2,
  UserCheck,
} from 'lucide-react';
import {
  CartesianGrid,
  Cell,
  Legend,
  Line,
  LineChart,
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
  clearAllPredictionHistory,
  deletePredictionRecord,
} from '../services/authStorage.js';
import { downloadPredictionsCsv, downloadPredictionsPdf } from '../services/reportGenerator.js';

export default function PredictionHistory({
  history = [],
  storageMode = 'browser-local',
  onRefreshHistory,
  onNavigate,
}) {
  const [outcomeFilter, setOutcomeFilter] = useState('all');
  const [search, setSearch] = useState('');

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return history.filter((h) => {
      if (outcomeFilter === '0' && Number(h.primary_prediction) !== 0) return false;
      if (outcomeFilter === '1' && Number(h.primary_prediction) !== 1) return false;
      if (q) {
        const hit =
          String(h.prediction_code).toLowerCase().includes(q) ||
          String(h.primary_model).toLowerCase().includes(q) ||
          String(h.patient_label || '').toLowerCase().includes(q);
        if (!hit) return false;
      }
      return true;
    });
  }, [history, outcomeFilter, search]);

  const posCount = filtered.filter((r) => Number(r.primary_prediction) === 1).length;
  const negCount = filtered.length - posCount;
  const avgProb = filtered.length
    ? (
        filtered.reduce((acc, r) => acc + Number(r.primary_probability || 0), 0) /
        filtered.length
      ).toFixed(1)
    : '0.0';

  const trendData = useMemo(
    () =>
      [...filtered]
        .reverse()
        .map((r) => ({
          code: r.prediction_code,
          prob: Number(r.primary_probability || 0),
        })),
    [filtered]
  );

  const handleDeleteOne = async (id) => {
    await deletePredictionRecord(id);
    onRefreshHistory?.();
  };

  const handleClearAll = async () => {
    await clearAllPredictionHistory();
    onRefreshHistory?.();
  };

  return (
    <div className="space-y-6">
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <StatCard title="Total Prediksi" value={filtered.length} subtext="Tersimpan di riwayat" icon={History} accent="cyan" />
        <StatCard title="Hasil Outcome 1" value={posCount} subtext="Terindikasi risiko diabetes" icon={UserCheck} accent="rose" />
        <StatCard title="Rata-rata Probabilitas" value={`${avgProb}%`} subtext="Dari riwayat aktif" icon={Percent} accent="amber" />
        <StatCard
          title="Mode Penyimpanan"
          value={storageMode === 'supabase' ? 'Supabase DB' : 'Browser + Cloud'}
          subtext={storageMode === 'supabase' ? 'PostgreSQL Permanen' : 'localStorage (set SUPABASE_URL untuk cloud)'}
          icon={Database}
          accent="emerald"
        />
      </div>

      {/* Controls */}
      <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-slate-200/80 bg-white p-4 shadow-soft dark:border-slate-800 dark:bg-[#0b172a]">
        <div className="flex flex-wrap items-center gap-2.5">
          <input
            type="text"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Cari kode PRED- / label pasien..."
            className="rounded-xl border border-slate-200 bg-slate-50 px-3 py-2 text-xs outline-none focus:border-cyan-500 dark:border-slate-700 dark:bg-slate-900"
          />
          <select
            value={outcomeFilter}
            onChange={(e) => setOutcomeFilter(e.target.value)}
            className="rounded-xl border border-slate-200 bg-slate-50 px-3 py-2 text-xs dark:border-slate-700 dark:bg-slate-900"
          >
            <option value="all">Semua Outcome</option>
            <option value="0">Outcome 0</option>
            <option value="1">Outcome 1</option>
          </select>
        </div>

        <div className="flex flex-wrap gap-2">
          <button
            type="button"
            onClick={() => downloadPredictionsCsv(filtered)}
            className="inline-flex items-center gap-1.5 rounded-xl bg-cyan-600 px-3.5 py-2 text-xs font-bold text-white hover:bg-cyan-500"
          >
            <Download className="h-3.5 w-3.5" /> CSV
          </button>
          <button
            type="button"
            onClick={() => downloadPredictionsPdf(filtered)}
            className="inline-flex items-center gap-1.5 rounded-xl border border-slate-200 bg-slate-50 px-3.5 py-2 text-xs font-semibold dark:border-slate-700 dark:bg-slate-800"
          >
            <Download className="h-3.5 w-3.5" /> PDF
          </button>
          {filtered.length > 0 && (
            <button
              type="button"
              onClick={handleClearAll}
              className="inline-flex items-center gap-1.5 rounded-xl border border-rose-200 bg-rose-50 px-3.5 py-2 text-xs font-semibold text-rose-700 hover:bg-rose-100 dark:border-rose-800 dark:bg-rose-950/40 dark:text-rose-300"
            >
              <Trash2 className="h-3.5 w-3.5" /> Hapus Semua
            </button>
          )}
        </div>
      </div>

      {!filtered.length ? (
        <div className="rounded-2xl border border-slate-200/80 bg-white p-8 text-center shadow-soft dark:border-slate-800 dark:bg-[#0b172a]">
          <Activity className="mx-auto h-8 w-8 text-cyan-500" />
          <p className="mt-3 text-sm font-bold text-navy-900 dark:text-white">
            Belum ada riwayat prediksi tersimpan
          </p>
          <p className="mt-1 text-xs text-slate-500">
            Lakukan simulasi pada halaman AI Risk Prediction dan simpan hasilnya untuk melihat analitik tren di sini.
          </p>
          <button
            type="button"
            onClick={() => onNavigate('prediction')}
            className="mt-4 rounded-xl bg-cyan-600 px-4 py-2 text-xs font-bold text-white hover:bg-cyan-500"
          >
            Buka AI Risk Prediction
          </button>
        </div>
      ) : (
        <>
          {filtered.length > 1 && (
            <div className="grid gap-6 lg:grid-cols-2">
              <ChartCard title="Tren Probabilitas Risiko Tersimpan (%)" fileName="history-trend.png">
                <div className="h-[240px]">
                  <ResponsiveContainer width="100%" height="100%">
                    <LineChart data={trendData}>
                      <CartesianGrid strokeDasharray="3 3" opacity={0.25} />
                      <XAxis dataKey="code" tick={{ fontSize: 10 }} />
                      <YAxis domain={[0, 100]} unit="%" tick={{ fontSize: 10 }} />
                      <Tooltip />
                      <Line type="monotone" dataKey="prob" name="Probabilitas (%)" stroke="#06b6d4" strokeWidth={2.5} />
                    </LineChart>
                  </ResponsiveContainer>
                </div>
              </ChartCard>

              <ChartCard title="Proporsi Hasil Skrining Tersimpan" fileName="history-proportion.png">
                <div className="h-[240px]">
                  <ResponsiveContainer width="100%" height="100%">
                    <PieChart>
                      <Pie
                        data={[
                          { name: 'Outcome 0', value: negCount },
                          { name: 'Outcome 1', value: posCount },
                        ]}
                        dataKey="value"
                        nameKey="name"
                        cx="50%"
                        cy="50%"
                        innerRadius={52}
                        outerRadius={84}
                      >
                        <Cell fill="#06b6d4" />
                        <Cell fill="#e11d48" />
                      </Pie>
                      <Tooltip />
                      <Legend />
                    </PieChart>
                  </ResponsiveContainer>
                </div>
              </ChartCard>
            </div>
          )}

          <div className="rounded-2xl border border-slate-200/80 bg-white p-5 shadow-soft dark:border-slate-800 dark:bg-[#0b172a]">
            <div className="overflow-x-auto">
              <table className="w-full text-left text-xs">
                <thead>
                  <tr className="border-b border-slate-200 text-slate-500 dark:border-slate-800">
                    <th className="py-2.5 pr-3">Kode</th>
                    <th className="py-2.5 pr-3">Waktu</th>
                    <th className="py-2.5 pr-3">Label</th>
                    <th className="py-2.5 pr-3">Glu / BMI / Age</th>
                    <th className="py-2.5 pr-3">Model Utama</th>
                    <th className="py-2.5 pr-3">Hasil</th>
                    <th className="py-2.5 pr-3">Konsensus</th>
                    <th className="py-2.5">Aksi</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100 dark:divide-slate-800/70">
                  {filtered.map((r) => (
                    <tr key={r.id || r.prediction_code}>
                      <td className="py-2.5 pr-3 font-bold text-cyan-700 dark:text-cyan-300">{r.prediction_code}</td>
                      <td className="py-2.5 pr-3 text-slate-500">{r.created_at}</td>
                      <td className="py-2.5 pr-3">{r.patient_label || '-'}</td>
                      <td className="py-2.5 pr-3">{r.glucose} / {r.bmi} / {r.age}</td>
                      <td className="py-2.5 pr-3">{r.primary_model}</td>
                      <td className="py-2.5 pr-3">
                        <span
                          className={`rounded-full px-2 py-0.5 text-[11px] font-bold ${
                            Number(r.primary_prediction) === 1
                              ? 'bg-rose-100 text-rose-700 dark:bg-rose-950/60 dark:text-rose-300'
                              : 'bg-emerald-100 text-emerald-700 dark:bg-emerald-950/60 dark:text-emerald-300'
                          }`}
                        >
                          Outcome {r.primary_prediction} ({r.primary_probability}%)
                        </span>
                      </td>
                      <td className="py-2.5 pr-3 text-slate-500">{r.consensus}</td>
                      <td className="py-2.5">
                        <button
                          type="button"
                          onClick={() => handleDeleteOne(r.id)}
                          className="rounded-lg p-1.5 text-rose-500 hover:bg-rose-50 dark:hover:bg-rose-950/40"
                          title="Hapus"
                        >
                          <Trash2 className="h-3.5 w-3.5" />
                        </button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        </>
      )}
    </div>
  );
}
