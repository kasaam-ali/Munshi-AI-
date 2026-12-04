import React, { useCallback, useEffect, useState } from 'react';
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
import { AudioBriefPlayer } from '../components/AudioBriefPlayer';
import { InspectorBanner } from '../components/InspectorBanner';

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
    <div className="space-y-6">
      {/* Page Header */}
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-semibold tracking-[-0.02em] text-[#141413]">
            Raat Ka Hisaab
          </h1>
          <p className="mt-0.5 text-sm text-[#6B6860]">
            10 PM daily closing — kul sale, cash vasooli, naya udhaar aur Urdu brief.
          </p>
        </div>

        <button
          type="button"
          disabled={isRunning}
          onClick={() => void handleRunClosing()}
          className="inline-flex items-center gap-2 rounded-lg bg-[#141413] px-4 py-2.5 text-xs font-medium text-[#FFFFFF] transition-colors hover:bg-[#2A2927] disabled:opacity-60"
        >
          {isRunning ? (
            <>
              <span className="h-3.5 w-3.5 animate-spin rounded-full border-2 border-[#FFFFFF] border-t-transparent" />
              <span>Hisaab Tayyar Ho Raha Hai...</span>
            </>
          ) : (
            <>
              <Play strokeWidth={1.75} className="h-3.5 w-3.5 fill-current" />
              <span>Run 10 PM Closing</span>
            </>
          )}
        </button>
      </div>

      {errorMsg && (
        <div
          role="alert"
          className="flex items-center gap-2 rounded-xl border border-[#C81E1E]/30 bg-[#FDF2F2] px-4 py-3 text-sm font-medium text-[#C81E1E]"
        >
          <AlertCircle strokeWidth={1.75} className="h-4 w-4 shrink-0" />
          <span>{errorMsg}</span>
        </div>
      )}

      {!activeReport ? (
        <div className="rounded-xl border border-dashed border-[#D6D2C7] bg-[#FFFFFF] p-10 text-center">
          <Moon strokeWidth={1.75} className="mx-auto h-8 w-8 text-[#6B6860]" />
          <h2 className="mt-3 text-sm font-semibold text-[#141413]">
            Abhi tak aaj ka Raat Ka Hisaab nahi chalaya gaya
          </h2>
          <p className="mt-1 text-xs text-[#6B6860]">
            Upar &ldquo;Run 10 PM Closing&rdquo; button dabayein.
          </p>
        </div>
      ) : (
        <div className="space-y-6">
          {/* Meta Strip */}
          <div className="flex flex-wrap items-center justify-between gap-2 text-xs text-[#6B6860]">
            <span className="font-mono tabular-nums">
              {activeReport.date_str} • {activeReport.tx_count} transactions
            </span>
            <span className="inline-flex items-center gap-1.5 rounded-md border border-[#E5E2D9] bg-[#FFFFFF] px-2.5 py-1 text-xs font-medium text-[#141413]">
              <FileSpreadsheet strokeWidth={1.75} className="h-3.5 w-3.5 text-[#0F6E4F]" />
              {activeReport.sheets_synced
                ? 'Synced to Closings_Reports'
                : 'Saved to Local Khata DB'}
            </span>
          </div>

          {/* Urdu Audio Munshi Brief at TOP */}
          <AudioBriefPlayer
            text={activeReport.urdu_brief}
            buttonLabel="Munshi Brief Sunein"
            title="Raat Ka Urdu Munshi Brief"
          />

          {/* Unified Closing Statement Strip + Proportion Bar */}
          <div className="rounded-xl border border-[#E5E2D9] bg-[#FFFFFF] shadow-[0_1px_2px_rgba(0,0,0,0.04)] overflow-hidden">
            <div className="grid grid-cols-1 divide-y divide-[#E5E2D9] sm:grid-cols-3 sm:divide-x sm:divide-y-0">
              <div className="p-5">
                <span className="text-[11px] font-medium uppercase tracking-[0.06em] text-[#6B6860]">
                  Aaj Ki Kul Sale
                </span>
                <p className="mt-2 text-2xl font-semibold tracking-[-0.02em] text-[#141413] tabular-nums">
                  {formatPKR(activeReport.total_sale_pkr)}
                </p>
              </div>
              <div className="p-5">
                <span className="text-[11px] font-medium uppercase tracking-[0.06em] text-[#6B6860]">
                  Cash / Online In
                </span>
                <p className="mt-2 text-2xl font-semibold tracking-[-0.02em] text-[#0F6E4F] tabular-nums">
                  {formatPKR(activeReport.cash_in_pkr)}
                </p>
              </div>
              <div className="p-5">
                <span className="text-[11px] font-medium uppercase tracking-[0.06em] text-[#6B6860]">
                  Naya Udhaar Out
                </span>
                <p className="mt-2 text-2xl font-semibold tracking-[-0.02em] text-[#B45309] tabular-nums">
                  {formatPKR(activeReport.udhaar_out_pkr)}
                </p>
              </div>
            </div>

            {/* Proportion Bar */}
            <div className="border-t border-[#E5E2D9] bg-[#FAF9F5] px-5 py-3.5">
              <div className="flex items-center justify-between text-[11px] font-medium text-[#6B6860] tabular-nums mb-1.5">
                <span>Cash / Online In ({cashPct}%)</span>
                <span>Udhaar Out ({udhaarPct}%)</span>
              </div>
              <div className="flex h-2 w-full overflow-hidden rounded-full bg-[#EFECE4]">
                <div
                  className="h-full bg-[#0F6E4F] transition-all"
                  style={{ width: `${cashPct}%` }}
                />
                <div
                  className="h-full bg-[#B45309] transition-all"
                  style={{ width: `${udhaarPct}%` }}
                />
              </div>
            </div>
          </div>

          {inspectorMode && (
            <InspectorBanner
              loopType="OUTER"
              title="10 PM Nightly Closing Autonomous Loop"
              checks={[
                `Closing ID: ${activeReport.closing_id}`,
                `Deterministic Sum (${activeReport.tx_count} txs)`,
                'Gemini Urdu TTS Brief Generated',
              ]}
              sheetsSynced={activeReport.sheets_synced}
            />
          )}

          {/* Customer-wise Breakdown & Overdue Flags */}
          <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
            <section className="rounded-xl border border-[#E5E2D9] bg-[#FFFFFF] shadow-[0_1px_2px_rgba(0,0,0,0.04)] overflow-hidden">
              <div className="flex items-center gap-2 border-b border-[#E5E2D9] bg-[#FAF9F5] px-5 py-3.5">
                <Users strokeWidth={1.75} className="h-4 w-4 text-[#0F6E4F]" />
                <h2 className="text-sm font-semibold tracking-[-0.01em] text-[#141413]">
                  Customer-Wise Breakdown
                </h2>
              </div>
              {activeReport.customer_summaries.length === 0 ? (
                <p className="p-5 text-sm text-[#6B6860]">No customer activity today.</p>
              ) : (
                <div className="divide-y divide-[#E5E2D9]">
                  {activeReport.customer_summaries.map((cs, idx) => (
                    <div
                      key={cs.customer_id || idx}
                      className="flex items-center justify-between px-5 py-3"
                    >
                      <div>
                        <p className="text-sm font-medium text-[#141413]">
                          {cs.customer_name}
                        </p>
                        <p className="text-xs text-[#6B6860] tabular-nums">
                          {typeof cs.aaj_udhaar_pkr === 'number' && cs.aaj_udhaar_pkr > 0
                            ? `Udhaar: ${formatPKR(cs.aaj_udhaar_pkr)} `
                            : ''}
                          {typeof cs.aaj_payment_pkr === 'number' && cs.aaj_payment_pkr > 0
                            ? `· Paid: ${formatPKR(cs.aaj_payment_pkr)}`
                            : ''}
                        </p>
                      </div>
                      <span className="text-sm font-semibold text-[#141413] tabular-nums">
                        {formatPKR(cs.closing_balance_pkr)}
                      </span>
                    </div>
                  ))}
                </div>
              )}
            </section>

            <section className="rounded-xl border border-[#E5E2D9] bg-[#FFFFFF] shadow-[0_1px_2px_rgba(0,0,0,0.04)] overflow-hidden">
              <div className="flex items-center gap-2 border-b border-[#E5E2D9] bg-[#FAF9F5] px-5 py-3.5">
                <AlertTriangle strokeWidth={1.75} className="h-4 w-4 text-[#C81E1E]" />
                <h2 className="text-sm font-semibold tracking-[-0.01em] text-[#141413]">
                  Overdue Risk Flags
                </h2>
              </div>
              {activeReport.overdue_customers.length === 0 ? (
                <p className="p-5 text-sm text-[#6B6860]">Koi customer overdue nahi hai.</p>
              ) : (
                <div className="divide-y divide-[#E5E2D9]">
                  {activeReport.overdue_customers.map((oc) => (
                    <div
                      key={oc.customer_id}
                      className="flex items-center justify-between px-5 py-3"
                    >
                      <div>
                        <p className="text-sm font-medium text-[#141413]">{oc.name}</p>
                        <p className="text-xs font-medium text-[#C81E1E] tabular-nums">
                          {oc.days_overdue} days overdue
                        </p>
                      </div>
                      <span className="text-sm font-semibold text-[#C81E1E] tabular-nums">
                        {formatPKR(oc.balance_pkr)}
                      </span>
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
