import React, { useCallback, useEffect, useState } from 'react';
import {
  TrendingUp,
  Play,
  Package,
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
    <div className="space-y-6">
      {/* Page Header */}
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-semibold tracking-[-0.02em] text-[#141413]">
            Hafta &amp; Stock Radar
          </h1>
          <p className="mt-0.5 text-sm text-[#6B6860]">
            7-day cash recovery rate aur tez bikne wale items ki restock alerts.
          </p>
        </div>

        <button
          type="button"
          disabled={isRunning}
          onClick={() => void handleRunWeekly()}
          className="inline-flex items-center gap-2 rounded-lg bg-[#141413] px-4 py-2.5 text-xs font-medium text-[#FFFFFF] transition-colors hover:bg-[#2A2927] disabled:opacity-60"
        >
          {isRunning ? (
            <>
              <span className="h-3.5 w-3.5 animate-spin rounded-full border-2 border-[#FFFFFF] border-t-transparent" />
              <span>Audit Chal Raha Hai...</span>
            </>
          ) : (
            <>
              <Play strokeWidth={1.75} className="h-3.5 w-3.5 fill-current" />
              <span>Run Weekly &amp; Stock Audit</span>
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

      {!activePulse ? (
        <div className="rounded-xl border border-dashed border-[#D6D2C7] bg-[#FFFFFF] p-10 text-center">
          <Package strokeWidth={1.75} className="mx-auto h-8 w-8 text-[#6B6860]" />
          <h2 className="mt-3 text-sm font-semibold text-[#141413]">
            Weekly &amp; Stock Radar abhi run nahi hua
          </h2>
          <p className="mt-1 text-xs text-[#6B6860]">
            Upar &ldquo;Run Weekly &amp; Stock Audit&rdquo; button dabayein.
          </p>
        </div>
      ) : (
        <div className="space-y-6">
          {/* Urdu Weekly Brief at TOP */}
          <AudioBriefPlayer
            text={activePulse.urdu_weekly_brief}
            buttonLabel="Haftay Ka Brief Sunein"
            title="Weekly Urdu Munshi Summary"
          />

          {/* 4 Separate 7-Day Executive Summary Cards */}
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
            <div className="rounded-xl border border-[#E5E2D9] bg-[#FFFFFF] p-4 shadow-[0_1px_2px_rgba(0,0,0,0.04)]">
              <span className="text-[11px] font-medium uppercase tracking-[0.06em] text-[#6B6860]">
                7-Day Sales
              </span>
              <p className="mt-1.5 text-xl font-semibold tracking-[-0.02em] text-[#141413] tabular-nums">
                {formatPKR(activePulse.total_sale_7d_pkr)}
              </p>
              <span className="text-[11px] text-[#6B6860] tabular-nums">
                {activePulse.period_label}
              </span>
            </div>
            <div className="rounded-xl border border-[#E5E2D9] bg-[#FFFFFF] p-4 shadow-[0_1px_2px_rgba(0,0,0,0.04)]">
              <span className="text-[11px] font-medium uppercase tracking-[0.06em] text-[#6B6860]">
                Cash In (7d)
              </span>
              <p className="mt-1.5 text-xl font-semibold tracking-[-0.02em] text-[#0F6E4F] tabular-nums">
                {formatPKR(activePulse.total_cash_in_7d_pkr)}
              </p>
            </div>
            <div className="rounded-xl border border-[#E5E2D9] bg-[#FFFFFF] p-4 shadow-[0_1px_2px_rgba(0,0,0,0.04)]">
              <span className="text-[11px] font-medium uppercase tracking-[0.06em] text-[#6B6860]">
                Udhaar Out (7d)
              </span>
              <p className="mt-1.5 text-xl font-semibold tracking-[-0.02em] text-[#B45309] tabular-nums">
                {formatPKR(activePulse.total_udhaar_7d_pkr)}
              </p>
            </div>
            <div className="rounded-xl border border-[#E5E2D9] bg-[#FFFFFF] p-4 shadow-[0_1px_2px_rgba(0,0,0,0.04)]">
              <span className="text-[11px] font-medium uppercase tracking-[0.06em] text-[#6B6860]">
                Recovery Rate
              </span>
              <p className="mt-1.5 text-xl font-semibold tracking-[-0.02em] text-[#0F6E4F] tabular-nums">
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
                `${activePulse.restock_alerts.length} Velocity Spikes Detected`,
              ]}
              sheetsSynced={activePulse.sheets_synced}
            />
          )}

          {/* Restock Radar Grid */}
          <section aria-label="Fast-Moving Restock Alerts" className="space-y-3">
            <div className="flex items-center gap-2">
              <TrendingUp strokeWidth={1.75} className="h-4 w-4 text-[#B45309]" />
              <h2 className="text-sm font-semibold tracking-[-0.01em] text-[#141413]">
                Restock Radar
              </h2>
            </div>

            {activePulse.restock_alerts.length === 0 ? (
              <p className="rounded-xl border border-[#E5E2D9] bg-[#FFFFFF] p-6 text-sm text-[#6B6860]">
                Koi urgent restock alert nahi hai.
              </p>
            ) : (
              <div className="grid grid-cols-1 gap-4 md:grid-cols-2 lg:grid-cols-3">
                {activePulse.restock_alerts.map((alert, idx) => {
                  const isHigh =
                    alert.urgency?.toUpperCase() === 'HIGH' ||
                    alert.urgency?.toUpperCase() === 'CRITICAL';
                  const hasArabicScript = /[\u0600-\u06FF]/.test(alert.urdu_advice || '');
                  return (
                    <article
                      key={`${alert.item_name}-${idx}`}
                      className="flex flex-col justify-between rounded-xl border border-[#E5E2D9] bg-[#FFFFFF] p-5 shadow-[0_1px_2px_rgba(0,0,0,0.04)]"
                    >
                      <div>
                        <div className="flex items-start justify-between gap-2">
                          <h3 className="text-sm font-semibold text-[#141413]">
                            {alert.item_name}
                          </h3>
                          <span
                            className={`shrink-0 rounded-md px-2 py-0.5 text-[10px] font-medium uppercase tracking-wide ${
                              isHigh
                                ? 'bg-[#FDF2F2] text-[#C81E1E]'
                                : 'bg-[#FEF7E6] text-[#B45309]'
                            }`}
                          >
                            {alert.urgency}
                          </span>
                        </div>

                        <div className="mt-2.5">
                          <span className="inline-flex items-center gap-1 rounded-md border border-[#E5E2D9] bg-[#FAF9F5] px-2 py-1 font-mono text-[11px] text-[#141413] tabular-nums">
                            {alert.total_units_7d}x sold · +{Math.round(alert.spike_pct)}%
                          </span>
                        </div>

                        <p className="mt-2.5 text-xs text-[#6B6860] tabular-nums">
                          Last 48h: <strong className="text-[#141413]">{alert.last_48h_units}</strong> units (Prior{' '}
                          {alert.prior_5d_daily_avg.toFixed(1)}/day)
                        </p>

                        <div className="mt-3 rounded-lg border border-[#E5E2D9] bg-[#FAF9F5] px-3 py-2 text-xs text-[#6B6860] tabular-nums">
                          Order:{' '}
                          <span className="font-semibold text-[#0F6E4F]">
                            {alert.recommended_order_qty}
                          </span>
                        </div>

                        {alert.urdu_advice && (
                          <p
                            dir={hasArabicScript ? 'rtl' : 'ltr'}
                            className={`mt-3 text-xs text-[#141413] ${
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
                        className="mt-4 inline-flex items-center justify-center gap-2 rounded-lg border border-[#E5E2D9] bg-[#FFFFFF] px-3.5 py-2 text-xs font-medium text-[#141413] transition-colors hover:bg-[#FAF9F5]"
                      >
                        <MessageCircle strokeWidth={1.75} className="h-3.5 w-3.5 text-[#0F6E4F]" />
                        <span>Order on WhatsApp</span>
                      </a>
                    </article>
                  );
                })}
              </div>
            )}
          </section>

          {/* Top Debtors */}
          {activePulse.top_debtors && activePulse.top_debtors.length > 0 && (
            <section className="overflow-hidden rounded-xl border border-[#E5E2D9] bg-[#FFFFFF] shadow-[0_1px_2px_rgba(0,0,0,0.04)]">
              <div className="flex items-center gap-2 border-b border-[#E5E2D9] bg-[#FAF9F5] px-5 py-3.5">
                <Users strokeWidth={1.75} className="h-4 w-4 text-[#C81E1E]" />
                <h2 className="text-sm font-semibold tracking-[-0.01em] text-[#141413]">
                  Top Debtors (Vasooli Priority)
                </h2>
              </div>
              <div className="divide-y divide-[#E5E2D9]">
                {activePulse.top_debtors.map((d) => {
                  const waUrl =
                    d.whatsapp_vasooli_url ||
                    buildVasooliWhatsAppUrl(d.name, d.phone || '', d.balance_pkr);
                  return (
                    <div
                      key={d.customer_id}
                      className="flex flex-wrap items-center justify-between gap-3 px-5 py-3"
                    >
                      <div>
                        <p className="text-sm font-medium text-[#141413]">{d.name}</p>
                        <p className="text-xs text-[#C81E1E] tabular-nums">
                          {d.days_overdue > 0 ? `${d.days_overdue} days overdue` : 'Active balance'}
                        </p>
                      </div>
                      <div className="flex items-center gap-3">
                        <span className="text-sm font-semibold text-[#141413] tabular-nums">
                          {formatPKR(d.balance_pkr)}
                        </span>
                        <a
                          href={waUrl}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="inline-flex items-center gap-1.5 rounded-lg border border-[#0F6E4F]/30 bg-[#E7F5EF] px-2.5 py-1.5 text-xs font-medium text-[#0F6E4F] transition-colors hover:bg-[#0F6E4F] hover:text-[#FFFFFF]"
                        >
                          <MessageCircle strokeWidth={1.75} className="h-3.5 w-3.5" />
                          <span>Vasooli</span>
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
