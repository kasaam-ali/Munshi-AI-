import React, { useCallback, useEffect, useState } from 'react';
import { RefreshCw, AlertTriangle } from 'lucide-react';
import type { DashboardResponse, TabId } from './types/api';
import { apiClient } from './lib/apiClient';
import { Navbar } from './components/Navbar';
import { HomePage } from './pages/HomePage';
import { CustomersPage } from './pages/CustomersPage';
import { ClosingPage } from './pages/ClosingPage';
import { WeeklyRadarPage } from './pages/WeeklyRadarPage';

export const App: React.FC = () => {
  const [activeTab, setActiveTab] = useState<TabId>('home');
  const [inspectorMode, setInspectorMode] = useState(false);
  const [dashboard, setDashboard] = useState<DashboardResponse | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [loadError, setLoadError] = useState<string | null>(null);

  const loadDashboard = useCallback(async () => {
    try {
      setLoadError(null);
      const data = await apiClient.getDashboard();
      setDashboard(data);
    } catch (err) {
      setLoadError(
        err instanceof Error ? err.message : 'Unable to connect to MunshiAI backend.'
      );
    } finally {
      setIsLoading(false);
    }
  }, []);

  useEffect(() => {
    void loadDashboard();
  }, [loadDashboard]);

  return (
    <div className="min-h-screen bg-[#F8FAFC] text-slate-900">
      <Navbar
        activeTab={activeTab}
        onSelectTab={setActiveTab}
        inspectorMode={inspectorMode}
        onToggleInspector={() => setInspectorMode((prev) => !prev)}
        sheetsConnected={dashboard?.sheets_connected ?? false}
        sheetUrl={dashboard?.sheet_url ?? null}
      />

      <main className="mx-auto max-w-6xl px-4 py-6 sm:px-6">
        {isLoading ? (
          <div className="flex flex-col items-center justify-center rounded-2xl border border-slate-200 bg-white py-20 shadow-sm">
            <div className="h-10 w-10 animate-spin rounded-full border-4 border-[#047857] border-t-transparent" />
            <p className="mt-4 text-sm font-bold text-slate-700">
              MunshiAI Khata Load Ho Raha Hai...
            </p>
          </div>
        ) : loadError || !dashboard ? (
          <div className="rounded-2xl border border-red-200 bg-white p-8 text-center shadow-sm">
            <AlertTriangle className="mx-auto h-10 w-10 text-[#DC2626]" />
            <h2 className="mt-3 text-lg font-extrabold text-slate-900">
              Backend Se Rabta Nahi Ho Saka
            </h2>
            <p className="mt-1 text-sm text-slate-500">
              {loadError || 'Make sure FastAPI server is running on port 8000.'}
            </p>
            <button
              type="button"
              onClick={() => {
                setIsLoading(true);
                void loadDashboard();
              }}
              className="mt-5 inline-flex items-center gap-2 rounded-xl bg-[#047857] px-4 py-2.5 text-sm font-bold text-white hover:bg-[#065F46]"
            >
              <RefreshCw className="h-4 w-4" />
              <span>Retry Connection</span>
            </button>
          </div>
        ) : (
          <>
            {activeTab === 'home' && (
              <HomePage
                dashboard={dashboard}
                inspectorMode={inspectorMode}
                onRefreshDashboard={loadDashboard}
              />
            )}
            {activeTab === 'customers' && (
              <CustomersPage
                dashboard={dashboard}
                inspectorMode={inspectorMode}
                onRefreshDashboard={loadDashboard}
              />
            )}
            {activeTab === 'closing' && (
              <ClosingPage
                dashboard={dashboard}
                inspectorMode={inspectorMode}
                onRefreshDashboard={loadDashboard}
              />
            )}
            {activeTab === 'weekly' && (
              <WeeklyRadarPage
                dashboard={dashboard}
                inspectorMode={inspectorMode}
                onRefreshDashboard={loadDashboard}
              />
            )}
          </>
        )}
      </main>
    </div>
  );
};

export default App;
