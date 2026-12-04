import React, { useCallback, useEffect, useMemo, useState } from 'react';
import { RefreshCw, AlertTriangle } from 'lucide-react';
import type { DashboardResponse, TabId } from './types/api';
import { apiClient } from './lib/apiClient';
import { Navbar } from './components/Navbar';
import { NotificationDrawer, buildNotifications } from './components/NotificationDrawer';
import { HomePage } from './pages/HomePage';
import { EntryPage } from './pages/EntryPage';
import { CustomersPage } from './pages/CustomersPage';
import { ClosingPage } from './pages/ClosingPage';
import { WeeklyRadarPage } from './pages/WeeklyRadarPage';

export const App: React.FC = () => {
  const [activeTab, setActiveTab] = useState<TabId>('entry');
  const [inspectorMode, setInspectorMode] = useState(false);
  const [sidebarCollapsed, setSidebarCollapsed] = useState(false);
  const [notificationsOpen, setNotificationsOpen] = useState(false);
  const [readNotificationIds, setReadNotificationIds] = useState<string[]>([]);
  const [dashboard, setDashboard] = useState<DashboardResponse | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [minSplashDone, setMinSplashDone] = useState(false);
  const [loadError, setLoadError] = useState<string | null>(null);

  useEffect(() => {
    const t = window.setTimeout(() => setMinSplashDone(true), 1600);
    return () => window.clearTimeout(t);
  }, []);

  const unreadNotifications = useMemo(() => {
    const all = buildNotifications(dashboard);
    return all.filter((n) => !readNotificationIds.includes(n.id)).length;
  }, [dashboard, readNotificationIds]);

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

  const showSplash = isLoading || !minSplashDone;

  if (showSplash) {
    return (
      <div className="flex min-h-screen w-full flex-col items-center justify-center bg-[#F6F5F0] px-6 text-center text-[#141413]">
        {/* Orbital Ring + MunshiAI Logo */}
        <div className="relative flex h-40 w-40 items-center justify-center">
          <div
            aria-hidden="true"
            className="absolute inset-0 rounded-full border border-[#E5E2D9] border-t-[#0F6E4F] border-r-[#0F6E4F]/40 animate-[spin_2.2s_linear_infinite]"
          />
          <img
            src="/logo-full.png"
            alt="MunshiAI"
            className="relative h-24 w-auto max-w-[132px] object-contain"
          />
        </div>

        {/* Status Pill */}
        <div className="mt-6 inline-flex items-center gap-2 rounded-full border border-[#E5E2D9] bg-[#FFFFFF] px-4 py-1.5">
          <span className="h-2 w-2 animate-pulse rounded-full bg-[#0F6E4F]" />
          <span className="font-mono text-[11px] font-semibold uppercase tracking-[0.08em] text-[#0F6E4F]">
            LIVE KHATA ENGINE
          </span>
        </div>

        {/* Smooth Sliding Progress Bar */}
        <div className="mt-5 h-1.5 w-56 overflow-hidden rounded-full bg-[#E5E2D9]">
          <div className="h-full w-2/5 rounded-full bg-[#0F6E4F] animate-[munshiSlide_1.4s_ease-in-out_infinite]" />
        </div>

        <p className="mt-3.5 text-xs font-medium text-[#6B6860]">
          Syncing Khata, Google Sheets &amp; Stock Radar...
        </p>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-[#F6F5F0] text-[#141413]">
      <Navbar
        activeTab={activeTab}
        onSelectTab={setActiveTab}
        inspectorMode={inspectorMode}
        onToggleInspector={() => setInspectorMode((prev) => !prev)}
        sheetsConnected={dashboard?.sheets_connected ?? false}
        sheetUrl={dashboard?.sheet_url ?? null}
        collapsed={sidebarCollapsed}
        onToggleCollapse={() => setSidebarCollapsed((prev) => !prev)}
        unreadNotifications={unreadNotifications}
        onOpenNotifications={() => setNotificationsOpen(true)}
      />

      <NotificationDrawer
        isOpen={notificationsOpen}
        onClose={() => setNotificationsOpen(false)}
        dashboard={dashboard}
        readIds={readNotificationIds}
        onMarkAllRead={(ids) => setReadNotificationIds((prev) => Array.from(new Set([...prev, ...ids])))}
        onMarkRead={(id) => setReadNotificationIds((prev) => (prev.includes(id) ? prev : [...prev, id]))}
        onNavigate={setActiveTab}
      />

      <div
        className={`transition-[padding] duration-200 ${
          sidebarCollapsed ? 'lg:pl-[68px]' : 'lg:pl-[248px]'
        }`}
      >
        <main className="mx-auto max-w-5xl px-5 py-7 pb-24 lg:px-10 lg:py-9 lg:pb-9">
          {loadError || !dashboard ? (
            <div className="rounded-xl border border-[#E5E2D9] bg-[#FFFFFF] p-8 text-center shadow-[0_1px_2px_rgba(0,0,0,0.04)]">
              <AlertTriangle strokeWidth={1.75} className="mx-auto h-8 w-8 text-[#C81E1E]" />
              <h2 className="mt-3 text-base font-semibold tracking-[-0.02em] text-[#141413]">
                Backend Se Rabta Nahi Ho Saka
              </h2>
              <p className="mt-1 text-sm text-[#6B6860]">
                {loadError || 'Make sure FastAPI server is running on port 8000.'}
              </p>
              <button
                type="button"
                onClick={() => {
                  setIsLoading(true);
                  void loadDashboard();
                }}
                className="mt-5 inline-flex items-center gap-2 rounded-lg bg-[#141413] px-4 py-2 text-sm font-medium text-[#FFFFFF] transition-colors hover:bg-[#2A2927]"
              >
                <RefreshCw strokeWidth={1.75} className="h-4 w-4" />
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
                  onGoToEntry={() => setActiveTab('entry')}
                />
              )}
              {activeTab === 'entry' && (
                <EntryPage
                  dashboard={dashboard}
                  inspectorMode={inspectorMode}
                  onRefreshDashboard={loadDashboard}
                  onGoToKhata={() => setActiveTab('home')}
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
    </div>
  );
};

export default App;
