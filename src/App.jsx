import React, { useCallback, useEffect, useState } from 'react';
import ChatbotWidget from './components/ChatbotWidget.jsx';
import IntroSplash from './components/IntroSplash.jsx';
import DashboardLayout from './layouts/DashboardLayout.jsx';
import AIAssistantPage from './pages/AIAssistantPage.jsx';
import AIInsightGenerator from './pages/AIInsightGenerator.jsx';
import AIRiskPrediction from './pages/AIRiskPrediction.jsx';
import DataExploration from './pages/DataExploration.jsx';
import DatasetPage from './pages/DatasetPage.jsx';
import DataVisualization from './pages/DataVisualization.jsx';
import HomePage from './pages/HomePage.jsx';
import MLPerformance from './pages/MLPerformance.jsx';
import OverviewDashboard from './pages/OverviewDashboard.jsx';
import PredictionHistory from './pages/PredictionHistory.jsx';
import ReportsExport from './pages/ReportsExport.jsx';
import SettingsPage from './pages/SettingsPage.jsx';
import { loadPredictionHistory } from './services/authStorage.js';
import { clearDatasetCache, loadDataset } from './services/dataEngine.js';
import { loadEvaluationMetadata, loadMlModels } from './services/mlEngine.js';

export default function App() {
  const [activePage, setActivePage] = useState('home');
  const [chatOpen, setChatOpen] = useState(false);
  const [showSplash, setShowSplash] = useState(true);
  const [darkMode, setDarkMode] = useState(
    () => localStorage.getItem('diabetech-dark-mode') === 'true'
  );
  const [defaultPageSize, setDefaultPageSize] = useState(
    () => Number(localStorage.getItem('diabetech-table-rows') || 20)
  );

  const [records, setRecords] = useState(null);
  const [metadata, setMetadata] = useState(null);
  const [modelsData, setModelsData] = useState(null);
  const [loadError, setLoadError] = useState('');

  const [history, setHistory] = useState([]);
  const [storageMode, setStorageMode] = useState('browser-local');

  useEffect(() => {
    const root = document.documentElement;
    if (darkMode) root.classList.add('dark');
    else root.classList.remove('dark');
    localStorage.setItem('diabetech-dark-mode', String(darkMode));
  }, [darkMode]);

  const loadAllAssets = useCallback(async () => {
    try {
      const [recs, meta, models] = await Promise.all([
        loadDataset(),
        loadEvaluationMetadata(),
        loadMlModels(),
      ]);
      setRecords(recs);
      setMetadata(meta);
      setModelsData(models);
      setLoadError('');
    } catch (err) {
      setLoadError(err?.message || 'Gagal memuat dataset atau model ML.');
    }
  }, []);

  const refreshHistory = useCallback(async () => {
    const res = await loadPredictionHistory();
    setHistory(res.items || []);
    setStorageMode(res.mode || 'browser-local');
  }, []);

  const handleNavigate = useCallback((page) => {
    setActivePage(page);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  }, []);

  useEffect(() => {
    loadAllAssets();
    refreshHistory();
  }, [loadAllAssets, refreshHistory]);

  const handleChangePageSize = (val) => {
    setDefaultPageSize(val);
    localStorage.setItem('diabetech-table-rows', String(val));
  };

  const assetsReady = Boolean(records && metadata && modelsData);

  if (loadError) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-slate-50 p-6 dark:bg-[#060d1a]">
        <div className="max-w-md rounded-2xl border border-rose-200 bg-white p-6 text-center shadow-card dark:border-rose-800 dark:bg-[#0b172a]">
          <h2 className="text-base font-bold text-rose-600">Gagal Memuat Data Aplikasi</h2>
          <p className="mt-2 text-xs text-slate-600 dark:text-slate-300">{loadError}</p>
        </div>
      </div>
    );
  }

  const renderPage = () => {
    if (!assetsReady) return null;
    switch (activePage) {
      case 'home':
        return <HomePage records={records} metadata={metadata} onNavigate={handleNavigate} />;
      case 'overview':
        return <OverviewDashboard records={records} metadata={metadata} onNavigate={handleNavigate} />;
      case 'exploration':
        return <DataExploration records={records} />;
      case 'dataset':
        return <DatasetPage records={records} defaultPageSize={defaultPageSize} />;
      case 'visualization':
        return <DataVisualization records={records} />;
      case 'ml-performance':
        return <MLPerformance metadata={metadata} />;
      case 'prediction':
        return (
          <AIRiskPrediction
            records={records}
            metadata={metadata}
            modelsData={modelsData}
            onPredictionSaved={refreshHistory}
            onNavigate={handleNavigate}
          />
        );
      case 'insight':
        return <AIInsightGenerator records={records} metadata={metadata} />;
      case 'assistant':
        return (
          <AIAssistantPage
            records={records}
            metadata={metadata}
            modelsData={modelsData}
            predictionHistory={history}
          />
        );
      case 'history':
        return (
          <PredictionHistory
            history={history}
            storageMode={storageMode}
            onRefreshHistory={refreshHistory}
            onNavigate={handleNavigate}
          />
        );
      case 'reports':
        return (
          <ReportsExport
            records={records}
            metadata={metadata}
            predictionHistory={history}
          />
        );
      case 'settings':
        return (
          <SettingsPage
            darkMode={darkMode}
            onToggleDarkMode={() => setDarkMode((d) => !d)}
            records={records}
            metadata={metadata}
            defaultPageSize={defaultPageSize}
            onChangePageSize={handleChangePageSize}
            onRefreshData={async () => {
              clearDatasetCache();
              await loadAllAssets();
            }}
          />
        );
      default:
        return <HomePage records={records} metadata={metadata} onNavigate={handleNavigate} />;
    }
  };

  return (
    <>
      {showSplash && (
        <IntroSplash ready={assetsReady} onFinish={() => setShowSplash(false)} />
      )}

      {assetsReady && (
        <>
          <DashboardLayout
            activePage={activePage}
            onNavigate={handleNavigate}
            darkMode={darkMode}
            onToggleDarkMode={() => setDarkMode((d) => !d)}
            totalRows={records.length}
            bestModel={metadata.best_model}
            animateReveal={!showSplash}
          >
            {renderPage()}
          </DashboardLayout>

          {activePage !== 'assistant' && (
            <ChatbotWidget
              open={chatOpen}
              onToggle={() => setChatOpen((o) => !o)}
              records={records}
              metadata={metadata}
              modelsData={modelsData}
              predictionHistory={history}
            />
          )}
        </>
      )}
    </>
  );
}
