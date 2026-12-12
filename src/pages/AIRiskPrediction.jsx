import React, { useMemo, useState } from 'react';
import {
  AlertTriangle,
  BrainCircuit,
  CheckCircle2,
  Download,
  History,
  RotateCcw,
  Save,
  ShieldAlert,
  Sliders,
  Sparkles,
  Upload,
} from 'lucide-react';
import {
  Bar,
  BarChart,
  CartesianGrid,
  Cell,
  ReferenceLine,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import ChartCard from '../components/ChartCard.jsx';
import RiskGauge from '../components/RiskGauge.jsx';
import { savePredictionRecord } from '../services/authStorage.js';
import { FEATURE_COLUMNS } from '../services/dataEngine.js';
import { runBatchPrediction, runPrediction } from '../services/mlEngine.js';
import { downloadCsv } from '../services/reportGenerator.js';

const INITIAL_FORM = {
  Pregnancies: 2,
  Glucose: 120,
  BloodPressure: 72,
  SkinThickness: 22,
  Insulin: 95,
  BMI: 31.5,
  DiabetesPedigreeFunction: 0.45,
  Age: 36,
};

const FIELD_META = [
  { name: 'Pregnancies', label: 'Pregnancies', hint: 'Jumlah kehamilan (0–20)', min: 0, max: 20, step: 1 },
  { name: 'Glucose', label: 'Glucose (mg/dL)', hint: 'Glukosa plasma 2-jam (0–350)', min: 0, max: 350, step: 1 },
  { name: 'BloodPressure', label: 'BloodPressure (mm Hg)', hint: 'Tekanan darah diastolik (0–220)', min: 0, max: 220, step: 1 },
  { name: 'SkinThickness', label: 'SkinThickness (mm)', hint: 'Lipatan kulit triseps (0–120)', min: 0, max: 120, step: 1 },
  { name: 'Insulin', label: 'Insulin (mu U/ml)', hint: 'Insulin serum 2-jam (0–900)', min: 0, max: 900, step: 1 },
  { name: 'BMI', label: 'BMI (kg/m²)', hint: 'Indeks Massa Tubuh (0–80)', min: 0, max: 80, step: 0.1 },
  { name: 'DiabetesPedigreeFunction', label: 'DiabetesPedigreeFunction', hint: 'Skor riwayat genetik (0–3.5)', min: 0, max: 3.5, step: 0.01 },
  { name: 'Age', label: 'Age (Tahun)', hint: 'Usia pasien (1–120)', min: 1, max: 120, step: 1 },
];

export default function AIRiskPrediction({
  records,
  metadata,
  modelsData,
  onPredictionSaved,
  onNavigate,
}) {
  const [tab, setTab] = useState('single');
  const [form, setForm] = useState(INITIAL_FORM);
  const [result, setResult] = useState(null);
  const [error, setError] = useState('');
  const [patientLabel, setPatientLabel] = useState('');
  const [savedCode, setSavedCode] = useState('');

  // What-If Simulator sliders
  const [simGlu, setSimGlu] = useState(120);
  const [simBmi, setSimBmi] = useState(31.5);

  // Batch Screening
  const [batchResult, setBatchResult] = useState(null);
  const [batchError, setBatchError] = useState('');

  const applyPreset = (type) => {
    const preset =
      type === 'high'
        ? { Pregnancies: 5, Glucose: 176, BloodPressure: 82, SkinThickness: 26, Insulin: 185, BMI: 38.4, DiabetesPedigreeFunction: 0.89, Age: 46 }
        : { Pregnancies: 1, Glucose: 92, BloodPressure: 68, SkinThickness: 16, Insulin: 72, BMI: 23.8, DiabetesPedigreeFunction: 0.24, Age: 26 };
    setForm(preset);
    setError('');
  };

  const handlePredict = (e) => {
    e.preventDefault();
    for (const f of FIELD_META) {
      const val = Number(form[f.name]);
      if (Number.isNaN(val) || val < f.min || val > f.max) {
        setError(`${f.label} harus berada pada rentang ${f.min} hingga ${f.max}.`);
        return;
      }
    }
    setError('');
    const res = runPrediction(form, records, metadata, modelsData);
    setResult(res);
    setSimGlu(res.input.Glucose);
    setSimBmi(res.input.BMI);
    setSavedCode('');
  };

  const whatIfRes = useMemo(() => {
    if (!result || !modelsData) return null;
    const payload = { ...result.input, Glucose: simGlu, BMI: simBmi };
    return runPrediction(payload, records, metadata, modelsData);
  }, [result, simGlu, simBmi, records, metadata, modelsData]);

  const handleSave = async () => {
    if (!result) return;
    await savePredictionRecord(result, patientLabel);
    setSavedCode(result.prediction_code);
    onPredictionSaved?.();
  };

  const handleBatchUpload = (e) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setBatchError('');
    const reader = new FileReader();
    reader.onload = () => {
      try {
        const text = String(reader.result || '').trim();
        const lines = text.split(/\r?\n/).filter(Boolean);
        if (lines.length < 2) throw new Error('File CSV kosong atau tidak memiliki baris data.');
        const headers = lines[0].split(',').map((h) => h.trim().replace(/^"|"$/g, ''));
        const missing = FEATURE_COLUMNS.filter((c) => !headers.includes(c));
        if (missing.length) {
          throw new Error(`Kolom wajib tidak ditemukan: ${missing.join(', ')}`);
        }
        const rows = lines.slice(1, 1001).map((line) => {
          const vals = line.split(',').map((v) => v.trim());
          const obj = {};
          headers.forEach((h, idx) => {
            obj[h] = Number(vals[idx]);
          });
          return obj;
        });
        const classified = runBatchPrediction(rows, metadata, modelsData);
        setBatchResult(classified);
      } catch (err) {
        setBatchError(err.message || 'Gagal membaca file CSV.');
        setBatchResult(null);
      }
    };
    reader.readAsText(file);
  };

  return (
    <div className="space-y-6">
      {/* Mode Switcher */}
      <div className="flex flex-wrap gap-2 rounded-2xl border border-slate-200/80 bg-white p-2 shadow-soft dark:border-slate-800 dark:bg-[#0b172a]">
        <button
          type="button"
          onClick={() => setTab('single')}
          className={`rounded-xl px-4 py-2 text-xs font-bold transition ${
            tab === 'single'
              ? 'bg-gradient-to-r from-cyan-500 to-sky-600 text-white shadow-sm'
              : 'text-slate-600 hover:bg-slate-100 dark:text-slate-300 dark:hover:bg-slate-800'
          }`}
        >
          1. Prediksi Pasien Tunggal &amp; What-If
        </button>
        <button
          type="button"
          onClick={() => setTab('batch')}
          className={`rounded-xl px-4 py-2 text-xs font-bold transition ${
            tab === 'batch'
              ? 'bg-gradient-to-r from-cyan-500 to-sky-600 text-white shadow-sm'
              : 'text-slate-600 hover:bg-slate-100 dark:text-slate-300 dark:hover:bg-slate-800'
          }`}
        >
          2. Skrining Batch CSV
        </button>
      </div>

      {tab === 'single' && (
        <div key="single" className="animate-page-enter space-y-6">
          {/* Input Form */}
          <form
            onSubmit={handlePredict}
            className="rounded-2xl border border-slate-200/80 bg-white p-6 shadow-soft dark:border-slate-800 dark:bg-[#0b172a]"
          >
            <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
              <div>
                <h2 className="text-base font-bold text-navy-900 dark:text-white">
                  Input 8 Parameter Klinis Pasien
                </h2>
                <p className="text-xs text-slate-500">
                  Klasifikasi real-time serentak menggunakan SVM, Naive Bayes, Decision Tree, dan Random Forest.
                </p>
              </div>
              <div className="flex flex-wrap gap-2">
                <button
                  type="button"
                  onClick={() => applyPreset('low')}
                  className="rounded-xl border border-emerald-200 bg-emerald-50 px-3 py-1.5 text-xs font-semibold text-emerald-700 hover:bg-emerald-100 dark:border-emerald-800 dark:bg-emerald-950/40 dark:text-emerald-300"
                >
                  Profil Risiko Rendah
                </button>
                <button
                  type="button"
                  onClick={() => applyPreset('high')}
                  className="rounded-xl border border-rose-200 bg-rose-50 px-3 py-1.5 text-xs font-semibold text-rose-700 hover:bg-rose-100 dark:border-rose-800 dark:bg-rose-950/40 dark:text-rose-300"
                >
                  Profil Risiko Tinggi
                </button>
              </div>
            </div>

            {error && (
              <div className="mb-4 rounded-xl border border-rose-200 bg-rose-50 px-4 py-2.5 text-xs font-semibold text-rose-700">
                {error}
              </div>
            )}

            <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
              {FIELD_META.map((f) => (
                <div key={f.name}>
                  <label className="text-xs font-semibold text-navy-900 dark:text-slate-200">
                    {f.label}
                  </label>
                  <input
                    type="number"
                    step={f.step}
                    min={f.min}
                    max={f.max}
                    value={form[f.name]}
                    onChange={(e) => setForm((p) => ({ ...p, [f.name]: e.target.value }))}
                    className="mt-1 w-full rounded-xl border border-slate-200 bg-slate-50 px-3 py-2 text-xs font-medium outline-none focus:border-cyan-500 dark:border-slate-700 dark:bg-slate-900"
                  />
                  <p className="mt-0.5 text-[10px] text-slate-400">{f.hint}</p>
                </div>
              ))}
            </div>

            <div className="mt-5 flex flex-wrap gap-3">
              <button
                type="submit"
                className="inline-flex items-center gap-2 rounded-xl bg-gradient-to-r from-cyan-500 to-sky-600 px-6 py-2.5 text-xs font-extrabold text-white shadow-md hover:opacity-95"
              >
                <BrainCircuit className="h-4 w-4" /> Predict Risk
              </button>
              <button
                type="button"
                onClick={() => {
                  setForm(INITIAL_FORM);
                  setResult(null);
                  setError('');
                }}
                className="inline-flex items-center gap-1.5 rounded-xl border border-slate-200 bg-slate-50 px-4 py-2.5 text-xs font-semibold text-slate-600 hover:border-cyan-400 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-300"
              >
                <RotateCcw className="h-3.5 w-3.5" /> Reset Form
              </button>
            </div>
          </form>

          {result && (
            <>
              {/* Primary Result Banner */}
              <div
                className={`rounded-2xl border p-5 shadow-soft ${
                  result.primary_model.prediction === 1
                    ? 'border-rose-300 bg-rose-50 dark:border-rose-800 dark:bg-rose-950/30'
                    : 'border-emerald-300 bg-emerald-50 dark:border-emerald-800 dark:bg-emerald-950/30'
                }`}
              >
                <div className="flex flex-wrap items-center justify-between gap-3">
                  <div>
                    <div className="flex items-center gap-2 text-sm font-extrabold text-navy-900 dark:text-white">
                      {result.primary_model.prediction === 1 ? (
                        <AlertTriangle className="h-5 w-5 text-rose-600" />
                      ) : (
                        <CheckCircle2 className="h-5 w-5 text-emerald-600" />
                      )}
                      {result.primary_model.label} — {result.primary_model.probability_positive}% ({result.risk_tier.tier})
                    </div>
                    <p className="mt-1 text-xs text-slate-700 dark:text-slate-300">
                      <b>Model Utama ({result.primary_model.name})</b> • {result.consensus} • Rata-rata Probabilitas 4 Model: <b>{result.average_probability}%</b>
                    </p>
                  </div>
                  <span className="rounded-xl bg-white/80 px-3 py-1.5 text-xs font-bold text-navy-900 dark:bg-slate-900 dark:text-cyan-300">
                    {result.prediction_code}
                  </span>
                </div>
              </div>

              {/* 4 Model Cards */}
              <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
                {result.models.map((m) => (
                  <div
                    key={m.key}
                    className={`rounded-2xl border p-4 shadow-soft ${
                      m.is_primary
                        ? 'border-cyan-400 bg-cyan-50/40 dark:border-cyan-700 dark:bg-cyan-950/20'
                        : 'border-slate-200/80 bg-white dark:border-slate-800 dark:bg-[#0b172a]'
                    }`}
                  >
                    <div className="flex items-center justify-between text-xs">
                      <span className="font-bold text-navy-900 dark:text-white">{m.short_name}</span>
                      {m.is_primary && (
                        <span className="rounded-full bg-cyan-600 px-2 py-0.5 text-[10px] font-bold text-white">UTAMA</span>
                      )}
                    </div>
                    <div className="mt-2 text-lg font-extrabold text-navy-900 dark:text-white">
                      Outcome {m.prediction}
                    </div>
                    <div className="mt-1 text-xs text-slate-500">
                      Prob. Diabetes: <b className={m.prediction === 1 ? 'text-rose-600' : 'text-emerald-600'}>{m.probability_positive}%</b>
                    </div>
                  </div>
                ))}
              </div>

              {/* Gauge + Probability Bar Chart */}
              <div className="grid gap-6 lg:grid-cols-12">
                <ChartCard title="Gauge Risiko Utama" subtitle={result.primary_model.name} showDownload={false} className="lg:col-span-5">
                  <RiskGauge probability={result.primary_model.probability_positive} tierLabel={result.risk_tier.tier} />
                </ChartCard>

                <ChartCard title="Perbandingan Probabilitas Risiko 4 Algoritma" fileName="pred-4model-probs.png" className="lg:col-span-7">
                  <div className="h-[230px]">
                    <ResponsiveContainer width="100%" height="100%">
                      <BarChart data={result.models}>
                        <CartesianGrid strokeDasharray="3 3" opacity={0.25} />
                        <XAxis dataKey="short_name" tick={{ fontSize: 11 }} />
                        <YAxis domain={[0, 100]} unit="%" tick={{ fontSize: 11 }} />
                        <Tooltip formatter={(v) => [`${v}%`, 'Probabilitas Risiko']} />
                        <Bar dataKey="probability_positive" name="Probabilitas (%)" radius={[6, 6, 0, 0]}>
                          {result.models.map((m) => (
                            <Cell key={m.key} fill={m.prediction === 1 ? '#e11d48' : '#06b6d4'} />
                          ))}
                        </Bar>
                      </BarChart>
                    </ResponsiveContainer>
                  </div>
                </ChartCard>
              </div>

              {/* Feature Deviation + Benchmark Table */}
              <div className="grid gap-6 lg:grid-cols-12">
                <ChartCard title="Deviasi Profil Pasien (Z-Score)" subtitle="Dibanding rata-rata dataset 3.000 baris" fileName="pred-zscore.png" className="lg:col-span-6">
                  <div className="h-[260px]">
                    <ResponsiveContainer width="100%" height="100%">
                      <BarChart data={[...result.feature_attributions].reverse()} layout="vertical" margin={{ left: 30 }}>
                        <CartesianGrid strokeDasharray="3 3" opacity={0.25} />
                        <XAxis type="number" tick={{ fontSize: 10 }} />
                        <YAxis type="category" dataKey="feature" width={130} tick={{ fontSize: 10 }} />
                        <ReferenceLine x={0} stroke="#64748b" />
                        <Tooltip />
                        <Bar dataKey="z_score" name="Z-Score">
                          {[...result.feature_attributions].reverse().map((f) => (
                            <Cell key={f.feature} fill={f.z_score >= 0 ? '#e11d48' : '#06b6d4'} />
                          ))}
                        </Bar>
                      </BarChart>
                    </ResponsiveContainer>
                  </div>
                </ChartCard>

                <div className="rounded-2xl border border-slate-200/80 bg-white p-5 shadow-soft dark:border-slate-800 dark:bg-[#0b172a] lg:col-span-6">
                  <h3 className="mb-3 text-sm font-bold text-navy-900 dark:text-white">
                    Perbandingan Input terhadap Rata-rata Dataset Asli
                  </h3>
                  <div className="overflow-x-auto">
                    <table className="w-full text-left text-xs">
                      <thead>
                        <tr className="border-b border-slate-200 text-slate-500 dark:border-slate-800">
                          <th className="py-2 pr-2">Fitur</th>
                          <th className="py-2 pr-2">Input</th>
                          <th className="py-2 pr-2">Mean O=0</th>
                          <th className="py-2 pr-2">Mean O=1</th>
                          <th className="py-2">Status</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-slate-100 dark:divide-slate-800/70">
                        {result.comparisons.map((c) => (
                          <tr key={c.Fitur}>
                            <td className="py-2 pr-2 font-semibold">{c.Fitur}</td>
                            <td className="py-2 pr-2 font-bold text-navy-900 dark:text-cyan-300">{c['Nilai Input']}</td>
                            <td className="py-2 pr-2">{c['Rata-rata Outcome 0']}</td>
                            <td className="py-2 pr-2">{c['Rata-rata Outcome 1']}</td>
                            <td className="py-2">{c.Status}</td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                </div>
              </div>

              {/* Preventive Notes & Explanation */}
              <div className="rounded-2xl border border-slate-200/80 bg-white p-5 shadow-soft dark:border-slate-800 dark:bg-[#0b172a]">
                <h3 className="flex items-center gap-2 text-sm font-bold text-navy-900 dark:text-white">
                  <Sparkles className="h-4 w-4 text-cyan-500" /> Interpretasi &amp; Rekomendasi Edukatif
                </h3>
                <p className="mt-2 text-xs leading-relaxed text-slate-700 dark:text-slate-300">{result.explanation}</p>
                <ul className="mt-3 space-y-1.5 text-xs text-slate-600 dark:text-slate-300">
                  {result.preventive_notes.map((n, idx) => (
                    <li key={idx} className="flex items-start gap-2">
                      <span className="mt-1.5 h-1.5 w-1.5 shrink-0 rounded-full bg-cyan-500" />
                      <span>{n}</span>
                    </li>
                  ))}
                </ul>
              </div>

              {/* What-If Simulator */}
              {whatIfRes && (
                <div className="rounded-2xl border border-cyan-200 bg-cyan-50/40 p-5 shadow-soft dark:border-cyan-900 dark:bg-cyan-950/20">
                  <div className="mb-3 flex items-center gap-2">
                    <Sliders className="h-4 w-4 text-cyan-600 dark:text-cyan-400" />
                    <h3 className="text-sm font-bold text-navy-900 dark:text-white">
                      What-If Sensitivity Simulator (Uji Perubahan Glucose &amp; BMI Real-Time)
                    </h3>
                  </div>
                  <div className="grid gap-6 md:grid-cols-3 items-center">
                    <div>
                      <label className="text-xs font-semibold">Simulasi Glucose: <b>{simGlu} mg/dL</b></label>
                      <input type="range" min={40} max={250} step={1} value={simGlu} onChange={(e) => setSimGlu(Number(e.target.value))} className="mt-2 w-full accent-cyan-500" />
                    </div>
                    <div>
                      <label className="text-xs font-semibold">Simulasi BMI: <b>{simBmi} kg/m²</b></label>
                      <input type="range" min={15} max={55} step={0.5} value={simBmi} onChange={(e) => setSimBmi(Number(e.target.value))} className="mt-2 w-full accent-cyan-500" />
                    </div>
                    <div className="rounded-xl bg-white p-3.5 text-center shadow-sm dark:bg-[#0b172a]">
                      <div className="text-[11px] text-slate-500">Simulasi ({whatIfRes.primary_model.short_name})</div>
                      <div className="mt-1 text-xl font-extrabold text-navy-900 dark:text-white">
                        {whatIfRes.primary_model.probability_positive}% ({whatIfRes.risk_tier.tier})
                      </div>
                      <div className="text-[11px] font-semibold text-cyan-600">
                        Selisih: {(whatIfRes.primary_model.probability_positive - result.primary_model.probability_positive >= 0 ? '+' : '')}
                        {(whatIfRes.primary_model.probability_positive - result.primary_model.probability_positive).toFixed(2)}%
                      </div>
                    </div>
                  </div>
                </div>
              )}

              {/* Disclaimer + Save */}
              <div className="rounded-2xl border border-amber-200 bg-amber-50 p-4 text-xs text-amber-800 dark:border-amber-800 dark:bg-amber-950/30 dark:text-amber-200 flex items-center gap-2.5">
                <ShieldAlert className="h-4 w-4 shrink-0" />
                <span>{result.disclaimer}</span>
              </div>

              <div className="flex flex-wrap items-center gap-3 rounded-2xl border border-slate-200/80 bg-white p-4 shadow-soft dark:border-slate-800 dark:bg-[#0b172a]">
                <input
                  type="text"
                  value={patientLabel}
                  onChange={(e) => setPatientLabel(e.target.value)}
                  disabled={Boolean(savedCode)}
                  placeholder="Label / Kode Pasien (Opsional, misal: Pasien-A1)"
                  className="flex-1 min-w-[200px] rounded-xl border border-slate-200 bg-slate-50 px-3.5 py-2 text-xs outline-none focus:border-cyan-500 dark:border-slate-700 dark:bg-slate-900"
                />
                {savedCode ? (
                  <div className="flex items-center gap-2">
                    <span className="rounded-xl bg-emerald-100 px-3.5 py-2 text-xs font-bold text-emerald-800 dark:bg-emerald-950/60 dark:text-emerald-300">
                      Tersimpan ({savedCode})
                    </span>
                    <button
                      type="button"
                      onClick={() => onNavigate('history')}
                      className="inline-flex items-center gap-1.5 rounded-xl border border-cyan-300 px-3.5 py-2 text-xs font-bold text-cyan-700 dark:text-cyan-300"
                    >
                      <History className="h-3.5 w-3.5" /> Lihat Riwayat
                    </button>
                  </div>
                ) : (
                  <button
                    type="button"
                    onClick={handleSave}
                    className="inline-flex items-center gap-1.5 rounded-xl bg-navy-900 px-5 py-2 text-xs font-bold text-white hover:bg-cyan-600 dark:bg-cyan-600"
                  >
                    <Save className="h-3.5 w-3.5" /> Simpan ke Riwayat Database
                  </button>
                )}
              </div>
            </>
          )}
        </div>
      )}

      {tab === 'batch' && (
        <div key="batch" className="animate-page-enter space-y-6 rounded-2xl border border-slate-200/80 bg-white p-6 shadow-soft dark:border-slate-800 dark:bg-[#0b172a]">
          <div>
            <h2 className="text-base font-bold text-navy-900 dark:text-white">
              Skrining Batch CSV (Maks. 1.000 baris)
            </h2>
            <p className="mt-1 text-xs text-slate-500">
              Unggah file <code>.csv</code> dengan 8 kolom fitur klinis untuk menjalankan klasifikasi 4 model sekaligus.
            </p>
          </div>

          <div className="flex flex-wrap gap-3">
            <button
              type="button"
              onClick={() =>
                downloadCsv(
                  [
                    { Pregnancies: 1, Glucose: 92, BloodPressure: 68, SkinThickness: 16, Insulin: 72, BMI: 23.8, DiabetesPedigreeFunction: 0.24, Age: 26 },
                    { Pregnancies: 5, Glucose: 176, BloodPressure: 82, SkinThickness: 26, Insulin: 185, BMI: 38.4, DiabetesPedigreeFunction: 0.89, Age: 46 },
                  ],
                  'diabetech_batch_template.csv'
                )
              }
              className="inline-flex items-center gap-1.5 rounded-xl border border-slate-200 bg-slate-50 px-4 py-2 text-xs font-semibold hover:border-cyan-400 dark:border-slate-700 dark:bg-slate-800"
            >
              <Download className="h-3.5 w-3.5" /> Download Template CSV Batch
            </button>

            <label className="inline-flex cursor-pointer items-center gap-1.5 rounded-xl bg-cyan-600 px-4 py-2 text-xs font-bold text-white hover:bg-cyan-500">
              <Upload className="h-3.5 w-3.5" /> Upload CSV Pasien
              <input type="file" accept=".csv" onChange={handleBatchUpload} className="hidden" />
            </label>
          </div>

          {batchError && (
            <div className="rounded-xl border border-rose-200 bg-rose-50 px-4 py-2.5 text-xs font-semibold text-rose-700">
              {batchError}
            </div>
          )}

          {batchResult && (
            <div className="space-y-4">
              <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl bg-emerald-50 px-4 py-3 text-xs font-semibold text-emerald-800 dark:bg-emerald-950/40 dark:text-emerald-300">
                <span>
                  Berhasil memprediksi <b>{batchResult.length}</b> baris:{' '}
                  <b>{batchResult.filter((r) => r.Primary_Outcome === 1).length}</b> Outcome 1,{' '}
                  <b>{batchResult.filter((r) => r.Primary_Outcome === 0).length}</b> Outcome 0.
                </span>
                <button
                  type="button"
                  onClick={() => downloadCsv(batchResult, 'diabetech_batch_predictions.csv')}
                  className="inline-flex items-center gap-1.5 rounded-lg bg-emerald-600 px-3 py-1.5 text-xs font-bold text-white hover:bg-emerald-500"
                >
                  <Download className="h-3.5 w-3.5" /> Download Hasil Batch CSV
                </button>
              </div>

              <div className="max-h-[360px] overflow-auto rounded-xl border border-slate-200 dark:border-slate-800">
                <table className="w-full text-left text-xs">
                  <thead className="sticky top-0 bg-slate-100 dark:bg-slate-900">
                    <tr>
                      {Object.keys(batchResult[0] || {}).map((k) => (
                        <th key={k} className="px-3 py-2">{k}</th>
                      ))}
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
                    {batchResult.map((r) => (
                      <tr key={r.Row}>
                        {Object.values(r).map((v, i) => (
                          <td key={i} className="px-3 py-2">{String(v)}</td>
                        ))}
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          )}
        </div>
      )}
    </div>
  );
}
