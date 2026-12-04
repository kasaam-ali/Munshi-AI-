import React, { useState } from 'react';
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

  const handleRunClosing = async () => {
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
  };

  return (
    <div className="space-y-6">
      {/* Header Action Card */}
      <section className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm">
        <div className="flex flex-wrap items-center justify-between gap-4">
          <div className="flex items-center gap-3.5">
            <div className="flex h-12 w-12 items-center justify-center rounded-2xl bg-slate-900 text-amber-300 shadow-sm">
              <Moon className="h-6 w-6" />
            </div>
            <div>
              <h1 className="text-xl font-extrabold text-slate-900">
                Raat Ka Hisaab (10 PM Daily Closing)
              </h1>
              <p className="mt-0.5 text-sm text-slate-500">
                Aaj ki kul sale, cash vasooli, naya udhaar aur Urdu Munshi Brief tayyar karein.
              </p>
            </div>
          </div>

          <button
            type="button"
            disabled={isRunning}
            onClick={() => void handleRunClosing()}
            className="inline-flex items-center gap-2 rounded-xl bg-[#047857] px-5 py-3 text-sm font-extrabold text-white shadow-md transition hover:bg-[#065F46] disabled:opacity-60"
          >
            {isRunning ? (
              <>
                <span className="h-4 w-4 animate-spin rounded-full border-2 border-white border-t-transparent" />
                <span>Hisaab Tayyar Ho Raha Hai...</span>
              </>
            ) : (
              <>
                <Play className="h-4 w-4 fill-current" />
                <span>Run 10 PM Nightly Closing</span>
              </>
            )}
          </button>
        </div>
      </section>

      {errorMsg && (
        <div
          role="alert"
          className="flex items-center gap-2 rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-sm font-semibold text-[#DC2626]"
        >
          <AlertCircle className="h-5 w-5 shrink-0" />
          <span>{errorMsg}</span>
        </div>
      )}

      {!activeReport ? (
        <div className="rounded-2xl border border-dashed border-slate-300 bg-white p-10 text-center">
          <Moon className="mx-auto h-10 w-10 text-slate-300" />
          <h2 className="mt-3 text-base font-bold text-slate-800">
            Abhi tak aaj ka Raat Ka Hisaab nahi chalaya gaya
          </h2>
          <p className="mt-1 text-sm text-slate-500">
            Upar &ldquo;Run 10 PM Nightly Closing&rdquo; button dabayein.
          </p>
        </div>
      ) : (
        <div className="space-y-6">
          {/* Meta & Google Sheet Sync Badge */}
          <div className="flex flex-wrap items-center justify-between gap-2">
            <span className="text-xs font-bold uppercase tracking-wider text-slate-500">
              Closing Date: {activeReport.date_str} • {activeReport.tx_count} Transactions
            </span>
            <span
              className={`inline-flex items-center gap-1.5 rounded-full border px-3 py-1 text-xs font-bold ${
                activeReport.sheets_synced
                  ? 'border-emerald-200 bg-emerald-50 text-[#047857]'
                  : 'border-slate-200 bg-slate-100 text-slate-600'
              }`}
            >
              <FileSpreadsheet className="h-3.5 w-3.5" />
              {activeReport.sheets_synced
                ? 'Synced to Closings_Reports Sheet'
                : 'Saved to Local Khata DB'}
            </span>
          </div>

          {/* 3 Breakdown KPIs */}
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
            <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
              <span className="text-xs font-bold uppercase tracking-wider text-slate-500">
                Aaj Ki Kul Sale
              </span>
              <p className="mt-2 text-2xl font-extrabold text-slate-900">
                {formatPKR(activeReport.total_sale_pkr)}
              </p>
            </div>
            <div className="rounded-2xl border border-emerald-200 bg-emerald-50/40 p-5 shadow-sm">
              <span className="text-xs font-bold uppercase tracking-wider text-[#047857]">
                Cash / Digital Vasooli
              </span>
              <p className="mt-2 text-2xl font-extrabold text-[#047857]">
                {formatPKR(activeReport.cash_in_pkr)}
              </p>
            </div>
            <div className="rounded-2xl border border-amber-200 bg-amber-50/40 p-5 shadow-sm">
              <span className="text-xs font-bold uppercase tracking-wider text-[#D97706]">
                Naya Udhaar Diya
              </span>
              <p className="mt-2 text-2xl font-extrabold text-[#D97706]">
                {formatPKR(activeReport.udhaar_out_pkr)}
              </p>
            </div>
          </div>

          {/* Urdu Audio Munshi Brief */}
          <AudioBriefPlayer
            text={activeReport.urdu_brief}
            buttonLabel="Munshi Brief Sunein"
            title="Raat Ka Urdu Munshi Brief"
          />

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

          {/* Customer-wise Summary + Overdue Alerts */}
          <div className="grid grid-cols-1 gap-5 lg:grid-cols-2">
            <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
              <div className="flex items-center gap-2 mb-4">
                <Users className="h-4 w-4 text-[#047857]" />
                <h2 className="text-base font-extrabold text-slate-900">
                  Customer-Wise Closing Summary
                </h2>
              </div>
              {activeReport.customer_summaries.length === 0 ? (
                <p className="text-sm text-slate-500">No customer activity today.</p>
              ) : (
                <div className="divide-y divide-slate-100">
                  {activeReport.customer_summaries.map((cs, idx) => (
                    <div key={cs.customer_id || idx} className="flex items-center justify-between py-2.5">
                      <div>
                        <p className="text-sm font-bold text-slate-900">{cs.customer_name}</p>
                        <p className="text-xs text-slate-500">
                          {typeof cs.aaj_udhaar_pkr === 'number' && cs.aaj_udhaar_pkr > 0
                            ? `Udhaar: ${formatPKR(cs.aaj_udhaar_pkr)} `
                            : ''}
                          {typeof cs.aaj_payment_pkr === 'number' && cs.aaj_payment_pkr > 0
                            ? `• Paid: ${formatPKR(cs.aaj_payment_pkr)}`
                            : ''}
                        </p>
                      </div>
                      <span className="text-sm font-extrabold text-slate-900">
                        {formatPKR(cs.closing_balance_pkr)}
                      </span>
                    </div>
                  ))}
                </div>
              )}
            </div>

            <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
              <div className="flex items-center gap-2 mb-4">
                <AlertTriangle className="h-4 w-4 text-[#DC2626]" />
                <h2 className="text-base font-extrabold text-slate-900">
                  Overdue Risk Flags
                </h2>
              </div>
              {activeReport.overdue_customers.length === 0 ? (
                <p className="text-sm text-slate-500">Koi customer overdue nahi hai.</p>
              ) : (
                <div className="space-y-2.5">
                  {activeReport.overdue_customers.map((oc) => (
                    <div
                      key={oc.customer_id}
                      className="flex items-center justify-between rounded-xl border border-red-200 bg-red-50/70 px-3.5 py-2.5"
                    >
                      <div>
                        <p className="text-sm font-bold text-slate-900">{oc.name}</p>
                        <p className="text-xs font-semibold text-[#DC2626]">
                          {oc.days_overdue} days overdue
                        </p>
                      </div>
                      <span className="text-sm font-extrabold text-[#DC2626]">
                        {formatPKR(oc.balance_pkr)}
                      </span>
                    </div>
                  ))}
                </div>
              )}
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
