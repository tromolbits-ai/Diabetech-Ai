import React, { useMemo, useState } from 'react';
import {
  Bar,
  BarChart,
  CartesianGrid,
  Cell,
  Legend,
  Pie,
  PieChart,
  ResponsiveContainer,
  Scatter,
  ScatterChart,
  Tooltip,
  XAxis,
  YAxis,
  ZAxis,
} from 'recharts';
import BoxPlotChart from '../components/BoxPlotChart.jsx';
import ChartCard from '../components/ChartCard.jsx';
import {
  ALL_COLUMNS,
  computeBoxplot,
  computeClinicalRiskMatrix,
  computeCorrelation,
  computeGroupSummaries,
  computeHistogram,
  computeOverview,
  FEATURE_COLUMNS,
} from '../services/dataEngine.js';

export default function DataVisualization({ records }) {
  const [tab, setTab] = useState('dist');
  const [bins, setBins] = useState(20);
  const [boxAttr, setBoxAttr] = useState('Glucose');
  const [scatterX, setScatterX] = useState('Age');
  const [scatterY, setScatterY] = useState('Glucose');
  const [bubbleZ, setBubbleZ] = useState('BMI');
  const [classFilter, setClassFilter] = useState('all');

  const ov = useMemo(() => computeOverview(records), [records]);
  const groups = useMemo(() => computeGroupSummaries(records), [records]);
  const riskMatrix = useMemo(() => computeClinicalRiskMatrix(records), [records]);
  const { matrix: corrMatrix, ranking: corrRank } = useMemo(
    () => computeCorrelation(records),
    [records]
  );

  const pieData = [
    { name: 'Outcome 0 (Non-Diabetes)', value: ov.outcome_0_count },
    { name: 'Outcome 1 (Diabetes)', value: ov.outcome_1_count },
  ];

  const allHistograms = useMemo(() => {
    const map = {};
    FEATURE_COLUMNS.forEach((f) => {
      map[f] = computeHistogram(records, f, bins);
    });
    return map;
  }, [records, bins]);

  const gluBox = useMemo(() => computeBoxplot(records, 'Glucose'), [records]);
  const bmiBox = useMemo(() => computeBoxplot(records, 'BMI'), [records]);

  const activeRecords = useMemo(() => {
    if (classFilter === '0') return records.filter((r) => r.Outcome === 0);
    if (classFilter === '1') return records.filter((r) => r.Outcome === 1);
    return records;
  }, [records, classFilter]);

  const explorerBox = useMemo(
    () => computeBoxplot(activeRecords, boxAttr),
    [activeRecords, boxAttr]
  );

  // Sample up to 600 points evenly for crisp scatter/bubble performance
  const scatterSplit = useMemo(() => {
    const step = Math.max(1, Math.floor(activeRecords.length / 600));
    const sampled = activeRecords.filter((_, idx) => idx % step === 0);
    return {
      o0: sampled.filter((r) => r.Outcome === 0),
      o1: sampled.filter((r) => r.Outcome === 1),
    };
  }, [activeRecords]);

  const heatColor = (rate) => {
    if (rate >= 60) return 'bg-rose-600 text-white';
    if (rate >= 40) return 'bg-amber-500 text-white';
    if (rate >= 20) return 'bg-cyan-500 text-white';
    return 'bg-emerald-500/20 text-emerald-900 dark:text-emerald-200';
  };

  const corrStyle = (v) => {
    if (v === 1) return 'bg-navy-900 text-white';
    if (v >= 0.45) return 'bg-cyan-600 text-white';
    if (v >= 0.25) return 'bg-cyan-400/75 text-navy-950';
    if (v >= 0.1) return 'bg-cyan-100 text-navy-900 dark:bg-cyan-950/60 dark:text-cyan-200';
    if (v <= -0.15) return 'bg-rose-400/75 text-white';
    return 'bg-slate-100 text-slate-700 dark:bg-slate-800/70 dark:text-slate-300';
  };

  return (
    <div className="space-y-6">
      {/* Studio Tabs */}
      <div className="flex flex-wrap gap-2 rounded-2xl border border-slate-200/80 bg-white p-2 shadow-soft dark:border-slate-800 dark:bg-[#0b172a]">
        {[
          { id: 'dist', label: '1. Outcome & Distribusi 8 Fitur' },
          { id: 'segment', label: '2. Segmen & Matriks Risiko Klinis' },
          { id: 'multi', label: '3. Eksplorasi Multivariabel' },
          { id: 'corr', label: '4. Correlation Heatmap 9×9' },
        ].map((t) => (
          <button
            key={t.id}
            type="button"
            onClick={() => setTab(t.id)}
            className={`rounded-xl px-4 py-2 text-xs font-bold transition ${
              tab === t.id
                ? 'bg-gradient-to-r from-cyan-500 to-sky-600 text-white shadow-sm'
                : 'text-slate-600 hover:bg-slate-100 dark:text-slate-300 dark:hover:bg-slate-800'
            }`}
          >
            {t.label}
          </button>
        ))}
      </div>

      {tab === 'dist' && (
        <div key="dist" className="animate-page-enter space-y-6">
          <div className="grid gap-6 lg:grid-cols-2">
            <ChartCard title="Proporsi Outcome Diabetes" subtitle="Donut Chart kelas target" fileName="viz-outcome-donut.png">
              <div className="h-[270px]">
                <ResponsiveContainer width="100%" height="100%">
                  <PieChart>
                    <Pie data={pieData} dataKey="value" nameKey="name" cx="50%" cy="50%" innerRadius={58} outerRadius={95} paddingAngle={4}>
                      <Cell fill="#06b6d4" />
                      <Cell fill="#e11d48" />
                    </Pie>
                    <Tooltip />
                    <Legend />
                  </PieChart>
                </ResponsiveContainer>
              </div>
            </ChartCard>

            <ChartCard title="Jumlah Observasi per Outcome" subtitle="Bar Chart kelas target" fileName="viz-outcome-bar.png">
              <div className="h-[270px]">
                <ResponsiveContainer width="100%" height="100%">
                  <BarChart data={pieData}>
                    <CartesianGrid strokeDasharray="3 3" opacity={0.25} />
                    <XAxis dataKey="name" tick={{ fontSize: 11 }} />
                    <YAxis tick={{ fontSize: 11 }} />
                    <Tooltip />
                    <Bar dataKey="value" name="Jumlah Pasien" radius={[8, 8, 0, 0]}>
                      <Cell fill="#06b6d4" />
                      <Cell fill="#e11d48" />
                    </Bar>
                  </BarChart>
                </ResponsiveContainer>
              </div>
            </ChartCard>
          </div>

          <div className="flex flex-wrap items-center justify-between gap-4 rounded-2xl border border-slate-200/80 bg-white px-5 py-3.5 shadow-soft dark:border-slate-800 dark:bg-[#0b172a]">
            <span className="text-xs font-bold text-navy-900 dark:text-white">
              Distribusi Seluruh 8 Atribut Numerik (Bins: {bins})
            </span>
            <input
              type="range"
              min={10}
              max={35}
              value={bins}
              onChange={(e) => setBins(Number(e.target.value))}
              className="w-56 accent-cyan-500"
            />
          </div>

          <div className="grid gap-6 lg:grid-cols-2">
            {FEATURE_COLUMNS.map((feat) => (
              <ChartCard key={feat} title={`Distribusi ${feat}`} subtitle="Outcome 0 vs Outcome 1" fileName={`viz-hist-${feat}.png`}>
                <div className="h-[240px]">
                  <ResponsiveContainer width="100%" height="100%">
                    <BarChart data={allHistograms[feat]}>
                      <CartesianGrid strokeDasharray="3 3" opacity={0.2} />
                      <XAxis dataKey="bin" tick={{ fontSize: 9 }} interval={Math.max(1, Math.floor(bins / 6))} />
                      <YAxis tick={{ fontSize: 10 }} />
                      <Tooltip />
                      <Legend />
                      <Bar dataKey="outcome0" name="Outcome 0" stackId="a" fill="#06b6d4" />
                      <Bar dataKey="outcome1" name="Outcome 1" stackId="a" fill="#e11d48" />
                    </BarChart>
                  </ResponsiveContainer>
                </div>
              </ChartCard>
            ))}
          </div>
        </div>
      )}

      {tab === 'segment' && (
        <div key="segment" className="animate-page-enter space-y-6">
          <div className="grid gap-6 lg:grid-cols-2">
            <ChartCard title="Box Plot: Glucose vs Outcome" caption="Rata-rata dan median Glucose Outcome 1 jauh lebih tinggi dibanding Outcome 0." fileName="viz-box-glucose.png">
              <BoxPlotChart boxplotData={gluBox} attributeName="Glucose" />
            </ChartCard>
            <ChartCard title="Box Plot: BMI vs Outcome" caption="Pasien Outcome 1 menunjukkan distribusi BMI yang bergeser lebih tinggi." fileName="viz-box-bmi.png">
              <BoxPlotChart boxplotData={bmiBox} attributeName="BMI" />
            </ChartCard>
          </div>

          {/* 3x3 Clinical Risk Matrix */}
          <div className="rounded-2xl border border-slate-200/80 bg-white p-5 shadow-soft dark:border-slate-800 dark:bg-[#0b172a]">
            <div className="mb-4 flex flex-wrap items-center justify-between gap-2">
              <div>
                <h3 className="text-base font-bold text-navy-900 dark:text-white">
                  Matriks Prevalensi Risiko Klinis (Glucose × BMI)
                </h3>
                <p className="text-xs text-slate-500">
                  Hotspot tertinggi: <b>{riskMatrix.hotspot.glucoseCat}</b> × <b>{riskMatrix.hotspot.bmiCat}</b> ({riskMatrix.hotspot.rate}%)
                </p>
              </div>
            </div>
            <div className="overflow-x-auto">
              <table className="w-full text-center text-xs">
                <thead>
                  <tr>
                    <th className="p-2 text-left text-slate-500">Glucose \ BMI</th>
                    {riskMatrix.bmiLabels.map((b) => (
                      <th key={b} className="p-2 font-bold text-navy-900 dark:text-cyan-300">{b}</th>
                    ))}
                  </tr>
                </thead>
                <tbody>
                  {riskMatrix.gluLabels.map((g) => (
                    <tr key={g}>
                      <td className="p-2 text-left font-bold text-navy-900 dark:text-slate-200">{g}</td>
                      {riskMatrix.bmiLabels.map((b) => {
                        const cell = riskMatrix.grid[g][b];
                        return (
                          <td key={b} className="p-1.5">
                            <div className={`rounded-xl px-3 py-3 font-bold ${heatColor(cell.rate)}`}>
                              <div className="text-sm">{cell.rate}%</div>
                              <div className="text-[10px] opacity-85">
                                {cell.positive}/{cell.total} kasus
                              </div>
                            </div>
                          </td>
                        );
                      })}
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>

          <div className="grid gap-6 lg:grid-cols-3">
            {[
              { title: 'Kategori Glukosa vs Outcome', data: groups.glucoseBrackets, color: '#e11d48' },
              { title: 'Kelompok Usia vs Outcome', data: groups.ageGroups, color: '#0284c7' },
              { title: 'Kategori WHO BMI vs Outcome', data: groups.bmiCategories, color: '#06b6d4' },
            ].map((g) => (
              <ChartCard key={g.title} title={g.title} fileName={`viz-${g.title}.png`}>
                <div className="h-[250px]">
                  <ResponsiveContainer width="100%" height="100%">
                    <BarChart data={g.data}>
                      <CartesianGrid strokeDasharray="3 3" opacity={0.25} />
                      <XAxis dataKey="category" tick={{ fontSize: 10 }} />
                      <YAxis unit="%" tick={{ fontSize: 10 }} />
                      <Tooltip formatter={(v) => [`${v}%`, 'Prevalensi']} />
                      <Bar dataKey="diabetesRate" name="Prevalensi (%)" fill={g.color} radius={[6, 6, 0, 0]} />
                    </BarChart>
                  </ResponsiveContainer>
                </div>
              </ChartCard>
            ))}
          </div>
        </div>
      )}

      {tab === 'multi' && (
        <div key="multi" className="animate-page-enter space-y-6">
          <div className="grid gap-4 rounded-2xl border border-slate-200/80 bg-white p-5 shadow-soft dark:border-slate-800 dark:bg-[#0b172a] sm:grid-cols-2 lg:grid-cols-5">
            <div>
              <label className="text-xs font-semibold">Variabel Box Plot</label>
              <select value={boxAttr} onChange={(e) => setBoxAttr(e.target.value)} className="mt-1 w-full rounded-xl border border-slate-200 bg-slate-50 px-3 py-2 text-xs dark:border-slate-700 dark:bg-slate-900">
                {FEATURE_COLUMNS.map((c) => <option key={c} value={c}>{c}</option>)}
              </select>
            </div>
            <div>
              <label className="text-xs font-semibold">Sumbu X (Scatter)</label>
              <select value={scatterX} onChange={(e) => setScatterX(e.target.value)} className="mt-1 w-full rounded-xl border border-slate-200 bg-slate-50 px-3 py-2 text-xs dark:border-slate-700 dark:bg-slate-900">
                {FEATURE_COLUMNS.map((c) => <option key={c} value={c}>{c}</option>)}
              </select>
            </div>
            <div>
              <label className="text-xs font-semibold">Sumbu Y (Scatter)</label>
              <select value={scatterY} onChange={(e) => setScatterY(e.target.value)} className="mt-1 w-full rounded-xl border border-slate-200 bg-slate-50 px-3 py-2 text-xs dark:border-slate-700 dark:bg-slate-900">
                {FEATURE_COLUMNS.map((c) => <option key={c} value={c}>{c}</option>)}
              </select>
            </div>
            <div>
              <label className="text-xs font-semibold">Ukuran Bubble (Z)</label>
              <select value={bubbleZ} onChange={(e) => setBubbleZ(e.target.value)} className="mt-1 w-full rounded-xl border border-slate-200 bg-slate-50 px-3 py-2 text-xs dark:border-slate-700 dark:bg-slate-900">
                <option value="none">Tanpa Bubble (Scatter Biasa)</option>
                {FEATURE_COLUMNS.map((c) => <option key={c} value={c}>{c}</option>)}
              </select>
            </div>
            <div>
              <label className="text-xs font-semibold">Filter Kelas</label>
              <select value={classFilter} onChange={(e) => setClassFilter(e.target.value)} className="mt-1 w-full rounded-xl border border-slate-200 bg-slate-50 px-3 py-2 text-xs dark:border-slate-700 dark:bg-slate-900">
                <option value="all">Semua ({records.length.toLocaleString()})</option>
                <option value="0">Hanya Outcome 0</option>
                <option value="1">Hanya Outcome 1</option>
              </select>
            </div>
          </div>

          <div className="grid gap-6 lg:grid-cols-2">
            <ChartCard title={`Box Plot: ${boxAttr}`} subtitle={`n = ${activeRecords.length.toLocaleString()} baris`} fileName={`multi-box-${boxAttr}.png`}>
              <BoxPlotChart boxplotData={explorerBox} attributeName={boxAttr} />
            </ChartCard>

            <ChartCard
              title={`${bubbleZ === 'none' ? 'Scatter Plot' : 'Multivariate Bubble Plot'}: ${scatterX} vs ${scatterY}`}
              subtitle={bubbleZ === 'none' ? 'Sebaran dua dimensi per Outcome' : `Ukuran bubble merepresentasikan ${bubbleZ}`}
              fileName={`multi-scatter-${scatterX}-${scatterY}.png`}
            >
              <div className="h-[300px]">
                <ResponsiveContainer width="100%" height="100%">
                  <ScatterChart>
                    <CartesianGrid strokeDasharray="3 3" opacity={0.25} />
                    <XAxis type="number" dataKey={scatterX} name={scatterX} tick={{ fontSize: 11 }} />
                    <YAxis type="number" dataKey={scatterY} name={scatterY} tick={{ fontSize: 11 }} />
                    {bubbleZ !== 'none' && <ZAxis type="number" dataKey={bubbleZ} range={[25, 220]} name={bubbleZ} />}
                    <Tooltip cursor={{ strokeDasharray: '3 3' }} />
                    <Legend />
                    {scatterSplit.o0.length > 0 && (
                      <Scatter name="Outcome 0" data={scatterSplit.o0} fill="#06b6d4" fillOpacity={0.6} />
                    )}
                    {scatterSplit.o1.length > 0 && (
                      <Scatter name="Outcome 1" data={scatterSplit.o1} fill="#e11d48" fillOpacity={0.65} />
                    )}
                  </ScatterChart>
                </ResponsiveContainer>
              </div>
            </ChartCard>
          </div>
        </div>
      )}

      {tab === 'corr' && (
        <div key="corr" className="animate-page-enter space-y-6">
          <div className="rounded-2xl border border-slate-200/80 bg-white p-5 shadow-soft dark:border-slate-800 dark:bg-[#0b172a]">
            <h3 className="mb-3 text-base font-bold text-navy-900 dark:text-white">
              Matriks Korelasi Pearson 9×9
            </h3>
            <div className="overflow-x-auto">
              <table className="w-full border-separate border-spacing-1 text-center text-[11px]">
                <thead>
                  <tr>
                    <th className="p-1.5 text-left" />
                    {ALL_COLUMNS.map((c) => (
                      <th key={c} className="p-1.5 font-bold text-slate-600 dark:text-slate-300">
                        {c === 'DiabetesPedigreeFunction' ? 'DPF' : c === 'BloodPressure' ? 'BP' : c === 'SkinThickness' ? 'Skin' : c}
                      </th>
                    ))}
                  </tr>
                </thead>
                <tbody>
                  {ALL_COLUMNS.map((r) => (
                    <tr key={r}>
                      <td className="p-1.5 text-left font-bold text-navy-900 dark:text-cyan-300">{r}</td>
                      {ALL_COLUMNS.map((c) => {
                        const v = corrMatrix[r][c];
                        return (
                          <td key={c} className={`rounded-lg px-2 py-2 font-semibold ${corrStyle(v)}`}>
                            {v.toFixed(2)}
                          </td>
                        );
                      })}
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>

          <ChartCard title="Peringkat Korelasi Fitur terhadap Outcome" fileName="viz-corr-rank.png">
            <div className="h-[290px]">
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={[...corrRank].reverse()} layout="vertical" margin={{ left: 40 }}>
                  <CartesianGrid strokeDasharray="3 3" opacity={0.25} />
                  <XAxis type="number" domain={[-0.2, 0.7]} tick={{ fontSize: 11 }} />
                  <YAxis type="category" dataKey="feature" width={140} tick={{ fontSize: 11 }} />
                  <Tooltip />
                  <Bar dataKey="correlation" name="Korelasi (r)" fill="#06b6d4" radius={[0, 6, 6, 0]} />
                </BarChart>
              </ResponsiveContainer>
            </div>
          </ChartCard>
        </div>
      )}
    </div>
  );
}
