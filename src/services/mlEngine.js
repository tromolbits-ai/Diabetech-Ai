import { computeFeatureBenchmarks, FEATURE_COLUMNS } from './dataEngine.js';

let _cachedMetadata = null;
let _cachedModels = null;

export async function loadEvaluationMetadata() {
  if (_cachedMetadata) return _cachedMetadata;
  const resp = await fetch('/data/evaluation_metadata.json');
  if (!resp.ok) throw new Error('Gagal memuat evaluation_metadata.json');
  _cachedMetadata = await resp.json();
  return _cachedMetadata;
}

export async function loadMlModels() {
  if (_cachedModels) return _cachedModels;
  const resp = await fetch('/data/ml_models.json');
  if (!resp.ok) throw new Error('Gagal memuat ml_models.json');
  _cachedModels = await resp.json();
  return _cachedModels;
}

function round(val, dec = 2) {
  const f = 10 ** dec;
  return Math.round((val + Number.EPSILON) * f) / f;
}

export function standardScale(xVec, scaler) {
  const out = new Array(xVec.length);
  for (let i = 0; i < xVec.length; i++) {
    out[i] = (xVec[i] - scaler.mean[i]) / (scaler.scale[i] || 1);
  }
  return out;
}

export function predictSvmRbf(xVec, model) {
  const x = standardScale(xVec, model.scaler);
  const svs = model.support_vectors;
  const coefs = model.dual_coef;
  const gamma = model.gamma;
  let dec = model.intercept;

  for (let i = 0; i < svs.length; i++) {
    const sv = svs[i];
    let distSq = 0;
    for (let j = 0; j < x.length; j++) {
      const d = sv[j] - x[j];
      distSq += d * d;
    }
    dec += coefs[i] * Math.exp(-gamma * distSq);
  }

  // LibSVM binary SVC stores dec_value for class 0 vs 1 (-dec), and clamps probabilities
  const fApB = -dec * model.probA + model.probB;
  let p0;
  if (fApB >= 0) {
    p0 = Math.exp(-fApB) / (1 + Math.exp(-fApB));
  } else {
    p0 = 1 / (1 + Math.exp(fApB));
  }
  const minProb = 1e-7;
  p0 = Math.min(Math.max(p0, minProb), 1 - minProb);
  const p1 = 1 - p0;
  const pred = dec > 0 ? 1 : 0;
  return { pred, probPos: p1, probNeg: p0, dec };
}

export function predictGaussianNb(xVec, model) {
  const x = standardScale(xVec, model.scaler);
  const jointLog = [0, 0];
  for (let c = 0; c < 2; c++) {
    let sumLog = 0;
    for (let j = 0; j < x.length; j++) {
      const v = model.var[c][j];
      const diff = x[j] - model.theta[c][j];
      sumLog += Math.log(2 * Math.PI * v) + (diff * diff) / v;
    }
    jointLog[c] = Math.log(model.class_prior[c]) - 0.5 * sumLog;
  }
  const maxLog = Math.max(jointLog[0], jointLog[1]);
  const e0 = Math.exp(jointLog[0] - maxLog);
  const e1 = Math.exp(jointLog[1] - maxLog);
  const sumE = e0 + e1;
  const p0 = e0 / sumE;
  const p1 = e1 / sumE;
  const pred = jointLog[1] > jointLog[0] ? 1 : 0;
  return { pred, probPos: p1, probNeg: p0 };
}

export function predictTree(xScaled, nodes) {
  let idx = 0;
  while (true) {
    const node = nodes[idx];
    if (node.length === 1) {
      return node[0];
    }
    const [feat, thresh, left, right] = node;
    idx = Math.fround(xScaled[feat]) <= Math.fround(thresh) ? left : right;
  }
}

export function predictDecisionTree(xVec, model) {
  const x = standardScale(xVec, model.scaler);
  const p1 = predictTree(x, model.nodes);
  const p0 = 1 - p1;
  const pred = p1 >= 0.5 ? 1 : 0;
  return { pred, probPos: p1, probNeg: p0 };
}

export function predictRandomForest(xVec, model) {
  const x = standardScale(xVec, model.scaler);
  const trees = model.trees;
  let sumP1 = 0;
  for (let i = 0; i < trees.length; i++) {
    sumP1 += predictTree(x, trees[i]);
  }
  const p1 = sumP1 / trees.length;
  const p0 = 1 - p1;
  const pred = p1 >= 0.5 ? 1 : 0;
  return { pred, probPos: p1, probNeg: p0 };
}

export function predictSingleVector(xVec, modelsData) {
  const m = modelsData.models;
  const svm = predictSvmRbf(xVec, m.svm);
  const nb = predictGaussianNb(xVec, m.naive_bayes);
  const dt = predictDecisionTree(xVec, m.decision_tree);
  const rf = predictRandomForest(xVec, m.random_forest);
  return { svm, naive_bayes: nb, decision_tree: dt, random_forest: rf };
}

export function classifyRiskTier(probPct, predLabel) {
  if (probPct == null) {
    return predLabel === 1
      ? { tier: 'Risiko Tinggi', level: 'high', color: '#E11D48' }
      : { tier: 'Risiko Rendah', level: 'low', color: '#10B981' };
  }
  if (probPct >= 75) return { tier: 'Risiko Sangat Tinggi', level: 'critical', color: '#BE123C' };
  if (probPct >= 50) return { tier: 'Risiko Tinggi', level: 'high', color: '#E11D48' };
  if (probPct >= 30) return { tier: 'Risiko Sedang (Waspada)', level: 'moderate', color: '#F59E0B' };
  return { tier: 'Risiko Rendah', level: 'low', color: '#10B981' };
}

function clinicalFlag(col, val) {
  if (col === 'Glucose') {
    if (val >= 126) return 'Tinggi (>=126)';
    if (val >= 100) return 'Prediabetes (100–125)';
    return 'Normal (<100)';
  }
  if (col === 'BMI') {
    if (val >= 30) return 'Obesitas (>=30)';
    if (val >= 25) return 'Overweight (25–29.9)';
    if (val >= 18.5) return 'Normal (18.5–24.9)';
    return 'Underweight (<18.5)';
  }
  if (col === 'BloodPressure') {
    if (val >= 90) return 'Tinggi (>=90)';
    if (val >= 80) return 'Pra-Hipertensi (80–89)';
    if (val >= 60) return 'Normal (60–79)';
    return 'Rendah (<60)';
  }
  if (col === 'Age') {
    if (val >= 45) return 'Usia Risiko Lanjut (>=45)';
    if (val >= 35) return 'Dewasa Menengah (35–44)';
    return 'Dewasa Muda (<35)';
  }
  if (col === 'DiabetesPedigreeFunction') {
    if (val >= 0.8) return 'Riwayat Genetik Kuat';
    if (val >= 0.45) return 'Riwayat Genetik Sedang';
    return 'Riwayat Genetik Rendah';
  }
  if (col === 'Insulin') {
    if (val >= 166) return 'Tinggi (>=166)';
    if (val > 0) return 'Terukur';
    return 'Nol (0)';
  }
  return 'Normal';
}

function buildPreventiveNotes(input, primaryPred) {
  const notes = [];
  const glu = Number(input.Glucose);
  const bmi = Number(input.BMI);
  const bp = Number(input.BloodPressure);
  const age = Number(input.Age);
  const dpf = Number(input.DiabetesPedigreeFunction);

  if (glu >= 126) {
    notes.push(
      'Kadar Glucose (>=126 mg/dL) berada pada zona tinggi: dianjurkan evaluasi glukosa puasa/HbA1c dan pengendalian asupan indeks glikemik tinggi.'
    );
  } else if (glu >= 100) {
    notes.push(
      'Kadar Glucose (100–125 mg/dL) masuk kategori prediabetes: perhatikan pola makan seimbang tinggi serat dan pemantauan berkala.'
    );
  } else {
    notes.push(
      'Kadar Glucose (<100 mg/dL) berada pada kisaran normal: pertahankan pola konsumsi rendah gula sederhana.'
    );
  }

  if (bmi >= 30) {
    notes.push(
      'BMI >= 30 kg/m² (Obesitas): penurunan berat badan bertahap 5–10% serta aktivitas aerobik ≥150 menit/minggu terbukti menurunkan resistensi insulin.'
    );
  } else if (bmi >= 25) {
    notes.push(
      'BMI 25–29.9 kg/m² (Overweight): jaga defisit kalori moderat dan latihan fisik teratur untuk mencegah progresi ke obesitas.'
    );
  }

  if (bp >= 80) {
    notes.push(
      `Tekanan Darah Diastolik (${bp.toFixed(0)} mm Hg) di atas rentang optimal (<80): kurangi asupan natrium dan kelola stres.`
    );
  }

  if (dpf >= 0.6 || age >= 45) {
    notes.push(
      'Terdapat faktor non-modifikasi (Usia / Riwayat Genetik): disarankan pemeriksaan skrining metabolik rutin.'
    );
  }

  if (primaryPred === 0 && notes.length <= 2) {
    notes.push(
      'Secara umum parameter metabolik relatif terkendali. Lanjutkan gaya hidup sehat dan pemeriksaan berkala.'
    );
  }

  return notes;
}

const MODEL_LABELS = {
  svm: { name: 'Support Vector Machine', short_name: 'SVM (RBF)' },
  naive_bayes: { name: 'Gaussian Naive Bayes', short_name: 'Naive Bayes' },
  decision_tree: { name: 'Decision Tree', short_name: 'Decision Tree' },
  random_forest: { name: 'Random Forest', short_name: 'Random Forest' },
};

export function runPrediction(userInput, records, metadata, modelsData) {
  const bestKey = metadata?.best_model?.key || 'svm';
  const xVec = FEATURE_COLUMNS.map((c) => Number(userInput[c]));
  const rawPreds = predictSingleVector(xVec, modelsData);
  const benchmarks = computeFeatureBenchmarks(records);

  let positiveVotes = 0;
  const modelsOut = ['svm', 'naive_bayes', 'decision_tree', 'random_forest'].map((key) => {
    const r = rawPreds[key];
    if (r.pred === 1) positiveVotes += 1;
    const probPos = round(r.probPos * 100, 2);
    const probNeg = round(r.probNeg * 100, 2);
    return {
      key,
      name: MODEL_LABELS[key].name,
      short_name: MODEL_LABELS[key].short_name,
      prediction: r.pred,
      label:
        r.pred === 1
          ? 'Terindikasi Risiko Diabetes (Outcome 1)'
          : 'Tidak Terindikasi (Outcome 0)',
      probability_positive: probPos,
      probability_negative: probNeg,
      is_primary: key === bestKey,
    };
  });

  const primary = modelsOut.find((m) => m.is_primary) || modelsOut[0];
  const avgProb = round(
    modelsOut.reduce((acc, m) => acc + (m.probability_positive || 0), 0) / modelsOut.length,
    2
  );
  const riskTier = classifyRiskTier(primary.probability_positive, primary.prediction);

  let consensus = '';
  if (positiveVotes === 4) consensus = 'Konsensus Penuh (4/4 model memprediksi Outcome 1)';
  else if (positiveVotes === 0) consensus = 'Konsensus Penuh (4/4 model memprediksi Outcome 0)';
  else consensus = `Terbelah (${positiveVotes}/4 model memprediksi Outcome 1)`;

  const comparisons = [];
  const featureAttributions = [];

  FEATURE_COLUMNS.forEach((col) => {
    const val = Number(userInput[col]);
    const bm = benchmarks[col];
    const zVal = round((val - bm.mean) / (bm.std || 1), 2);
    const dir =
      zVal > 0.35
        ? 'Di Atas Rata-rata'
        : zVal < -0.35
        ? 'Di Bawah Rata-rata'
        : 'Mendekati Rata-rata';

    comparisons.push({
      Fitur: col,
      'Nilai Input': round(val, 2),
      'Rata-rata Dataset': bm.mean,
      'Rata-rata Outcome 0': bm.mean_o0,
      'Rata-rata Outcome 1': bm.mean_o1,
      Status: clinicalFlag(col, val),
    });

    featureAttributions.push({
      feature: col,
      value: round(val, 2),
      dataset_mean: bm.mean,
      z_score: zVal,
      direction: dir,
    });
  });

  featureAttributions.sort((a, b) => Math.abs(b.z_score) - Math.abs(a.z_score));

  const topDrivers = featureAttributions
    .slice(0, 3)
    .map((f) => `${f.feature} (${f.value}, z=${f.z_score >= 0 ? '+' : ''}${f.z_score})`);

  const explanation = `Model utama ${primary.name} mengklasifikasikan profil ini sebagai ${primary.label} dengan probabilitas ${primary.probability_positive}% (${riskTier.tier}). ${consensus}. Faktor deviasi paling menonjol terhadap populasi dataset adalah: ${topDrivers.join(', ')}.`;

  const code = `PRED-${Math.random().toString(16).substring(2, 10).toUpperCase()}`;
  const createdAt = new Date().toISOString().replace('T', ' ').substring(0, 19);

  return {
    prediction_code: code,
    created_at: createdAt,
    input: {
      Pregnancies: Math.round(Number(userInput.Pregnancies)),
      Glucose: Number(userInput.Glucose),
      BloodPressure: Number(userInput.BloodPressure),
      SkinThickness: Number(userInput.SkinThickness),
      Insulin: Number(userInput.Insulin),
      BMI: Number(userInput.BMI),
      DiabetesPedigreeFunction: Number(userInput.DiabetesPedigreeFunction),
      Age: Math.round(Number(userInput.Age)),
    },
    models: modelsOut,
    primary_model: primary,
    average_probability: avgProb,
    risk_tier: riskTier,
    consensus,
    comparisons,
    feature_attributions: featureAttributions,
    preventive_notes: buildPreventiveNotes(userInput, primary.prediction),
    explanation,
    disclaimer:
      'Disclaimer: Hasil prediksi ini dihasilkan oleh model Machine Learning untuk tujuan edukasi dan penelitian akademik, bukan merupakan diagnosis medis resmi.',
  };
}

export function runBatchPrediction(rows, metadata, modelsData) {
  const bestKey = metadata?.best_model?.key || 'svm';
  return rows.map((row, idx) => {
    const xVec = FEATURE_COLUMNS.map((c) => Number(row[c]));
    const raw = predictSingleVector(xVec, modelsData);
    const prim = raw[bestKey];
    const primProb = round(prim.probPos * 100, 2);
    const tier = classifyRiskTier(primProb, prim.pred);
    const votes = ['svm', 'naive_bayes', 'decision_tree', 'random_forest'].filter(
      (k) => raw[k].pred === 1
    ).length;

    return {
      Row: idx + 1,
      ...Object.fromEntries(FEATURE_COLUMNS.map((c) => [c, Number(row[c])])),
      Primary_Outcome: prim.pred,
      Primary_Prob_Pct: primProb,
      Risk_Tier: tier.tier,
      SVM_Outcome: raw.svm.pred,
      NB_Outcome: raw.naive_bayes.pred,
      DT_Outcome: raw.decision_tree.pred,
      RF_Outcome: raw.random_forest.pred,
      Consensus_Votes: `${votes}/4`,
    };
  });
}
