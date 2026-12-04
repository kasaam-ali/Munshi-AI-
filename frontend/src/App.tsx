import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { RefreshCw, AlertTriangle, Bell, ArrowUpRight, FileSpreadsheet, Volume2, Square, Loader2, X } from 'lucide-react';
import { AnimatePresence, motion } from 'framer-motion';
import type { DashboardResponse, TabId } from './types/api';
import { apiClient } from './lib/apiClient';
import { useLanguage } from './lib/i18n';
import { speakUrdu, stopUrduSpeech } from './lib/speech';
import { Navbar } from './components/Navbar';
import { NotificationDrawer, buildNotifications } from './components/NotificationDrawer';
import { HomePage } from './pages/HomePage';
import { EntryPage } from './pages/EntryPage';
import { CustomersPage } from './pages/CustomersPage';
import { ClosingPage } from './pages/ClosingPage';
import { WeeklyRadarPage } from './pages/WeeklyRadarPage';

export const App: React.FC = () => {
  const { language, setLanguage, t, isUrdu } = useLanguage();
  const [activeTab, setActiveTab] = useState<TabId>('entry');
  const inspectorMode = false;
  const [sidebarCollapsed, setSidebarCollapsed] = useState(false);
  const [notificationsOpen, setNotificationsOpen] = useState(false);
  const [readNotificationIds, setReadNotificationIds] = useState<string[]>([]);
  const [dashboard, setDashboard] = useState<DashboardResponse | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [minSplashDone, setMinSplashDone] = useState(false);
  const [loadError, setLoadError] = useState<string | null>(null);
  const [dismissedBriefKeys, setDismissedBriefKeys] = useState<string[]>([]);
  const [playingBriefKey, setPlayingBriefKey] = useState<string | null>(null);
  const [loadingBriefKey, setLoadingBriefKey] = useState<string | null>(null);
  const autoTriggeredClosingDatesRef = useRef<Record<string, boolean>>({});
  const autoTriggeredWeeklyRef = useRef<boolean>(false);

  useEffect(() => {
    const timer = window.setTimeout(() => setMinSplashDone(true), 1600);
    return () => window.clearTimeout(timer);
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

  // Smart Auto-Trigger: automatically runs 10 PM PKT closing & 7-day weekly pulse when due
  useEffect(() => {
    if (!dashboard) return;

    const checkAndRunScheduledLoops = async () => {
      try {
        const now = new Date();
        const pktDate = new Intl.DateTimeFormat('en-CA', { timeZone: 'Asia/Karachi' }).format(now);
        const pktHour = Number(
          new Intl.DateTimeFormat('en-US', {
            timeZone: 'Asia/Karachi',
            hour: 'numeric',
            hour12: false,
          }).format(now)
        );

        let updated = false;

        if (
          pktHour >= 22 &&
          dashboard.latest_daily_closing?.date_str !== pktDate &&
          !autoTriggeredClosingDatesRef.current[pktDate]
        ) {
          autoTriggeredClosingDatesRef.current[pktDate] = true;
          await apiClient.runDailyClosing();
          updated = true;
        }

        const latestWeeklyTime = dashboard.latest_weekly_pulse?.created_at
          ? new Date(dashboard.latest_weekly_pulse.created_at).getTime()
          : 0;
        const sevenDaysMs = 7 * 24 * 60 * 60 * 1000;
        if (
          (!dashboard.latest_weekly_pulse || Date.now() - latestWeeklyTime >= sevenDaysMs) &&
          !autoTriggeredWeeklyRef.current
        ) {
          autoTriggeredWeeklyRef.current = true;
          await apiClient.runWeeklyPulse();
          updated = true;
        }

        if (updated) {
          await loadDashboard();
        }
      } catch {
        // Silent background safeguard: never interrupt UI if auto-trigger fails
      }
    };

    void checkAndRunScheduledLoops();
    const interval = window.setInterval(() => {
      void checkAndRunScheduledLoops();
    }, 60_000);

    return () => window.clearInterval(interval);
  }, [dashboard, loadDashboard]);

  const showSplash = isLoading || !minSplashDone;

  if (showSplash) {
    return (
      <div className="flex min-h-screen w-full flex-col items-center justify-center bg-[#F4F7FB] px-6 text-center text-[#0A1E3F]">
        {/* Rotating Emerald Orbital Ring around Mascot */}
        <div className="relative flex h-40 w-40 items-center justify-center">
          <div
            aria-hidden="true"
            className="absolute inset-0 rounded-full border-2 border-[#0A1E3F]/10 border-t-[#009B52] border-r-[#009B52]/40 animate-[spin_2s_linear_infinite]"
          />
          <img
            src="/logo-full.png"
            alt="MunshiAI"
            className="relative h-20 w-auto max-w-[124px] object-contain"
          />
        </div>

        {/* Live Khata Engine Pill */}
        <div className="mt-6 inline-flex items-center gap-2 rounded-full border border-[#BCEAD5] bg-[#E8F7F0] px-4 py-1.5">
          <span className="h-2 w-2 animate-pulse rounded-full bg-[#009B52]" />
          <span className="font-mono text-[11px] font-medium uppercase tracking-[0.08em] text-[#009B52]">
            LIVE KHATA ENGINE
          </span>
        </div>

        {/* Smooth Sliding Bar */}
        <div className="mt-5 h-1.5 w-56 overflow-hidden rounded-full bg-[#0A1E3F]/10">
          <div className="h-full w-2/5 rounded-full bg-[#009B52] animate-[munshiSlide_1.4s_ease-in-out_infinite]" />
        </div>

        <p className="mt-3.5 text-xs font-medium text-[#4E607A]">
          {t.splashSyncing}
        </p>
      </div>
    );
  }

  return (
    <div className="min-h-screen text-[#0A1E3F]">
      <Navbar
        activeTab={activeTab}
        onSelectTab={setActiveTab}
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
          sidebarCollapsed ? 'lg:pl-[68px]' : 'lg:pl-[232px]'
        }`}
      >
        {/* Desktop Top-Right Minimal Utility Bar (Linear / Stripe / Vercel style) */}
        <div className="hidden lg:flex items-center justify-end gap-2 px-7 pt-4 pb-1">
          {/* Language Switcher */}
          <div
            role="group"
            aria-label="Language Toggle"
            className="inline-flex h-8 items-center rounded-lg border border-[#E2E8F0] bg-white p-0.5 shadow-[0_1px_2px_rgba(15,23,42,0.03)]"
          >
            <button
              type="button"
              onClick={() => setLanguage('roman')}
              className={`rounded-md px-3 py-1 text-[12.5px] font-medium transition-colors ${
                language === 'roman'
                  ? 'bg-[#EFF6FF] text-[#1E40AF]'
                  : 'text-[#64748B] hover:text-[#1E293B]'
              }`}
            >
              Roman
            </button>
            <button
              type="button"
              onClick={() => setLanguage('urdu')}
              className={`rounded-md px-3 py-1 text-[12.5px] font-medium transition-colors urdu-text leading-[2.1] overflow-visible ${
                language === 'urdu'
                  ? 'bg-[#EFF6FF] text-[#1E40AF]'
                  : 'text-[#64748B] hover:text-[#1E293B]'
              }`}
            >
              اردو
            </button>
          </div>

          {/* Live Google Sheet Pill */}
          {dashboard?.sheet_url && (
            <a
              href={dashboard.sheet_url}
              target="_blank"
              rel="noopener noreferrer"
              title={t.liveSheet}
              className="inline-flex h-8 items-center gap-1.5 rounded-lg border border-[#E2E8F0] bg-white px-3 text-[12.5px] font-medium text-[#334155] shadow-[0_1px_2px_rgba(15,23,42,0.03)] transition-colors hover:border-[#BCEAD5] hover:bg-[#E8F7F0]/40 hover:text-[#0A1E3F]"
            >
              <FileSpreadsheet strokeWidth={1.85} className="h-[14px] w-[14px] text-[#009B52]" aria-hidden="true" />
              <span className={isUrdu ? 'urdu-text leading-[2.1] overflow-visible' : ''}>{t.liveSheet}</span>
              <ArrowUpRight strokeWidth={1.85} className="h-[14px] w-[14px] text-[#94A3B8]" aria-hidden="true" />
            </a>
          )}

          {/* Alerts Bell Icon Button */}
          <button
            type="button"
            onClick={() => setNotificationsOpen(true)}
            title={t.alertsScheduleTitle}
            aria-label="Open notifications"
            className="relative inline-flex h-8 w-8 items-center justify-center rounded-lg border border-[#E2E8F0] bg-white text-[#475569] shadow-[0_1px_2px_rgba(15,23,42,0.03)] transition-colors hover:bg-[#F8FAFC] hover:text-[#1E293B]"
          >
            <Bell strokeWidth={1.85} className="h-[15px] w-[15px]" aria-hidden="true" />
            {unreadNotifications > 0 && (
              <span className="absolute -top-1 -right-1 flex h-[16px] min-w-[16px] items-center justify-center rounded-full bg-[#DC2626] px-1 font-mono text-[10px] font-semibold text-white ring-2 ring-[#F4F7FB] tabular-nums">
                {unreadNotifications}
              </span>
            )}
          </button>
        </div>

        <main
          dir={isUrdu ? 'rtl' : 'ltr'}
          className="mx-auto max-w-[1140px] space-y-5 px-5 py-5 pb-28 sm:px-7 lg:pb-10"
        >
        {loadError || !dashboard ? (
          <div className="rounded-2xl border border-[#0A1E3F]/[0.08] bg-white p-8 text-center shadow-[0_1px_2px_rgba(10,30,63,0.04),0_12px_32px_-16px_rgba(10,30,63,0.08)]">
            <AlertTriangle strokeWidth={1.75} className="mx-auto h-8 w-8 text-[#DC2626]" />
            <h2 className="mt-3 text-base font-semibold tracking-[-0.02em] text-[#0A1E3F]">
              {t.backendErrorTitle}
            </h2>
            <p className="mt-1 text-sm text-[#4E607A]">
              {loadError || t.backendErrorHint}
            </p>
            <button
              type="button"
              onClick={() => {
                setIsLoading(true);
                void loadDashboard();
              }}
              className="mt-5 inline-flex items-center gap-2 rounded-xl bg-[#0A1E3F] px-4 py-2 text-sm font-medium text-white transition-colors hover:bg-[#163668]"
            >
              <RefreshCw strokeWidth={1.75} className="h-4 w-4" />
              <span>{t.retryConnection}</span>
            </button>
          </div>
        ) : (
          <AnimatePresence mode="wait">
            <motion.div
              key={activeTab}
              initial={{ opacity: 0, y: 6 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -6 }}
              transition={{ duration: 0.18, ease: 'easeOut' }}
            >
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
            </motion.div>
          </AnimatePresence>
        )}
        </main>
      </div>

      {/* Right-Side Quick Brief Audio Pills (Direct Listen without Switching Tabs) */}
      {dashboard && (
        <div className="fixed right-5 bottom-24 lg:bottom-6 z-30 flex flex-col items-end gap-2">
          <AnimatePresence>
            {[
              dashboard.latest_daily_closing?.urdu_brief
                ? {
                    key: `closing-${dashboard.latest_daily_closing.closing_id}`,
                    label: isUrdu ? '۱۰ بجے کا بریف سنیں' : '10 PM Brief Sunein',
                    text: dashboard.latest_daily_closing.urdu_brief,
                  }
                : null,
              dashboard.latest_weekly_pulse?.urdu_weekly_brief
                ? {
                    key: `weekly-${dashboard.latest_weekly_pulse.report_id}`,
                    label: isUrdu ? 'ہفتہ وار بریف سنیں' : 'Weekly Brief Sunein',
                    text: dashboard.latest_weekly_pulse.urdu_weekly_brief,
                  }
                : null,
            ]
              .filter((item): item is { key: string; label: string; text: string } => Boolean(item))
              .filter((item) => !dismissedBriefKeys.includes(item.key))
              .map((item) => {
                const isPlaying = playingBriefKey === item.key;
                const isLoadingBrief = loadingBriefKey === item.key;
                return (
                  <motion.div
                    key={item.key}
                    initial={{ opacity: 0, x: 16, scale: 0.96 }}
                    animate={{ opacity: 1, x: 0, scale: 1 }}
                    exit={{ opacity: 0, x: 16, scale: 0.96 }}
                    transition={{ duration: 0.18 }}
                    className="inline-flex items-center rounded-full border border-[#0A1E3F]/10 bg-white/95 p-1 shadow-[0_6px_20px_-6px_rgba(10,30,63,0.18)] backdrop-blur-md"
                  >
                    <button
                      type="button"
                      onClick={() => {
                        if (isPlaying) {
                          stopUrduSpeech();
                          setPlayingBriefKey(null);
                          setLoadingBriefKey(null);
                          return;
                        }
                        void speakUrdu(item.text, {
                          onLoading: () => setLoadingBriefKey(item.key),
                          onStart: () => {
                            setLoadingBriefKey(null);
                            setPlayingBriefKey(item.key);
                          },
                          onEnd: () => {
                            setLoadingBriefKey(null);
                            setPlayingBriefKey(null);
                          },
                          onError: () => {
                            setLoadingBriefKey(null);
                            setPlayingBriefKey(null);
                          },
                        });
                      }}
                      className={`inline-flex items-center gap-2 rounded-full px-3.5 py-1.5 text-xs font-semibold transition-colors ${
                        isPlaying
                          ? 'bg-[#009B52] text-white'
                          : 'bg-[#1E3A5F] text-white hover:bg-[#254978]'
                      }`}
                    >
                      {isLoadingBrief ? (
                        <Loader2 className="h-3.5 w-3.5 animate-spin" aria-hidden="true" />
                      ) : isPlaying ? (
                        <Square className="h-3 w-3 fill-current" aria-hidden="true" />
                      ) : (
                        <Volume2 className="h-3.5 w-3.5" aria-hidden="true" />
                      )}
                      <span className={isUrdu ? 'urdu-text py-0 leading-[1.8]' : ''}>
                        {item.label}
                      </span>
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        if (isPlaying) {
                          stopUrduSpeech();
                          setPlayingBriefKey(null);
                          setLoadingBriefKey(null);
                        }
                        setDismissedBriefKeys((prev) => [...prev, item.key]);
                      }}
                      aria-label="Dismiss brief"
                      title="Dismiss"
                      className="ml-0.5 mr-1 flex h-6 w-6 items-center justify-center rounded-full text-[#7E8FA6] transition-colors hover:bg-[#F1F5F9] hover:text-[#0A1E3F]"
                    >
                      <X className="h-3.5 w-3.5" aria-hidden="true" />
                    </button>
                  </motion.div>
                );
              })}
          </AnimatePresence>
        </div>
      )}
    </div>
  );
};

export default App;
