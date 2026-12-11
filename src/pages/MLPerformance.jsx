import React, { useState } from 'react';
import { Award, Cpu, Layers, ShieldCheck } from 'lucide-react';
import {
  Bar,
  BarChart,
  CartesianGrid,
  Legend,
  Line,
  LineChart,
  PolarAngleAxis,
  PolarGrid,
  PolarRadiusAxis,
  Radar,
  RadarChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import ChartCard from '../components/ChartCard.jsx';
import StatCard from '../components/StatCard.jsx';

const MODEL_COLORS = ['#0f2942', '#06b6d4', '#f59e0b', '#10b981'];

export default function MLPerformance({ metadata }) {
  const [selectedKey, setSelectedKey] = useState(metadata.best_model.key);
  const active = metadata.models.find((m) => m.key === selectedKey) || metadata.models[0];
  const rfModel = metadata.models.find((m) => m.key === 'random_forest');

  const barData = metadata.models.map((m) => ({
    name: m.short_name,
    Accuracy: m.test_metrics.accuracy,
    Precision: m.test_metrics.precision,
    Recall: m.test_metrics.recall,
    'F1-Score': m.test_metrics.f1_score,
    'ROC-AUC': m.test_metrics.roc_auc,
  }));

  const radarMetrics = [
    { label: 'Accuracy', key: 'accuracy' },
    { label: 'Precision', key: 'precision' },
    { label: 'Recall', key: 'recall' },
    { label: 'F1-Score', key: 'f1_score' },
    { label: 'ROC-AUC', key: 'roc_auc' },
  ];
  const radarData = radarMetrics.map((rm) => {
    const row = { metric: rm.label };
    metadata.models.forEach((m) => {
      row[m.short_name] = m.test_metrics[rm.key];
    });
    return row;
  });

  // Merge ROC points for unified Recharts LineChart
  const rocSeries = (metadata.roc_curves || []).map((c) => ({
    ...c,
    points: c.fpr.map((fpr, idx) => ({ fpr, tpr: c.tpr[idx] })),
  }));
  const prSeries = (metadata.pr_curves || []).map((c) => ({
    ...c,
    points: c.recall.map((recall, idx) => ({ recall, precision: c.precision[idx] })),
  }));

  const permData = metadata.permutation_importance?.[active.key] || [];
  const giniData = rfModel?.feature_importance || [];

  return (
    <div className="space-y-6">
      {/* 4 KPI Cards */}
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <StatCard
          title="Model Terbaik Multikriteria"
          value={metadata.best_model.short_name || metadata.best_model.name}
          subtext={`Skor Komposit ${metadata.best_model.multicriteria_score}%`}
          icon={Award}
          accent="emerald"
        />
        <StatCard
          title="Data Training (80%)"
          value={metadata.train_size.toLocaleString()}
          subtext={`Random State = ${metadata.random_state}`}
          icon={Layers}
          accent="cyan"
        />
        <StatCard
          title="Data Testing (20%)"
          value={metadata.test_size.toLocaleString()}
          subtext="Stratified Hold-out Split"
          icon={ShieldCheck}
          accent="navy"
        />
        <StatCard
          title="Metode Validasi"
          value={`${metadata.cv_folds}-Fold CV`}
          subtext="Pipeline StandardScaler"
          icon={Cpu}
          accent="amber"
        />
      </div>

      {/* Comparison Table */}
      <div className="rounded-2xl border border-slate-200/80 bg-white p-5 shadow-soft dark:border-slate-800 dark:bg-[#0b172a]">
        <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
          <div>
            <h2 className="text-base font-bold text-navy-900 dark:text-white">
              Tabel Performa 4 Algoritma (Hold-out Test &amp; Stratified 10-Fold CV)
            </h2>
            <p className="text-xs text-slate-500">
              {metadata.split_strategy} • Terlatih: {metadata.trained_at}
            </p>
          </div>
        </div>
        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead>
              <tr className="border-b border-slate-200 text-slate-500 dark:border-slate-800">
                <th className="py-2.5 pr-3">Algoritma</th>
                <th className="py-2.5 pr-3">Accuracy</th>
                <th className="py-2.5 pr-3">Precision</th>
                <th className="py-2.5 pr-3">Recall</th>
                <th className="py-2.5 pr-3">F1-Score</th>
                <th className="py-2.5 pr-3">ROC-AUC</th>
                <th className="py-2.5 pr-3">10-Fold CV Acc</th>
                <th className="py-2.5 pr-3">10-Fold CV F1</th>
                <th className="py-2.5">Skor Komposit</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 dark:divide-slate-800/70">
              {metadata.models.map((m) => {
                const isBest = m.key === metadata.best_model.key;
                return (
                  <tr key={m.key} className={isBest ? 'bg-emerald-50/60 dark:bg-emerald-950/20' : ''}>
                    <td className="py-2.5 pr-3 font-bold text-navy-900 dark:text-white">
                      {m.name} {isBest && <span className="ml-1 rounded-full bg-emerald-500 px-2 py-0.5 text-[10px] text-white">BEST</span>}
                    </td>
                    <td className="py-2.5 pr-3">{m.test_metrics.accuracy}%</td>
                    <td className="py-2.5 pr-3">{m.test_metrics.precision}%</td>
                    <td className="py-2.5 pr-3">{m.test_metrics.recall}%</td>
                    <td className="py-2.5 pr-3 font-semibold">{m.test_metrics.f1_score}%</td>
                    <td className="py-2.5 pr-3">{m.test_metrics.roc_auc}%</td>
                    <td className="py-2.5 pr-3">{m.cv_metrics.accuracy_mean} ± {m.cv_metrics.accuracy_std}%</td>
                    <td className="py-2.5 pr-3">{m.cv_metrics.f1_mean} ± {m.cv_metrics.f1_std}%</td>
                    <td className="py-2.5 font-extrabold text-cyan-700 dark:text-cyan-300">{m.multicriteria_score}%</td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </div>

      {/* Bar & Radar Charts */}
      <div className="grid gap-6 lg:grid-cols-2">
        <ChartCard title="Perbandingan Metrik Evaluasi 4 Model" fileName="ml-metrics-bar.png">
          <div className="h-[300px]">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={barData}>
                <CartesianGrid strokeDasharray="3 3" opacity={0.25} />
                <XAxis dataKey="name" tick={{ fontSize: 11 }} />
                <YAxis domain={[50, 100]} unit="%" tick={{ fontSize: 11 }} />
                <Tooltip />
                <Legend />
                <Bar dataKey="Accuracy" fill="#0f2942" radius={[4, 4, 0, 0]} />
                <Bar dataKey="Precision" fill="#06b6d4" radius={[4, 4, 0, 0]} />
                <Bar dataKey="Recall" fill="#f59e0b" radius={[4, 4, 0, 0]} />
                <Bar dataKey="F1-Score" fill="#10b981" radius={[4, 4, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </ChartCard>

        <ChartCard title="Radar Keseimbangan Metrik 4 Algoritma" fileName="ml-radar.png">
          <div className="h-[300px]">
            <ResponsiveContainer width="100%" height="100%">
              <RadarChart data={radarData}>
                <PolarGrid />
                <PolarAngleAxis dataKey="metric" tick={{ fontSize: 11 }} />
                <PolarRadiusAxis domain={[60, 100]} tick={{ fontSize: 10 }} />
                {metadata.models.map((m, idx) => (
                  <Radar
                    key={m.key}
                    name={m.short_name}
                    dataKey={m.short_name}
                    stroke={MODEL_COLORS[idx % MODEL_COLORS.length]}
                    fill={MODEL_COLORS[idx % MODEL_COLORS.length]}
                    fillOpacity={0.14}
                  />
                ))}
                <Legend />
                <Tooltip />
              </RadarChart>
            </ResponsiveContainer>
          </div>
        </ChartCard>
      </div>

      {/* ROC & PR Curves */}
      <div className="grid gap-6 lg:grid-cols-2">
        <ChartCard title="Kurva ROC (Receiver Operating Characteristic)" subtitle="Trade-off True Positive Rate vs False Positive Rate" fileName="ml-roc-curve.png">
          <div className="h-[290px]">
            <ResponsiveContainer width="100%" height="100%">
              <LineChart>
                <CartesianGrid strokeDasharray="3 3" opacity={0.25} />
                <XAxis type="number" dataKey="fpr" domain={[0, 1]} label={{ value: 'False Positive Rate', position: 'insideBottom', offset: -2, fontSize: 11 }} tick={{ fontSize: 10 }} />
                <YAxis type="number" domain={[0, 1]} label={{ value: 'True Positive Rate', angle: -90, position: 'insideLeft', fontSize: 11 }} tick={{ fontSize: 10 }} />
                <Tooltip />
                <Legend />
                {rocSeries.map((c, idx) => (
                  <Line
                    key={c.key}
                    data={c.points}
                    type="monotone"
                    dataKey="tpr"
                    name={`${c.name} (AUC ${c.auc}%)`}
                    stroke={MODEL_COLORS[idx % MODEL_COLORS.length]}
                    strokeWidth={2.2}
                    dot={false}
                  />
                ))}
              </LineChart>
            </ResponsiveContainer>
          </div>
        </ChartCard>

        <ChartCard title="Kurva Precision–Recall" subtitle="Sensitivitas vs Presisi pada kelas minoritas Outcome 1" fileName="ml-pr-curve.png">
          <div className="h-[290px]">
            <ResponsiveContainer width="100%" height="100%">
              <LineChart>
                <CartesianGrid strokeDasharray="3 3" opacity={0.25} />
                <XAxis type="number" dataKey="recall" domain={[0, 1]} label={{ value: 'Recall', position: 'insideBottom', offset: -2, fontSize: 11 }} tick={{ fontSize: 10 }} />
                <YAxis type="number" domain={[0, 1]} label={{ value: 'Precision', angle: -90, position: 'insideLeft', fontSize: 11 }} tick={{ fontSize: 10 }} />
                <Tooltip />
                <Legend />
                {prSeries.map((c, idx) => (
                  <Line
                    key={c.key}
                    data={c.points}
                    type="monotone"
                    dataKey="precision"
                    name={`${c.name} (AP ${c.ap}%)`}
                    stroke={MODEL_COLORS[idx % MODEL_COLORS.length]}
                    strokeWidth={2.2}
                    dot={false}
                  />
                ))}
              </LineChart>
            </ResponsiveContainer>
          </div>
        </ChartCard>
      </div>

      {/* Confusion Matrix & Classification Report */}
      <div className="rounded-2xl border border-slate-200/80 bg-white p-5 shadow-soft dark:border-slate-800 dark:bg-[#0b172a]">
        <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
          <div>
            <h3 className="text-base font-bold text-navy-900 dark:text-white">
              Inspeksi Detail: Confusion Matrix &amp; Classification Report
            </h3>
            <p className="text-xs text-slate-500">{active.algorithm_desc}</p>
          </div>
          <select
            value={selectedKey}
            onChange={(e) => setSelectedKey(e.target.value)}
            className="rounded-xl border border-slate-200 bg-slate-50 px-3.5 py-2 text-xs font-semibold dark:border-slate-700 dark:bg-slate-900"
          >
            {metadata.models.map((m) => (
              <option key={m.key} value={m.key}>{m.name}</option>
            ))}
          </select>
        </div>

        <div className="grid gap-6 lg:grid-cols-12">
          <div className="lg:col-span-5">
            <div className="grid grid-cols-2 gap-3 text-center">
              <div className="rounded-2xl border border-emerald-200 bg-emerald-50 p-4 dark:border-emerald-800 dark:bg-emerald-950/40">
                <div className="text-[11px] font-semibold text-emerald-700 dark:text-emerald-300">True Negative (TN)</div>
                <div className="mt-1 text-2xl font-extrabold text-emerald-900 dark:text-white">{active.confusion_matrix.tn}</div>
                <div className="text-[10px] text-emerald-700/80">Aktual 0 → Prediksi 0</div>
              </div>
              <div className="rounded-2xl border border-amber-200 bg-amber-50 p-4 dark:border-amber-800 dark:bg-amber-950/40">
                <div className="text-[11px] font-semibold text-amber-700 dark:text-amber-300">False Positive (FP)</div>
                <div className="mt-1 text-2xl font-extrabold text-amber-900 dark:text-white">{active.confusion_matrix.fp}</div>
                <div className="text-[10px] text-amber-700/80">Aktual 0 → Prediksi 1</div>
              </div>
              <div className="rounded-2xl border border-rose-200 bg-rose-50 p-4 dark:border-rose-800 dark:bg-rose-950/40">
                <div className="text-[11px] font-semibold text-rose-700 dark:text-rose-300">False Negative (FN)</div>
                <div className="mt-1 text-2xl font-extrabold text-rose-900 dark:text-white">{active.confusion_matrix.fn}</div>
                <div className="text-[10px] text-rose-700/80">Aktual 1 → Prediksi 0 (Missed)</div>
              </div>
              <div className="rounded-2xl border border-cyan-200 bg-cyan-50 p-4 dark:border-cyan-800 dark:bg-cyan-950/40">
                <div className="text-[11px] font-semibold text-cyan-700 dark:text-cyan-300">True Positive (TP)</div>
                <div className="mt-1 text-2xl font-extrabold text-cyan-900 dark:text-white">{active.confusion_matrix.tp}</div>
                <div className="text-[10px] text-cyan-700/80">Aktual 1 → Prediksi 1</div>
              </div>
            </div>
          </div>

          <div className="lg:col-span-7 overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead>
                <tr className="border-b border-slate-200 text-slate-500 dark:border-slate-800">
                  <th className="py-2 pr-3">Kelas</th>
                  <th className="py-2 pr-3">Precision (%)</th>
                  <th className="py-2 pr-3">Recall (%)</th>
                  <th className="py-2 pr-3">F1-Score (%)</th>
                  <th className="py-2">Support</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 dark:divide-slate-800/70">
                {['Outcome 0', 'Outcome 1', 'macro avg', 'weighted avg'].map((cls) => {
                  const row = active.classification_report?.[cls];
                  if (!row) return null;
                  return (
                    <tr key={cls}>
                      <td className="py-2.5 pr-3 font-bold text-navy-900 dark:text-cyan-300">{cls}</td>
                      <td className="py-2.5 pr-3">{(row.precision * 100).toFixed(2)}%</td>
                      <td className="py-2.5 pr-3">{(row.recall * 100).toFixed(2)}%</td>
                      <td className="py-2.5 pr-3">{(row['f1-score'] * 100).toFixed(2)}%</td>
                      <td className="py-2.5">{Math.round(row.support)}</td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </div>
      </div>

      {/* Feature Importance */}
      <div className="grid gap-6 lg:grid-cols-2">
        <ChartCard title={`Permutation Importance (F1 Drop) — ${active.short_name}`} fileName={`ml-perm-${active.key}.png`}>
          <div className="h-[280px]">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={[...permData].reverse()} layout="vertical" margin={{ left: 40 }}>
                <CartesianGrid strokeDasharray="3 3" opacity={0.25} />
                <XAxis type="number" tick={{ fontSize: 10 }} />
                <YAxis type="category" dataKey="feature" width={140} tick={{ fontSize: 10 }} />
                <Tooltip />
                <Bar dataKey="importance" name="Skor Kepentingan" fill="#06b6d4" radius={[0, 6, 6, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </ChartCard>

        <ChartCard title="Gini Feature Importance — Random Forest" fileName="ml-gini-rf.png">
          <div className="h-[280px]">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={[...giniData].reverse()} layout="vertical" margin={{ left: 40 }}>
                <CartesianGrid strokeDasharray="3 3" opacity={0.25} />
                <XAxis type="number" tick={{ fontSize: 10 }} />
                <YAxis type="category" dataKey="feature" width={140} tick={{ fontSize: 10 }} />
                <Tooltip />
                <Bar dataKey="importance" name="Gini Importance" fill="#0f2942" radius={[0, 6, 6, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </ChartCard>
      </div>

      {/* Interpretation Card */}
      <div className="rounded-2xl border border-cyan-200 bg-cyan-50/60 p-5 text-xs leading-relaxed text-navy-900 dark:border-cyan-900 dark:bg-cyan-950/30 dark:text-slate-200">
        <h3 className="mb-1.5 text-sm font-bold text-navy-900 dark:text-cyan-300">
          Interpretasi Hasil Evaluasi
        </h3>
        <p>{metadata.interpretation}</p>
      </div>
    </div>
  );
}
