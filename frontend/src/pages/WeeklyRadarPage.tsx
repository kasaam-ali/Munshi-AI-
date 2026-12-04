import React, { useState } from 'react';
import {
  TrendingUp,
  Play,
  Package,
  Flame,
  MessageCircle,
  AlertCircle,
  Users,
} from 'lucide-react';
import type { DashboardResponse, WeeklyPulseReport } from '../types/api';
import { apiClient, buildVasooliWhatsAppUrl, formatPKR } from '../lib/apiClient';
import { AudioBriefPlayer } from '../components/AudioBriefPlayer';
import { InspectorBanner } from '../components/InspectorBanner';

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
  const [pulse, setPulse] = useState<WeeklyPulseReport | null>(
    dashboard.latest_weekly_pulse
  );
  const [isRunning, setIsRunning] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  const activePulse = pulse ?? dashboard.latest_weekly_pulse;

  const handleRunWeekly = async () => {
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
  };

  return (
    <div className="space-y-6">
      {/* Header Action Card */}
      <section className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm">
        <div className="flex flex-wrap items-center justify-between gap-4">
          <div className="flex items-center gap-3.5">
            <div className="flex h-12 w-12 items-center justify-center rounded-2xl bg-amber-500 text-white shadow-sm">
              <TrendingUp className="h-6 w-6" />
            </div>
            <div>
              <h1 className="text-xl font-extrabold text-slate-900">
                Hafta &amp; Stock Radar (Weekly Audit + Restock)
              </h1>
              <p className="mt-0.5 text-sm text-slate-500">
                7-day cash recovery rate aur tez bikne wale items ki restock alerts dekhein.
              </p>
            </div>
          </div>

          <button
            type="button"
            disabled={isRunning}
            onClick={() => void handleRunWeekly()}
            className="inline-flex items-center gap-2 rounded-xl bg-[#047857] px-5 py-3 text-sm font-extrabold text-white shadow-md transition hover:bg-[#065F46] disabled:opacity-60"
          >
            {isRunning ? (
              <>
                <span className="h-4 w-4 animate-spin rounded-full border-2 border-white border-t-transparent" />
                <span>Audit Chal Raha Hai...</span>
              </>
            ) : (
              <>
                <Play className="h-4 w-4 fill-current" />
                <span>Run Weekly &amp; Stock Audit</span>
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

      {!activePulse ? (
        <div className="rounded-2xl border border-dashed border-slate-300 bg-white p-10 text-center">
          <Package className="mx-auto h-10 w-10 text-slate-300" />
          <h2 className="mt-3 text-base font-bold text-slate-800">
            Weekly &amp; Stock Radar abhi run nahi hua
          </h2>
          <p className="mt-1 text-sm text-slate-500">
            Upar &ldquo;Run Weekly &amp; Stock Audit&rdquo; button dabayein.
          </p>
        </div>
      ) : (
        <div className="space-y-6">
          {/* 7-Day KPIs */}
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-4">
            <div className="rounded-2xl border border-slate-200 bg-white p-4 shadow-sm">
              <span className="text-xs font-bold uppercase text-slate-500">7-Day Sales</span>
              <p className="mt-1.5 text-2xl font-extrabold text-slate-900">
                {formatPKR(activePulse.total_sale_7d_pkr)}
              </p>
              <span className="text-[11px] text-slate-400">{activePulse.period_label}</span>
            </div>
            <div className="rounded-2xl border border-emerald-200 bg-emerald-50/40 p-4 shadow-sm">
              <span className="text-xs font-bold uppercase text-[#047857]">Cash In (7d)</span>
              <p className="mt-1.5 text-2xl font-extrabold text-[#047857]">
                {formatPKR(activePulse.total_cash_in_7d_pkr)}
              </p>
            </div>
            <div className="rounded-2xl border border-amber-200 bg-amber-50/40 p-4 shadow-sm">
              <span className="text-xs font-bold uppercase text-[#D97706]">Udhaar Out (7d)</span>
              <p className="mt-1.5 text-2xl font-extrabold text-[#D97706]">
                {formatPKR(activePulse.total_udhaar_7d_pkr)}
              </p>
            </div>
            <div className="rounded-2xl border border-slate-200 bg-white p-4 shadow-sm">
              <span className="text-xs font-bold uppercase text-slate-500">Recovery Rate</span>
              <p className="mt-1.5 text-2xl font-extrabold text-[#047857]">
                {Math.round(activePulse.recovery_rate_pct)}%
              </p>
            </div>
          </div>

          {inspectorMode && (
            <InspectorBanner
              loopType="OUTER"
              title="Weekly Pulse & Deterministic Item Velocity Detector"
              checks={[
                `Report: ${activePulse.report_id}`,
                `7d Recovery: ${Math.round(activePulse.recovery_rate_pct)}%`,
                `${activePulse.restock_alerts.length} Fast-Moving Velocity Spikes Detected`,
              ]}
              sheetsSynced={activePulse.sheets_synced}
            />
          )}

          {/* Fast-Moving Restock Alert Cards */}
          <section aria-label="Fast-Moving Restock Alerts" className="space-y-3">
            <div className="flex items-center gap-2">
              <Flame className="h-5 w-5 text-[#D97706]" />
              <h2 className="text-lg font-extrabold text-slate-900">
                Fast-Moving Items — Restock Radar
              </h2>
            </div>

            {activePulse.restock_alerts.length === 0 ? (
              <p className="rounded-2xl border border-slate-200 bg-white p-6 text-sm text-slate-500">
                Koi urgent restock alert nahi hai.
              </p>
            ) : (
              <div className="grid grid-cols-1 gap-4 md:grid-cols-2 lg:grid-cols-3">
                {activePulse.restock_alerts.map((alert, idx) => {
                  const isHigh =
                    alert.urgency?.toUpperCase() === 'HIGH' ||
                    alert.urgency?.toUpperCase() === 'CRITICAL';
                  return (
                    <article
                      key={`${alert.item_name}-${idx}`}
                      className={`flex flex-col justify-between rounded-2xl border bg-white p-5 shadow-sm ${
                        isHigh ? 'border-amber-300 ring-2 ring-amber-50' : 'border-slate-200'
                      }`}
                    >
                      <div>
                        <div className="flex items-start justify-between gap-2">
                          <h3 className="text-base font-extrabold text-slate-900">
                            {alert.item_name}
                          </h3>
                          <span
                            className={`shrink-0 rounded-full px-2.5 py-0.5 text-[11px] font-extrabold ${
                              isHigh
                                ? 'bg-red-100 text-[#DC2626]'
                                : 'bg-amber-100 text-amber-900'
                            }`}
                          >
                            {alert.urgency}
                          </span>
                        </div>

                        {/* Velocity Spike Badge */}
                        <div className="mt-2.5 flex flex-wrap items-center gap-2">
                          <span className="inline-flex items-center gap-1 rounded-lg bg-amber-50 border border-amber-200 px-2.5 py-1 text-xs font-extrabold text-[#D97706]">
                            <TrendingUp className="h-3.5 w-3.5" />
                            {alert.total_units_7d}x sold (7d) • +{Math.round(alert.spike_pct)}% spike
                          </span>
                        </div>

                        <p className="mt-2 text-xs text-slate-500">
                          Last 48h: <strong>{alert.last_48h_units}</strong> units (Prior avg:{' '}
                          {alert.prior_5d_daily_avg.toFixed(1)}/day)
                        </p>

                        <div className="mt-3 rounded-xl bg-slate-50 px-3 py-2 text-xs font-semibold text-slate-700 border border-slate-100">
                          Recommended Order:{' '}
                          <span className="font-extrabold text-[#047857]">
                            {alert.recommended_order_qty}
                          </span>
                        </div>

                        {alert.urdu_advice && (
                          <p className="urdu-text mt-3 text-sm text-slate-700">
                            {alert.urdu_advice}
                          </p>
                        )}
                      </div>

                      <a
                        href={alert.whatsapp_supplier_url}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="mt-4 inline-flex items-center justify-center gap-2 rounded-xl bg-[#047857] px-4 py-2.5 text-xs font-bold text-white shadow-sm transition hover:bg-[#065F46]"
                      >
                        <MessageCircle className="h-4 w-4" />
                        <span>WhatsApp Supplier Order</span>
                      </a>
                    </article>
                  );
                })}
              </div>
            )}
          </section>

          {/* Top Debtors */}
          {activePulse.top_debtors && activePulse.top_debtors.length > 0 && (
            <section className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
              <div className="flex items-center gap-2 mb-3">
                <Users className="h-4 w-4 text-[#DC2626]" />
                <h2 className="text-base font-extrabold text-slate-900">
                  Top Debtors (Vasooli Priority)
                </h2>
              </div>
              <div className="divide-y divide-slate-100">
                {activePulse.top_debtors.map((d) => {
                  const waUrl =
                    d.whatsapp_vasooli_url ||
                    buildVasooliWhatsAppUrl(d.name, d.phone || '', d.balance_pkr);
                  return (
                    <div
                      key={d.customer_id}
                      className="flex flex-wrap items-center justify-between gap-3 py-3"
                    >
                      <div>
                        <p className="text-sm font-bold text-slate-900">{d.name}</p>
                        <p className="text-xs text-[#DC2626] font-semibold">
                          {d.days_overdue > 0 ? `${d.days_overdue} days overdue` : 'Active balance'}
                        </p>
                      </div>
                      <div className="flex items-center gap-3">
                        <span className="text-base font-extrabold text-slate-900">
                          {formatPKR(d.balance_pkr)}
                        </span>
                        <a
                          href={waUrl}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="inline-flex items-center gap-1.5 rounded-lg bg-emerald-50 border border-emerald-200 px-3 py-1.5 text-xs font-bold text-[#047857] hover:bg-emerald-100"
                        >
                          <MessageCircle className="h-3.5 w-3.5" />
                          <span>Vasooli</span>
                        </a>
                      </div>
                    </div>
                  );
                })}
              </div>
            </section>
          )}

          {/* Urdu Weekly Brief */}
          <AudioBriefPlayer
            text={activePulse.urdu_weekly_brief}
            buttonLabel="Haftay Ka Brief Sunein"
            title="Weekly Urdu Munshi Summary"
          />
        </div>
      )}
    </div>
  );
};
