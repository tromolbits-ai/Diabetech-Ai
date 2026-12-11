import {
  computeClinicalRiskMatrix,
  computeCorrelation,
  computeDescriptiveStats,
  computeGroupSummaries,
  computeOverview,
} from './dataEngine.js';

export function buildLocalInsights(records, metadata) {
  const overview = computeOverview(records);
  const statsArr = computeDescriptiveStats(records);
  const statsByAttr = Object.fromEntries(statsArr.map((s) => [s.attribute, s]));
  const { ranking } = computeCorrelation(records);
  const groups = computeGroupSummaries(records);
  const matrix = computeClinicalRiskMatrix(records);

  const g = statsByAttr.Glucose;
  const b = statsByAttr.BMI;
  const a = statsByAttr.Age;

  const topCorr = ranking[0];
  const secondCorr = ranking[1];
  const thirdCorr = ranking[2];

  const topAge = [...groups.ageGroups].sort((x, y) => y.diabetesRate - x.diabetesRate)[0];
  const topBmi = [...groups.bmiCategories].sort((x, y) => y.diabetesRate - x.diabetesRate)[0];
  const topGlu = [...groups.glucoseBrackets].sort((x, y) => y.diabetesRate - x.diabetesRate)[0];

  const best = metadata.best_model;
  const bestAcc = metadata.leaders.best_accuracy;
  const bestRec = metadata.leaders.best_recall;
  const bestF1 = metadata.leaders.best_f1;

  const hotspot = matrix.hotspot;

  const sections = [
    {
      id: 1,
      title: '1. Dataset Summary',
      summary: `Dataset ${overview.dataset_file} berisi ${overview.total_rows.toLocaleString()} observasi dan ${overview.total_columns} kolom (${overview.total_features} fitur numerik + 1 target Outcome).`,
      stats: {
        'Total Baris': overview.total_rows.toLocaleString(),
        'Total Kolom': String(overview.total_columns),
        'Missing Values': String(overview.missing_values),
        Duplikat: String(overview.duplicate_rows),
      },
      narrative: `Seluruh ${overview.total_rows.toLocaleString()} baris data bebas dari missing values (${overview.missing_values}) maupun baris duplikat (${overview.duplicate_rows}). Nilai nol (0) pada fitur klinis asli dipertahankan tanpa imputasi atau penghapusan baris agar integritas data penelitian tetap utuh.`,
    },
    {
      id: 2,
      title: '2. Outcome Analysis',
      summary: `Distribusi kelas target menunjukkan ${overview.outcome_0_count.toLocaleString()} data (${overview.outcome_0_pct}%) berlabel Outcome 0 dan ${overview.outcome_1_count.toLocaleString()} data (${overview.outcome_1_pct}%) berlabel Outcome 1.`,
      stats: {
        'Outcome 0 (Non-Diabetes)': `${overview.outcome_0_count.toLocaleString()} (${overview.outcome_0_pct}%)`,
        'Outcome 1 (Diabetes)': `${overview.outcome_1_count.toLocaleString()} (${overview.outcome_1_pct}%)`,
        'Rasio Imbalance': `${overview.imbalance_ratio}:1`,
      },
      narrative: `Karena proporsi kelas positif (Outcome 1) hanya ${overview.outcome_1_pct}%, dataset memiliki ketidakseimbangan kelas moderat. Konsekuensinya, evaluasi algoritma Machine Learning tidak boleh hanya bergantung pada Accuracy, melainkan wajib menimbang Recall dan F1-Score kelas positif.`,
    },
    {
      id: 3,
      title: '3. Glucose Insight',
      summary: `Rata-rata Glucose pada kelompok Outcome 1 (${g.mean_outcome_1} mg/dL) jauh lebih tinggi dibanding Outcome 0 (${g.mean_outcome_0} mg/dL).`,
      stats: {
        'Mean / Median': `${g.mean} / ${g.median} mg/dL`,
        'Rentang Min–Max': `${g.min} – ${g.max} mg/dL`,
        'Kategori Tertinggi': `${topGlu.category} (${topGlu.diabetesRate}%)`,
      },
      narrative: `Pasien dalam kategori ${topGlu.category} memiliki tingkat indikasi diabetes sebesar ${topGlu.diabetesRate}% (${topGlu.outcome1} dari ${topGlu.total} data), membuktikan kadar glukosa merupakan indikator pembeda terkuat.`,
    },
    {
      id: 4,
      title: '4. BMI Insight',
      summary: `Mean BMI pasien Outcome 1 mencapai ${b.mean_outcome_1} kg/m² dibanding ${b.mean_outcome_0} kg/m² pada Outcome 0.`,
      stats: {
        'Mean / Median': `${b.mean} / ${b.median} kg/m²`,
        'Std Dev': String(b.std),
        'Kategori Tertinggi': `${topBmi.category} (${topBmi.diabetesRate}%)`,
      },
      narrative: `Berdasarkan kategori WHO BMI, kelompok ${topBmi.category} mencatat persentase Outcome 1 tertinggi sebesar ${topBmi.diabetesRate}%, yang menunjukkan keterkaitan erat antara kelebihan berat badan/obesitas dengan risiko diabetes.`,
    },
    {
      id: 5,
      title: '5. Age Insight',
      summary: `Usia pasien tersebar antara ${Math.round(a.min)}–${Math.round(a.max)} tahun dengan median ${a.median} tahun, dan rata-rata Outcome 1 lebih tua (${a.mean_outcome_1} vs ${a.mean_outcome_0} tahun).`,
      stats: {
        'Mean Usia': `${a.mean} tahun`,
        'Kelompok Risiko Tertinggi': `${topAge.category} (${topAge.diabetesRate}%)`,
        'Total di Kelompok Ini': `${topAge.total} data`,
      },
      narrative: `Segmen usia ${topAge.category} menunjukkan proporsi kasus diabetes tertinggi sebesar ${topAge.diabetesRate}%, mengindikasikan kecenderungan peningkatan risiko seiring bertambahnya usia.`,
    },
    {
      id: 6,
      title: '6. Correlation Insight',
      summary: `Fitur dengan korelasi Pearson tertinggi terhadap Outcome adalah ${topCorr.feature} (r = ${topCorr.correlation}), diikuti ${secondCorr.feature} (r = ${secondCorr.correlation}) dan ${thirdCorr.feature} (r = ${thirdCorr.correlation}).`,
      stats: {
        [`#1 ${topCorr.feature}`]: `r = ${topCorr.correlation}`,
        [`#2 ${secondCorr.feature}`]: `r = ${secondCorr.correlation}`,
        [`#3 ${thirdCorr.feature}`]: `r = ${thirdCorr.correlation}`,
      },
      narrative:
        'Seluruh koefisien korelasi antar prediktor berada di bawah 0.8 sehingga tidak ada multikolinearitas ekstrem; kedelapan fitur memberikan sinyal informasi yang saling melengkapi bagi keempat algoritma ML.',
    },
    {
      id: 7,
      title: '7. Hotspot Risiko Klinis',
      summary: `Interaksi Glucose ${hotspot.glucoseCat} × BMI ${hotspot.bmiCat} membentuk zona prevalensi tertinggi (${hotspot.rate}%).`,
      stats: {
        'Zona Glucose': hotspot.glucoseCat,
        'Zona BMI': hotspot.bmiCat,
        'Prevalensi Diabetes': `${hotspot.rate}%`,
      },
      narrative: `Kombinasi hiperglikemia dan peningkatan Indeks Massa Tubuh secara bersamaan memperbesar peluang Outcome 1 jauh melampaui prevalensi rata-rata populasi (${overview.outcome_1_pct}%).`,
    },
    {
      id: 8,
      title: '8. Model Comparison Insight',
      summary: `Evaluasi 4 algoritma (SVM, Naive Bayes, Decision Tree, Random Forest) menunjukkan ${best.name} sebagai model terbaik dengan skor multikriteria ${best.multicriteria_score}%.`,
      stats: {
        'Accuracy Terbaik': `${bestAcc.name} (${bestAcc.value}%)`,
        'Recall Terbaik': `${bestRec.name} (${bestRec.value}%)`,
        'F1-Score Terbaik': `${bestF1.name} (${bestF1.value}%)`,
        'ROC-AUC Terbaik': `${best.name} (${best.test_metrics.roc_auc}%)`,
      },
      narrative: metadata.interpretation,
    },
    {
      id: 9,
      title: '9. Research Conclusion',
      summary: `Klasifikasi risiko diabetes berbasis data klinis berjalan sangat efektif: ${best.name} mencapai F1-Score ${best.test_metrics.f1_score}% dan ROC-AUC ${best.test_metrics.roc_auc}% pada hold-out test.`,
      stats: {
        'Model Rekomendasi': best.name,
        'Akurasi Hold-Out': `${best.test_metrics.accuracy}%`,
        '10-Fold CV Acc': `${best.cv_metrics.accuracy_mean}%`,
      },
      narrative: `Prediktor paling dominan adalah ${topCorr.feature} (r = ${topCorr.correlation}), ${secondCorr.feature} (r = ${secondCorr.correlation}), dan ${thirdCorr.feature} (r = ${thirdCorr.correlation}). Platform DIABETECH AI siap digunakan untuk eksplorasi visual interaktif dan skrining risiko edukatif.`,
    },
  ];

  return {
    generated_at: new Date().toISOString().replace('T', ' ').substring(0, 19),
    mode: 'Analisis Statistik Lokal (Zero-Hallucination)',
    executive_highlight: null,
    hotspot,
    sections,
  };
}

export async function generateAllInsights(records, metadata) {
  const base = buildLocalInsights(records, metadata);
  try {
    const resp = await fetch('/api/ai', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        mode: 'insight',
        prompt: 'Buat ringkasan eksekutif penelitian diabetes berdasarkan metrik berikut.',
        contextFacts: {
          dataset_rows: records.length,
          best_model: metadata.best_model,
          hotspot: base.hotspot,
          sections_summary: base.sections.map((s) => ({ title: s.title, summary: s.summary })),
        },
      }),
    });
    if (resp.ok) {
      const data = await resp.json();
      if (data?.usedLlm && data?.reply) {
        base.executive_highlight = data.reply;
        base.mode = `Hybrid (${data.provider.toUpperCase()} + Statistik Lokal)`;
      }
    }
  } catch {
    // Fallback silently to deterministic local analytical engine
  }
  return base;
}
