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
    <div className="space-y-5">
      {/* Page Header */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1
            className={`text-[28px] leading-[1.2] font-bold tracking-[-0.025em] text-[#0A1E3F] ${
              isUrdu ? 'urdu-text leading-[2.1]' : ''
            }`}
          >
            {t.homeTitle}
          </h1>
          <p className={`mt-1 text-[14px] leading-[1.45] font-normal text-[#4E607A] ${isUrdu ? 'urdu-text leading-[2.1]' : ''}`}>
            {t.homeSubtitle}
          </p>
        </div>

        <div className="flex items-center gap-2">
          {sheet_url && (
            <a
              href={sheet_url}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex h-[38px] items-center gap-1.5 rounded-[10px] border border-[#0A1E3F]/10 bg-white px-3.5 text-[13px] font-medium text-[#0A1E3F] shadow-[0_1px_2px_rgba(10,30,63,0.04)] transition-colors hover:bg-[#F8FAFC]"
            >
              <span>{t.openLiveSheet}</span>
              <ExternalLink strokeWidth={1.85} className="h-[14px] w-[14px] text-[#7E8FA6]" />
            </a>
          )}
          {onGoToEntry && (
            <button
              type="button"
              onClick={onGoToEntry}
              className="inline-flex h-[38px] items-center gap-1.5 rounded-[10px] bg-[#0A1E3F] px-4 text-[13.5px] font-semibold text-white transition-colors hover:bg-[#163668]"
            >
              <Mic strokeWidth={1.85} className="h-[15px] w-[15px] text-[#10D475]" aria-hidden="true" />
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
          className="rounded-xl border border-[#0A1E3F]/[0.08] bg-white px-5 py-4 shadow-[0_1px_2px_rgba(10,30,63,0.04),0_12px_32px_-16px_rgba(10,30,63,0.08)] transition-shadow hover:shadow-[0_6px_20px_-8px_rgba(10,30,63,0.12)]"
        >
          <div className="flex items-center justify-between gap-2">
            <span className="text-[11px] font-semibold uppercase tracking-[0.06em] text-[#526580]">
              {t.totalLenaHai}
            </span>
            {kpis.overdue_count > 0 && (
              <span className="rounded-full border border-[#FECACA] bg-[#FEF2F2] px-2 py-0.5 text-[11px] font-semibold text-[#DC2626] tabular-nums">
                {kpis.overdue_count} {t.overdueSuffix}
              </span>
            )}
          </div>
          <div className="mt-2">
            <CurrencyAmount
              amount={kpis.total_lena_hai_pkr}
              className="text-[28px] leading-[1.15] font-bold tracking-[-0.03em] text-[#1E293B]"
              rsClassName="text-[14px] font-semibold text-[#64748B] mr-1"
            />
          </div>
          <p className="mt-2 text-[12px] font-normal text-[#64748B] tabular-nums">
            {t.acrossCustomers(kpis.total_customers)}
          </p>
        </motion.div>

        {/* Card 2: Aaj Ki Sale */}
        <motion.div
          initial={{ opacity: 0, y: 8 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.22, delay: 0.05 }}
          whileHover={{ y: -2 }}
          className="rounded-xl border border-[#0A1E3F]/[0.08] bg-white px-5 py-4 shadow-[0_1px_2px_rgba(10,30,63,0.04),0_12px_32px_-16px_rgba(10,30,63,0.08)] transition-shadow hover:shadow-[0_6px_20px_-8px_rgba(10,30,63,0.12)]"
        >
          <span className="text-[11px] font-semibold uppercase tracking-[0.06em] text-[#526580]">
            {t.aajKiSale}
          </span>
          <div className="mt-2">
            <CurrencyAmount
              amount={kpis.aaj_ki_sale_pkr}
              className="text-[28px] leading-[1.15] font-bold tracking-[-0.03em] text-[#009B52]"
              rsClassName="text-[14px] font-semibold text-[#009B52]/75 mr-1"
            />
          </div>
          <p className="mt-2 text-[12px] font-normal text-[#64748B]">{t.cashPlusUdhaar}</p>
        </motion.div>

        {/* Card 3: Cash vs Udhaar (Aaj) */}
        <motion.div
          initial={{ opacity: 0, y: 8 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.22, delay: 0.1 }}
          whileHover={{ y: -2 }}
          className="rounded-xl border border-[#0A1E3F]/[0.08] bg-white px-5 py-4 shadow-[0_1px_2px_rgba(10,30,63,0.04),0_12px_32px_-16px_rgba(10,30,63,0.08)] transition-shadow hover:shadow-[0_6px_20px_-8px_rgba(10,30,63,0.12)]"
        >
          <span className="text-[11px] font-semibold uppercase tracking-[0.06em] text-[#526580]">
            {t.cashVsUdhaar}
          </span>
          <div className="mt-2 flex items-baseline justify-between gap-4">
            <div>
              <div className="flex items-center gap-1.5">
                <span className="text-[11px] font-medium text-[#4E607A]">{t.cashIn}</span>
                <span className="text-[10.5px] text-[#7E8FA6]">({t.salesPlusVasooli})</span>
              </div>
              <CurrencyAmount
                amount={kpis.aaj_cash_in_pkr}
                className="mt-0.5 text-[20px] font-bold text-[#009B52]"
                rsClassName="text-[12px] font-semibold text-[#009B52]/75 mr-0.5"
              />
            </div>
            <div className="text-right">
              <span className="block text-[11px] font-medium text-[#4E607A]">{t.udhaarOut}</span>
              <CurrencyAmount
                amount={kpis.aaj_udhaar_out_pkr}
                className="mt-0.5 text-[20px] font-bold text-[#D97706]"
                rsClassName="text-[12px] font-semibold text-[#D97706]/75 mr-0.5"
              />
            </div>
          </div>

          {/* Sleek 5px Horizontal Proportion Bar */}
          <div className="mt-3 flex h-[5px] w-full overflow-hidden rounded-full bg-[#F4F7FB]">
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
        className="overflow-hidden rounded-xl border border-[#0A1E3F]/[0.08] bg-white shadow-[0_1px_2px_rgba(10,30,63,0.04),0_12px_32px_-16px_rgba(10,30,63,0.08)]"
      >
        <div className="flex items-center justify-between border-b border-[#0A1E3F]/[0.08] bg-[#F8FAFC] px-5 py-3.5">
          <h2 className="text-[15px] font-semibold tracking-[-0.01em] text-[#0A1E3F]">
            {t.recentLedger}
          </h2>
          <span className="font-mono text-[12px] font-medium text-[#64748B] tabular-nums">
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
                  className="flex items-center justify-between gap-3 px-5 py-3 transition-colors hover:bg-[#F8FAFC]"
                >
                  <div className="flex items-center gap-3 min-w-0">
                    <div
                      className={`flex h-8 w-8 shrink-0 items-center justify-center rounded-lg border ${
                        isPayment
                          ? 'border-[#BCEAD5] bg-[#E8F7F0] text-[#009B52]'
                          : isCash
                            ? 'border-[#0A1E3F]/10 bg-[#F4F7FB] text-[#009B52]'
                            : 'border-[#FDE68A] bg-[#FFF9EB] text-[#D97706]'
                      }`}
                    >
                      {isPayment ? (
                        <ArrowDownLeft strokeWidth={1.85} className="h-[15px] w-[15px]" />
                      ) : isCash ? (
                        <Banknote strokeWidth={1.85} className="h-[15px] w-[15px]" />
                      ) : (
                        <ArrowUpRight strokeWidth={1.85} className="h-[15px] w-[15px]" />
                      )}
                    </div>

                    <div className="min-w-0">
                      <div className="flex flex-wrap items-center gap-2">
                        <span className="truncate text-[14px] font-semibold text-[#0A1E3F]">
                          {tx.customer_name}
                        </span>
                        <span
                          className={`rounded-md px-2 py-0.5 text-[11px] font-medium ${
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
                          <span className="rounded-md border border-[#0A1E3F]/10 bg-[#F4F7FB] px-1.5 py-0.5 font-mono text-[10.5px] text-[#4E607A]">
                            {tx.tid}
                          </span>
                        )}
                      </div>

                      <div className="mt-0.5 text-[12.5px] text-[#526580]">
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
                        className="rounded-md bg-[#F4F7FB] px-2 py-0.5 text-[11px] font-medium text-[#64748B] tabular-nums"
                      >
                        {t.moreCount(extraItemsCount)}
                      </span>
                    )}
                    <div className="text-end">
                      <CurrencyAmount
                        amount={tx.amount_pkr}
                        prefix={isPayment ? '+' : ''}
                        className={`text-[14.5px] font-semibold ${
                          isPayment || isCash ? 'text-[#009B52]' : 'text-[#0A1E3F]'
                        }`}
                        rsClassName={
                          isPayment || isCash
                            ? 'text-[11.5px] font-medium text-[#009B52]/75 mr-0.5'
                            : 'text-[11.5px] font-medium text-[#64748B] mr-0.5'
                        }
                      />
                      <p className="mt-0.5 text-[12.5px] text-[#526580] tabular-nums">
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
