import React from 'react';
import {
  Mic,
  ArrowUpRight,
  ArrowDownLeft,
  Banknote,
  ExternalLink,
} from 'lucide-react';
import type { DashboardResponse } from '../types/api';
import { formatPKR } from '../lib/apiClient';

interface HomePageProps {
  dashboard: DashboardResponse;
  inspectorMode: boolean;
  onRefreshDashboard: () => Promise<void>;
  onGoToEntry?: () => void;
}

export const HomePage: React.FC<HomePageProps> = ({
  dashboard,
  onGoToEntry,
}) => {
  const { kpis, recent_transactions, sheet_url } = dashboard;

  return (
    <div className="space-y-6">
      {/* Page Header */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-2xl font-semibold tracking-[-0.02em] text-[#141413]">
            Aaj Ka Khata
          </h1>
          <p className="mt-0.5 text-sm text-[#6B6860]">
            Rozana sale, vasooli, aur udhaar ka live hisaab.
          </p>
        </div>

        <div className="flex items-center gap-2">
          {sheet_url && (
            <a
              href={sheet_url}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center gap-1.5 rounded-lg border border-[#E5E2D9] bg-[#FFFFFF] px-3 py-2 text-xs font-medium text-[#141413] transition-colors hover:bg-[#FAF9F5]"
            >
              <span>Open Live Sheet</span>
              <ExternalLink strokeWidth={1.75} className="h-3.5 w-3.5 text-[#6B6860]" />
            </a>
          )}
          {onGoToEntry && (
            <button
              type="button"
              onClick={onGoToEntry}
              className="inline-flex items-center gap-1.5 rounded-lg bg-[#141413] px-3.5 py-2 text-xs font-medium text-[#FFFFFF] transition-colors hover:bg-[#2A2927]"
            >
              <Mic strokeWidth={1.75} className="h-3.5 w-3.5" aria-hidden="true" />
              <span>New Entry (Bol Kar / Scan)</span>
            </button>
          )}
        </div>
      </div>

      {/* 3 Separate KPI Cards */}
      <section
        aria-label="Today's Khata KPIs"
        className="grid grid-cols-1 gap-4 md:grid-cols-3"
      >
        <div className="rounded-xl border border-[#E5E2D9] bg-[#FFFFFF] p-5 shadow-[0_1px_2px_rgba(0,0,0,0.04)]">
          <div className="flex items-center justify-between gap-2">
            <span className="text-[11px] font-medium uppercase tracking-[0.06em] text-[#6B6860]">
              Total Lena Hai
            </span>
            {kpis.overdue_count > 0 && (
              <span className="rounded-md bg-[#FDF2F2] px-2 py-0.5 text-[11px] font-medium text-[#C81E1E] tabular-nums">
                {kpis.overdue_count} overdue
              </span>
            )}
          </div>
          <p className="mt-2 text-3xl font-semibold tracking-[-0.03em] text-[#141413] tabular-nums">
            {formatPKR(kpis.total_lena_hai_pkr)}
          </p>
          <p className="mt-1 text-xs text-[#6B6860] tabular-nums">
            Across {kpis.total_customers} active customers
          </p>
        </div>

        <div className="rounded-xl border border-[#E5E2D9] bg-[#FFFFFF] p-5 shadow-[0_1px_2px_rgba(0,0,0,0.04)]">
          <span className="text-[11px] font-medium uppercase tracking-[0.06em] text-[#6B6860]">
            Aaj Ki Sale
          </span>
          <p className="mt-2 text-3xl font-semibold tracking-[-0.03em] text-[#0F6E4F] tabular-nums">
            {formatPKR(kpis.aaj_ki_sale_pkr)}
          </p>
          <p className="mt-1 text-xs text-[#6B6860]">
            Cash + Udhaar total business
          </p>
        </div>

        <div className="rounded-xl border border-[#E5E2D9] bg-[#FFFFFF] p-5 shadow-[0_1px_2px_rgba(0,0,0,0.04)]">
          <span className="text-[11px] font-medium uppercase tracking-[0.06em] text-[#6B6860]">
            Cash vs Udhaar (Aaj)
          </span>
          <div className="mt-2.5 flex items-baseline gap-4">
            <div>
              <span className="block text-[11px] text-[#6B6860]">Cash In</span>
              <span className="text-xl font-semibold tracking-[-0.02em] text-[#0F6E4F] tabular-nums">
                {formatPKR(kpis.aaj_cash_in_pkr)}
              </span>
            </div>
            <div className="h-7 w-px bg-[#E5E2D9]" />
            <div>
              <span className="block text-[11px] text-[#6B6860]">Udhaar Out</span>
              <span className="text-xl font-semibold tracking-[-0.02em] text-[#B45309] tabular-nums">
                {formatPKR(kpis.aaj_udhaar_out_pkr)}
              </span>
            </div>
          </div>
        </div>
      </section>

      {/* Full Recent Ledger */}
      <section
        aria-label="Recent Transactions"
        className="rounded-xl border border-[#E5E2D9] bg-[#FFFFFF] shadow-[0_1px_2px_rgba(0,0,0,0.04)] overflow-hidden"
      >
        <div className="flex items-center justify-between border-b border-[#E5E2D9] bg-[#FAF9F5] px-5 py-3.5">
          <h2 className="text-sm font-semibold tracking-[-0.01em] text-[#141413]">
            Recent Ledger
          </h2>
          <span className="font-mono text-[11px] text-[#6B6860] tabular-nums">
            {recent_transactions.length} entries
          </span>
        </div>

        {recent_transactions.length === 0 ? (
          <p className="py-12 text-center text-sm text-[#6B6860]">
            Abhi koi transaction nahi hai.
          </p>
        ) : (
          <div className="divide-y divide-[#E5E2D9]">
            {recent_transactions.map((tx) => {
              const isPayment = tx.type === 'PAYMENT';
              const isCash = tx.type === 'CASH_SALE';
              return (
                <div
                  key={tx.tx_id}
                  className="flex items-center justify-between gap-3 px-5 py-3.5 transition-colors hover:bg-[#FAF9F5]"
                >
                  <div className="flex items-center gap-3 min-w-0">
                    <div
                      className={`flex h-8 w-8 shrink-0 items-center justify-center rounded-lg border ${
                        isPayment
                          ? 'border-[#0F6E4F]/20 bg-[#E7F5EF] text-[#0F6E4F]'
                          : isCash
                            ? 'border-[#E5E2D9] bg-[#FAF9F5] text-[#0F6E4F]'
                            : 'border-[#B45309]/20 bg-[#FEF7E6] text-[#B45309]'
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
                      <div className="flex flex-wrap items-center gap-1.5">
                        <span className="truncate text-sm font-medium text-[#141413]">
                          {tx.customer_name}
                        </span>
                        <span
                          className={`rounded px-1.5 py-0.5 text-[10px] font-medium ${
                            isPayment
                              ? 'bg-[#E7F5EF] text-[#0F6E4F]'
                              : isCash
                                ? 'bg-[#FAF9F5] text-[#6B6860] border border-[#E5E2D9]'
                                : 'bg-[#FEF7E6] text-[#B45309]'
                          }`}
                        >
                          {tx.type}
                        </span>
                        {tx.tid && (
                          <span className="rounded border border-[#E5E2D9] bg-[#FAF9F5] px-1.5 py-0.5 font-mono text-[10px] text-[#6B6860]">
                            {tx.tid}
                          </span>
                        )}
                      </div>
                      <p className="mt-0.5 truncate text-xs text-[#6B6860] tabular-nums">
                        {tx.items?.length ? tx.items.join(', ') : tx.payment_method || 'Khata entry'}
                        {tx.created_at
                          ? ` · ${new Date(tx.created_at).toLocaleString('en-PK', {
                              dateStyle: 'medium',
                              timeStyle: 'short',
                            })}`
                          : ''}
                      </p>
                    </div>
                  </div>

                  <div className="shrink-0 text-right">
                    <p
                      className={`text-sm font-semibold tabular-nums ${
                        isPayment || isCash ? 'text-[#0F6E4F]' : 'text-[#141413]'
                      }`}
                    >
                      {isPayment ? '+' : ''}
                      {formatPKR(tx.amount_pkr)}
                    </p>
                    {typeof tx.balance_after_pkr === 'number' && (
                      <p className="text-[11px] text-[#6B6860] tabular-nums">
                        Bal {formatPKR(tx.balance_after_pkr)}
                      </p>
                    )}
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
