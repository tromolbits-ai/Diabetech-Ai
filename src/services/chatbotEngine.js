import {
  ATTRIBUTE_DESCRIPTIONS,
  computeCorrelation,
  computeDescriptiveStats,
  computeFeatureBenchmarks,
  computeGroupSummaries,
  computeOverview,
  FEATURE_COLUMNS,
} from './dataEngine.js';
import { buildLocalInsights } from './insightEngine.js';
import { runPrediction } from './mlEngine.js';

function tryParseInlinePrediction(q, records) {
  if (!['cek risiko', 'prediksi jika', 'simulasi', 'hitung risiko', 'prediksikan'].some((w) => q.includes(w))) {
    return null;
  }

  const patterns = {
    Pregnancies: /(?:pregnancies|hamil|kehamilan)\s*[:=]?\s*(\d+(?:\.\d+)?)/i,
    Glucose: /(?:glucose|glukosa|gula)\s*[:=]?\s*(\d+(?:\.\d+)?)/i,
    BloodPressure: /(?:blood\s*pressure|tekanan\s*darah|bp|tensi)\s*[:=]?\s*(\d+(?:\.\d+)?)/i,
    SkinThickness: /(?:skin\s*thickness|skin|lipatan)\s*[:=]?\s*(\d+(?:\.\d+)?)/i,
    Insulin: /(?:insulin)\s*[:=]?\s*(\d+(?:\.\d+)?)/i,
    BMI: /(?:bmi|imt)\s*[:=]?\s*(\d+(?:\.\d+)?)/i,
    DiabetesPedigreeFunction: /(?:dpf|pedigree|genetik)\s*[:=]?\s*(\d+(?:\.\d+)?)/i,
    Age: /(?:age|usia|umur)\s*[:=]?\s*(\d+(?:\.\d+)?)/i,
  };

  const parsed = {};
  for (const [col, pat] of Object.entries(patterns)) {
    const m = q.match(pat);
    if (m) parsed[col] = Number(m[1]);
  }
  const providedKeys = Object.keys(parsed);
  if (providedKeys.length < 2) return null;

  const bm = computeFeatureBenchmarks(records);
  const values = {};
  FEATURE_COLUMNS.forEach((col) => {
    const val = parsed[col] !== undefined ? parsed[col] : bm[col].median;
    values[col] = col === 'Pregnancies' || col === 'Age' ? Math.round(val) : Number(val);
  });

  return { values, providedKeys };
}

export async function answerUserQuestion(
  userMessage,
  { records, metadata, modelsData, predictionHistory = [] }
) {
  const q = userMessage.toLowerCase().trim();
  const overview = computeOverview(records);
  const statsArr = computeDescriptiveStats(records);
  const stats = Object.fromEntries(statsArr.map((s) => [s.attribute, s]));
  const { ranking: corrRank } = computeCorrelation(records);
  const groups = computeGroupSummaries(records);
  const modelsByKey = Object.fromEntries(metadata.models.map((m) => [m.key, m]));

  // 1. Live inline simulation
  const simReq = tryParseInlinePrediction(q, records);
  if (simReq && modelsData) {
    const res = runPrediction(simReq.values, records, metadata, modelsData);
    const prim = res.primary_model;
    const modelLines = res.models
      .map(
        (m) =>
          `- **${m.short_name}**: Outcome \`${m.prediction}\` (Prob. \`${m.probability_positive}%\`)`
      )
      .join('\n');
    const readParams = simReq.providedKeys.map((k) => `${k}=${simReq.values[k]}`).join(', ');
    return {
      intent: 'inline_simulation',
      message: `**Simulasi Prediksi Risiko Langsung (\`${res.prediction_code}\`):**\n- **Parameter Terbaca:** ${readParams} *(parameter lain memakai median dataset)*\n- **Model Utama (${prim.name}):** **${prim.label}** — Probabilitas \`${prim.probability_positive}%\` (**${res.risk_tier.tier}**)\n- **Konsensus 4 Algoritma:** ${res.consensus}\n\n${modelLines}\n\n> *${res.disclaimer}*`,
    };
  }

  // 2. Prediction history
  if (['prediksi saya', 'hasil prediksi', 'prediksi terakhir', 'riwayat prediksi'].some((k) => q.includes(k))) {
    if (!predictionHistory.length) {
      return {
        intent: 'prediction_history',
        message:
          'Belum ada riwayat prediksi tersimpan. Silakan buka menu **AI Risk Prediction**, masukkan 8 atribut kesehatan, lalu tekan **Predict Risk** (atau ketik di sini misalnya: `simulasi glucose 165 bmi 34 age 45`).',
      };
    }
    const p = predictionHistory[0];
    return {
      intent: 'prediction_history',
      message: `**Hasil Prediksi Terbaru (\`${p.prediction_code}\`, ${p.created_at}):**\n- **Model Utama (${p.primary_model}):** Outcome **${p.primary_prediction}** (Probabilitas: \`${p.primary_probability}%\`)\n- **4 Algoritma:** SVM=\`${p.svm_prediction}\` (${p.svm_probability}%), Naive Bayes=\`${p.nb_prediction}\` (${p.nb_probability}%), Decision Tree=\`${p.dt_prediction}\` (${p.dt_probability}%), Random Forest=\`${p.rf_prediction}\` (${p.rf_probability}%)\n- **Konsensus:** ${p.consensus}`,
    };
  }

  // 3. Confusion Matrix
  if (['confusion matrix', 'matriks konfusi', 'false negative', 'false positive'].some((k) => q.includes(k))) {
    const lines = metadata.models
      .map(
        (m) =>
          `- **${m.name}**: TN=\`${m.confusion_matrix.tn}\`, FP=\`${m.confusion_matrix.fp}\`, FN=\`${m.confusion_matrix.fn}\`, TP=\`${m.confusion_matrix.tp}\``
      )
      .join('\n');
    return {
      intent: 'confusion_matrix',
      message: `**Hasil Confusion Matrix (Data Uji \`n=${metadata.test_size}\`):**\n${lines}\n\n- **TN/TP** adalah prediksi benar; **FP** adalah alarm palsu (Outcome 0 diprediksi 1); **FN** adalah kasus risiko Outcome 1 yang terlewat (*missed risk*).`,
    };
  }

  // 4. Feature Importance
  if (['feature importance', 'fitur terpenting', 'fitur paling penting', 'permutation'].some((k) => q.includes(k))) {
    const bestKey = metadata.best_model.key;
    const permList = metadata.permutation_importance?.[bestKey] || [];
    const lines = permList
      .slice(0, 5)
      .map((row, idx) => `${idx + 1}. **${row.feature}**: skor kepentingan \`${row.importance}\` (±${row.std})`)
      .join('\n');
    return {
      intent: 'feature_importance',
      message: `**Top 5 Feature Importance (Permutation F1 pada \`${metadata.best_model.name}\`):**\n${lines}\n\nIni menunjukkan seberapa besar F1-Score model menurun jika nilai fitur tersebut diacak pada data uji (\`n=${metadata.test_size}\`).`,
    };
  }

  // 5. Individual Model Details
  const singleModelChecks = [
    ['svm', ['svm', 'support vector']],
    ['naive_bayes', ['naive bayes', 'gaussiannb', 'bayes']],
    ['decision_tree', ['decision tree', 'pohon keputusan']],
    ['random_forest', ['random forest']],
  ];
  const isCompare = ['bandingkan', 'perbandingan', 'vs', 'keempat'].some((w) => q.includes(w));
  if (!isCompare) {
    for (const [key, keywords] of singleModelChecks) {
      if (keywords.some((k) => q.includes(k))) {
        const m = modelsByKey[key];
        const tm = m.test_metrics;
        const cv = m.cv_metrics;
        const cm = m.confusion_matrix;
        return {
          intent: `model_${key}`,
          message: `**Evaluasi Detail — ${m.name}:**\n- *Deskripsi:* ${m.algorithm_desc}\n- **Hold-out Test (20%):** Accuracy \`${tm.accuracy}%\` | Precision \`${tm.precision}%\` | Recall \`${tm.recall}%\` | F1 \`${tm.f1_score}%\` | ROC-AUC \`${tm.roc_auc}%\`\n- **10-Fold Stratified CV:** Accuracy \`${cv.accuracy_mean}% ± ${cv.accuracy_std}%\` | F1 \`${cv.f1_mean}% ± ${cv.f1_std}%\`\n- **Confusion Matrix:** TN=\`${cm.tn}\`, FP=\`${cm.fp}\`, FN=\`${cm.fn}\`, TP=\`${cm.tp}\`\n- **Skor Multikriteria:** \`${m.multicriteria_score}%\``,
        };
      }
    }
  }

  // 6. Recall / ROC / Best / Comparison
  if (['recall terbaik', 'recall paling', 'sensitivitas'].some((k) => q.includes(k))) {
    const br = metadata.leaders.best_recall;
    const lines = metadata.models
      .map(
        (m) =>
          `- **${m.name}**: Test Recall \`${m.test_metrics.recall}%\` | 10-Fold CV Recall \`${m.cv_metrics.recall_mean}%\``
      )
      .join('\n');
    return {
      intent: 'best_recall',
      message: `**Algoritma dengan Recall Terbaik (Hold-out Test):** **${br.name} (${br.value}%)**\n\n${lines}`,
    };
  }

  if (['roc', 'auc', 'roc-auc'].some((k) => q.includes(k))) {
    const lines = metadata.models
      .map(
        (m) =>
          `- **${m.name}**: Test ROC-AUC \`${m.test_metrics.roc_auc}%\` | CV ROC-AUC \`${m.cv_metrics.roc_auc_mean}%\``
      )
      .join('\n');
    return { intent: 'roc_auc', message: `**Perbandingan Skor ROC-AUC 4 Algoritma:**\n${lines}` };
  }

  if (['accuracy terbaik', 'akurasi terbaik', 'model terbaik', 'algoritma terbaik'].some((k) => q.includes(k))) {
    const ba = metadata.leaders.best_accuracy;
    const bm = metadata.best_model;
    return {
      intent: 'best_model',
      message: `- **Accuracy Tertinggi:** **${ba.name} (${ba.value}%)**\n- **Model Terbaik Multikriteria:** **${bm.name}** dengan skor komposit \`${bm.multicriteria_score}%\` (Acc \`${bm.test_metrics.accuracy}%\`, Prec \`${bm.test_metrics.precision}%\`, Recall \`${bm.test_metrics.recall}%\`, F1 \`${bm.test_metrics.f1_score}%\`, ROC-AUC \`${bm.test_metrics.roc_auc}%\`).`,
    };
  }

  if (
    ['bandingkan', 'perbandingan', 'svm dan random forest', 'svm vs random forest', 'evaluasi', 'keempat algoritma', 'semua model'].some(
      (k) => q.includes(k)
    )
  ) {
    const rows = metadata.models
      .map(
        (m) =>
          `- **${m.name}**: Acc \`${m.test_metrics.accuracy}%\` | Prec \`${m.test_metrics.precision}%\` | Recall \`${m.test_metrics.recall}%\` | F1 \`${m.test_metrics.f1_score}%\` | ROC-AUC \`${m.test_metrics.roc_auc}%\` | CV Acc \`${m.cv_metrics.accuracy_mean}%\``
      )
      .join('\n');
    const svm = modelsByKey.svm;
    const rf = modelsByKey.random_forest;
    return {
      intent: 'model_comparison',
      message: `**Perbandingan 4 Algoritma ML (Split 80/20 + Stratified 10-Fold CV):**\n${rows}\n\n**Ringkasan:** **${metadata.best_model.name}** menempati peringkat #1 multikriteria (\`${metadata.best_model.multicriteria_score}%\`), dengan SVM Accuracy \`${svm.test_metrics.accuracy}%\` vs Random Forest \`${rf.test_metrics.accuracy}%\`.`,
    };
  }

  // 7. Correlation
  if (['korelasi', 'variabel yang paling', 'paling berpengaruh', 'paling tinggi'].some((k) => q.includes(k))) {
    const lines = corrRank
      .map(
        (row, i) =>
          `${i + 1}. **${row.feature}**: r = \`${row.correlation}\` (${row.correlation >= 0 ? 'Positif' : 'Negatif'}, ${row.strength})`
      )
      .join('\n');
    const top = corrRank[0];
    return {
      intent: 'correlation',
      message: `**Korelasi Fitur terhadap \`Outcome\`:**\n${lines}\n\n**Tertinggi:** **${top.feature}** (\`r = ${top.correlation}\`).`,
    };
  }

  // 8. All 8 clinical features
  if (q.includes('glucose') || q.includes('glukosa')) {
    const g = stats.Glucose;
    const bLines = groups.glucoseBrackets
      .map((r) => `- ${r.category}: ${r.total} data (Tingkat diabetes **${r.diabetesRate}%**)`)
      .join('\n');
    return {
      intent: 'feature_glucose',
      message: `**Distribusi & Pola Glucose (\`n=${overview.total_rows.toLocaleString()}\`):**\n- Mean: \`${g.mean}\` mg/dL | Median: \`${g.median}\` | Std: \`${g.std}\` | Rentang: \`${g.min}–${g.max}\`\n- Rata-rata Outcome 0 = \`${g.mean_outcome_0}\` vs Outcome 1 = \`${g.mean_outcome_1}\` mg/dL\n\n${bLines}`,
    };
  }

  if (q.includes('bmi') || q.includes('berat badan') || q.includes('obesitas')) {
    const b = stats.BMI;
    const cLines = groups.bmiCategories
      .map((r) => `- ${r.category}: ${r.total} data (Tingkat diabetes **${r.diabetesRate}%**)`)
      .join('\n');
    return {
      intent: 'feature_bmi',
      message: `**Analisis BMI (\`n=${overview.total_rows.toLocaleString()}\`):**\n- Mean: \`${b.mean}\` kg/m² | Median: \`${b.median}\` | Rentang: \`${b.min}–${b.max}\`\n- Outcome 0 = \`${b.mean_outcome_0}\` vs Outcome 1 = \`${b.mean_outcome_1}\` kg/m²\n\n${cLines}`,
    };
  }

  if (q.includes('usia') || q.includes('umur') || q.includes('age')) {
    const a = stats.Age;
    const aLines = groups.ageGroups
      .map((r) => `- ${r.category}: ${r.total} data (Tingkat diabetes **${r.diabetesRate}%**)`)
      .join('\n');
    return {
      intent: 'feature_age',
      message: `**Analisis Usia (\`Age\`):** Mean \`${a.mean}\` thn, Median \`${a.median}\` thn, Rentang \`${Math.round(a.min)}–${Math.round(a.max)}\` thn.\n\n${aLines}`,
    };
  }

  if (['tekanan darah', 'bloodpressure', 'blood pressure', 'hipertensi'].some((k) => q.includes(k))) {
    const bp = stats.BloodPressure;
    const bpLines = groups.bpCategories
      .map((r) => `- ${r.category}: ${r.total} data (Tingkat diabetes **${r.diabetesRate}%**)`)
      .join('\n');
    return {
      intent: 'feature_bp',
      message: `**Analisis BloodPressure (\`n=${overview.total_rows.toLocaleString()}\`):**\n- Mean: \`${bp.mean}\` mm Hg | Median: \`${bp.median}\` | Outcome 0 = \`${bp.mean_outcome_0}\` vs Outcome 1 = \`${bp.mean_outcome_1}\`\n\n${bpLines}`,
    };
  }

  const otherFeatures = [
    ['Insulin', ['insulin']],
    ['SkinThickness', ['skinthickness', 'skin thickness', 'lipatan kulit']],
    ['Pregnancies', ['pregnancies', 'kehamilan', 'hamil']],
    ['DiabetesPedigreeFunction', ['pedigree', 'dpf', 'genetik', 'keturunan']],
  ];
  for (const [featName, keys] of otherFeatures) {
    if (keys.some((k) => q.includes(k))) {
      const s = stats[featName];
      const corrObj = corrRank.find((c) => c.feature === featName);
      return {
        intent: `feature_${featName}`,
        message: `**Analisis Atribut \`${featName}\`:**\n- *Deskripsi:* ${ATTRIBUTE_DESCRIPTIONS[featName]}\n- **Statistik (\`n=${overview.total_rows.toLocaleString()}\`):** Mean \`${s.mean}\` | Median \`${s.median}\` | Std \`${s.std}\` | Rentang \`${s.min}–${s.max}\`\n- **Perbandingan Outcome:** Outcome 0 = \`${s.mean_outcome_0}\` vs Outcome 1 = \`${s.mean_outcome_1}\`\n- **Korelasi Pearson dengan Outcome:** \`r = ${corrObj?.correlation}\``,
      };
    }
  }

  // 9. Dataset overview
  if (
    ['jumlah data diabetes', 'outcome 0', 'outcome 1', 'distribusi outcome', 'total dataset', 'berapa jumlah', 'berapa baris', 'dataset'].some(
      (k) => q.includes(k)
    )
  ) {
    return {
      intent: 'dataset_overview',
      message: `**Statistik Dataset \`${overview.dataset_file}\`:**\n- **Total Data:** \`${overview.total_rows.toLocaleString()}\` baris × \`${overview.total_columns}\` kolom\n- **Outcome 0 (Tidak Terindikasi Diabetes):** \`${overview.outcome_0_count.toLocaleString()}\` data (\`${overview.outcome_0_pct}%\`)\n- **Outcome 1 (Terindikasi Diabetes):** \`${overview.outcome_1_count.toLocaleString()}\` data (\`${overview.outcome_1_pct}%\`)\n- **Missing Values:** \`${overview.missing_values}\` | **Duplikat:** \`${overview.duplicate_rows}\``,
    };
  }

  // 10. Research conclusions
  if (['kesimpulan', 'rangkuman', 'hasil penelitian', 'insight'].some((k) => q.includes(k))) {
    const ins = buildLocalInsights(records, metadata);
    const last = ins.sections[ins.sections.length - 1];
    return {
      intent: 'research_conclusion',
      message: `**${last.title}**\n\n${last.summary}\n\n${last.narrative}`,
    };
  }

  // 11. Optional LLM via Vercel Serverless Function /api/ai
  try {
    const resp = await fetch('/api/ai', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        mode: 'chat',
        prompt: userMessage,
        contextFacts: {
          dataset_rows: overview.total_rows,
          outcome_0: `${overview.outcome_0_count} (${overview.outcome_0_pct}%)`,
          outcome_1: `${overview.outcome_1_count} (${overview.outcome_1_pct}%)`,
          top_correlations: corrRank.slice(0, 4),
          best_model: metadata.best_model,
          models_summary: metadata.models.map((m) => ({
            name: m.name,
            test: m.test_metrics,
            multicriteria: m.multicriteria_score,
          })),
        },
      }),
    });
    if (resp.ok) {
      const data = await resp.json();
      if (data?.usedLlm && data?.reply) {
        return { intent: `llm_${data.provider}`, message: data.reply };
      }
    }
  } catch {
    // fallback gracefully
  }

  const domainTerms = [
    'diabetes', 'dataset', 'data', 'outcome', 'glucose', 'bmi', 'age', 'usia',
    'insulin', 'blood', 'skin', 'pregnancies', 'pedigree', 'svm', 'naive bayes',
    'decision tree', 'random forest', 'model', 'algoritma', 'akurasi', 'accuracy',
    'recall', 'precision', 'f1', 'prediksi', 'risiko', 'korelasi', 'confusion', 'matrix',
    'kesehatan', 'pencegahan', 'gula', 'skrining',
  ];
  if (!domainTerms.some((t) => q.includes(t))) {
    return {
      intent: 'out_of_scope',
      message:
        'Maaf, pertanyaan tersebut berada di luar cakupan penelitian **DIABETECH AI**. Saya menjawab berdasarkan dataset asli `data_kel_visdat.csv` (3.000 data), hasil evaluasi 4 algoritma ML, simulasi risiko langsung (contoh: *\'simulasi glucose 165 bmi 34 age 45\'*), serta riwayat prediksi yang tersimpan.',
    };
  }

  const top = corrRank[0];
  const bm = metadata.best_model;
  return {
    intent: 'summary_fallback',
    message: `Ringkasan cepat dari data aktual (\`${overview.dataset_file}\`, n=${overview.total_rows.toLocaleString()}):\n- **Outcome 0:** ${overview.outcome_0_count.toLocaleString()} (${overview.outcome_0_pct}%) | **Outcome 1:** ${overview.outcome_1_count.toLocaleString()} (${overview.outcome_1_pct}%)\n- **Korelasi Tertinggi:** ${top.feature} (r = \`${top.correlation}\`)\n- **Model Terbaik Multikriteria:** ${bm.name} (Acc \`${bm.test_metrics.accuracy}%\`, F1 \`${bm.test_metrics.f1_score}%\`)\n\n💡 *Tip:* Anda juga bisa mencoba simulasi langsung di chat, misalnya ketik: \`simulasi glucose 165 bmi 34 age 45\`.`,
  };
}
