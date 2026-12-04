import React, { useCallback, useEffect, useState } from 'react';
import { motion } from 'framer-motion';
import {
  TrendingUp,
  Play,
  Package,
  MessageCircle,
  AlertCircle,
  Users,
} from 'lucide-react';
import type { DashboardResponse, WeeklyPulseReport } from '../types/api';
import { apiClient, buildVasooliWhatsAppUrl } from '../lib/apiClient';
import { useLanguage } from '../lib/i18n';
import { AudioBriefPlayer } from '../components/AudioBriefPlayer';
import { InspectorBanner } from '../components/InspectorBanner';
import { CurrencyAmount } from '../components/CurrencyAmount';

interface WeeklyRadarPageProps {
  dashboard: DashboardResponse;
  inspectorMode: boolean;
  onRefreshDashboard: () => Promise<void>;
}

export const WeeklyRadarPage: React.FC<WeeklyRadarPageProps> = ({
  dashboard,
  inspectorMode,
  onRefreshDashboard,
}) => {
  const { t, isUrdu } = useLanguage();
  const [pulse, setPulse] = useState<WeeklyPulseReport | null>(
    dashboard.latest_weekly_pulse
  );
  const [isRunning, setIsRunning] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  const activePulse = pulse ?? dashboard.latest_weekly_pulse;

  const handleRunWeekly = useCallback(async () => {
    setErrorMsg(null);
    setIsRunning(true);
    try {
      const res = await apiClient.runWeeklyPulse();
      setPulse(res);
      await onRefreshDashboard();
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : 'Weekly audit failed');
    } finally {
      setIsRunning(false);
    }
  }, [onRefreshDashboard]);

  // Auto-generate weekly pulse & restock radar on tab open if not generated yet
  useEffect(() => {
    if (!activePulse && !isRunning) {
      void handleRunWeekly();
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  return (
    <div className="space-y-5">
      {/* Page Header */}
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1
            className={`text-[28px] leading-[1.2] font-bold tracking-[-0.025em] text-[#0A1E3F] ${
              isUrdu ? 'urdu-text leading-[2.1]' : ''
            }`}
          >
            {t.weeklyTitle}
          </h1>
          <p className={`mt-1 text-[14px] leading-[1.45] font-normal text-[#4E607A] ${isUrdu ? 'urdu-text leading-[2.1]' : ''}`}>
            {t.weeklySubtitle}
          </p>
        </div>

        <button
          type="button"
          disabled={isRunning}
          onClick={() => void handleRunWeekly()}
          className="inline-flex h-[38px] items-center gap-2 rounded-[10px] bg-[#0A1E3F] px-4 text-[13.5px] font-semibold text-white transition-colors hover:bg-[#163668] disabled:opacity-60"
        >
          {isRunning ? (
            <>
              <span className="h-[15px] w-[15px] animate-spin rounded-full border-2 border-white border-t-transparent" />
              <span>{t.weeklyRunningBtn}</span>
            </>
          ) : (
            <>
              <Play strokeWidth={1.85} className="h-[15px] w-[15px] fill-current text-[#10D475]" />
              <span>{t.runWeeklyBtn}</span>
            </>
          )}
        </button>
      </div>

      {errorMsg && (
        <div
          role="alert"
          className="flex items-center gap-2 rounded-2xl border border-[#FECACA] bg-[#FEF2F2] px-4 py-3 text-sm font-medium text-[#DC2626]"
        >
          <AlertCircle strokeWidth={1.75} className="h-4 w-4 shrink-0" />
          <span>{errorMsg}</span>
        </div>
      )}

      {!activePulse ? (
        <div className="rounded-2xl border border-dashed border-[#0A1E3F]/15 bg-white p-10 text-center">
          <Package strokeWidth={1.75} className="mx-auto h-8 w-8 text-[#7E8FA6]" />
          <h2 className="mt-3 text-sm font-semibold text-[#0A1E3F]">
            {t.weeklyEmptyTitle}
          </h2>
          <p className="mt-1 text-xs text-[#4E607A]">
            {t.weeklyEmptyHint}
          </p>
        </div>
      ) : (
        <div className="space-y-6">
          {/* Deep Navy Urdu Weekly Brief at TOP */}
          <AudioBriefPlayer
            text={activePulse.urdu_weekly_brief}
            buttonLabel={t.weeklyAudioBtn}
            title={t.weeklyAudioTitle}
          />

          {/* 4 Separate Smooth Framer Motion 7-Day Metric Cards */}
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
            <motion.div
              initial={{ opacity: 0, y: 8 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.22, delay: 0 }}
              whileHover={{ y: -2 }}
              className="rounded-xl border border-[#0A1E3F]/[0.08] bg-white px-5 py-4 shadow-[0_1px_2px_rgba(10,30,63,0.04),0_12px_32px_-16px_rgba(10,30,63,0.08)]"
            >
              <span className="text-[11px] font-semibold uppercase tracking-[0.06em] text-[#526580]">
                {t.sales7d}
              </span>
              <div className="mt-2">
                <CurrencyAmount
                  amount={activePulse.total_sale_7d_pkr}
                  className="text-[20px] font-bold text-[#1E293B]"
                  rsClassName="text-[12px] font-semibold text-[#64748B] mr-0.5"
                />
              </div>
              <span className="mt-2 block text-[12px] text-[#64748B] tabular-nums">
                {activePulse.period_label}
              </span>
            </motion.div>
            <motion.div
              initial={{ opacity: 0, y: 8 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.22, delay: 0.05 }}
              whileHover={{ y: -2 }}
              className="rounded-xl border border-[#0A1E3F]/[0.08] bg-white px-5 py-4 shadow-[0_1px_2px_rgba(10,30,63,0.04),0_12px_32px_-16px_rgba(10,30,63,0.08)]"
            >
              <span className="text-[11px] font-semibold uppercase tracking-[0.06em] text-[#526580]">
                {t.cashIn7d}
              </span>
              <div className="mt-2">
                <CurrencyAmount
                  amount={activePulse.total_cash_in_7d_pkr}
                  className="text-[20px] font-bold text-[#009B52]"
                  rsClassName="text-[12px] font-semibold text-[#009B52]/75 mr-0.5"
                />
              </div>
            </motion.div>
            <motion.div
              initial={{ opacity: 0, y: 8 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.22, delay: 0.1 }}
              whileHover={{ y: -2 }}
              className="rounded-xl border border-[#0A1E3F]/[0.08] bg-white px-5 py-4 shadow-[0_1px_2px_rgba(10,30,63,0.04),0_12px_32px_-16px_rgba(10,30,63,0.08)]"
            >
              <span className="text-[11px] font-semibold uppercase tracking-[0.06em] text-[#526580]">
                {t.udhaarOut7d}
              </span>
              <div className="mt-2">
                <CurrencyAmount
                  amount={activePulse.total_udhaar_7d_pkr}
                  className="text-[20px] font-bold text-[#D97706]"
                  rsClassName="text-[12px] font-semibold text-[#D97706]/75 mr-0.5"
                />
              </div>
            </motion.div>
            <motion.div
              initial={{ opacity: 0, y: 8 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.22, delay: 0.15 }}
              whileHover={{ y: -2 }}
              className="rounded-xl border border-[#0A1E3F]/[0.08] bg-white px-5 py-4 shadow-[0_1px_2px_rgba(10,30,63,0.04),0_12px_32px_-16px_rgba(10,30,63,0.08)]"
            >
              <span className="text-[11px] font-semibold uppercase tracking-[0.06em] text-[#526580]">
                {t.recoveryRate}
              </span>
              <p className="mt-2 text-[20px] font-bold tracking-[-0.02em] text-[#009B52] tabular-nums">
                {Math.round(activePulse.recovery_rate_pct)}%
              </p>
            </motion.div>
          </div>

          {inspectorMode && (
            <InspectorBanner
              loopType="OUTER"
              title={t.weeklyLoopTitle}
              checks={[
                `Report: ${activePulse.report_id}`,
                `7d Recovery: ${Math.round(activePulse.recovery_rate_pct)}%`,
                `${activePulse.restock_alerts.length} Velocity Spikes Detected`,
              ]}
              sheetsSynced={activePulse.sheets_synced}
            />
          )}

          {/* Restock Radar Grid */}
          <section aria-label="Fast-Moving Restock Alerts" className="space-y-3">
            <div className="flex items-center gap-2">
              <TrendingUp strokeWidth={1.75} className="h-4 w-4 text-[#D97706]" />
              <h2 className="text-sm font-semibold tracking-[-0.01em] text-[#0A1E3F]">
                {t.restockRadarTitle}
              </h2>
            </div>

            {activePulse.restock_alerts.length === 0 ? (
              <p className="rounded-2xl border border-[#0A1E3F]/[0.08] bg-white p-6 text-sm text-[#4E607A]">
                {t.noRestockAlerts}
              </p>
            ) : (
              <div className="grid grid-cols-1 gap-4 md:grid-cols-2 lg:grid-cols-3">
                {activePulse.restock_alerts.map((alert, idx) => {
                  const isHigh =
                    alert.urgency?.toUpperCase() === 'HIGH' ||
                    alert.urgency?.toUpperCase() === 'CRITICAL' ||
                    alert.urgency?.toUpperCase() === 'RESTOCK_URGENT';
                  const hasArabicScript = /[\u0600-\u06FF]/.test(alert.urdu_advice || '');
                  const demandBarPct = Math.min(
                    100,
                    Math.max(25, Math.round(alert.spike_pct / 2))
                  );

                  return (
                    <article
                      key={`${alert.item_name}-${idx}`}
                      className="flex flex-col justify-between rounded-2xl border border-[#0A1E3F]/[0.08] bg-white p-5 shadow-[0_1px_2px_rgba(10,30,63,0.04),0_12px_32px_-16px_rgba(10,30,63,0.08)]"
                    >
                      <div>
                        <div className="flex items-start justify-between gap-2">
                          <h3 className="text-sm font-bold text-[#0A1E3F]">
                            {alert.item_name}
                          </h3>
                          <span
                            className={`shrink-0 rounded-md px-2 py-0.5 text-[10px] font-semibold uppercase tracking-wide ${
                              isHigh
                                ? 'border border-[#FECACA] bg-[#FEF2F2] text-[#DC2626]'
                                : 'border border-[#FDE68A] bg-[#FFF9EB] text-[#D97706]'
                            }`}
                          >
                            {alert.urgency}
                          </span>
                        </div>

                        <div className="mt-2.5">
                          <span className="inline-flex items-center gap-1 rounded-lg border border-[#0A1E3F]/10 bg-[#F4F7FB] px-2.5 py-1 font-mono text-[11px] font-medium text-[#0A1E3F] tabular-nums">
                            {t.sold7dLabel(alert.total_units_7d, Math.round(alert.spike_pct))}
                          </span>
                        </div>

                        {/* Thin Demand Bar */}
                        <div className="mt-3 h-1.5 w-full overflow-hidden rounded-full bg-[#F4F7FB]">
                          <div
                            className={`h-full rounded-full ${
                              isHigh ? 'bg-[#DC2626]' : 'bg-[#D97706]'
                            }`}
                            style={{ width: `${demandBarPct}%` }}
                          />
                        </div>

                        <p className="mt-2.5 text-xs text-[#4E607A] tabular-nums">
                          {t.last48hLabel}{' '}
                          <strong className="text-[#0A1E3F]">{alert.last_48h_units}</strong>{' '}
                          {t.unitsWord} {t.priorDailyAvg(alert.prior_5d_daily_avg.toFixed(1))}
                        </p>

                        <div className="mt-3 rounded-xl border border-[#0A1E3F]/[0.08] bg-[#F8FAFC] px-3 py-2 text-xs text-[#4E607A] tabular-nums">
                          {t.orderLabel}{' '}
                          <span className="font-semibold text-[#009B52]">
                            {alert.recommended_order_qty}
                          </span>
                        </div>

                        {alert.urdu_advice && (
                          <p
                            dir={hasArabicScript ? 'rtl' : 'ltr'}
                            className={`mt-3 text-xs text-[#0A1E3F] ${
                              hasArabicScript ? 'urdu-text' : 'leading-relaxed'
                            }`}
                          >
                            {alert.urdu_advice}
                          </p>
                        )}
                      </div>

                      <a
                        href={alert.whatsapp_supplier_url}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="mt-4 inline-flex items-center justify-center gap-2 rounded-xl border border-[#BCEAD5] bg-white px-3.5 py-2 text-xs font-semibold text-[#009B52] transition-colors hover:bg-[#E8F7F0]"
                      >
                        <MessageCircle strokeWidth={1.75} className="h-3.5 w-3.5" />
                        <span>{t.orderOnWhatsapp}</span>
                      </a>
                    </article>
                  );
                })}
              </div>
            )}
          </section>

          {/* Top Debtors */}
          {activePulse.top_debtors && activePulse.top_debtors.length > 0 && (
            <section className="overflow-hidden rounded-2xl border border-[#0A1E3F]/[0.08] bg-white shadow-[0_1px_2px_rgba(10,30,63,0.04),0_12px_32px_-16px_rgba(10,30,63,0.08)]">
              <div className="flex items-center gap-2 border-b border-[#0A1E3F]/[0.08] bg-[#F8FAFC] px-6 py-4">
                <Users strokeWidth={1.75} className="h-4 w-4 text-[#DC2626]" />
                <h2 className="text-sm font-semibold tracking-[-0.01em] text-[#0A1E3F]">
                  {t.topDebtorsTitle}
                </h2>
              </div>
              <div className="divide-y divide-[#0A1E3F]/[0.07]">
                {activePulse.top_debtors.map((d) => {
                  const waUrl =
                    d.whatsapp_vasooli_url ||
                    buildVasooliWhatsAppUrl(d.name, d.phone || '', d.balance_pkr);
                  return (
                    <div
                      key={d.customer_id}
                      className="flex flex-wrap items-center justify-between gap-3 px-6 py-3.5 hover:bg-[#F8FAFC]"
                    >
                      <div>
                        <p className="text-sm font-semibold text-[#0A1E3F]">{d.name}</p>
                        <p className="text-xs text-[#DC2626] tabular-nums">
                          {d.days_overdue > 0
                            ? t.daysOverdueText(d.days_overdue)
                            : t.activeBalanceText}
                        </p>
                      </div>
                      <div className="flex items-center gap-3">
                        <CurrencyAmount
                          amount={d.balance_pkr}
                          className="text-sm font-bold text-[#0A1E3F]"
                        />
                        <a
                          href={waUrl}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="inline-flex items-center gap-1.5 rounded-xl border border-[#BCEAD5] bg-[#E8F7F0] px-2.5 py-1.5 text-xs font-semibold text-[#009B52] transition-colors hover:bg-[#009B52] hover:text-white"
                        >
                          <MessageCircle strokeWidth={1.75} className="h-3.5 w-3.5" />
                          <span>{t.vasooliBtn}</span>
                        </a>
                      </div>
                    </div>
                  );
                })}
              </div>
            </section>
          )}
        </div>
      )}
    </div>
  );
};
