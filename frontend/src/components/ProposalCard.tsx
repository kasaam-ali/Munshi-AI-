import React, { useState } from 'react';
import {
  ShieldAlert,
  AlertTriangle,
  CheckCircle2,
  Volume2,
  X,
  FileSpreadsheet,
  Cpu,
  UserCheck,
} from 'lucide-react';
import type { PendingEntryProposal, TransactionType } from '../types/api';
import { formatPKR } from '../lib/apiClient';
import { speakUrdu } from '../lib/speech';

export interface ProposalConfirmEdits {
  overrideLimit: boolean;
  customerName: string;
  amountPkr: number;
  txType: TransactionType;
}

interface ProposalCardProps {
  proposal: PendingEntryProposal;
  inspectorMode: boolean;
  isCommitting: boolean;
  onConfirm: (edits: ProposalConfirmEdits) => void;
  onDismiss: () => void;
}

export const ProposalCard: React.FC<ProposalCardProps> = ({
  proposal,
  inspectorMode,
  isCommitting,
  onConfirm,
  onDismiss,
}) => {
  const [overrideLimit, setOverrideLimit] = useState(false);
  const [editedCustomer, setEditedCustomer] = useState(proposal.customer_name);
  const [editedAmount, setEditedAmount] = useState<string>(
    proposal.amount_pkr > 0 ? String(proposal.amount_pkr) : ''
  );
  const [editedType, setEditedType] = useState<TransactionType>(proposal.type);

  const numericAmount = Math.max(0, Math.round(Number(editedAmount) || 0));
  const amountMissing = numericAmount <= 0;
  const isDuplicateBlocked = proposal.duplicate_tid_blocked;
  const needsOverride = !isDuplicateBlocked && (proposal.limit_exceeded || proposal.requires_human_override);
  const canConfirm = !isDuplicateBlocked && !amountMissing && (!needsOverride || overrideLimit) && !isCommitting;
  const hasArabicScript = /[\u0600-\u06FF]/.test(proposal.urdu_summary || '');

  const typeLabelMap: Record<string, { label: string; classes: string }> = {
    UDHAAR: { label: 'UDHAAR (Credit)', classes: 'bg-amber-100 text-amber-900 border-amber-300' },
    PAYMENT: { label: 'VASOOLI / PAYMENT', classes: 'bg-emerald-100 text-emerald-900 border-emerald-300' },
    CASH_SALE: { label: 'CASH SALE', classes: 'bg-sky-100 text-sky-900 border-sky-300' },
  };
  const typeMeta = typeLabelMap[proposal.type] ?? {
    label: proposal.type,
    classes: 'bg-slate-100 text-slate-800 border-slate-300',
  };

  return (
    <section
      aria-label="Human Gate Entry Review"
      className={`rounded-2xl border-2 bg-white p-5 shadow-lg transition-all ${
        isDuplicateBlocked
          ? 'border-[#DC2626] ring-4 ring-red-50'
          : needsOverride
            ? 'border-[#D97706] ring-4 ring-amber-50'
            : 'border-[#047857] ring-4 ring-emerald-50'
      }`}
    >
      {/* Header */}
      <div className="flex flex-wrap items-start justify-between gap-3 border-b border-slate-100 pb-4">
        <div className="flex items-center gap-2.5">
          {isDuplicateBlocked ? (
            <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-red-100 text-[#DC2626]">
              <ShieldAlert className="h-6 w-6" aria-hidden="true" />
            </div>
          ) : (
            <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-emerald-100 text-[#047857]">
              <UserCheck className="h-6 w-6" aria-hidden="true" />
            </div>
          )}
          <div>
            <h3 className="text-base font-extrabold text-slate-900">
              {isDuplicateBlocked ? 'Duplicate Receipt Alert — Blocked' : 'Munshi Entry Review (Confirm Karein)'}
            </h3>
            <p className="text-xs text-slate-500">
              Source: <span className="font-semibold text-slate-700">{proposal.source}</span>
              {proposal.transcript_or_summary ? ` • "${proposal.transcript_or_summary}"` : ''}
            </p>
          </div>
        </div>

        <button
          type="button"
          onClick={onDismiss}
          aria-label="Close proposal"
          className="rounded-lg p-1.5 text-slate-400 hover:bg-slate-100 hover:text-slate-600"
        >
          <X className="h-5 w-5" />
        </button>
      </div>

      {/* Duplicate TID Fraud Banner */}
      {isDuplicateBlocked && (
        <div
          role="alert"
          className="mt-4 rounded-xl border border-red-300 bg-red-50 p-4 text-red-900"
        >
          <div className="flex items-start gap-3">
            <ShieldAlert className="mt-0.5 h-5 w-5 shrink-0 text-[#DC2626]" aria-hidden="true" />
            <div>
              <p className="text-sm font-extrabold text-[#DC2626]">
                FRAUD GUARD: DUPLICATE TID DETECTED ({proposal.tid})
              </p>
              <p className="mt-1 text-sm text-red-800">
                {proposal.duplicate_tid_reason ||
                  'Yeh Easypaisa/JazzCash TID pehle hi khate mein darj ho chuka hai. Dobara entry block kar di gayi hai.'}
              </p>
            </div>
          </div>
        </div>
      )}

      {/* Credit Limit Exceeded Banner */}
      {needsOverride && (
        <div
          role="alert"
          className="mt-4 rounded-xl border border-amber-300 bg-amber-50 p-4 text-amber-950"
        >
          <div className="flex items-start gap-3">
            <AlertTriangle className="mt-0.5 h-5 w-5 shrink-0 text-[#D97706]" aria-hidden="true" />
            <div className="flex-1">
              <p className="text-sm font-extrabold text-amber-900">
                Credit Limit Exceeded! ({formatPKR(proposal.projected_balance_pkr)} &gt; Limit{' '}
                {formatPKR(proposal.credit_limit_pkr)})
              </p>
              <p className="mt-1 text-xs text-amber-800">
                {proposal.customer_name} ka mojooda balance {formatPKR(proposal.current_balance_pkr)} hai. Is entry ke baad{' '}
                {formatPKR(proposal.projected_balance_pkr)} ho jaye ga.
              </p>
              <label className="mt-3 flex cursor-pointer items-center gap-2.5 rounded-lg border border-amber-300 bg-white px-3 py-2 text-xs font-bold text-slate-900">
                <input
                  type="checkbox"
                  checked={overrideLimit}
                  onChange={(e) => setOverrideLimit(e.target.checked)}
                  className="h-4 w-4 rounded border-amber-400 text-[#D97706] focus:ring-[#D97706]"
                />
                <span>Override Credit Limit &amp; Allow Udhaar (Dukandar Approval)</span>
              </label>
            </div>
          </div>
        </div>
      )}

      {/* Structured Details Grid (Editable Human Gate) */}
      <div className="mt-4 grid grid-cols-1 gap-3 sm:grid-cols-3">
        <div className="rounded-xl border border-slate-200 bg-slate-50 p-3">
          <label className="text-xs font-medium text-slate-500" htmlFor="proposal-customer">
            Customer
          </label>
          <input
            id="proposal-customer"
            type="text"
            value={editedCustomer}
            onChange={(e) => setEditedCustomer(e.target.value)}
            disabled={isDuplicateBlocked}
            className="mt-1 w-full rounded-lg border border-slate-300 bg-white px-2.5 py-1.5 text-sm font-bold text-slate-900 focus:border-[#047857] focus:outline-none"
          />
          <span className="mt-1 inline-block text-[11px] font-medium text-slate-500">
            {proposal.matched_existing_customer ? 'Matched existing khata' : 'New customer (auto-create)'}
            {proposal.customer_ambiguous ? ' (Ambiguous match)' : ''}
          </span>
        </div>

        <div className="rounded-xl border border-slate-200 bg-slate-50 p-3">
          <label className="text-xs font-medium text-slate-500" htmlFor="proposal-type">
            Transaction Type
          </label>
          <div className="mt-1">
            <select
              id="proposal-type"
              value={editedType}
              onChange={(e) => setEditedType(e.target.value as TransactionType)}
              disabled={isDuplicateBlocked}
              className={`w-full rounded-lg border px-2.5 py-1.5 text-xs font-bold focus:outline-none ${typeMeta.classes}`}
            >
              <option value="UDHAAR">UDHAAR (Credit)</option>
              <option value="PAYMENT">VASOOLI / PAYMENT</option>
              <option value="CASH_SALE">CASH SALE</option>
            </select>
          </div>
          {proposal.payment_method && (
            <span className="mt-1 block text-[11px] font-medium text-slate-500">
              Method: {proposal.payment_method}
              {proposal.tid ? ` • TID: ${proposal.tid}` : ''}
            </span>
          )}
        </div>

        <div
          className={`rounded-xl border p-3 ${
            amountMissing && !isDuplicateBlocked
              ? 'border-amber-400 bg-amber-50'
              : 'border-slate-200 bg-slate-50'
          }`}
        >
          <label className="text-xs font-medium text-slate-500" htmlFor="proposal-amount">
            Amount (Rs.) &amp; New Balance
          </label>
          <div className="mt-1 flex items-center gap-1.5">
            <span className="text-sm font-bold text-slate-500">Rs.</span>
            <input
              id="proposal-amount"
              type="number"
              min={1}
              placeholder="e.g. 1450"
              value={editedAmount}
              onChange={(e) => setEditedAmount(e.target.value)}
              disabled={isDuplicateBlocked}
              className="w-full rounded-lg border border-slate-300 bg-white px-2.5 py-1 text-base font-extrabold text-slate-900 focus:border-[#047857] focus:outline-none"
            />
          </div>
          {amountMissing && !isDuplicateBlocked ? (
            <span className="mt-1 block text-[11px] font-bold text-amber-800">
              Voice mein raqam nahi thi — Rs. darj karein
            </span>
          ) : (
            <span className="mt-1 block text-[11px] font-medium text-slate-600">
              {formatPKR(proposal.current_balance_pkr)} &rarr;{' '}
              <strong className={proposal.limit_exceeded ? 'text-[#DC2626]' : 'text-[#047857]'}>
                {formatPKR(
                  editedType === 'UDHAAR'
                    ? proposal.current_balance_pkr + numericAmount
                    : editedType === 'PAYMENT'
                      ? Math.max(0, proposal.current_balance_pkr - numericAmount)
                      : proposal.current_balance_pkr
                )}
              </strong>
            </span>
          )}
        </div>
      </div>

      {/* Items list */}
      {proposal.items && proposal.items.length > 0 && (
        <div className="mt-3 flex flex-wrap items-center gap-1.5">
          <span className="text-xs font-semibold text-slate-500 mr-1">Items:</span>
          {proposal.items.map((item, idx) => (
            <span
              key={`${item}-${idx}`}
              className="rounded-full border border-slate-200 bg-slate-100 px-2.5 py-0.5 text-xs font-semibold text-slate-700"
            >
              {item}
            </span>
          ))}
        </div>
      )}

      {/* Urdu Summary + Audio Button */}
      {proposal.urdu_summary && (
        <div className="mt-4 flex items-center justify-between gap-3 rounded-xl border border-emerald-100 bg-emerald-50/50 px-4 py-2.5">
          <p
            dir={hasArabicScript ? 'rtl' : 'ltr'}
            className={`${hasArabicScript ? 'urdu-text' : 'leading-relaxed'} text-sm sm:text-base text-slate-800`}
          >
            {proposal.urdu_summary}
          </p>
          <button
            type="button"
            onClick={() => void speakUrdu(proposal.urdu_summary)}
            aria-label="Listen to Urdu summary"
            className="shrink-0 rounded-lg bg-white p-2 text-[#047857] border border-emerald-200 shadow-sm hover:bg-emerald-50"
          >
            <Volume2 className="h-4 w-4" />
          </button>
        </div>
      )}

      {/* Judge / Loop Inspector Metadata */}
      {inspectorMode && (
        <div className="mt-4 rounded-xl border border-slate-800 bg-slate-900 p-3.5 text-xs text-slate-200">
          <div className="flex flex-wrap items-center justify-between gap-2 mb-2">
            <span className="inline-flex items-center gap-1.5 font-bold text-emerald-400">
              <Cpu className="h-3.5 w-3.5" aria-hidden="true" />
              INNER LOOP • Gemini Extraction + Deterministic Shell
            </span>
            <span className="rounded bg-slate-800 px-2 py-0.5 font-mono text-[11px] text-slate-300">
              Confidence: {Math.round((proposal.confidence ?? 0) * 100)}% • Proposal: {proposal.proposal_id}
            </span>
          </div>
          {proposal.deterministic_checks && proposal.deterministic_checks.length > 0 && (
            <div className="flex flex-wrap gap-1.5">
              {proposal.deterministic_checks.map((chk, idx) => (
                <span
                  key={idx}
                  className="rounded-md bg-slate-800 border border-slate-700 px-2 py-0.5 font-mono text-[11px] text-emerald-300"
                >
                  ✓ {chk}
                </span>
              ))}
            </div>
          )}
        </div>
      )}

      {/* Footer Actions */}
      <div className="mt-5 flex flex-wrap items-center justify-end gap-3">
        <button
          type="button"
          onClick={onDismiss}
          className="rounded-xl border border-slate-300 bg-white px-4 py-2.5 text-sm font-semibold text-slate-700 hover:bg-slate-50"
        >
          {isDuplicateBlocked ? 'Dismiss Blocked Alert' : 'Cancel'}
        </button>

        {!isDuplicateBlocked && (
          <button
            type="button"
            disabled={!canConfirm}
            onClick={() =>
              onConfirm({
                overrideLimit,
                customerName: editedCustomer.trim() || proposal.customer_name,
                amountPkr: numericAmount,
                txType: editedType,
              })
            }
            className="inline-flex items-center gap-2 rounded-xl bg-[#047857] px-5 py-2.5 text-sm font-bold text-white shadow-sm transition hover:bg-[#065F46] disabled:cursor-not-allowed disabled:opacity-50"
          >
            {isCommitting ? (
              <>
                <span className="h-4 w-4 animate-spin rounded-full border-2 border-white border-t-transparent" />
                <span>Syncing...</span>
              </>
            ) : (
              <>
                <CheckCircle2 className="h-4 w-4" aria-hidden="true" />
                <FileSpreadsheet className="h-4 w-4" aria-hidden="true" />
                <span>Confirm &amp; Sync to Google Sheet</span>
              </>
            )}
          </button>
        )}
      </div>
    </section>
  );
};
