export const FEATURE_COLUMNS = [
  'Pregnancies',
  'Glucose',
  'BloodPressure',
  'SkinThickness',
  'Insulin',
  'BMI',
  'DiabetesPedigreeFunction',
  'Age',
];

export const TARGET_COLUMN = 'Outcome';
export const ALL_COLUMNS = [...FEATURE_COLUMNS, TARGET_COLUMN];

export const ATTRIBUTE_DESCRIPTIONS = {
  Pregnancies: 'Jumlah kehamilan yang dialami pasien (kali).',
  Glucose: 'Konsentrasi glukosa plasma 2 jam pada tes toleransi glukosa oral (mg/dL).',
  BloodPressure: 'Tekanan darah diastolik (mm Hg).',
  SkinThickness: 'Ketebalan lipatan kulit triseps (mm).',
  Insulin: 'Kadar insulin serum 2 jam (mu U/ml).',
  BMI: 'Indeks Massa Tubuh / Body Mass Index (kg/m²).',
  DiabetesPedigreeFunction: 'Skor probabilitas riwayat genetik/silsilah diabetes keluarga.',
  Age: 'Usia pasien dalam tahun.',
  Outcome: 'Variabel target indikasi diabetes (0 = Tidak Terindikasi, 1 = Terindikasi).',
};

export const CLINICAL_THRESHOLDS = {
  Glucose: { normalMax: 99.9, borderlineMax: 125.9, unit: 'mg/dL', label: 'Glukosa' },
  BMI: { normalMax: 24.9, borderlineMax: 29.9, unit: 'kg/m²', label: 'BMI' },
  BloodPressure: { normalMax: 79.9, borderlineMax: 89.9, unit: 'mm Hg', label: 'Tekanan Darah' },
  Age: { normalMax: 35, borderlineMax: 50, unit: 'thn', label: 'Usia' },
};

let _cachedDataset = null;

export async function loadDataset() {
  if (_cachedDataset) return _cachedDataset;
  const resp = await fetch('/data/dataset.json');
  if (!resp.ok) throw new Error('Gagal memuat dataset.json');
  const payload = await resp.json();
  const cols = payload.columns;
  const records = payload.rows.map((row, idx) => {
    const obj = { id: idx + 1 };
    cols.forEach((c, ci) => {
      obj[c] = row[ci];
    });
    return obj;
  });
  _cachedDataset = records;
  return records;
}

export function clearDatasetCache() {
  _cachedDataset = null;
}

function round(val, dec = 2) {
  const f = 10 ** dec;
  return Math.round((val + Number.EPSILON) * f) / f;
}

function quantile(sorted, q) {
  if (!sorted.length) return 0;
  const pos = (sorted.length - 1) * q;
  const base = Math.floor(pos);
  const rest = pos - base;
  if (sorted[base + 1] !== undefined) {
    return sorted[base] + rest * (sorted[base + 1] - sorted[base]);
  }
  return sorted[base];
}

function mean(arr) {
  if (!arr.length) return 0;
  let s = 0;
  for (let i = 0; i < arr.length; i++) s += arr[i];
  return s / arr.length;
}

function stdDev(arr, avg) {
  if (arr.length <= 1) return 0;
  const m = avg ?? mean(arr);
  let ss = 0;
  for (let i = 0; i < arr.length; i++) {
    const d = arr[i] - m;
    ss += d * d;
  }
  return Math.sqrt(ss / (arr.length - 1));
}

export function computeOverview(records) {
  const total = records.length;
  let o0 = 0;
  let o1 = 0;
  let sumGlu = 0;
  let sumBmi = 0;
  let sumAge = 0;

  const seenRows = new Set();
  let dupRows = 0;

  for (let i = 0; i < total; i++) {
    const r = records[i];
    if (r.Outcome === 1) o1++;
    else o0++;
    sumGlu += r.Glucose;
    sumBmi += r.BMI;
    sumAge += r.Age;
    const sig = ALL_COLUMNS.map((c) => r[c]).join('|');
    if (seenRows.has(sig)) dupRows++;
    else seenRows.add(sig);
  }

  const columnsMeta = ALL_COLUMNS.map((col) => {
    const vals = records.map((r) => Number(r[col]));
    const sorted = [...vals].sort((a, b) => a - b);
    const uniq = new Set(vals).size;
    const zeros = vals.filter((v) => v === 0).length;
    const avg = mean(vals);
    const sd = stdDev(vals, avg);
    const med = quantile(sorted, 0.5);
    return {
      column: col,
      dtype: col === 'Pregnancies' || col === 'Age' || col === 'Outcome' ? 'int64' : 'float64',
      uniqueValues: uniq,
      missingValues: 0,
      zeroValues: zeros,
      min: total ? round(sorted[0], 4) : 0,
      mean: total ? round(avg, 4) : 0,
      median: total ? round(med, 4) : 0,
      stdDev: total > 1 ? round(sd, 4) : 0,
      max: total ? round(sorted[sorted.length - 1], 4) : 0,
      description: ATTRIBUTE_DESCRIPTIONS[col] || '',
    };
  });

  return {
    dataset_file: 'data_kel_visdat.csv',
    relative_path: 'dataset/data_kel_visdat.csv',
    total_rows: total,
    total_columns: ALL_COLUMNS.length,
    total_features: FEATURE_COLUMNS.length,
    outcome_0_count: o0,
    outcome_1_count: o1,
    outcome_0_pct: total ? round((o0 / total) * 100, 2) : 0,
    outcome_1_pct: total ? round((o1 / total) * 100, 2) : 0,
    imbalance_ratio: o1 ? round(o0 / o1, 2) : 0,
    missing_values: 0,
    duplicate_rows: dupRows,
    mean_glucose: total ? round(sumGlu / total, 2) : 0,
    mean_bmi: total ? round(sumBmi / total, 2) : 0,
    mean_age: total ? round(sumAge / total, 2) : 0,
    columns_meta: columnsMeta,
  };
}

export function computeDescriptiveStats(records) {
  if (!records.length) return [];
  const sub0 = records.filter((r) => r.Outcome === 0);
  const sub1 = records.filter((r) => r.Outcome === 1);

  return ALL_COLUMNS.map((col) => {
    const vals = records.map((r) => Number(r[col]));
    const sorted = [...vals].sort((a, b) => a - b);
    const q1 = quantile(sorted, 0.25);
    const med = quantile(sorted, 0.5);
    const q3 = quantile(sorted, 0.75);
    const avg = mean(vals);
    const sd = stdDev(vals, avg);
    const m0 = sub0.length ? round(mean(sub0.map((r) => Number(r[col]))), 3) : null;
    const m1 = sub1.length ? round(mean(sub1.map((r) => Number(r[col]))), 3) : null;

    return {
      attribute: col,
      count: vals.length,
      mean: round(avg, 3),
      median: round(med, 3),
      std: round(sd, 3),
      min: round(sorted[0], 3),
      q1: round(q1, 3),
      q3: round(q3, 3),
      iqr: round(q3 - q1, 3),
      max: round(sorted[sorted.length - 1], 3),
      mean_outcome_0: m0,
      mean_outcome_1: m1,
    };
  });
}

export function computeCorrelation(records) {
  const n = records.length;
  const cols = ALL_COLUMNS;
  const vectors = {};
  const means = {};
  const stds = {};

  cols.forEach((c) => {
    const v = records.map((r) => Number(r[c]));
    vectors[c] = v;
    const m = mean(v);
    means[c] = m;
    let ss = 0;
    for (let i = 0; i < n; i++) {
      const d = v[i] - m;
      ss += d * d;
    }
    stds[c] = Math.sqrt(ss);
  });

  const matrix = {};
  cols.forEach((c1) => {
    matrix[c1] = {};
    cols.forEach((c2) => {
      if (c1 === c2) {
        matrix[c1][c2] = 1.0;
        return;
      }
      const denom = stds[c1] * stds[c2];
      if (!denom) {
        matrix[c1][c2] = 0.0;
        return;
      }
      let num = 0;
      const v1 = vectors[c1];
      const v2 = vectors[c2];
      const m1 = means[c1];
      const m2 = means[c2];
      for (let i = 0; i < n; i++) {
        num += (v1[i] - m1) * (v2[i] - m2);
      }
      matrix[c1][c2] = round(num / denom, 4);
    });
  });

  const ranking = FEATURE_COLUMNS.map((col) => {
    const r = matrix[col].Outcome ?? 0;
    const absR = Math.abs(r);
    const strength =
      absR >= 0.5 ? 'Kuat' : absR >= 0.3 ? 'Sedang' : absR >= 0.15 ? 'Lemah-Sedang' : 'Lemah';
    return {
      feature: col,
      correlation: r,
      absCorrelation: round(absR, 4),
      strength,
    };
  }).sort((a, b) => b.absCorrelation - a.absCorrelation);

  return { matrix, ranking };
}

function summarizeCategories(records, categories, classifierFn) {
  const map = new Map();
  categories.forEach((cat) => map.set(cat, { category: cat, total: 0, outcome0: 0, outcome1: 0 }));

  records.forEach((r) => {
    const cat = classifierFn(r);
    if (!map.has(cat)) return;
    const entry = map.get(cat);
    entry.total += 1;
    if (r.Outcome === 1) entry.outcome1 += 1;
    else entry.outcome0 += 1;
  });

  return Array.from(map.values()).map((entry) => ({
    ...entry,
    diabetesRate: entry.total ? round((entry.outcome1 / entry.total) * 100, 1) : 0,
  }));
}

export function computeGroupSummaries(records) {
  const ageGroups = summarizeCategories(
    records,
    ['<25 thn', '25-34 thn', '35-44 thn', '45-54 thn', '>=55 thn'],
    (r) => {
      if (r.Age < 25) return '<25 thn';
      if (r.Age < 35) return '25-34 thn';
      if (r.Age < 45) return '35-44 thn';
      if (r.Age < 55) return '45-54 thn';
      return '>=55 thn';
    }
  );

  const bmiCategories = summarizeCategories(
    records,
    ['Underweight (<18.5)', 'Normal (18.5-24.9)', 'Overweight (25-29.9)', 'Obesitas (>=30)'],
    (r) => {
      if (r.BMI < 18.5) return 'Underweight (<18.5)';
      if (r.BMI < 25) return 'Normal (18.5-24.9)';
      if (r.BMI < 30) return 'Overweight (25-29.9)';
      return 'Obesitas (>=30)';
    }
  );

  const glucoseBrackets = summarizeCategories(
    records,
    ['Normal (<100)', 'Prediabetes (100-125)', 'Tinggi (>=126)'],
    (r) => {
      if (r.Glucose < 100) return 'Normal (<100)';
      if (r.Glucose < 126) return 'Prediabetes (100-125)';
      return 'Tinggi (>=126)';
    }
  );

  const bpCategories = summarizeCategories(
    records,
    ['Rendah/Nol (<60)', 'Normal (60-79)', 'Pra-Hipertensi (80-89)', 'Tinggi (>=90)'],
    (r) => {
      if (r.BloodPressure < 60) return 'Rendah/Nol (<60)';
      if (r.BloodPressure < 80) return 'Normal (60-79)';
      if (r.BloodPressure < 90) return 'Pra-Hipertensi (80-89)';
      return 'Tinggi (>=90)';
    }
  );

  return { ageGroups, bmiCategories, glucoseBrackets, bpCategories };
}

export function computeClinicalRiskMatrix(records) {
  const gluLabels = ['Normal (<100)', 'Prediabetes (100-125)', 'Tinggi (>=126)'];
  const bmiLabels = ['Normal/Rendah (<25)', 'Overweight (25-29.9)', 'Obesitas (>=30)'];
  const grid = {};
  gluLabels.forEach((g) => {
    grid[g] = {};
    bmiLabels.forEach((b) => {
      grid[g][b] = { total: 0, positive: 0, rate: 0 };
    });
  });

  records.forEach((r) => {
    const g =
      r.Glucose < 100
        ? 'Normal (<100)'
        : r.Glucose < 126
        ? 'Prediabetes (100-125)'
        : 'Tinggi (>=126)';
    const b =
      r.BMI < 25
        ? 'Normal/Rendah (<25)'
        : r.BMI < 30
        ? 'Overweight (25-29.9)'
        : 'Obesitas (>=30)';
    grid[g][b].total += 1;
    if (r.Outcome === 1) grid[g][b].positive += 1;
  });

  let hotspot = { glucoseCat: '-', bmiCat: '-', rate: 0, total: 0, positive: 0 };
  gluLabels.forEach((g) => {
    bmiLabels.forEach((b) => {
      const cell = grid[g][b];
      cell.rate = cell.total ? round((cell.positive / cell.total) * 100, 1) : 0;
      if (cell.rate > hotspot.rate && cell.total >= 5) {
        hotspot = {
          glucoseCat: g,
          bmiCat: b,
          rate: cell.rate,
          total: cell.total,
          positive: cell.positive,
        };
      }
    });
  });

  return { gluLabels, bmiLabels, grid, hotspot };
}

export function computeBoxplot(records, attr) {
  const calc = (arr) => {
    if (!arr.length) return null;
    const sorted = [...arr].sort((a, b) => a - b);
    const q1 = quantile(sorted, 0.25);
    const med = quantile(sorted, 0.5);
    const q3 = quantile(sorted, 0.75);
    const iqr = q3 - q1;
    const lowerFence = q1 - 1.5 * iqr;
    const upperFence = q3 + 1.5 * iqr;
    const within = sorted.filter((v) => v >= lowerFence && v <= upperFence);
    return {
      count: arr.length,
      min: round(sorted[0], 2),
      lower_whisker: round(within.length ? within[0] : sorted[0], 2),
      q1: round(q1, 2),
      median: round(med, 2),
      mean: round(mean(arr), 2),
      q3: round(q3, 2),
      upper_whisker: round(within.length ? within[within.length - 1] : sorted[sorted.length - 1], 2),
      max: round(sorted[sorted.length - 1], 2),
    };
  };

  return {
    overall: calc(records.map((r) => Number(r[attr]))),
    outcome_0: calc(records.filter((r) => r.Outcome === 0).map((r) => Number(r[attr]))),
    outcome_1: calc(records.filter((r) => r.Outcome === 1).map((r) => Number(r[attr]))),
  };
}

export function computeHistogram(records, attr, bins = 20) {
  if (!records.length) return [];
  const vals = records.map((r) => Number(r[attr]));
  let minVal = Math.min(...vals);
  let maxVal = Math.max(...vals);
  if (minVal === maxVal) maxVal = minVal + 1;
  const width = (maxVal - minVal) / bins;

  const buckets = Array.from({ length: bins }, (_, i) => {
    const start = minVal + i * width;
    const end = start + width;
    const label =
      Math.abs(maxVal) >= 10
        ? `${Math.round(start)}–${Math.round(end)}`
        : `${start.toFixed(2)}–${end.toFixed(2)}`;
    return { bin: label, start: round(start, 2), end: round(end, 2), outcome0: 0, outcome1: 0, total: 0 };
  });

  records.forEach((r) => {
    const v = Number(r[attr]);
    let idx = Math.floor((v - minVal) / width);
    if (idx >= bins) idx = bins - 1;
    if (idx < 0) idx = 0;
    buckets[idx].total += 1;
    if (r.Outcome === 1) buckets[idx].outcome1 += 1;
    else buckets[idx].outcome0 += 1;
  });

  return buckets;
}

export function computeFeatureBenchmarks(records) {
  const out = {};
  const sub0 = records.filter((r) => r.Outcome === 0);
  const sub1 = records.filter((r) => r.Outcome === 1);

  FEATURE_COLUMNS.forEach((col) => {
    const vals = records.map((r) => Number(r[col]));
    const sorted = [...vals].sort((a, b) => a - b);
    const avg = mean(vals);
    const sd = stdDev(vals, avg);
    out[col] = {
      mean: round(avg, 2),
      median: round(quantile(sorted, 0.5), 2),
      std: round(sd > 0 ? sd : 1, 2),
      p25: round(quantile(sorted, 0.25), 2),
      p75: round(quantile(sorted, 0.75), 2),
      mean_o0: sub0.length ? round(mean(sub0.map((r) => Number(r[col]))), 2) : 0,
      mean_o1: sub1.length ? round(mean(sub1.map((r) => Number(r[col]))), 2) : 0,
    };
  });
  return out;
}
