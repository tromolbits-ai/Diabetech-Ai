import React, { useEffect, useRef, useState } from 'react';
import {
  Activity,
  BarChart3,
  Bot,
  BrainCircuit,
  ChevronDown,
  Cpu,
  Database,
  FileDown,
  History,
  Home,
  LayoutDashboard,
  Menu,
  Moon,
  Search,
  Settings,
  Sparkles,
  Sun,
  X,
} from 'lucide-react';

export const PRIMARY_NAV = [
  { id: 'home', label: 'Beranda', icon: Home },
  { id: 'overview', label: 'Overview', icon: LayoutDashboard },
  { id: 'exploration', label: 'Eksplorasi', icon: Search },
  { id: 'visualization', label: 'Visualisasi', icon: BarChart3 },
  { id: 'ml-performance', label: 'ML Performance', icon: Cpu },
  { id: 'prediction', label: 'Prediksi AI', icon: BrainCircuit },
];

export const MORE_NAV = [
  { id: 'dataset', label: 'Dataset Lengkap (3.000)', icon: Database },
  { id: 'insight', label: 'AI Insight Generator', icon: Sparkles },
  { id: 'assistant', label: 'AI Assistant Chatbot', icon: Bot },
  { id: 'history', label: 'Prediction History', icon: History },
  { id: 'reports', label: 'Reports & Export (PDF/CSV)', icon: FileDown },
  { id: 'settings', label: 'Settings & Status', icon: Settings },
];

export const ALL_NAV = [...PRIMARY_NAV, ...MORE_NAV];

export default function DashboardLayout({
  activePage,
  onNavigate,
  darkMode,
  onToggleDarkMode,
  totalRows = 3000,
  bestModel,
  animateReveal = false,
  children,
}) {
  const [moreOpen, setMoreOpen] = useState(false);
  const [mobileOpen, setMobileOpen] = useState(false);
  const moreRef = useRef(null);

  useEffect(() => {
    const onDocClick = (e) => {
      if (moreRef.current && !moreRef.current.contains(e.target)) {
        setMoreOpen(false);
      }
    };
    document.addEventListener('mousedown', onDocClick);
    return () => document.removeEventListener('mousedown', onDocClick);
  }, []);

  const isMoreActive = MORE_NAV.some((m) => m.id === activePage);
  const currentNav = ALL_NAV.find((n) => n.id === activePage) || ALL_NAV[0];

  return (
    <div
      className={`relative min-h-screen bg-slate-50 text-slate-900 transition-colors duration-200 dark:bg-[#060d1a] dark:text-slate-100 ${
        animateReveal ? 'animate-dashboard-reveal' : ''
      }`}
    >
      {/* Ambient Opacity Backdrop for Inner Pages */}
      {activePage !== 'home' && (
        <div
          aria-hidden="true"
          className="no-print pointer-events-none fixed inset-0 z-0 bg-cover bg-center bg-no-repeat opacity-[0.06] dark:opacity-[0.13]"
          style={{ backgroundImage: "url('/images/dashboard-bg.jpeg')" }}
        />
      )}

      {/* Top Reference-Style Navbar */}
      <header className="no-print sticky top-0 z-40 border-b border-slate-200/80 bg-white/95 backdrop-blur-md dark:border-slate-800 dark:bg-[#081224]/95">
        <div className="mx-auto flex h-16 max-w-[1440px] items-center justify-between gap-3 px-4 sm:px-6">
          {/* Left: Teknokrat Logo + Diabetech Logo + Web Name */}
          <button
            type="button"
            onClick={() => onNavigate('home')}
            className="flex items-center gap-2 text-left transition-all duration-200 hover:opacity-90"
          >
            <img
              src="/images/logo-teknokrat.png"
              alt="Universitas Teknokrat Indonesia"
              className="h-9 w-9 rounded-xl bg-white object-contain p-0.5 shadow-sm ring-1 ring-slate-200 dark:ring-slate-700"
            />
            <img
              src="/images/logo-icon.png"
              alt="DIABETECH AI"
              className="h-9 w-9 rounded-xl bg-[#f7f7f7] object-contain p-0.5 shadow-sm ring-1 ring-slate-200 dark:ring-slate-700"
            />
            <div className="ml-0.5 flex items-center gap-1.5">
              <span className="text-base font-extrabold tracking-tight text-navy-900 dark:text-white">
                Diabetech<span className="text-cyan-600 dark:text-cyan-400">AI</span>
              </span>
              <span className="rounded-md bg-cyan-50 px-1.5 py-0.5 text-[10px] font-bold text-cyan-700 ring-1 ring-cyan-200 dark:bg-cyan-500/15 dark:text-cyan-300 dark:ring-cyan-500/30">
                ML
              </span>
            </div>
          </button>

          {/* Center: Horizontal Navigation Pills */}
          <nav className="hidden items-center gap-1 xl:flex">
            {PRIMARY_NAV.map((item) => {
              const Icon = item.icon;
              const isActive = activePage === item.id;
              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => onNavigate(item.id)}
                  className={`inline-flex items-center gap-1.5 rounded-full px-3.5 py-1.5 text-xs font-semibold transition-all ${
                    isActive
                      ? 'border border-cyan-300 bg-cyan-50/90 text-cyan-700 shadow-sm dark:border-cyan-500/40 dark:bg-cyan-500/15 dark:text-cyan-300'
                      : 'text-slate-600 hover:bg-slate-100 hover:text-navy-900 dark:text-slate-300 dark:hover:bg-slate-800 dark:hover:text-white'
                  }`}
                >
                  <Icon className="h-3.5 w-3.5" />
                  <span>{item.label}</span>
                </button>
              );
            })}

            {/* More Modules Dropdown */}
            <div ref={moreRef} className="relative">
              <button
                type="button"
                onClick={() => setMoreOpen((o) => !o)}
                className={`inline-flex items-center gap-1.5 rounded-full px-3.5 py-1.5 text-xs font-semibold transition-all ${
                  isMoreActive
                    ? 'border border-cyan-300 bg-cyan-50/90 text-cyan-700 shadow-sm dark:border-cyan-500/40 dark:bg-cyan-500/15 dark:text-cyan-300'
                    : 'text-slate-600 hover:bg-slate-100 hover:text-navy-900 dark:text-slate-300 dark:hover:bg-slate-800 dark:hover:text-white'
                }`}
              >
                <span>Modul Lainnya</span>
                <ChevronDown className={`h-3.5 w-3.5 transition-transform ${moreOpen ? 'rotate-180' : ''}`} />
              </button>

              {moreOpen && (
                <div className="animate-dropdown-open absolute right-0 mt-2 w-64 rounded-2xl border border-slate-200 bg-white p-2 shadow-xl dark:border-slate-700 dark:bg-[#0b172a]">
                  {MORE_NAV.map((item) => {
                    const Icon = item.icon;
                    const isActive = activePage === item.id;
                    return (
                      <button
                        key={item.id}
                        type="button"
                        onClick={() => {
                          onNavigate(item.id);
                          setMoreOpen(false);
                        }}
                        className={`flex w-full items-center gap-2.5 rounded-xl px-3 py-2 text-left text-xs font-semibold transition ${
                          isActive
                            ? 'bg-cyan-50 text-cyan-700 dark:bg-cyan-500/15 dark:text-cyan-300'
                            : 'text-slate-600 hover:bg-slate-50 hover:text-navy-900 dark:text-slate-300 dark:hover:bg-slate-800'
                        }`}
                      >
                        <Icon className="h-4 w-4 text-cyan-600 dark:text-cyan-400" />
                        <span>{item.label}</span>
                      </button>
                    );
                  })}
                </div>
              )}
            </div>
          </nav>

          {/* Right: Action Pills + Theme + Mobile Toggle */}
          <div className="flex items-center gap-2">
            <div className="hidden items-center gap-2 rounded-full border border-slate-200 bg-slate-50 px-3 py-1.5 text-[11px] font-semibold text-slate-600 dark:border-slate-700 dark:bg-slate-800/80 dark:text-slate-300 sm:flex">
              <span className="h-2 w-2 rounded-full bg-emerald-500" />
              <span>{totalRows.toLocaleString()} Data</span>
              <span className="text-slate-300 dark:text-slate-600">•</span>
              <span className="text-cyan-700 dark:text-cyan-300">
                {bestModel?.short_name || 'SVM'} {bestModel?.test_metrics?.accuracy || 89.17}%
              </span>
            </div>

            <button
              type="button"
              onClick={onToggleDarkMode}
              title={darkMode ? 'Light Mode' : 'Dark Mode'}
              className="flex h-9 w-9 items-center justify-center rounded-full border border-slate-200 bg-white text-slate-600 transition hover:border-cyan-400 hover:text-cyan-600 dark:border-slate-700 dark:bg-slate-800 dark:text-amber-300"
            >
              {darkMode ? <Sun className="h-4 w-4" /> : <Moon className="h-4 w-4" />}
            </button>

            <button
              type="button"
              onClick={() => onNavigate('reports')}
              className="hidden items-center gap-1.5 rounded-full border border-slate-200 bg-white px-3.5 py-1.5 text-xs font-bold text-navy-900 shadow-sm transition hover:border-cyan-400 hover:text-cyan-700 dark:border-slate-700 dark:bg-slate-800 dark:text-white md:inline-flex"
            >
              <FileDown className="h-3.5 w-3.5 text-cyan-600 dark:text-cyan-400" />
              <span>Export PDF</span>
            </button>

            <button
              type="button"
              onClick={() => setMobileOpen((o) => !o)}
              className="flex h-9 w-9 items-center justify-center rounded-full border border-slate-200 bg-white text-slate-700 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200 xl:hidden"
              aria-label="Menu"
            >
              {mobileOpen ? <X className="h-4 w-4" /> : <Menu className="h-4 w-4" />}
            </button>
          </div>
        </div>

        {/* Mobile / Tablet Navigation Drawer */}
        {mobileOpen && (
          <div className="animate-dropdown-open border-t border-slate-200 bg-white px-4 py-3 dark:border-slate-800 dark:bg-[#081224] xl:hidden">
            <div className="grid grid-cols-2 gap-2 sm:grid-cols-3">
              {ALL_NAV.map((item) => {
                const Icon = item.icon;
                const isActive = activePage === item.id;
                return (
                  <button
                    key={item.id}
                    type="button"
                    onClick={() => {
                      onNavigate(item.id);
                      setMobileOpen(false);
                    }}
                    className={`flex items-center gap-2 rounded-xl px-3 py-2 text-left text-xs font-semibold ${
                      isActive
                        ? 'bg-cyan-50 text-cyan-700 ring-1 ring-cyan-300 dark:bg-cyan-500/15 dark:text-cyan-300'
                        : 'bg-slate-50 text-slate-700 dark:bg-slate-900 dark:text-slate-300'
                    }`}
                  >
                    <Icon className="h-3.5 w-3.5 shrink-0 text-cyan-600 dark:text-cyan-400" />
                    <span className="truncate">{item.label}</span>
                  </button>
                );
              })}
            </div>
          </div>
        )}
      </header>

      {/* Main Content */}
      {activePage === 'home' ? (
        <main key="home" className="animate-page-enter relative z-10 w-full">
          {children}
        </main>
      ) : (
        <main className="relative z-10 mx-auto w-full max-w-[1440px] p-4 sm:p-6">
          <div className="mb-5 flex flex-wrap items-center justify-between gap-2 rounded-2xl border border-slate-200/80 bg-white/90 px-5 py-3.5 shadow-soft backdrop-blur-sm dark:border-slate-800 dark:bg-[#0b172a]/90">
            <div className="flex items-center gap-2.5">
              <div className="flex h-8 w-8 items-center justify-center rounded-xl bg-cyan-50 text-cyan-600 dark:bg-cyan-500/15 dark:text-cyan-400">
                <Activity className="h-4 w-4" />
              </div>
              <div>
                <h1 className="text-sm font-bold text-navy-900 dark:text-white sm:text-base">
                  {currentNav.label}
                </h1>
                <p className="text-[11px] text-slate-500 dark:text-slate-400">
                  DIABETECH AI • Visualisasi &amp; Klasifikasi Risiko Diabetes
                </p>
              </div>
            </div>
            <button
              type="button"
              onClick={() => onNavigate('home')}
              className="rounded-full border border-slate-200 bg-slate-50 px-3 py-1.5 text-xs font-semibold text-slate-600 transition-all duration-200 hover:border-cyan-400 hover:text-cyan-700 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-300"
            >
              ← Kembali ke Dashboard Utama
            </button>
          </div>
          <div key={activePage} className="animate-page-enter">
            {children}
          </div>
        </main>
      )}
    </div>
  );
}
