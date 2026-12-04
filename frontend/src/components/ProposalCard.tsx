import React, { useState } from 'react';
import {
  ShieldAlert,
  AlertTriangle,
  CheckCircle2,
  Volume2,
  X,
  Cpu,
  Check,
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
  const needsOverride =
    !isDuplicateBlocked && (proposal.limit_exceeded || proposal.requires_human_override);
  const canConfirm =
    !isDuplicateBlocked &&
    !amountMissing &&
    (!needsOverride || overrideLimit) &&
    !isCommitting;
  const hasArabicScript = /[\u0600-\u06FF]/.test(proposal.urdu_summary || '');

  const projectedBalance =
    editedType === 'UDHAAR'
      ? proposal.current_balance_pkr + numericAmount
      : editedType === 'PAYMENT'
        ? Math.max(0, proposal.current_balance_pkr - numericAmount)
        : proposal.current_balance_pkr;

  return (
    <section
      aria-label="Human Gate Entry Review"
      className={`rounded-xl border bg-[#FFFFFF] shadow-[0_1px_2px_rgba(0,0,0,0.04)] overflow-hidden ${
        isDuplicateBlocked
          ? 'border-[#C81E1E]'
          : needsOverride
            ? 'border-[#B45309]'
            : 'border-[#E5E2D9]'
      }`}
    >
      {/* Slip Header */}
      <div className="flex items-start justify-between gap-3 border-b border-[#E5E2D9] bg-[#FAF9F5] px-5 py-3.5">
        <div>
          <div className="flex items-center gap-2">
            <span
              className={`h-2 w-2 rounded-full ${
                isDuplicateBlocked
                  ? 'bg-[#C81E1E]'
                  : needsOverride
                    ? 'bg-[#B45309]'
                    : 'bg-[#0F6E4F]'
              }`}
            />
            <h3 className="text-sm font-semibold tracking-[-0.01em] text-[#141413]">
              {isDuplicateBlocked
                ? 'Duplicate Receipt Blocked'
                : 'Verification Slip — Confirm Entry'}
            </h3>
          </div>
          <p className="mt-0.5 text-xs text-[#6B6860]">
            Source: <span className="font-medium text-[#141413]">{proposal.source}</span>
            {proposal.transcript_or_summary ? ` — "${proposal.transcript_or_summary}"` : ''}
          </p>
        </div>

        <button
          type="button"
          onClick={onDismiss}
          aria-label="Close proposal"
          className="rounded-lg p-1 text-[#6B6860] transition-colors hover:bg-[#EFECE4] hover:text-[#141413]"
        >
          <X strokeWidth={1.75} className="h-4 w-4" />
        </button>
      </div>

      <div className="p-5 space-y-4">
        {/* Duplicate TID Fraud Banner */}
        {isDuplicateBlocked && (
          <div
            role="alert"
            className="rounded-lg border border-[#C81E1E]/30 bg-[#FDF2F2] p-3.5 text-[#C81E1E]"
          >
            <div className="flex items-start gap-2.5">
              <ShieldAlert strokeWidth={1.75} className="mt-0.5 h-4 w-4 shrink-0" aria-hidden="true" />
              <div>
                <p className="text-xs font-semibold uppercase tracking-wide">
                  Fraud Guard: Duplicate TID ({proposal.tid})
                </p>
                <p className="mt-1 text-xs text-[#141413]">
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
            className="rounded-lg border border-[#B45309]/30 bg-[#FEF7E6] p-3.5 text-[#141413]"
          >
            <div className="flex items-start gap-2.5">
              <AlertTriangle strokeWidth={1.75} className="mt-0.5 h-4 w-4 shrink-0 text-[#B45309]" aria-hidden="true" />
              <div className="flex-1">
                <p className="text-xs font-semibold text-[#B45309] tabular-nums">
                  Credit Limit Exceeded ({formatPKR(proposal.projected_balance_pkr)} &gt; Limit{' '}
                  {formatPKR(proposal.credit_limit_pkr)})
                </p>
                <p className="mt-1 text-xs text-[#6B6860] tabular-nums">
                  {proposal.customer_name} ka mojooda balance {formatPKR(proposal.current_balance_pkr)} hai. Is entry ke baad{' '}
                  {formatPKR(proposal.projected_balance_pkr)} ho jaye ga.
                </p>
                <label className="mt-2.5 flex cursor-pointer items-center gap-2 rounded-lg border border-[#B45309]/30 bg-[#FFFFFF] px-3 py-2 text-xs font-medium text-[#141413]">
                  <input
                    type="checkbox"
                    checked={overrideLimit}
                    onChange={(e) => setOverrideLimit(e.target.checked)}
                    className="h-3.5 w-3.5 rounded border-[#E5E2D9] accent-[#B45309]"
                  />
                  <span>Override Credit Limit &amp; Allow Udhaar</span>
                </label>
              </div>
            </div>
          </div>
        )}

        {/* Hairline Key-Value Verification Rows */}
        <div className="rounded-lg border border-[#E5E2D9] divide-y divide-[#E5E2D9]">
          {/* Customer Row */}
          <div className="flex flex-col gap-1.5 px-3.5 py-2.5 sm:flex-row sm:items-center sm:justify-between">
            <div>
              <label
                htmlFor="proposal-customer"
                className="text-[11px] font-medium uppercase tracking-[0.06em] text-[#6B6860]"
              >
                Customer
              </label>
              <p className="text-[11px] text-[#6B6860]">
                {proposal.matched_existing_customer ? 'Existing khata' : 'New customer'}
                {proposal.customer_ambiguous ? ' (ambiguous)' : ''}
              </p>
            </div>
            <input
              id="proposal-customer"
              type="text"
              value={editedCustomer}
              onChange={(e) => setEditedCustomer(e.target.value)}
              disabled={isDuplicateBlocked}
              className="w-full sm:w-56 rounded-lg border border-[#E5E2D9] bg-[#FAF9F5] px-2.5 py-1.5 text-sm font-medium text-[#141413] focus:border-[#0F6E4F] focus:bg-[#FFFFFF] focus:outline-none disabled:opacity-60"
            />
          </div>

          {/* Type & TID Row */}
          <div className="flex flex-col gap-1.5 px-3.5 py-2.5 sm:flex-row sm:items-center sm:justify-between">
            <div>
              <label
                htmlFor="proposal-type"
                className="text-[11px] font-medium uppercase tracking-[0.06em] text-[#6B6860]"
              >
                Entry Type
              </label>
              {(proposal.payment_method || proposal.tid) && (
                <div className="mt-0.5 flex flex-wrap items-center gap-1.5">
                  {proposal.payment_method && (
                    <span className="text-[11px] text-[#6B6860]">{proposal.payment_method}</span>
                  )}
                  {proposal.tid && (
                    <span className="rounded border border-[#E5E2D9] bg-[#FAF9F5] px-1.5 py-0.5 font-mono text-[10px] font-medium text-[#141413]">
                      {proposal.tid}
                    </span>
                  )}
                </div>
              )}
            </div>
            <select
              id="proposal-type"
              value={editedType}
              onChange={(e) => setEditedType(e.target.value as TransactionType)}
              disabled={isDuplicateBlocked}
              className="w-full sm:w-56 rounded-lg border border-[#E5E2D9] bg-[#FAF9F5] px-2.5 py-1.5 text-xs font-medium text-[#141413] focus:border-[#0F6E4F] focus:bg-[#FFFFFF] focus:outline-none disabled:opacity-60"
            >
              <option value="UDHAAR">UDHAAR (Credit)</option>
              <option value="PAYMENT">VASOOLI / PAYMENT</option>
              <option value="CASH_SALE">CASH SALE</option>
            </select>
          </div>

          {/* Amount & Balance Row */}
          <div
            className={`flex flex-col gap-1.5 px-3.5 py-2.5 sm:flex-row sm:items-center sm:justify-between ${
              amountMissing && !isDuplicateBlocked ? 'bg-[#FEF7E6]/60' : ''
            }`}
          >
            <div>
              <label
                htmlFor="proposal-amount"
                className="text-[11px] font-medium uppercase tracking-[0.06em] text-[#6B6860]"
              >
                Amount (PKR)
              </label>
              {amountMissing && !isDuplicateBlocked ? (
                <p className="text-[11px] font-medium text-[#B45309]">
                  Raqam darj karein
                </p>
              ) : (
                <p className="text-[11px] text-[#6B6860] tabular-nums">
                  {formatPKR(proposal.current_balance_pkr)} &rarr;{' '}
                  <span
                    className={`font-semibold ${
                      proposal.limit_exceeded ? 'text-[#C81E1E]' : 'text-[#0F6E4F]'
                    }`}
                  >
                    {formatPKR(projectedBalance)}
                  </span>
                </p>
              )}
            </div>
            <div className="flex w-full sm:w-56 items-center gap-1.5">
              <span className="text-xs font-medium text-[#6B6860]">Rs.</span>
              <input
                id="proposal-amount"
                type="number"
                min={1}
                placeholder="1450"
                value={editedAmount}
                onChange={(e) => setEditedAmount(e.target.value)}
                disabled={isDuplicateBlocked}
                className="w-full rounded-lg border border-[#E5E2D9] bg-[#FAF9F5] px-2.5 py-1.5 text-sm font-semibold tabular-nums text-[#141413] focus:border-[#0F6E4F] focus:bg-[#FFFFFF] focus:outline-none disabled:opacity-60"
              />
            </div>
          </div>

          {/* Items Row */}
          {proposal.items && proposal.items.length > 0 && (
            <div className="flex flex-wrap items-center gap-1.5 px-3.5 py-2.5">
              <span className="text-[11px] font-medium uppercase tracking-[0.06em] text-[#6B6860] mr-1">
                Items
              </span>
              {proposal.items.map((item, idx) => (
                <span
                  key={`${item}-${idx}`}
                  className="rounded-md border border-[#E5E2D9] bg-[#FAF9F5] px-2 py-0.5 text-xs text-[#141413]"
                >
                  {item}
                </span>
              ))}
            </div>
          )}
        </div>

        {/* Urdu Summary + Audio Button */}
        {proposal.urdu_summary && (
          <div className="flex items-center justify-between gap-3 rounded-lg border border-[#E5E2D9] bg-[#FAF9F5] px-3.5 py-2.5">
            <p
              dir={hasArabicScript ? 'rtl' : 'ltr'}
              className={`text-sm text-[#141413] ${
                hasArabicScript ? 'urdu-text' : 'leading-relaxed'
              }`}
            >
              {proposal.urdu_summary}
            </p>
            <button
              type="button"
              onClick={() => void speakUrdu(proposal.urdu_summary)}
              aria-label="Listen to Urdu summary"
              className="shrink-0 rounded-lg border border-[#E5E2D9] bg-[#FFFFFF] p-2 text-[#0F6E4F] transition-colors hover:bg-[#E7F5EF]"
            >
              <Volume2 strokeWidth={1.75} className="h-4 w-4" />
            </button>
          </div>
        )}

        {/* Judge / Loop Inspector Metadata */}
        {inspectorMode && (
          <div className="rounded-lg border border-[#2A2927] bg-[#141413] p-3 text-xs text-[#E5E2D9]">
            <div className="flex flex-wrap items-center justify-between gap-2 mb-2">
              <span className="inline-flex items-center gap-1.5 font-mono text-[11px] text-[#E7F5EF]">
                <Cpu strokeWidth={1.75} className="h-3.5 w-3.5 text-[#0F6E4F]" aria-hidden="true" />
                INNER LOOP / Extraction + Shell
              </span>
              <span className="rounded bg-[#2A2927] px-2 py-0.5 font-mono text-[10px] text-[#E5E2D9] tabular-nums">
                {Math.round((proposal.confidence ?? 0) * 100)}% • {proposal.proposal_id}
              </span>
            </div>
            {proposal.deterministic_checks && proposal.deterministic_checks.length > 0 && (
              <div className="flex flex-wrap gap-1.5">
                {proposal.deterministic_checks.map((chk, idx) => (
                  <span
                    key={idx}
                    className="inline-flex items-center gap-1 rounded bg-[#2A2927] px-2 py-0.5 font-mono text-[10px] text-[#FAF9F5]"
                  >
                    <Check strokeWidth={1.75} className="h-2.5 w-2.5 text-[#0F6E4F]" aria-hidden="true" />
                    {chk}
                  </span>
                ))}
              </div>
            )}
          </div>
        )}

        {/* Footer Actions */}
        <div className="flex flex-wrap items-center justify-end gap-2.5 pt-1">
          <button
            type="button"
            onClick={onDismiss}
            className="rounded-lg border border-[#E5E2D9] bg-[#FFFFFF] px-3.5 py-2 text-xs font-medium text-[#6B6860] transition-colors hover:bg-[#FAF9F5] hover:text-[#141413]"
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
              className="inline-flex items-center gap-2 rounded-lg bg-[#141413] px-4 py-2 text-xs font-medium text-[#FFFFFF] transition-colors hover:bg-[#2A2927] disabled:cursor-not-allowed disabled:opacity-40"
            >
              {isCommitting ? (
                <>
                  <span className="h-3.5 w-3.5 animate-spin rounded-full border-2 border-[#FFFFFF] border-t-transparent" />
                  <span>Syncing...</span>
                </>
              ) : (
                <>
                  <CheckCircle2 strokeWidth={1.75} className="h-3.5 w-3.5" aria-hidden="true" />
                  <span>Confirm &amp; Sync to Sheet</span>
                </>
              )}
            </button>
          )}
        </div>
      </div>
    </section>
  );
};
