import React from 'react';
import { motion } from 'framer-motion';
import {
  Mic,
  ArrowUpRight,
  ArrowDownLeft,
  Banknote,
  ExternalLink,
} from 'lucide-react';
import type { DashboardResponse } from '../types/api';
import { useLanguage } from '../lib/i18n';
import { CurrencyAmount } from '../components/CurrencyAmount';
import { InspectorBanner } from '../components/InspectorBanner';

interface HomePageProps {
  dashboard: DashboardResponse;
  inspectorMode: boolean;
  onRefreshDashboard: () => Promise<void>;
  onGoToEntry?: () => void;
}

export const HomePage: React.FC<HomePageProps> = ({
  dashboard,
  inspectorMode,
  onGoToEntry,
}) => {
  const { t, isUrdu } = useLanguage();
  const { kpis, recent_transactions, sheet_url } = dashboard;

  const totalFlow = kpis.aaj_cash_in_pkr + kpis.aaj_udhaar_out_pkr;
  const cashPct = totalFlow > 0 ? Math.round((kpis.aaj_cash_in_pkr / totalFlow) * 100) : 50;
  const udhaarPct = totalFlow > 0 ? 100 - cashPct : 50;

  return (
    <div className="space-y-6">
      {/* Page Header */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1
            className={`text-2xl font-bold tracking-[-0.025em] text-[#0A1E3F] ${
              isUrdu ? 'urdu-text' : ''
            }`}
          >
            {t.homeTitle}
          </h1>
          <p className={`mt-0.5 text-sm text-[#4E607A] ${isUrdu ? 'urdu-text' : ''}`}>
            {t.homeSubtitle}
          </p>
        </div>

        <div className="flex items-center gap-2">
          {sheet_url && (
            <a
              href={sheet_url}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center gap-1.5 rounded-xl border border-[#0A1E3F]/10 bg-white px-3.5 py-2 text-xs font-medium text-[#0A1E3F] shadow-[0_1px_2px_rgba(10,30,63,0.04)] transition-colors hover:bg-[#F8FAFC]"
            >
              <span>{t.openLiveSheet}</span>
              <ExternalLink strokeWidth={1.75} className="h-3.5 w-3.5 text-[#7E8FA6]" />
            </a>
          )}
          {onGoToEntry && (
            <button
              type="button"
              onClick={onGoToEntry}
              className="inline-flex items-center gap-1.5 rounded-xl bg-[#0A1E3F] px-4 py-2 text-xs font-semibold text-white transition-colors hover:bg-[#163668]"
            >
              <Mic strokeWidth={1.75} className="h-3.5 w-3.5 text-[#10D475]" aria-hidden="true" />
              <span>{t.newEntryCta}</span>
            </button>
          )}
        </div>
      </div>

      {/* 3 Separate Smooth Framer Motion KPI Cards */}
      <section
        aria-label="Today's Khata KPIs"
        className="grid grid-cols-1 gap-4 md:grid-cols-3"
      >
        {/* Card 1: Total Lena Hai */}
        <motion.div
          initial={{ opacity: 0, y: 8 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.22, delay: 0 }}
          whileHover={{ y: -2 }}
          className="rounded-2xl border border-[#0A1E3F]/[0.08] bg-white p-6 shadow-[0_1px_2px_rgba(10,30,63,0.04),0_12px_32px_-16px_rgba(10,30,63,0.08)] transition-shadow hover:shadow-[0_6px_20px_-8px_rgba(10,30,63,0.12)]"
        >
          <div className="flex items-center justify-between gap-2">
            <span className="text-[11px] font-semibold uppercase tracking-[0.06em] text-[#7E8FA6]">
              {t.totalLenaHai}
            </span>
            {kpis.overdue_count > 0 && (
              <span className="rounded-full border border-[#FECACA] bg-[#FEF2F2] px-2 py-0.5 text-[11px] font-semibold text-[#DC2626] tabular-nums">
                {kpis.overdue_count} {t.overdueSuffix}
              </span>
            )}
          </div>
          <div className="mt-2.5">
            <CurrencyAmount
              amount={kpis.total_lena_hai_pkr}
              className="text-3xl font-bold text-[#1E293B]"
            />
          </div>
          <p className="mt-1.5 text-xs text-[#4E607A] tabular-nums">
            {t.acrossCustomers(kpis.total_customers)}
          </p>
        </motion.div>

        {/* Card 2: Aaj Ki Sale */}
        <motion.div
          initial={{ opacity: 0, y: 8 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.22, delay: 0.05 }}
          whileHover={{ y: -2 }}
          className="rounded-2xl border border-[#0A1E3F]/[0.08] bg-white p-6 shadow-[0_1px_2px_rgba(10,30,63,0.04),0_12px_32px_-16px_rgba(10,30,63,0.08)] transition-shadow hover:shadow-[0_6px_20px_-8px_rgba(10,30,63,0.12)]"
        >
          <span className="text-[11px] font-semibold uppercase tracking-[0.06em] text-[#7E8FA6]">
            {t.aajKiSale}
          </span>
          <div className="mt-2.5">
            <CurrencyAmount
              amount={kpis.aaj_ki_sale_pkr}
              className="text-3xl font-bold text-[#009B52]"
              rsClassName="text-[#009B52]/70"
            />
          </div>
          <p className="mt-1.5 text-xs text-[#4E607A]">{t.cashPlusUdhaar}</p>
        </motion.div>

        {/* Card 3: Cash vs Udhaar (Aaj) */}
        <motion.div
          initial={{ opacity: 0, y: 8 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.22, delay: 0.1 }}
          whileHover={{ y: -2 }}
          className="rounded-2xl border border-[#0A1E3F]/[0.08] bg-white p-6 shadow-[0_1px_2px_rgba(10,30,63,0.04),0_12px_32px_-16px_rgba(10,30,63,0.08)] transition-shadow hover:shadow-[0_6px_20px_-8px_rgba(10,30,63,0.12)]"
        >
          <span className="text-[11px] font-semibold uppercase tracking-[0.06em] text-[#7E8FA6]">
            {t.cashVsUdhaar}
          </span>
          <div className="mt-2.5 flex items-baseline justify-between gap-4">
            <div>
              <div className="flex items-center gap-1.5">
                <span className="text-[11px] font-medium text-[#4E607A]">{t.cashIn}</span>
                <span className="text-[10px] text-[#7E8FA6]">({t.salesPlusVasooli})</span>
              </div>
              <CurrencyAmount
                amount={kpis.aaj_cash_in_pkr}
                className="mt-0.5 text-xl font-bold text-[#009B52]"
                rsClassName="text-[#009B52]/70"
              />
            </div>
            <div className="text-right">
              <span className="block text-[11px] font-medium text-[#4E607A]">{t.udhaarOut}</span>
              <CurrencyAmount
                amount={kpis.aaj_udhaar_out_pkr}
                className="mt-0.5 text-xl font-bold text-[#D97706]"
                rsClassName="text-[#D97706]/70"
              />
            </div>
          </div>

          {/* Crisp 6px Horizontal Proportion Bar */}
          <div className="mt-3.5 flex h-1.5 w-full overflow-hidden rounded-full bg-[#F4F7FB]">
            <div
              className="h-full bg-[#009B52] transition-all duration-500"
              style={{ width: `${cashPct}%` }}
            />
            <div
              className="h-full bg-[#D97706] transition-all duration-500"
              style={{ width: `${udhaarPct}%` }}
            />
          </div>
        </motion.div>
      </section>

      {inspectorMode && (
        <InspectorBanner
          loopType="INNER"
          title={t.innerLoopTitle}
          checks={[
            `Active Customers: ${kpis.total_customers}`,
            `Overdue Accounts: ${kpis.overdue_count}`,
            `Ledger Entries: ${recent_transactions.length}`,
          ]}
          sheetsSynced={dashboard.sheets_connected}
        />
      )}

      {/* Recent Ledger */}
      <section
        aria-label="Recent Transactions"
        className="overflow-hidden rounded-2xl border border-[#0A1E3F]/[0.08] bg-white shadow-[0_1px_2px_rgba(10,30,63,0.04),0_12px_32px_-16px_rgba(10,30,63,0.08)]"
      >
        <div className="flex items-center justify-between border-b border-[#0A1E3F]/[0.08] bg-[#F8FAFC] px-6 py-4">
          <h2 className="text-sm font-semibold tracking-[-0.01em] text-[#0A1E3F]">
            {t.recentLedger}
          </h2>
          <span className="font-mono text-[11px] font-medium text-[#7E8FA6] tabular-nums">
            {t.entriesCount(recent_transactions.length)}
          </span>
        </div>

        {recent_transactions.length === 0 ? (
          <p className="py-12 text-center text-sm text-[#4E607A]">
            {t.noTransactionsYet}
          </p>
        ) : (
          <div className="divide-y divide-[#0A1E3F]/[0.07]">
            {recent_transactions.map((tx) => {
              const isPayment = tx.type === 'PAYMENT';
              const isCash = tx.type === 'CASH_SALE';
              const typeBadge = isPayment
                ? t.badgeVasooli
                : isCash
                  ? t.badgeCashSale
                  : t.badgeUdhaar;

              const items = tx.items ?? [];
              const visibleItems = items.slice(0, 2);
              const extraItemsCount = Math.max(0, items.length - 2);
              const shortTime = tx.created_at
                ? new Date(tx.created_at).toLocaleTimeString('en-PK', {
                    hour: 'numeric',
                    minute: '2-digit',
                    hour12: true,
                  })
                : '';

              return (
                <div
                  key={tx.tx_id}
                  className="flex items-center justify-between gap-3 px-6 py-4 transition-colors hover:bg-[#F8FAFC]"
                >
                  <div className="flex items-center gap-3.5 min-w-0">
                    <div
                      className={`flex h-9 w-9 shrink-0 items-center justify-center rounded-xl border ${
                        isPayment
                          ? 'border-[#BCEAD5] bg-[#E8F7F0] text-[#009B52]'
                          : isCash
                            ? 'border-[#0A1E3F]/10 bg-[#F4F7FB] text-[#009B52]'
                            : 'border-[#FDE68A] bg-[#FFF9EB] text-[#D97706]'
                      }`}
                    >
                      {isPayment ? (
                        <ArrowDownLeft strokeWidth={1.75} className="h-4 w-4" />
                      ) : isCash ? (
                        <Banknote strokeWidth={1.75} className="h-4 w-4" />
                      ) : (
                        <ArrowUpRight strokeWidth={1.75} className="h-4 w-4" />
                      )}
                    </div>

                    <div className="min-w-0">
                      <div className="flex flex-wrap items-center gap-2">
                        <span className="truncate text-sm font-semibold text-[#0A1E3F]">
                          {tx.customer_name}
                        </span>
                        <span
                          className={`rounded-md px-2 py-0.5 text-[11px] font-semibold ${
                            isPayment
                              ? 'bg-[#E8F7F0] text-[#009B52]'
                              : isCash
                                ? 'border border-[#0A1E3F]/10 bg-[#F4F7FB] text-[#4E607A]'
                                : 'bg-[#FFF9EB] text-[#D97706]'
                          }`}
                        >
                          {typeBadge}
                        </span>
                        {tx.tid && (
                          <span className="rounded-md border border-[#0A1E3F]/10 bg-[#F4F7FB] px-1.5 py-0.5 font-mono text-[10px] text-[#4E607A]">
                            {tx.tid}
                          </span>
                        )}
                      </div>

                      <div className="mt-1 text-xs text-[#4E607A]">
                        {visibleItems.length > 0 ? (
                          <span className="block truncate" title={items.join(', ')}>
                            {visibleItems.join(', ')}
                          </span>
                        ) : (
                          <span>{tx.payment_method || t.khataEntryFallback}</span>
                        )}
                      </div>
                    </div>
                  </div>

                  <div className="flex shrink-0 items-center gap-3.5">
                    {extraItemsCount > 0 && (
                      <span
                        title={items.join(', ')}
                        className="rounded-md bg-[#F4F7FB] px-2 py-0.5 text-[11px] font-medium text-[#7E8FA6] tabular-nums"
                      >
                        {t.moreCount(extraItemsCount)}
                      </span>
                    )}
                    <div className="text-end">
                      <CurrencyAmount
                        amount={tx.amount_pkr}
                        prefix={isPayment ? '+' : ''}
                        className={`text-sm font-bold ${
                          isPayment || isCash ? 'text-[#009B52]' : 'text-[#0A1E3F]'
                        }`}
                        rsClassName={isPayment || isCash ? 'text-[#009B52]/70' : undefined}
                      />
                      <p className="mt-0.5 text-[11px] text-[#7E8FA6] tabular-nums">
                        {shortTime}
                        {typeof tx.balance_after_pkr === 'number'
                          ? ` · ${t.balLabel} ${Math.round(tx.balance_after_pkr).toLocaleString('en-PK')}`
                          : ''}
                      </p>
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </section>
    </div>
  );
};
