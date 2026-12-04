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
import { InspectorBanner } from '../components/InspectorBanner';

interface CustomersPageProps {
  dashboard: DashboardResponse;
  inspectorMode: boolean;
  onRefreshDashboard: () => Promise<void>;
}

export const CustomersPage: React.FC<CustomersPageProps> = ({
  dashboard,
  inspectorMode,
  onRefreshDashboard,
}) => {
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
        text: `${res.customer.name} ki credit limit ${formatPKR(newLimit)} kar di gayi.${
          res.sheets_synced ? ' (Google Sheet synced)' : ''
        }`,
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
    <div className="space-y-6">
      {/* Page Header */}
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-semibold tracking-[-0.02em] text-[#141413]">
            Customers &amp; Vasooli
          </h1>
          <p className="mt-0.5 text-sm text-[#6B6860]">
            Credit limits check karein aur 1-tap WhatsApp Vasooli reminder bhejein.
          </p>
        </div>

        <div className="relative w-full sm:w-72">
          <Search
            strokeWidth={1.75}
            className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-[#6B6860]"
          />
          <input
            type="search"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Naam ya phone se talaash karein..."
            aria-label="Search customers"
            className="w-full rounded-lg border border-[#E5E2D9] bg-[#FFFFFF] py-2 pl-9 pr-3 text-sm text-[#141413] placeholder:text-[#6B6860]/70 focus:border-[#0F6E4F] focus:outline-none"
          />
        </div>
      </div>

      {toast && (
        <div
          role="status"
          className={`flex items-center gap-2 rounded-xl border px-4 py-3 text-sm font-medium ${
            toast.type === 'ok'
              ? 'border-[#0F6E4F]/30 bg-[#E7F5EF] text-[#0F6E4F]'
              : 'border-[#C81E1E]/30 bg-[#FDF2F2] text-[#C81E1E]'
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
          title="Customer Risk & Deterministic Credit Limit Gate"
          checks={[
            'Exact Balance vs Credit Limit Ratio',
            'Overdue Days Counter',
            '1-Tap Human-Gated Limit Tightening',
          ]}
          sheetsSynced={dashboard.sheets_connected}
        />
      )}

      {/* Desktop Ledger Table */}
      <div className="hidden md:block overflow-hidden rounded-xl border border-[#E5E2D9] bg-[#FFFFFF] shadow-[0_1px_2px_rgba(0,0,0,0.04)]">
        <table className="w-full border-collapse text-left">
          <thead>
            <tr className="border-b border-[#E5E2D9] bg-[#FAF9F5] text-[11px] font-medium uppercase tracking-[0.06em] text-[#6B6860]">
              <th className="px-5 py-3">Customer</th>
              <th className="px-4 py-3">Status</th>
              <th className="px-4 py-3">Credit Utilization</th>
              <th className="px-4 py-3 text-right">Udhaar Balance</th>
              <th className="px-5 py-3 text-right">Actions</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-[#E5E2D9]">
            {filteredCustomers.length === 0 ? (
              <tr>
                <td colSpan={5} className="px-5 py-10 text-center text-sm text-[#6B6860]">
                  Koi customer nahi mila.
                </td>
              </tr>
            ) : (
              filteredCustomers.map((c) => {
                const isOverdue = c.days_overdue > 0;
                const hasLimit = c.credit_limit_pkr > 0;
                const pct = hasLimit
                  ? Math.min(100, Math.round((c.balance_pkr / c.credit_limit_pkr) * 100))
                  : 0;
                const overLimit = hasLimit && c.balance_pkr > c.credit_limit_pkr;
                const nearLimit = hasLimit && !overLimit && pct >= 80;

                const barColor = overLimit
                  ? 'bg-[#C81E1E]'
                  : nearLimit
                    ? 'bg-[#B45309]'
                    : 'bg-[#0F6E4F]';

                const waUrl =
                  c.whatsapp_vasooli_url ||
                  buildVasooliWhatsAppUrl(c.name, c.phone, c.balance_pkr);

                return (
                  <tr key={c.customer_id} className="transition-colors hover:bg-[#FAF9F5]">
                    <td className="px-5 py-3.5">
                      <p className="text-sm font-medium text-[#141413]">{c.name}</p>
                      <p className="mt-0.5 font-mono text-xs text-[#6B6860] tabular-nums">
                        {c.phone}
                      </p>
                    </td>

                    <td className="px-4 py-3.5">
                      <div className="flex flex-wrap gap-1.5">
                        {isOverdue && (
                          <span className="rounded-md bg-[#FDF2F2] px-2 py-0.5 text-[11px] font-medium text-[#C81E1E] tabular-nums">
                            {c.days_overdue}d overdue
                          </span>
                        )}
                        {overLimit && (
                          <span className="rounded-md bg-[#FEF7E6] px-2 py-0.5 text-[11px] font-medium text-[#B45309]">
                            Limit breached
                          </span>
                        )}
                        {!isOverdue && !overLimit && (
                          <span className="rounded-md bg-[#E7F5EF] px-2 py-0.5 text-[11px] font-medium text-[#0F6E4F]">
                            {c.balance_pkr > 0 ? 'Active' : 'Settled'}
                          </span>
                        )}
                      </div>
                    </td>

                    <td className="px-4 py-3.5 w-52">
                      {hasLimit ? (
                        <div>
                          <div className="flex items-center justify-between text-[11px] text-[#6B6860] tabular-nums mb-1.5">
                            <span>{pct}% used</span>
                            <span>Limit {formatPKR(c.credit_limit_pkr)}</span>
                          </div>
                          <div className="h-1 w-full overflow-hidden rounded-full bg-[#EFECE4]">
                            <div
                              className={`h-full rounded-full transition-all ${barColor}`}
                              style={{ width: `${pct}%` }}
                            />
                          </div>
                        </div>
                      ) : (
                        <span className="text-xs text-[#6B6860]">No limit set</span>
                      )}
                    </td>

                    <td className="px-4 py-3.5 text-right">
                      <span
                        className={`text-sm font-semibold tabular-nums ${
                          c.balance_pkr > 0 ? 'text-[#141413]' : 'text-[#0F6E4F]'
                        }`}
                      >
                        {formatPKR(c.balance_pkr)}
                      </span>
                    </td>

                    <td className="px-5 py-3.5">
                      <div className="flex items-center justify-end gap-2">
                        {c.balance_pkr > 0 && (
                          <a
                            href={waUrl}
                            target="_blank"
                            rel="noopener noreferrer"
                            className="inline-flex items-center gap-1.5 rounded-lg border border-[#0F6E4F]/30 bg-[#E7F5EF] px-2.5 py-1.5 text-xs font-medium text-[#0F6E4F] transition-colors hover:bg-[#0F6E4F] hover:text-[#FFFFFF]"
                          >
                            <MessageCircle strokeWidth={1.75} className="h-3.5 w-3.5" />
                            <span>WhatsApp</span>
                          </a>
                        )}
                        {hasLimit && (
                          <button
                            type="button"
                            disabled={updatingId === c.customer_id}
                            onClick={() => void handleReduceLimit(c)}
                            className="inline-flex items-center gap-1.5 rounded-lg border border-[#E5E2D9] bg-[#FFFFFF] px-2.5 py-1.5 text-xs font-medium text-[#141413] transition-colors hover:bg-[#FAF9F5] disabled:opacity-50"
                          >
                            <SlidersHorizontal strokeWidth={1.75} className="h-3.5 w-3.5 text-[#6B6860]" />
                            <span>
                              {updatingId === c.customer_id ? 'Updating...' : 'Adjust Limit'}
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
      <div className="md:hidden overflow-hidden rounded-xl border border-[#E5E2D9] bg-[#FFFFFF] divide-y divide-[#E5E2D9] shadow-[0_1px_2px_rgba(0,0,0,0.04)]">
        {filteredCustomers.length === 0 ? (
          <p className="px-4 py-10 text-center text-sm text-[#6B6860]">
            Koi customer nahi mila.
          </p>
        ) : (
          filteredCustomers.map((c) => {
            const isOverdue = c.days_overdue > 0;
            const hasLimit = c.credit_limit_pkr > 0;
            const pct = hasLimit
              ? Math.min(100, Math.round((c.balance_pkr / c.credit_limit_pkr) * 100))
              : 0;
            const overLimit = hasLimit && c.balance_pkr > c.credit_limit_pkr;
            const nearLimit = hasLimit && !overLimit && pct >= 80;

            const barColor = overLimit
              ? 'bg-[#C81E1E]'
              : nearLimit
                ? 'bg-[#B45309]'
                : 'bg-[#0F6E4F]';

            const waUrl =
              c.whatsapp_vasooli_url ||
              buildVasooliWhatsAppUrl(c.name, c.phone, c.balance_pkr);

            return (
              <article key={c.customer_id} className="p-4 space-y-3">
                <div className="flex items-start justify-between gap-3">
                  <div>
                    <div className="flex flex-wrap items-center gap-1.5">
                      <h2 className="text-sm font-semibold text-[#141413]">{c.name}</h2>
                      {isOverdue && (
                        <span className="rounded-md bg-[#FDF2F2] px-1.5 py-0.5 text-[10px] font-medium text-[#C81E1E] tabular-nums">
                          {c.days_overdue}d overdue
                        </span>
                      )}
                      {overLimit && (
                        <span className="rounded-md bg-[#FEF7E6] px-1.5 py-0.5 text-[10px] font-medium text-[#B45309]">
                          Limit breached
                        </span>
                      )}
                    </div>
                    <p className="mt-0.5 font-mono text-xs text-[#6B6860] tabular-nums">
                      {c.phone}
                    </p>
                  </div>

                  <div className="text-right">
                    <span className="block text-[10px] uppercase tracking-[0.06em] text-[#6B6860]">
                      Lena Hai
                    </span>
                    <span
                      className={`text-base font-semibold tabular-nums ${
                        c.balance_pkr > 0 ? 'text-[#141413]' : 'text-[#0F6E4F]'
                      }`}
                    >
                      {formatPKR(c.balance_pkr)}
                    </span>
                  </div>
                </div>

                {hasLimit && (
                  <div>
                    <div className="flex items-center justify-between text-[11px] text-[#6B6860] tabular-nums mb-1">
                      <span>Limit Usage</span>
                      <span>
                        {formatPKR(c.balance_pkr)} / {formatPKR(c.credit_limit_pkr)} ({pct}%)
                      </span>
                    </div>
                    <div className="h-1 w-full overflow-hidden rounded-full bg-[#EFECE4]">
                      <div
                        className={`h-full rounded-full transition-all ${barColor}`}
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
                      className="inline-flex flex-1 items-center justify-center gap-1.5 rounded-lg border border-[#0F6E4F]/30 bg-[#E7F5EF] px-3 py-1.5 text-xs font-medium text-[#0F6E4F]"
                    >
                      <MessageCircle strokeWidth={1.75} className="h-3.5 w-3.5" />
                      <span>WhatsApp</span>
                    </a>
                  )}
                  {hasLimit && (
                    <button
                      type="button"
                      disabled={updatingId === c.customer_id}
                      onClick={() => void handleReduceLimit(c)}
                      className="inline-flex items-center justify-center gap-1.5 rounded-lg border border-[#E5E2D9] bg-[#FFFFFF] px-3 py-1.5 text-xs font-medium text-[#141413] disabled:opacity-50"
                    >
                      <SlidersHorizontal strokeWidth={1.75} className="h-3.5 w-3.5 text-[#6B6860]" />
                      <span>
                        {updatingId === c.customer_id ? 'Updating...' : 'Adjust Limit'}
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
