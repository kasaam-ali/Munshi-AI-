import React, { useMemo, useState } from 'react';
import {
  Search,
  MessageCircle,
  ShieldAlert,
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

    // Reduce limit by 20% (rounded to nearest 500) or at least 500 PKR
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
    <div className="space-y-5">
      {/* Header + Search */}
      <div className="flex flex-wrap items-center justify-between gap-4 rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
        <div>
          <h1 className="text-xl font-extrabold text-slate-900">
            Customers &amp; Vasooli Khata
          </h1>
          <p className="mt-0.5 text-sm text-slate-500">
            Credit limits check karein aur 1-tap WhatsApp Vasooli reminder bhejein.
          </p>
        </div>

        <div className="relative w-full sm:w-72">
          <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
          <input
            type="search"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Naam ya phone se talaash karein..."
            aria-label="Search customers"
            className="w-full rounded-xl border border-slate-200 bg-slate-50 py-2 pl-9 pr-3 text-sm text-slate-900 placeholder:text-slate-400 focus:border-[#047857] focus:bg-white focus:outline-none"
          />
        </div>
      </div>

      {toast && (
        <div
          role="status"
          className={`flex items-center gap-2 rounded-xl border px-4 py-3 text-sm font-semibold ${
            toast.type === 'ok'
              ? 'border-emerald-200 bg-emerald-50 text-[#047857]'
              : 'border-red-200 bg-red-50 text-[#DC2626]'
          }`}
        >
          {toast.type === 'ok' ? (
            <CheckCircle2 className="h-4 w-4 shrink-0" />
          ) : (
            <AlertCircle className="h-4 w-4 shrink-0" />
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

      {/* Customer Cards */}
      <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
        {filteredCustomers.map((c) => {
          const isOverdue = c.days_overdue > 0;
          const hasLimit = c.credit_limit_pkr > 0;
          const pct = hasLimit ? Math.min(100, Math.round((c.balance_pkr / c.credit_limit_pkr) * 100)) : 0;
          const overLimit = hasLimit && c.balance_pkr > c.credit_limit_pkr;
          const nearLimit = hasLimit && !overLimit && pct >= 80;

          const barColor = overLimit
            ? 'bg-[#DC2626]'
            : nearLimit
              ? 'bg-[#D97706]'
              : 'bg-[#047857]';

          const waUrl =
            c.whatsapp_vasooli_url ||
            buildVasooliWhatsAppUrl(c.name, c.phone, c.balance_pkr);

          return (
            <article
              key={c.customer_id}
              className={`rounded-2xl border bg-white p-5 shadow-sm transition ${
                overLimit || isOverdue ? 'border-red-200' : 'border-slate-200'
              }`}
            >
              <div className="flex items-start justify-between gap-3">
                <div>
                  <div className="flex flex-wrap items-center gap-2">
                    <h2 className="text-base font-extrabold text-slate-900">{c.name}</h2>
                    {isOverdue && (
                      <span className="inline-flex items-center gap-1 rounded-full bg-red-50 px-2.5 py-0.5 text-xs font-bold text-[#DC2626] border border-red-200">
                        <ShieldAlert className="h-3 w-3" />
                        {c.days_overdue} days overdue
                      </span>
                    )}
                    {overLimit && (
                      <span className="rounded-full bg-amber-50 px-2 py-0.5 text-[11px] font-bold text-[#D97706] border border-amber-200">
                        Limit Breached
                      </span>
                    )}
                  </div>
                  <p className="mt-0.5 text-xs font-medium text-slate-500">{c.phone}</p>
                </div>

                <div className="text-right">
                  <span className="block text-[11px] font-semibold text-slate-400">
                    Lena Hai
                  </span>
                  <span
                    className={`text-xl font-extrabold ${
                      c.balance_pkr > 0 ? 'text-slate-900' : 'text-[#047857]'
                    }`}
                  >
                    {formatPKR(c.balance_pkr)}
                  </span>
                </div>
              </div>

              {/* Credit Limit Progress Bar */}
              {hasLimit && (
                <div className="mt-4">
                  <div className="flex items-center justify-between text-xs font-semibold text-slate-600 mb-1.5">
                    <span>Credit Limit Usage</span>
                    <span>
                      {formatPKR(c.balance_pkr)} / {formatPKR(c.credit_limit_pkr)} ({pct}%)
                    </span>
                  </div>
                  <div className="h-2.5 w-full overflow-hidden rounded-full bg-slate-100">
                    <div
                      className={`h-full rounded-full transition-all ${barColor}`}
                      style={{ width: `${pct}%` }}
                    />
                  </div>
                </div>
              )}

              {/* Actions */}
              <div className="mt-4 flex flex-wrap items-center gap-2.5 pt-3 border-t border-slate-100">
                {c.balance_pkr > 0 && (
                  <a
                    href={waUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex flex-1 items-center justify-center gap-2 rounded-xl bg-[#047857] px-3.5 py-2 text-xs font-bold text-white shadow-sm transition hover:bg-[#065F46]"
                  >
                    <MessageCircle className="h-4 w-4" />
                    <span>WhatsApp Vasooli</span>
                  </a>
                )}

                {hasLimit && (
                  <button
                    type="button"
                    disabled={updatingId === c.customer_id}
                    onClick={() => void handleReduceLimit(c)}
                    className="inline-flex items-center justify-center gap-1.5 rounded-xl border border-amber-300 bg-amber-50 px-3.5 py-2 text-xs font-bold text-amber-900 transition hover:bg-amber-100 disabled:opacity-50"
                  >
                    <SlidersHorizontal className="h-3.5 w-3.5" />
                    <span>
                      {updatingId === c.customer_id ? 'Updating...' : 'Reduce Limit'}
                    </span>
                  </button>
                )}
              </div>
            </article>
          );
        })}
      </div>
    </div>
  );
};
