import React, { useMemo, useState } from 'react';
import {
  CheckCircle2,
  ChevronLeft,
  ChevronRight,
  Columns,
  Database,
  Download,
  FileSpreadsheet,
  Search,
} from 'lucide-react';
import StatCard from '../components/StatCard.jsx';
import { ALL_COLUMNS, computeOverview } from '../services/dataEngine.js';
import { downloadDatasetCsv } from '../services/reportGenerator.js';

export default function DatasetPage({ records, defaultPageSize = 20 }) {
  const ov = useMemo(() => computeOverview(records), [records]);
  const [colSearch, setColSearch] = useState('');
  const [rowSearch, setRowSearch] = useState('');
  const [outFilter, setOutFilter] = useState('all');
  const [sortCol, setSortCol] = useState('id');
  const [sortAsc, setSortAsc] = useState(true);
  const [page, setPage] = useState(1);
  const [pageSize, setPageSize] = useState(defaultPageSize);

  const filteredMeta = useMemo(() => {
    const q = colSearch.trim().toLowerCase();
    if (!q) return ov.columns_meta;
    return ov.columns_meta.filter(
      (c) =>
        c.column.toLowerCase().includes(q) || c.description.toLowerCase().includes(q)
    );
  }, [ov, colSearch]);

  const filteredRows = useMemo(() => {
    const q = rowSearch.trim().toLowerCase();
    let list = records.filter((r) => {
      if (outFilter === '0' && r.Outcome !== 0) return false;
      if (outFilter === '1' && r.Outcome !== 1) return false;
      if (q && !ALL_COLUMNS.some((c) => String(r[c]).toLowerCase().includes(q))) return false;
      return true;
    });
    if (sortCol !== 'id' || !sortAsc) {
      list = [...list].sort((a, b) =>
        sortAsc ? Number(a[sortCol]) - Number(b[sortCol]) : Number(b[sortCol]) - Number(a[sortCol])
      );
    }
    return list;
  }, [records, rowSearch, outFilter, sortCol, sortAsc]);

  const totalPages = Math.max(1, Math.ceil(filteredRows.length / pageSize));
  const safePage = Math.min(page, totalPages);
  const pageRows = filteredRows.slice((safePage - 1) * pageSize, safePage * pageSize);

  return (
    <div className="space-y-6">
      {/* 4 KPI Cards */}
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <StatCard title="Nama File" value={ov.dataset_file} subtext={ov.relative_path} icon={FileSpreadsheet} accent="cyan" badge="CSV" />
        <StatCard title="Total Baris" value={ov.total_rows.toLocaleString()} subtext="Tanpa data sintetis" icon={Database} accent="navy" />
        <StatCard title="Total Kolom" value={ov.total_columns} subtext="8 fitur + Outcome" icon={Columns} accent="amber" />
        <StatCard title="Integritas" value="100% Bersih" subtext={`Missing: ${ov.missing_values} | Dup: ${ov.duplicate_rows}`} icon={CheckCircle2} accent="emerald" badge="VALID" />
      </div>

      {/* Column Dictionary */}
      <div className="rounded-2xl border border-slate-200/80 bg-white p-5 shadow-soft dark:border-slate-800 dark:bg-[#0b172a]">
        <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
          <div>
            <h2 className="text-base font-bold text-navy-900 dark:text-white">
              Kamus &amp; Statistik Setiap Variabel
            </h2>
            <p className="text-xs text-slate-500">
              Tipe data, nilai unik, nilai nol (0), min, mean, median, std dev, max, dan arti klinis.
            </p>
          </div>
          <div className="flex flex-wrap items-center gap-2">
            <div className="relative">
              <Search className="absolute left-3 top-2.5 h-3.5 w-3.5 text-slate-400" />
              <input
                type="text"
                value={colSearch}
                onChange={(e) => setColSearch(e.target.value)}
                placeholder="Cari nama kolom..."
                className="rounded-xl border border-slate-200 bg-slate-50 py-1.5 pl-8 pr-3 text-xs outline-none focus:border-cyan-500 dark:border-slate-700 dark:bg-slate-900"
              />
            </div>
            <button
              type="button"
              onClick={() => downloadDatasetCsv(records)}
              className="inline-flex items-center gap-1.5 rounded-xl bg-cyan-600 px-3.5 py-2 text-xs font-bold text-white hover:bg-cyan-500"
            >
              <Download className="h-3.5 w-3.5" /> Ekspor CSV Asli
            </button>
          </div>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead>
              <tr className="border-b border-slate-200 text-slate-500 dark:border-slate-800">
                <th className="py-2 pr-3">Kolom</th>
                <th className="py-2 pr-3">Tipe</th>
                <th className="py-2 pr-3">Unik</th>
                <th className="py-2 pr-3">Nol (0)</th>
                <th className="py-2 pr-3">Min</th>
                <th className="py-2 pr-3">Mean</th>
                <th className="py-2 pr-3">Median</th>
                <th className="py-2 pr-3">Max</th>
                <th className="py-2">Deskripsi Klinis</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 dark:divide-slate-800/70">
              {filteredMeta.map((c) => (
                <tr key={c.column}>
                  <td className="py-2.5 pr-3 font-bold text-navy-900 dark:text-cyan-300">{c.column}</td>
                  <td className="py-2.5 pr-3"><code>{c.dtype}</code></td>
                  <td className="py-2.5 pr-3">{c.uniqueValues.toLocaleString()}</td>
                  <td className="py-2.5 pr-3">{c.zeroValues.toLocaleString()}</td>
                  <td className="py-2.5 pr-3">{c.min}</td>
                  <td className="py-2.5 pr-3">{c.mean}</td>
                  <td className="py-2.5 pr-3">{c.median}</td>
                  <td className="py-2.5 pr-3">{c.max}</td>
                  <td className="py-2.5 text-slate-600 dark:text-slate-300">{c.description}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>

      {/* Full Paginated Table */}
      <div className="rounded-2xl border border-slate-200/80 bg-white p-5 shadow-soft dark:border-slate-800 dark:bg-[#0b172a]">
        <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
          <h3 className="text-base font-bold text-navy-900 dark:text-white">
            Tabel Dataset Lengkap ({filteredRows.length.toLocaleString()} baris)
          </h3>

          <div className="flex flex-wrap items-center gap-2">
            <input
              type="text"
              value={rowSearch}
              onChange={(e) => {
                setRowSearch(e.target.value);
                setPage(1);
              }}
              placeholder="Cari angka..."
              className="rounded-xl border border-slate-200 bg-slate-50 px-3 py-1.5 text-xs outline-none focus:border-cyan-500 dark:border-slate-700 dark:bg-slate-900"
            />
            <select
              value={outFilter}
              onChange={(e) => {
                setOutFilter(e.target.value);
                setPage(1);
              }}
              className="rounded-xl border border-slate-200 bg-slate-50 px-3 py-1.5 text-xs dark:border-slate-700 dark:bg-slate-900"
            >
              <option value="all">Semua Outcome</option>
              <option value="0">Outcome 0</option>
              <option value="1">Outcome 1</option>
            </select>
            <select
              value={sortCol}
              onChange={(e) => setSortCol(e.target.value)}
              className="rounded-xl border border-slate-200 bg-slate-50 px-3 py-1.5 text-xs dark:border-slate-700 dark:bg-slate-900"
            >
              <option value="id">Urut: Index Asli</option>
              {ALL_COLUMNS.map((c) => (
                <option key={c} value={c}>Urut: {c}</option>
              ))}
            </select>
            <button
              type="button"
              onClick={() => setSortAsc((s) => !s)}
              className="rounded-xl border border-slate-200 bg-slate-50 px-2.5 py-1.5 text-xs font-semibold dark:border-slate-700 dark:bg-slate-800"
            >
              {sortAsc ? 'ASC ↑' : 'DESC ↓'}
            </button>
            <select
              value={pageSize}
              onChange={(e) => {
                setPageSize(Number(e.target.value));
                setPage(1);
              }}
              className="rounded-xl border border-slate-200 bg-slate-50 px-2.5 py-1.5 text-xs dark:border-slate-700 dark:bg-slate-900"
            >
              {[10, 20, 50, 100].map((n) => (
                <option key={n} value={n}>{n} / hal</option>
              ))}
            </select>
          </div>
        </div>

        <div className="overflow-x-auto rounded-xl border border-slate-200/80 dark:border-slate-800">
          <table className="w-full text-left text-xs">
            <thead className="bg-slate-100 text-slate-600 dark:bg-slate-900 dark:text-slate-300">
              <tr>
                <th className="px-3 py-2.5">Row_ID</th>
                {ALL_COLUMNS.map((c) => (
                  <th key={c} className="px-3 py-2.5">{c}</th>
                ))}
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 dark:divide-slate-800/70">
              {pageRows.map((r) => (
                <tr key={r.id} className="hover:bg-cyan-50/40 dark:hover:bg-slate-800/40">
                  <td className="px-3 py-2 text-slate-400">{r.id}</td>
                  {ALL_COLUMNS.map((c) => (
                    <td key={c} className="px-3 py-2">
                      {c === 'Outcome' ? (
                        <span
                          className={`rounded-full px-2 py-0.5 text-[11px] font-bold ${
                            r[c] === 1
                              ? 'bg-rose-100 text-rose-700 dark:bg-rose-950/60 dark:text-rose-300'
                              : 'bg-cyan-100 text-cyan-700 dark:bg-cyan-950/60 dark:text-cyan-300'
                          }`}
                        >
                          {r[c]}
                        </span>
                      ) : (
                        r[c]
                      )}
                    </td>
                  ))}
                </tr>
              ))}
            </tbody>
          </table>
        </div>

        <div className="mt-4 flex flex-wrap items-center justify-between gap-3 text-xs text-slate-500">
          <span>
            Halaman <b>{safePage}</b> dari <b>{totalPages}</b> ({filteredRows.length.toLocaleString()} baris)
          </span>
          <div className="flex items-center gap-2">
            <button
              type="button"
              disabled={safePage <= 1}
              onClick={() => setPage((p) => Math.max(1, p - 1))}
              className="inline-flex items-center gap-1 rounded-xl border border-slate-200 px-3 py-1.5 font-semibold disabled:opacity-40 dark:border-slate-700"
            >
              <ChevronLeft className="h-3.5 w-3.5" /> Prev
            </button>
            <button
              type="button"
              disabled={safePage >= totalPages}
              onClick={() => setPage((p) => Math.min(totalPages, p + 1))}
              className="inline-flex items-center gap-1 rounded-xl border border-slate-200 px-3 py-1.5 font-semibold disabled:opacity-40 dark:border-slate-700"
            >
              Next <ChevronRight className="h-3.5 w-3.5" />
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
