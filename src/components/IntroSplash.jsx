import React, { useEffect, useState } from 'react';

export default function IntroSplash({ ready, onFinish }) {
  const [exiting, setExiting] = useState(false);

  useEffect(() => {
    if (!ready) return undefined;
    const exitTimer = setTimeout(() => setExiting(true), 1900);
    const doneTimer = setTimeout(() => onFinish?.(), 2450);
    return () => {
      clearTimeout(exitTimer);
      clearTimeout(doneTimer);
    };
  }, [ready, onFinish]);

  const handleSkip = () => {
    setExiting(true);
    setTimeout(() => onFinish?.(), 350);
  };

  return (
    <div
      className={`fixed inset-0 z-[100] flex flex-col items-center justify-center overflow-hidden bg-[#061326] text-white transition-all duration-500 ease-out ${
        exiting ? 'pointer-events-none scale-105 opacity-0' : 'scale-100 opacity-100'
      }`}
    >
      {/* Opacity Medical Backdrop */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-0 bg-cover bg-center opacity-25"
        style={{ backgroundImage: "url('/images/dashboard-bg.jpeg')" }}
      />
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-0 bg-gradient-to-b from-[#061326]/90 via-[#0a1d3a]/75 to-[#061326]/95"
      />

      {/* Glowing Radial Halos */}
      <div className="pointer-events-none absolute h-80 w-80 rounded-full bg-cyan-500/20 blur-3xl animate-pulse" />

      {/* Center Logo & Brand Reveal */}
      <div className="relative z-10 flex flex-col items-center px-6 text-center">
        <div className="animate-splash-logo relative mb-6">
          <div className="absolute -inset-3 rounded-3xl bg-gradient-to-tr from-cyan-400/35 to-sky-500/20 blur-xl" />
          <div className="relative flex items-center justify-center rounded-3xl bg-[#f7f7f7] p-3 shadow-2xl ring-2 ring-cyan-400/50">
            <img
              src="/images/logo-diabetech.jpeg"
              alt="DIABETECH AI"
              className="h-20 w-auto object-contain sm:h-24"
            />
          </div>
        </div>

        <div className="animate-splash-title space-y-2">
          <h1 className="text-3xl font-extrabold tracking-wide text-white sm:text-4xl">
            DIABETECH <span className="text-cyan-300">AI</span>
          </h1>
          <p className="max-w-lg text-xs font-medium text-cyan-100/90 sm:text-sm">
            Visualisasi &amp; Klasifikasi Risiko Diabetes Menggunakan Machine Learning
          </p>
        </div>

        {/* Animated Progress Bar */}
        <div className="mt-7 w-64 overflow-hidden rounded-full bg-white/15 p-0.5 backdrop-blur-sm">
          <div className="animate-splash-progress h-1.5 rounded-full bg-gradient-to-r from-cyan-400 via-sky-300 to-emerald-400" />
        </div>
        <p className="mt-2.5 text-[11px] font-medium text-cyan-200/80">
          {ready ? 'Menyiapkan Dashboard Analitik...' : 'Memuat Dataset & 4 Model ML...'}
        </p>
      </div>

      <button
        type="button"
        onClick={handleSkip}
        className="absolute bottom-6 right-6 z-20 rounded-full border border-white/20 bg-white/10 px-4 py-1.5 text-xs font-semibold text-slate-200 backdrop-blur transition hover:bg-white/20"
      >
        Lewati Intro →
      </button>
    </div>
  );
}
