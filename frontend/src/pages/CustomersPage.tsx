import React, { useMemo, useState } from 'react';
import {
  Search,
  MessageCircle,
  SlidersHorizontal,
  CheckCircle2,
  AlertCircle,
} from 'lucide-react';
import type { Customer, DashboardResponse } from '../types/api';
import { apiClient, buildVasooliWhatsAppUrl, formatPKR } from '../lib/apiClient';
import { useLanguage } from '../lib/i18n';
import { InspectorBanner } from '../components/InspectorBanner';
import { CurrencyAmount } from '../components/CurrencyAmount';

interface CustomersPageProps {
  dashboard: DashboardResponse;
  inspectorMode: boolean;
  onRefreshDashboard: () => Promise<void>;
}

function getInitials(name: string): string {
  const parts = name.trim().split(/\s+/).filter(Boolean);
  if (parts.length === 0) return 'M';
  if (parts.length === 1) return parts[0].slice(0, 2).toUpperCase();
  return `${parts[0][0]}${parts[1][0]}`.toUpperCase();
}

export const CustomersPage: React.FC<CustomersPageProps> = ({
  dashboard,
  inspectorMode,
  onRefreshDashboard,
}) => {
  const { t, isUrdu } = useLanguage();
  const [search, setSearch] = useState('');
  const [updatingId, setUpdatingId] = useState<string | null>(null);
  const [toast, setToast] = useState<{ type: 'ok' | 'err'; text: string } | null>(null);

  const filteredCustomers = useMemo(() => {
    const q = search.trim().toLowerCase();
    return dashboard.customers.filter((c) => {
      if (!q) return true;
      return c.name.toLowerCase().includes(q) || c.phone.toLowerCase().includes(q);
    });
  }, [dashboard.customers, search]);

  const handleReduceLimit = async (customer: Customer) => {
    setToast(null);
    const currentLimit = customer.credit_limit_pkr;
    if (currentLimit <= 0) return;

    const reduced = Math.max(0, Math.round((currentLimit * 0.8) / 500) * 500);
    const newLimit = reduced === currentLimit ? Math.max(0, currentLimit - 1000) : reduced;

    setUpdatingId(customer.customer_id);
    try {
      const res = await apiClient.updateCustomerLimit(customer.customer_id, newLimit);
      await onRefreshDashboard();
      setToast({
        type: 'ok',
        text: t.limitUpdatedToast(res.customer.name, formatPKR(newLimit), res.sheets_synced),
      });
    } catch (err) {
      setToast({
        type: 'err',
        text: err instanceof Error ? err.message : 'Limit update failed',
      });
    } finally {
      setUpdatingId(null);
    }
  };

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
            {t.customersTitle}
          </h1>
          <p className={`mt-1 text-[14px] leading-[1.45] font-normal text-[#4E607A] ${isUrdu ? 'urdu-text leading-[2.1]' : ''}`}>
            {t.customersSubtitle}
          </p>
        </div>

        <div className="relative w-full sm:w-72">
          <Search
            strokeWidth={1.75}
            className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-[#7E8FA6]"
          />
          <input
            type="search"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder={t.searchCustomersPlaceholder}
            aria-label="Search customers"
            className="w-full rounded-xl border border-[#0A1E3F]/15 bg-white py-2 pl-10 pr-3.5 text-sm text-[#0A1E3F] placeholder:text-[#7E8FA6] focus:border-[#009B52] focus:outline-none shadow-[0_1px_2px_rgba(10,30,63,0.04)]"
          />
        </div>
      </div>

      {toast && (
        <div
          role="status"
          className={`flex items-center gap-2 rounded-2xl border px-4 py-3 text-sm font-medium ${
            toast.type === 'ok'
              ? 'border-[#BCEAD5] bg-[#E8F7F0] text-[#009B52]'
              : 'border-[#FECACA] bg-[#FEF2F2] text-[#DC2626]'
          }`}
        >
          {toast.type === 'ok' ? (
            <CheckCircle2 strokeWidth={1.75} className="h-4 w-4 shrink-0" />
          ) : (
            <AlertCircle strokeWidth={1.75} className="h-4 w-4 shrink-0" />
          )}
          <span>{toast.text}</span>
        </div>
      )}

      {inspectorMode && (
        <InspectorBanner
          loopType="OUTER"
          title={t.customersLoopTitle}
          checks={[
            'Exact Balance vs Credit Limit Ratio',
            'Overdue Days Counter',
            '1-Tap Human-Gated Limit Tightening',
          ]}
          sheetsSynced={dashboard.sheets_connected}
        />
      )}

      {/* Desktop Mercury-Style Ledger Table */}
      <div className="hidden md:block overflow-hidden rounded-xl border border-[#0A1E3F]/[0.08] bg-white shadow-[0_1px_2px_rgba(10,30,63,0.04),0_12px_32px_-16px_rgba(10,30,63,0.08)]">
        <table className="w-full border-collapse text-left">
          <thead>
            <tr className="border-b border-[#0A1E3F]/[0.08] bg-[#F8FAFC] text-[11px] font-semibold uppercase tracking-[0.06em] text-[#526580]">
              <th className="px-5 py-3.5">{t.colCustomer}</th>
              <th className="px-4 py-3.5">{t.colStatus}</th>
              <th className="px-4 py-3.5">{t.colCreditUtil}</th>
              <th className="px-4 py-3.5 text-right">{t.colUdhaarBalance}</th>
              <th className="px-5 py-3.5 text-right">{t.colActions}</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-[#0A1E3F]/[0.07]">
            {filteredCustomers.length === 0 ? (
              <tr>
                <td colSpan={5} className="px-6 py-12 text-center text-sm text-[#4E607A]">
                  {t.noCustomerFound}
                </td>
              </tr>
            ) : (
              filteredCustomers.map((c) => {
                const isOverdue = c.days_overdue > 0;
                const hasLimit = c.credit_limit_pkr > 0;
                const rawPct = hasLimit
                  ? Math.round((c.balance_pkr / c.credit_limit_pkr) * 100)
                  : 0;
                const pct = Math.min(100, rawPct);
                const overLimit = hasLimit && rawPct > 95;
                const nearLimit = hasLimit && !overLimit && rawPct >= 70;

                const barColor = overLimit
                  ? 'bg-[#DC2626]'
                  : nearLimit
                    ? 'bg-[#D97706]'
                    : 'bg-[#009B52]';

                const waUrl =
                  c.whatsapp_vasooli_url ||
                  buildVasooliWhatsAppUrl(c.name, c.phone, c.balance_pkr);

                return (
                  <tr key={c.customer_id} className="transition-colors hover:bg-[#F8FAFC]">
                    <td className="px-5 py-3">
                      <div className="flex items-center gap-3">
                        <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-[#0A1E3F]/[0.07] text-xs font-bold text-[#0A1E3F]">
                          {getInitials(c.name)}
                        </div>
                        <div>
                          <p className="text-[14px] font-semibold text-[#0A1E3F]">{c.name}</p>
                          <p className="mt-0.5 font-mono text-[12.5px] text-[#526580] tabular-nums">
                            {c.phone}
                          </p>
                        </div>
                      </div>
                    </td>

                    <td className="px-4 py-4">
                      <div className="flex flex-wrap gap-1.5">
                        {isOverdue && (
                          <span className="rounded-md border border-[#FECACA] bg-[#FEF2F2] px-2 py-0.5 text-[11px] font-medium text-[#DC2626] tabular-nums">
                            {t.daysOverdueBadge(c.days_overdue)}
                          </span>
                        )}
                        {overLimit && (
                          <span className="rounded-md border border-[#FDE68A] bg-[#FFF9EB] px-2 py-0.5 text-[11px] font-medium text-[#D97706]">
                            {t.limitBreachedBadge}
                          </span>
                        )}
                        {!isOverdue && !overLimit && (
                          <span className="rounded-md border border-[#BCEAD5] bg-[#E8F7F0] px-2 py-0.5 text-[11px] font-medium text-[#009B52]">
                            {c.balance_pkr > 0 ? t.statusActive : t.statusSettled}
                          </span>
                        )}
                      </div>
                    </td>

                    <td className="w-52 px-4 py-4">
                      {hasLimit ? (
                        <div>
                          <div className="mb-1.5 flex items-center justify-between text-[11px] text-[#4E607A] tabular-nums">
                            <span>{t.pctUsed(rawPct)}</span>
                            <span>{t.limitLabel(formatPKR(c.credit_limit_pkr))}</span>
                          </div>
                          <div className="h-[5px] w-full overflow-hidden rounded-full bg-[#F4F7FB]">
                            <div
                              className={`h-full rounded-full transition-all duration-500 ${barColor}`}
                              style={{ width: `${pct}%` }}
                            />
                          </div>
                        </div>
                      ) : (
                        <span className="text-xs text-[#7E8FA6]">{t.noLimitSet}</span>
                      )}
                    </td>

                    <td className="px-4 py-4 text-right">
                      <CurrencyAmount
                        amount={c.balance_pkr}
                        className={`text-sm font-bold ${
                          c.balance_pkr > 0 ? 'text-[#0A1E3F]' : 'text-[#009B52]'
                        }`}
                      />
                    </td>

                    <td className="px-6 py-4">
                      <div className="flex items-center justify-end gap-2">
                        {c.balance_pkr > 0 && (
                          <a
                            href={waUrl}
                            target="_blank"
                            rel="noopener noreferrer"
                            className="inline-flex items-center gap-1.5 rounded-xl border border-[#BCEAD5] bg-white px-2.5 py-1.5 text-xs font-semibold text-[#009B52] transition-colors hover:bg-[#E8F7F0]"
                          >
                            <MessageCircle strokeWidth={1.75} className="h-3.5 w-3.5" />
                            <span>{t.whatsappBtn}</span>
                          </a>
                        )}
                        {hasLimit && (
                          <button
                            type="button"
                            disabled={updatingId === c.customer_id}
                            onClick={() => void handleReduceLimit(c)}
                            className="inline-flex items-center gap-1.5 rounded-xl px-2.5 py-1.5 text-xs font-medium text-[#4E607A] transition-colors hover:bg-[#0A1E3F]/5 hover:text-[#0A1E3F] disabled:opacity-50"
                          >
                            <SlidersHorizontal strokeWidth={1.75} className="h-3.5 w-3.5" />
                            <span>
                              {updatingId === c.customer_id ? t.updatingBtn : t.limitBtnShort}
                            </span>
                          </button>
                        )}
                      </div>
                    </td>
                  </tr>
                );
              })
            )}
          </tbody>
        </table>
      </div>

      {/* Mobile Ledger Rows */}
      <div className="md:hidden overflow-hidden rounded-2xl border border-[#0A1E3F]/[0.08] bg-white divide-y divide-[#0A1E3F]/[0.07] shadow-[0_1px_2px_rgba(10,30,63,0.04),0_12px_32px_-16px_rgba(10,30,63,0.08)]">
        {filteredCustomers.length === 0 ? (
          <p className="px-4 py-10 text-center text-sm text-[#4E607A]">
            {t.noCustomerFound}
          </p>
        ) : (
          filteredCustomers.map((c) => {
            const isOverdue = c.days_overdue > 0;
            const hasLimit = c.credit_limit_pkr > 0;
            const rawPct = hasLimit
              ? Math.round((c.balance_pkr / c.credit_limit_pkr) * 100)
              : 0;
            const pct = Math.min(100, rawPct);
            const overLimit = hasLimit && rawPct > 95;
            const nearLimit = hasLimit && !overLimit && rawPct >= 70;

            const barColor = overLimit
              ? 'bg-[#DC2626]'
              : nearLimit
                ? 'bg-[#D97706]'
                : 'bg-[#009B52]';

            const waUrl =
              c.whatsapp_vasooli_url ||
              buildVasooliWhatsAppUrl(c.name, c.phone, c.balance_pkr);

            return (
              <article key={c.customer_id} className="p-4 space-y-3">
                <div className="flex items-start justify-between gap-3">
                  <div className="flex items-center gap-2.5">
                    <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-[#0A1E3F]/[0.07] text-xs font-bold text-[#0A1E3F]">
                      {getInitials(c.name)}
                    </div>
                    <div>
                      <div className="flex flex-wrap items-center gap-1.5">
                        <h2 className="text-sm font-semibold text-[#0A1E3F]">{c.name}</h2>
                        {isOverdue && (
                          <span className="rounded-md bg-[#FEF2F2] px-1.5 py-0.5 text-[10px] font-medium text-[#DC2626] tabular-nums">
                            {t.daysOverdueBadge(c.days_overdue)}
                          </span>
                        )}
                        {overLimit && (
                          <span className="rounded-md bg-[#FFF9EB] px-1.5 py-0.5 text-[10px] font-medium text-[#D97706]">
                            {t.limitBreachedBadge}
                          </span>
                        )}
                      </div>
                      <p className="mt-0.5 font-mono text-xs text-[#7E8FA6] tabular-nums">
                        {c.phone}
                      </p>
                    </div>
                  </div>

                  <div className="text-right">
                    <span className="block text-[10px] font-semibold uppercase tracking-[0.06em] text-[#7E8FA6]">
                      {t.lenaHaiLabel}
                    </span>
                    <CurrencyAmount
                      amount={c.balance_pkr}
                      className={`text-base font-bold ${
                        c.balance_pkr > 0 ? 'text-[#0A1E3F]' : 'text-[#009B52]'
                      }`}
                    />
                  </div>
                </div>

                {hasLimit && (
                  <div>
                    <div className="mb-1 flex items-center justify-between text-[11px] text-[#4E607A] tabular-nums">
                      <span>{t.limitUsageLabel}</span>
                      <span>
                        {formatPKR(c.balance_pkr)} / {formatPKR(c.credit_limit_pkr)} ({rawPct}%)
                      </span>
                    </div>
                    <div className="h-[5px] w-full overflow-hidden rounded-full bg-[#F4F7FB]">
                      <div
                        className={`h-full rounded-full transition-all duration-500 ${barColor}`}
                        style={{ width: `${pct}%` }}
                      />
                    </div>
                  </div>
                )}

                <div className="flex flex-wrap items-center gap-2 pt-1">
                  {c.balance_pkr > 0 && (
                    <a
                      href={waUrl}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="inline-flex flex-1 items-center justify-center gap-1.5 rounded-xl border border-[#BCEAD5] bg-[#E8F7F0]/50 px-3 py-2 text-xs font-semibold text-[#009B52]"
                    >
                      <MessageCircle strokeWidth={1.75} className="h-3.5 w-3.5" />
                      <span>{t.whatsappBtn}</span>
                    </a>
                  )}
                  {hasLimit && (
                    <button
                      type="button"
                      disabled={updatingId === c.customer_id}
                      onClick={() => void handleReduceLimit(c)}
                      className="inline-flex items-center justify-center gap-1.5 rounded-xl border border-[#0A1E3F]/10 bg-white px-3 py-2 text-xs font-medium text-[#4E607A] disabled:opacity-50"
                    >
                      <SlidersHorizontal strokeWidth={1.75} className="h-3.5 w-3.5" />
                      <span>
                        {updatingId === c.customer_id ? t.updatingBtn : t.limitBtnShort}
                      </span>
                    </button>
                  )}
                </div>
              </article>
            );
          })
        )}
      </div>
    </div>
  );
};
