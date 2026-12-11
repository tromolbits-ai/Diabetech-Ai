import jsPDF from 'jspdf';
import autoTable from 'jspdf-autotable';
import {
  ALL_COLUMNS,
  computeCorrelation,
  computeDescriptiveStats,
  computeGroupSummaries,
  computeOverview,
} from './dataEngine.js';
import { buildLocalInsights } from './insightEngine.js';

function triggerDownload(blob, filename) {
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  a.remove();
  URL.revokeObjectURL(url);
}

export function toCsvBlob(rows, columns) {
  const cols = columns || (rows.length ? Object.keys(rows[0]) : []);
  const escape = (val) => {
    const s = val === null || val === undefined ? '' : String(val);
    return /[",\n]/.test(s) ? `"${s.replace(/"/g, '""')}"` : s;
  };
  const lines = [cols.join(',')];
  rows.forEach((r) => {
    lines.push(cols.map((c) => escape(r[c])).join(','));
  });
  return new Blob([lines.join('\n')], { type: 'text/csv;charset=utf-8;' });
}

export function downloadCsv(rows, filename, columns = null) {
  triggerDownload(toCsvBlob(rows, columns), filename);
}

export function downloadDatasetCsv(records) {
  downloadCsv(records, 'data_kel_visdat.csv', ALL_COLUMNS);
}

export function downloadStatisticsCsv(records) {
  const stats = computeDescriptiveStats(records);
  downloadCsv(stats, 'diabetech_statistical_analysis.csv');
}

export function downloadVisualizationSummaryCsv(records) {
  const g = computeGroupSummaries(records);
  const rows = [
    ...g.ageGroups.map((r) => ({ Dimensi: 'Kelompok Usia', ...r })),
    ...g.bmiCategories.map((r) => ({ Dimensi: 'Kategori BMI', ...r })),
    ...g.glucoseBrackets.map((r) => ({ Dimensi: 'Kategori Glukosa', ...r })),
    ...g.bpCategories.map((r) => ({ Dimensi: 'Tekanan Darah', ...r })),
  ];
  downloadCsv(rows, 'diabetech_visualization_summary.csv');
}

export function downloadMlEvaluationCsv(metadata) {
  const rows = metadata.models.map((m) => ({
    Algoritma: m.name,
    'Accuracy (%)': m.test_metrics.accuracy,
    'Precision (%)': m.test_metrics.precision,
    'Recall (%)': m.test_metrics.recall,
    'F1-Score (%)': m.test_metrics.f1_score,
    'ROC-AUC (%)': m.test_metrics.roc_auc,
    'CV Accuracy Mean (%)': m.cv_metrics.accuracy_mean,
    'CV F1 Mean (%)': m.cv_metrics.f1_mean,
    'Multicriteria Score (%)': m.multicriteria_score,
    TN: m.confusion_matrix.tn,
    FP: m.confusion_matrix.fp,
    FN: m.confusion_matrix.fn,
    TP: m.confusion_matrix.tp,
  }));
  downloadCsv(rows, 'diabetech_ml_evaluation.csv');
}

export function downloadPredictionsCsv(history) {
  downloadCsv(history, 'diabetech_prediction_history.csv');
}

export function downloadInsightsCsv(records, metadata) {
  const ins = buildLocalInsights(records, metadata);
  const rows = ins.sections.map((s) => ({
    Bagian: s.title,
    Ringkasan: s.summary,
    Analisis: s.narrative,
  }));
  downloadCsv(rows, 'diabetech_ai_insight.csv');
}

// --- PDF Reports via jsPDF + autotable ---
function createBrandedPdf(title, subtitle) {
  const doc = new jsPDF({ orientation: 'portrait', unit: 'mm', format: 'a4' });
  doc.setFillColor(10, 25, 47);
  doc.rect(0, 0, 210, 30, 'F');
  doc.setTextColor(255, 255, 255);
  doc.setFontSize(16);
  doc.setFont('helvetica', 'bold');
  doc.text('DIABETECH AI — Healthcare Analytics', 14, 13);
  doc.setFontSize(10);
  doc.setFont('helvetica', 'normal');
  doc.setTextColor(103, 232, 249);
  doc.text(title, 14, 20);
  doc.setFontSize(8);
  doc.setTextColor(203, 213, 225);
  doc.text(
    `${subtitle} | Dihasilkan: ${new Date().toLocaleString('id-ID')}`,
    14,
    26
  );
  doc.setTextColor(15, 23, 42);
  return doc;
}

export function downloadDatasetPdf(records) {
  const ov = computeOverview(records);
  const doc = createBrandedPdf('1. Dataset Governance Report', `${ov.dataset_file} (${ov.total_rows} baris)`);
  doc.setFontSize(10);
  doc.text(
    `Ringkasan: ${ov.total_rows.toLocaleString()} baris x ${ov.total_columns} kolom | Outcome 0: ${ov.outcome_0_count} (${ov.outcome_0_pct}%) | Outcome 1: ${ov.outcome_1_count} (${ov.outcome_1_pct}%) | Missing: ${ov.missing_values} | Duplikat: ${ov.duplicate_rows}`,
    14,
    38,
    { maxWidth: 182 }
  );
  autoTable(doc, {
    startY: 46,
    head: [['Kolom', 'Tipe', 'Unik', 'Nol', 'Min', 'Mean', 'Median', 'Max']],
    body: ov.columns_meta.map((c) => [
      c.column,
      c.dtype,
      c.uniqueValues,
      c.zeroValues,
      c.min,
      c.mean,
      c.median,
      c.max,
    ]),
    styles: { fontSize: 8 },
    headStyles: { fillColor: [15, 41, 66] },
  });
  doc.save('diabetech_dataset_report.pdf');
}

export function downloadStatisticsPdf(records) {
  const stats = computeDescriptiveStats(records);
  const { ranking } = computeCorrelation(records);
  const doc = createBrandedPdf('2. Statistical Analysis Report', 'Statistik Deskriptif & Korelasi Pearson');
  autoTable(doc, {
    startY: 36,
    head: [['Atribut', 'Mean', 'Median', 'Std', 'Min', 'Q1', 'Q3', 'Max', 'Mean O=0', 'Mean O=1']],
    body: stats.map((s) => [
      s.attribute,
      s.mean,
      s.median,
      s.std,
      s.min,
      s.q1,
      s.q3,
      s.max,
      s.mean_outcome_0,
      s.mean_outcome_1,
    ]),
    styles: { fontSize: 7.5 },
    headStyles: { fillColor: [15, 41, 66] },
  });
  autoTable(doc, {
    startY: doc.lastAutoTable.finalY + 8,
    head: [['Peringkat', 'Fitur', 'Korelasi Pearson (r)', 'Kekuatan']],
    body: ranking.map((r, i) => [i + 1, r.feature, r.correlation, r.strength]),
    styles: { fontSize: 8 },
    headStyles: { fillColor: [6, 182, 212] },
  });
  doc.save('diabetech_statistical_report.pdf');
}

export function downloadVisualizationPdf(records) {
  const g = computeGroupSummaries(records);
  const doc = createBrandedPdf('3. Visualization Segment Report', 'Prevalensi Diabetes Berdasarkan Segmen Klinis');
  let y = 36;
  const addSection = (title, rows) => {
    doc.setFontSize(10);
    doc.setFont('helvetica', 'bold');
    doc.text(title, 14, y);
    autoTable(doc, {
      startY: y + 2,
      head: [['Kategori', 'Total', 'Outcome 0', 'Outcome 1', 'Prevalensi (%)']],
      body: rows.map((r) => [r.category, r.total, r.outcome0, r.outcome1, `${r.diabetesRate}%`]),
      styles: { fontSize: 8 },
      headStyles: { fillColor: [15, 41, 66] },
    });
    y = doc.lastAutoTable.finalY + 8;
  };
  addSection('Kategori Glukosa', g.glucoseBrackets);
  addSection('Kategori WHO BMI', g.bmiCategories);
  addSection('Kelompok Usia', g.ageGroups);
  addSection('Kategori Tekanan Darah', g.bpCategories);
  doc.save('diabetech_visualization_report.pdf');
}

export function downloadMlPdf(metadata) {
  const doc = createBrandedPdf('4. Machine Learning Benchmark Report', metadata.split_strategy);
  doc.setFontSize(10);
  doc.text(
    `Model Terbaik Multikriteria: ${metadata.best_model.name} (Skor Komposit: ${metadata.best_model.multicriteria_score}%)`,
    14,
    38
  );
  autoTable(doc, {
    startY: 44,
    head: [['Algoritma', 'Acc (%)', 'Prec (%)', 'Recall (%)', 'F1 (%)', 'ROC-AUC (%)', 'CV Acc (%)', 'Skor']],
    body: metadata.models.map((m) => [
      m.name,
      m.test_metrics.accuracy,
      m.test_metrics.precision,
      m.test_metrics.recall,
      m.test_metrics.f1_score,
      m.test_metrics.roc_auc,
      `${m.cv_metrics.accuracy_mean}±${m.cv_metrics.accuracy_std}`,
      m.multicriteria_score,
    ]),
    styles: { fontSize: 8 },
    headStyles: { fillColor: [15, 41, 66] },
  });
  autoTable(doc, {
    startY: doc.lastAutoTable.finalY + 8,
    head: [['Algoritma', 'TN', 'FP', 'FN', 'TP']],
    body: metadata.models.map((m) => [
      m.name,
      m.confusion_matrix.tn,
      m.confusion_matrix.fp,
      m.confusion_matrix.fn,
      m.confusion_matrix.tp,
    ]),
    styles: { fontSize: 8 },
    headStyles: { fillColor: [6, 182, 212] },
  });
  doc.setFontSize(9);
  doc.text(metadata.interpretation, 14, doc.lastAutoTable.finalY + 10, { maxWidth: 182 });
  doc.save('diabetech_ml_report.pdf');
}

export function downloadPredictionsPdf(history) {
  const doc = createBrandedPdf('5. Prediction History Report', `Total ${history.length} catatan skrining`);
  if (!history.length) {
    doc.setFontSize(10);
    doc.text('Belum ada riwayat prediksi yang tersimpan.', 14, 42);
  } else {
    autoTable(doc, {
      startY: 36,
      head: [['Kode', 'Waktu', 'Label', 'Glu', 'BMI', 'Age', 'Model Utama', 'Outcome', 'Prob (%)']],
      body: history.slice(0, 100).map((h) => [
        h.prediction_code,
        h.created_at,
        h.patient_label || '-',
        h.glucose,
        h.bmi,
        h.age,
        h.primary_model,
        h.primary_prediction,
        `${h.primary_probability}%`,
      ]),
      styles: { fontSize: 7.5 },
      headStyles: { fillColor: [15, 41, 66] },
    });
  }
  doc.save('diabetech_prediction_report.pdf');
}

export function downloadInsightPdf(records, metadata) {
  const ins = buildLocalInsights(records, metadata);
  const doc = createBrandedPdf('6. AI Insight Report', `9 Bagian Analisis Otomatis (${ins.mode})`);
  let y = 38;
  ins.sections.forEach((sec) => {
    if (y > 260) {
      doc.addPage();
      y = 20;
    }
    doc.setFontSize(10.5);
    doc.setFont('helvetica', 'bold');
    doc.setTextColor(15, 41, 66);
    doc.text(sec.title, 14, y);
    y += 5;
    doc.setFontSize(9);
    doc.setFont('helvetica', 'normal');
    doc.setTextColor(51, 65, 85);
    const lines = doc.splitTextToSize(`${sec.summary} ${sec.narrative}`, 182);
    doc.text(lines, 14, y);
    y += lines.length * 4.5 + 5;
  });
  doc.save('diabetech_ai_insight_report.pdf');
}
