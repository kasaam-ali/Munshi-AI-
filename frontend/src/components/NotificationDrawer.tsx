import React, { useMemo, useState } from 'react';
import {
  X,
  Bell,
  Moon,
  Package,
  AlertTriangle,
  CheckCircle2,
  ArrowRight,
  ExternalLink,
  CheckCheck,
} from 'lucide-react';
import type { DashboardResponse, TabId } from '../types/api';
import { formatPKR } from '../lib/apiClient';

interface NotificationDrawerProps {
  isOpen: boolean;
  onClose: () => void;
  dashboard: DashboardResponse | null;
  readIds: string[];
  onMarkAllRead: (ids: string[]) => void;
  onMarkRead: (id: string) => void;
  onNavigate: (tab: TabId) => void;
}

export interface MunshiNotification {
  id: string;
  category: 'closing' | 'stock' | 'vasooli' | 'system';
  severity: 'urgent' | 'warning' | 'info' | 'success';
  title: string;
  detail: string;
  meta: string;
  targetTab: TabId;
  actionLabel: string;
  externalUrl?: string;
  externalLabel?: string;
}

export function buildNotifications(dashboard: DashboardResponse | null): MunshiNotification[] {
  if (!dashboard) return [];
  const items: MunshiNotification[] = [];

  // 1. 10:00 PM Nightly Closing notification
  if (dashboard.latest_daily_closing) {
    const c = dashboard.latest_daily_closing;
    items.push({
      id: `closing_${c.closing_id}`,
      category: 'closing',
      severity: 'success',
      title: 'Raat 10 Baje Closing Complete',
      detail: `Aaj ki sale ${formatPKR(c.total_sale_pkr)} • Cash ${formatPKR(c.cash_in_pkr)} • Udhaar ${formatPKR(c.udhaar_out_pkr)}.`,
      meta: `${c.date_str} • 10:00 PM Loop`,
      targetTab: 'closing',
      actionLabel: 'View Closing Brief',
    });
  } else {
    items.push({
      id: 'closing_pending_today',
      category: 'closing',
      severity: 'warning',
      title: '10:00 PM Nightly Closing Pending',
      detail: `Aaj ki ${formatPKR(dashboard.kpis.aaj_ki_sale_pkr)} sale aur cash/udhaar hisaab close karna baqi hai.`,
      meta: 'Scheduled • 10:00 PM PKT',
      targetTab: 'closing',
      actionLabel: 'Run 10 PM Closing',
    });
  }

  // 2. Fast-Moving Stock / Restock Radar notifications
  const restockAlerts = dashboard.latest_weekly_pulse?.restock_alerts ?? [];
  if (restockAlerts.length > 0) {
    restockAlerts.forEach((alert) => {
      items.push({
        id: `stock_${alert.item_name.toLowerCase().replace(/\s+/g, '_')}`,
        category: 'stock',
        severity: alert.urgency === 'RESTOCK_URGENT' ? 'urgent' : 'warning',
        title: `Stock Alert: ${alert.item_name}`,
        detail: `${alert.total_units_7d}x sold (7d) · +${alert.spike_pct}% demand spike. Order ${alert.recommended_order_qty}.`,
        meta: alert.urgency === 'RESTOCK_URGENT' ? 'RESTOCK URGENT' : 'FAST MOVING',
        targetTab: 'weekly',
        actionLabel: 'Open Stock Radar',
        externalUrl: alert.whatsapp_supplier_url,
        externalLabel: 'Order WhatsApp',
      });
    });
  } else {
    items.push({
      id: 'stock_radar_check',
      category: 'stock',
      severity: 'warning',
      title: 'Stock Restock Radar Check Ready',
      detail: 'Cheeni aur Cooking Oil ki 48-hour demand spike check karne ke liye Weekly Stock Audit chalayein.',
      meta: 'Outer Loop • Stock Radar',
      targetTab: 'weekly',
      actionLabel: 'Run Stock Radar',
    });
  }

  // 3. Overdue & Credit Limit notifications
  dashboard.customers
    .filter(
      (c) =>
        c.days_overdue >= 7 ||
        (c.credit_limit_pkr > 0 && c.balance_pkr > c.credit_limit_pkr)
    )
    .forEach((c) => {
      const limitBreached = c.credit_limit_pkr > 0 && c.balance_pkr > c.credit_limit_pkr;
      items.push({
        id: `vasooli_${c.customer_id}`,
        category: 'vasooli',
        severity: limitBreached ? 'urgent' : 'warning',
        title: limitBreached
          ? `Credit Limit Breach: ${c.name}`
          : `Overdue Vasooli: ${c.name}`,
        detail: `Balance ${formatPKR(c.balance_pkr)} (Limit ${formatPKR(c.credit_limit_pkr)}) · ${c.days_overdue}d overdue.`,
        meta: c.phone,
        targetTab: 'customers',
        actionLabel: 'Manage Customer',
        externalUrl: c.whatsapp_vasooli_url,
        externalLabel: 'WhatsApp Reminder',
      });
    });

  // 4. Google Sheets Live Sync status
  items.push({
    id: `sync_${dashboard.sheets_connected ? 'live' : 'local'}`,
    category: 'system',
    severity: dashboard.sheets_connected ? 'info' : 'warning',
    title: dashboard.sheets_connected ? 'Google Sheets Live Sync Active' : 'Local Khata DB Mode',
    detail: dashboard.sheets_connected
      ? 'Har confirmed entry aur 10 PM closing real-time Google Sheet mein sync ho rahi hai.'
      : 'Google Sheet credentials unset — entries local JSON khata mein save ho rahi hain.',
    meta: 'System Status',
    targetTab: 'home',
    actionLabel: 'Go to Khata',
    externalUrl: dashboard.sheet_url ?? undefined,
    externalLabel: dashboard.sheet_url ? 'Open Sheet' : undefined,
  });

  return items;
}

export const NotificationDrawer: React.FC<NotificationDrawerProps> = ({
  isOpen,
  onClose,
  dashboard,
  readIds,
  onMarkAllRead,
  onMarkRead,
  onNavigate,
}) => {
  const [filter, setFilter] = useState<'all' | 'stock' | 'closing' | 'vasooli'>('all');

  const notifications = useMemo(() => buildNotifications(dashboard), [dashboard]);
  const unreadCount = useMemo(
    () => notifications.filter((n) => !readIds.includes(n.id)).length,
    [notifications, readIds]
  );

  const visible = useMemo(() => {
    if (filter === 'all') return notifications;
    return notifications.filter((n) => n.category === filter);
  }, [notifications, filter]);

  if (!isOpen) return null;

  const getIcon = (cat: MunshiNotification['category'], sev: MunshiNotification['severity']) => {
    const colorClass =
      sev === 'urgent'
        ? 'text-[#C81E1E] bg-[#FDF2F2] border-[#C81E1E]/20'
        : sev === 'warning'
          ? 'text-[#B45309] bg-[#FEF7E6] border-[#B45309]/20'
          : sev === 'success'
            ? 'text-[#0F6E4F] bg-[#E7F5EF] border-[#0F6E4F]/20'
            : 'text-[#0F6E4F] bg-[#FAF9F5] border-[#E5E2D9]';

    const IconComp =
      cat === 'stock'
        ? Package
        : cat === 'closing'
          ? Moon
          : cat === 'vasooli'
            ? AlertTriangle
            : CheckCircle2;

    return (
      <div className={`flex h-8 w-8 shrink-0 items-center justify-center rounded-lg border ${colorClass}`}>
        <IconComp strokeWidth={1.75} className="h-4 w-4" aria-hidden="true" />
      </div>
    );
  };

  return (
    <div className="fixed inset-0 z-50 flex justify-end">
      {/* Backdrop */}
      <div
        className="fixed inset-0 bg-[#141413]/25 transition-opacity"
        onClick={onClose}
        aria-hidden="true"
      />

      {/* Side Panel */}
      <aside
        role="dialog"
        aria-label="MunshiAI Notifications"
        className="relative z-10 flex h-full w-full max-w-md flex-col border-l border-[#E5E2D9] bg-[#FFFFFF]"
      >
        {/* Header */}
        <div className="flex items-center justify-between border-b border-[#E5E2D9] bg-[#FAF9F5] px-5 py-4">
          <div className="flex items-center gap-2.5">
            <Bell strokeWidth={1.75} className="h-4 w-4 text-[#141413]" aria-hidden="true" />
            <h2 className="text-sm font-semibold tracking-[-0.01em] text-[#141413]">
              Munshi Alerts &amp; Schedule
            </h2>
            {unreadCount > 0 && (
              <span className="rounded-full bg-[#C81E1E] px-2 py-0.5 font-mono text-[11px] font-medium text-[#FFFFFF] tabular-nums">
                {unreadCount}
              </span>
            )}
          </div>

          <div className="flex items-center gap-1.5">
            {unreadCount > 0 && (
              <button
                type="button"
                onClick={() => onMarkAllRead(notifications.map((n) => n.id))}
                className="inline-flex items-center gap-1 rounded-lg border border-[#E5E2D9] bg-[#FFFFFF] px-2.5 py-1 text-[11px] font-medium text-[#6B6860] hover:text-[#141413]"
              >
                <CheckCheck strokeWidth={1.75} className="h-3.5 w-3.5" aria-hidden="true" />
                <span>Mark read</span>
              </button>
            )}
            <button
              type="button"
              onClick={onClose}
              aria-label="Close notifications"
              className="rounded-lg p-1.5 text-[#6B6860] hover:bg-[#EFECE4] hover:text-[#141413]"
            >
              <X strokeWidth={1.75} className="h-4 w-4" />
            </button>
          </div>
        </div>

        {/* Category Filter Tabs */}
        <div className="flex items-center gap-1.5 border-b border-[#E5E2D9] px-5 py-2.5">
          {(
            [
              { id: 'all', label: 'All' },
              { id: 'stock', label: 'Stock' },
              { id: 'closing', label: '10 PM' },
              { id: 'vasooli', label: 'Vasooli' },
            ] as const
          ).map((tab) => (
            <button
              key={tab.id}
              type="button"
              onClick={() => setFilter(tab.id)}
              className={`rounded-lg px-2.5 py-1 text-xs font-medium transition-colors ${
                filter === tab.id
                  ? 'bg-[#141413] text-[#FFFFFF]'
                  : 'bg-[#FAF9F5] text-[#6B6860] hover:text-[#141413]'
              }`}
            >
              {tab.label}
            </button>
          ))}
        </div>

        {/* Notification List */}
        <div className="flex-1 overflow-y-auto divide-y divide-[#E5E2D9]">
          {visible.length === 0 ? (
            <div className="px-5 py-12 text-center text-sm text-[#6B6860]">
              Is category mein koi alert nahi hai.
            </div>
          ) : (
            visible.map((item) => {
              const isUnread = !readIds.includes(item.id);
              return (
                <div
                  key={item.id}
                  onClick={() => onMarkRead(item.id)}
                  className={`px-5 py-4 transition-colors ${
                    isUnread ? 'bg-[#FFFFFF]' : 'bg-[#FAF9F5]/60'
                  }`}
                >
                  <div className="flex items-start gap-3">
                    {getIcon(item.category, item.severity)}
                    <div className="min-w-0 flex-1">
                      <div className="flex items-center justify-between gap-2">
                        <p className="text-xs font-semibold text-[#141413]">
                          {item.title}
                        </p>
                        {isUnread && (
                          <span
                            className="h-2 w-2 shrink-0 rounded-full bg-[#0F6E4F]"
                            title="Unread"
                          />
                        )}
                      </div>
                      <p className="mt-1 text-xs leading-relaxed text-[#6B6860] tabular-nums">
                        {item.detail}
                      </p>
                      <div className="mt-2.5 flex flex-wrap items-center justify-between gap-2">
                        <span className="font-mono text-[10px] uppercase tracking-[0.04em] text-[#6B6860]">
                          {item.meta}
                        </span>
                        <div className="flex items-center gap-2">
                          {item.externalUrl && item.externalLabel && (
                            <a
                              href={item.externalUrl}
                              target="_blank"
                              rel="noopener noreferrer"
                              className="inline-flex items-center gap-1 rounded-md border border-[#E5E2D9] bg-[#FFFFFF] px-2 py-1 text-[11px] font-medium text-[#0F6E4F] hover:bg-[#E7F5EF]"
                            >
                              <span>{item.externalLabel}</span>
                              <ExternalLink strokeWidth={1.75} className="h-3 w-3" />
                            </a>
                          )}
                          <button
                            type="button"
                            onClick={() => {
                              onMarkRead(item.id);
                              onNavigate(item.targetTab);
                              onClose();
                            }}
                            className="inline-flex items-center gap-1 rounded-md border border-[#E5E2D9] bg-[#FAF9F5] px-2 py-1 text-[11px] font-medium text-[#141413] hover:bg-[#EFECE4]"
                          >
                            <span>{item.actionLabel}</span>
                            <ArrowRight strokeWidth={1.75} className="h-3 w-3" />
                          </button>
                        </div>
                      </div>
                    </div>
                  </div>
                </div>
              );
            })
          )}
        </div>
      </aside>
    </div>
  );
};
