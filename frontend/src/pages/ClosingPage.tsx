import React, { useCallback, useEffect, useState } from 'react';
import { motion } from 'framer-motion';
import {
  Moon,
  Play,
  FileSpreadsheet,
  AlertTriangle,
  Users,
  AlertCircle,
} from 'lucide-react';
import type { DailyClosingReport, DashboardResponse } from '../types/api';
import { apiClient, formatPKR } from '../lib/apiClient';
import { useLanguage } from '../lib/i18n';
import { AudioBriefPlayer } from '../components/AudioBriefPlayer';
import { InspectorBanner } from '../components/InspectorBanner';
import { CurrencyAmount } from '../components/CurrencyAmount';

interface ClosingPageProps {
  dashboard: DashboardResponse;
  inspectorMode: boolean;
  onRefreshDashboard: () => Promise<void>;
}

export const ClosingPage: React.FC<ClosingPageProps> = ({
  dashboard,
  inspectorMode,
  onRefreshDashboard,
}) => {
  const { t, isUrdu } = useLanguage();
  const [report, setReport] = useState<DailyClosingReport | null>(
    dashboard.latest_daily_closing
  );
  const [isRunning, setIsRunning] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  const activeReport = report ?? dashboard.latest_daily_closing;

  const handleRunClosing = useCallback(async () => {
    setErrorMsg(null);
    setIsRunning(true);
    try {
      const res = await apiClient.runDailyClosing();
      setReport(res);
      await onRefreshDashboard();
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : 'Daily closing failed');
    } finally {
      setIsRunning(false);
    }
  }, [onRefreshDashboard]);

  // Auto-generate 10 PM closing automatically when tab opens if not generated yet
  useEffect(() => {
    if (!activeReport && !isRunning) {
      void handleRunClosing();
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const totalFlow = activeReport
    ? activeReport.cash_in_pkr + activeReport.udhaar_out_pkr
    : 0;
  const cashPct =
    totalFlow > 0 && activeReport
      ? Math.round((activeReport.cash_in_pkr / totalFlow) * 100)
      : 50;
  const udhaarPct = totalFlow > 0 ? 100 - cashPct : 50;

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
            {t.closingTitle}
          </h1>
          <p className={`mt-1 text-[14px] leading-[1.45] font-normal text-[#4E607A] ${isUrdu ? 'urdu-text leading-[2.1]' : ''}`}>
            {t.closingSubtitle}
          </p>
        </div>

        <button
          type="button"
          disabled={isRunning}
          onClick={() => void handleRunClosing()}
          className="inline-flex h-[38px] items-center gap-2 rounded-[10px] bg-[#0A1E3F] px-4 text-[13.5px] font-semibold text-white transition-colors hover:bg-[#163668] disabled:opacity-60"
        >
          {isRunning ? (
            <>
              <span className="h-[15px] w-[15px] animate-spin rounded-full border-2 border-white border-t-transparent" />
              <span>{t.closingRunningBtn}</span>
            </>
          ) : (
            <>
              <Play strokeWidth={1.85} className="h-[15px] w-[15px] fill-current text-[#10D475]" />
              <span>{t.runClosingBtn}</span>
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

      {!activeReport ? (
        <div className="rounded-2xl border border-dashed border-[#0A1E3F]/15 bg-white p-10 text-center">
          <Moon strokeWidth={1.75} className="mx-auto h-8 w-8 text-[#7E8FA6]" />
          <h2 className="mt-3 text-sm font-semibold text-[#0A1E3F]">
            {t.closingEmptyTitle}
          </h2>
          <p className="mt-1 text-xs text-[#4E607A]">
            {t.closingEmptyHint}
          </p>
        </div>
      ) : (
        <div className="space-y-6">
          {/* Meta Strip */}
          <div className="flex flex-wrap items-center justify-between gap-2 text-xs text-[#4E607A]">
            <span className="font-mono tabular-nums">
              {activeReport.date_str} • {t.transactionsCount(activeReport.tx_count)}
            </span>
            <span className="inline-flex items-center gap-1.5 rounded-xl border border-[#0A1E3F]/10 bg-white px-3 py-1 text-xs font-medium text-[#0A1E3F]">
              <FileSpreadsheet strokeWidth={1.75} className="h-3.5 w-3.5 text-[#009B52]" />
              {activeReport.sheets_synced ? t.syncedToClosings : t.savedToLocalDb}
            </span>
          </div>

          {/* High-Contrast Deep Navy Urdu Audio Munshi Brief at TOP */}
          <AudioBriefPlayer
            text={activeReport.urdu_brief}
            buttonLabel={t.closingAudioBtn}
            title={t.closingAudioTitle}
          />

          {/* 3 Separate Smooth Framer Motion Closing Cards + Proportion Bar */}
          <div className="space-y-4">
            <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
              <motion.div
                initial={{ opacity: 0, y: 8 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ duration: 0.22, delay: 0 }}
                whileHover={{ y: -2 }}
                className="rounded-xl border border-[#0A1E3F]/[0.08] bg-white px-5 py-4 shadow-[0_1px_2px_rgba(10,30,63,0.04),0_12px_32px_-16px_rgba(10,30,63,0.08)]"
              >
                <span className="text-[11px] font-semibold uppercase tracking-[0.06em] text-[#526580]">
                  {t.aajKiKulSale}
                </span>
                <div className="mt-2">
                  <CurrencyAmount
                    amount={activeReport.total_sale_pkr}
                    className="text-[28px] leading-[1.15] font-bold tracking-[-0.03em] text-[#1E293B]"
                    rsClassName="text-[14px] font-semibold text-[#64748B] mr-1"
                  />
                </div>
              </motion.div>
              <motion.div
                initial={{ opacity: 0, y: 8 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ duration: 0.22, delay: 0.05 }}
                whileHover={{ y: -2 }}
                className="rounded-xl border border-[#0A1E3F]/[0.08] bg-white px-5 py-4 shadow-[0_1px_2px_rgba(10,30,63,0.04),0_12px_32px_-16px_rgba(10,30,63,0.08)]"
              >
                <span className="text-[11px] font-semibold uppercase tracking-[0.06em] text-[#526580]">
                  {t.cashOnlineIn}
                </span>
                <div className="mt-2">
                  <CurrencyAmount
                    amount={activeReport.cash_in_pkr}
                    className="text-[28px] leading-[1.15] font-bold tracking-[-0.03em] text-[#009B52]"
                    rsClassName="text-[14px] font-semibold text-[#009B52]/75 mr-1"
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
                  {t.nayaUdhaarOut}
                </span>
                <div className="mt-2">
                  <CurrencyAmount
                    amount={activeReport.udhaar_out_pkr}
                    className="text-[28px] leading-[1.15] font-bold tracking-[-0.03em] text-[#D97706]"
                    rsClassName="text-[14px] font-semibold text-[#D97706]/75 mr-1"
                  />
                </div>
              </motion.div>
            </div>

            {/* Proportion Bar Card */}
            <div className="rounded-xl border border-[#0A1E3F]/[0.08] bg-white px-5 py-3.5 shadow-[0_1px_2px_rgba(10,30,63,0.04)]">
              <div className="mb-1.5 flex items-center justify-between text-[11px] font-semibold text-[#4E607A] tabular-nums">
                <span>{t.cashOnlinePctLabel(cashPct)}</span>
                <span>{t.udhaarOutPctLabel(udhaarPct)}</span>
              </div>
              <div className="flex h-[5px] w-full overflow-hidden rounded-full bg-[#0A1E3F]/[0.07]">
                <div
                  className="h-full bg-[#009B52] transition-all duration-500"
                  style={{ width: `${cashPct}%` }}
                />
                <div
                  className="h-full bg-[#D97706] transition-all duration-500"
                  style={{ width: `${udhaarPct}%` }}
                />
              </div>
            </div>
          </div>

          {inspectorMode && (
            <InspectorBanner
              loopType="OUTER"
              title={t.closingLoopTitle}
              checks={[
                `Closing ID: ${activeReport.closing_id}`,
                `Deterministic Sum (${activeReport.tx_count} txs)`,
                'Gemini Urdu TTS Brief Generated',
              ]}
              sheetsSynced={activeReport.sheets_synced}
            />
          )}

          {/* Customer-wise Breakdown & Overdue Flags */}
          <div className="grid grid-cols-1 gap-4 lg:grid-cols-2">
            <section className="overflow-hidden rounded-xl border border-[#0A1E3F]/[0.08] bg-white shadow-[0_1px_2px_rgba(10,30,63,0.04),0_12px_32px_-16px_rgba(10,30,63,0.08)]">
              <div className="flex items-center gap-2 border-b border-[#0A1E3F]/[0.08] bg-[#F8FAFC] px-5 py-3.5">
                <Users strokeWidth={1.85} className="h-[15px] w-[15px] text-[#009B52]" />
                <h2 className="text-[15px] font-semibold tracking-[-0.01em] text-[#0A1E3F]">
                  {t.customerBreakdownTitle}
                </h2>
              </div>
              {activeReport.customer_summaries.length === 0 ? (
                <p className="p-5 text-sm text-[#4E607A]">{t.noActivityToday}</p>
              ) : (
                <div className="divide-y divide-[#0A1E3F]/[0.07]">
                  {activeReport.customer_summaries.map((cs, idx) => (
                    <div
                      key={cs.customer_id || idx}
                      className="flex items-center justify-between px-5 py-3 hover:bg-[#F8FAFC]"
                    >
                      <div>
                        <p className="text-[14px] font-semibold text-[#0A1E3F]">
                          {cs.customer_name}
                        </p>
                        <p className="text-[12.5px] text-[#526580] tabular-nums">
                          {typeof cs.aaj_udhaar_pkr === 'number' && cs.aaj_udhaar_pkr > 0
                            ? `${t.udhaarPrefix}: ${formatPKR(cs.aaj_udhaar_pkr)} `
                            : ''}
                          {typeof cs.aaj_payment_pkr === 'number' && cs.aaj_payment_pkr > 0
                            ? `· ${t.paidPrefix}: ${formatPKR(cs.aaj_payment_pkr)}`
                            : ''}
                        </p>
                      </div>
                      <CurrencyAmount
                        amount={cs.closing_balance_pkr}
                        className="text-[14.5px] font-semibold text-[#0A1E3F]"
                        rsClassName="text-[11.5px] font-medium text-[#64748B] mr-0.5"
                      />
                    </div>
                  ))}
                </div>
              )}
            </section>

            <section className="overflow-hidden rounded-xl border border-[#0A1E3F]/[0.08] bg-white shadow-[0_1px_2px_rgba(10,30,63,0.04),0_12px_32px_-16px_rgba(10,30,63,0.08)]">
              <div className="flex items-center gap-2 border-b border-[#0A1E3F]/[0.08] bg-[#F8FAFC] px-5 py-3.5">
                <AlertTriangle strokeWidth={1.85} className="h-[15px] w-[15px] text-[#DC2626]" />
                <h2 className="text-[15px] font-semibold tracking-[-0.01em] text-[#0A1E3F]">
                  {t.overdueRiskFlagsTitle}
                </h2>
              </div>
              {activeReport.overdue_customers.length === 0 ? (
                <p className="p-5 text-sm text-[#4E607A]">{t.noOverdueCustomers}</p>
              ) : (
                <div className="divide-y divide-[#0A1E3F]/[0.07]">
                  {activeReport.overdue_customers.map((oc) => (
                    <div
                      key={oc.customer_id}
                      className="flex items-center justify-between px-5 py-3 hover:bg-[#F8FAFC]"
                    >
                      <div>
                        <p className="text-[14px] font-semibold text-[#0A1E3F]">{oc.name}</p>
                        <p className="text-[12.5px] font-medium text-[#DC2626] tabular-nums">
                          {t.daysOverdueText(oc.days_overdue)}
                        </p>
                      </div>
                      <CurrencyAmount
                        amount={oc.balance_pkr}
                        className="text-[14.5px] font-semibold text-[#DC2626]"
                        rsClassName="text-[11.5px] font-medium text-[#DC2626]/75 mr-0.5"
                      />
                    </div>
                  ))}
                </div>
              )}
            </section>
          </div>
        </div>
      )}
    </div>
  );
};
