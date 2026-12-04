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
import { useLanguage } from '../lib/i18n';
import { CurrencyAmount } from './CurrencyAmount';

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
  const { t, isUrdu } = useLanguage();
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
      className={`overflow-hidden rounded-2xl border bg-white shadow-[0_1px_2px_rgba(10,30,63,0.04),0_12px_32px_-16px_rgba(10,30,63,0.08)] ${
        isDuplicateBlocked
          ? 'border-[#FECACA]'
          : needsOverride
            ? 'border-[#FDE68A]'
            : 'border-[#0A1E3F]/[0.08]'
      }`}
    >
      {/* Receipt Slip Header */}
      <div className="flex items-start justify-between gap-3 border-b border-dashed border-[#0A1E3F]/15 bg-[#F8FAFC] px-5 py-4">
        <div>
          <div className="flex items-center gap-2">
            <span
              className={`h-2 w-2 rounded-full ${
                isDuplicateBlocked
                  ? 'bg-[#DC2626]'
                  : needsOverride
                    ? 'bg-[#D97706]'
                    : 'bg-[#009B52]'
              }`}
            />
            <h3
              className={`text-sm font-semibold tracking-[-0.01em] text-[#0A1E3F] ${
                isUrdu ? 'urdu-text' : ''
              }`}
            >
              {isDuplicateBlocked
                ? t.duplicateBlockedTitle
                : t.verificationSlipTitle}
            </h3>
          </div>
          <p className="mt-0.5 text-xs text-[#4E607A]">
            {t.sourceLabel}: <span className="font-medium text-[#0A1E3F]">{proposal.source}</span>
            {proposal.transcript_or_summary ? ` — "${proposal.transcript_or_summary}"` : ''}
          </p>
        </div>

        <button
          type="button"
          onClick={onDismiss}
          aria-label="Close proposal"
          className="rounded-lg p-1 text-[#7E8FA6] transition-colors hover:bg-[#0A1E3F]/5 hover:text-[#0A1E3F]"
        >
          <X strokeWidth={1.75} className="h-4 w-4" />
        </button>
      </div>

      <div className="p-5 space-y-4">
        {/* Duplicate TID Fraud Banner */}
        {isDuplicateBlocked && (
          <div
            role="alert"
            className="rounded-xl border border-[#FECACA] bg-[#FEF2F2] p-3.5 text-[#DC2626]"
          >
            <div className="flex items-start gap-2.5">
              <ShieldAlert strokeWidth={1.75} className="mt-0.5 h-4 w-4 shrink-0" aria-hidden="true" />
              <div>
                <p className="font-mono text-xs font-semibold uppercase tracking-wide">
                  {t.fraudGuardTid(proposal.tid || '')}
                </p>
                <p className="mt-1 text-xs text-[#0A1E3F]">
                  {proposal.duplicate_tid_reason || t.duplicateTidFallback}
                </p>
              </div>
            </div>
          </div>
        )}

        {/* Credit Limit Exceeded Banner */}
        {needsOverride && (
          <div
            role="alert"
            className="rounded-xl border border-[#FDE68A] bg-[#FFF9EB] p-3.5 text-[#0A1E3F]"
          >
            <div className="flex items-start gap-2.5">
              <AlertTriangle strokeWidth={1.75} className="mt-0.5 h-4 w-4 shrink-0 text-[#D97706]" aria-hidden="true" />
              <div className="flex-1">
                <p className="text-xs font-semibold text-[#D97706] tabular-nums">
                  {t.creditLimitExceeded} ({formatPKR(proposal.projected_balance_pkr)} &gt; {t.limitWord}{' '}
                  {formatPKR(proposal.credit_limit_pkr)})
                </p>
                <p className="mt-1 text-xs text-[#4E607A] tabular-nums">
                  {t.creditLimitBody(
                    proposal.customer_name,
                    formatPKR(proposal.current_balance_pkr),
                    formatPKR(proposal.projected_balance_pkr)
                  )}
                </p>
                <label className="mt-2.5 flex cursor-pointer items-center gap-2 rounded-lg border border-[#FDE68A] bg-white px-3 py-2 text-xs font-medium text-[#0A1E3F]">
                  <input
                    type="checkbox"
                    checked={overrideLimit}
                    onChange={(e) => setOverrideLimit(e.target.checked)}
                    className="h-3.5 w-3.5 rounded border-[#0A1E3F]/20 accent-[#D97706]"
                  />
                  <span>{t.overrideCreditLimit}</span>
                </label>
              </div>
            </div>
          </div>
        )}

        {/* Hairline Receipt Verification Rows */}
        <div className="rounded-xl border border-[#0A1E3F]/[0.08] divide-y divide-dashed divide-[#0A1E3F]/10">
          {/* Customer Row */}
          <div className="flex flex-col gap-1.5 px-4 py-3 sm:flex-row sm:items-center sm:justify-between">
            <div>
              <label
                htmlFor="proposal-customer"
                className="text-[11px] font-semibold uppercase tracking-[0.06em] text-[#7E8FA6]"
              >
                {t.customerLabel}
              </label>
              <p className="text-[11px] text-[#4E607A]">
                {proposal.matched_existing_customer ? t.existingKhata : t.newCustomer}
                {proposal.customer_ambiguous ? t.ambiguousSuffix : ''}
              </p>
            </div>
            <input
              id="proposal-customer"
              type="text"
              value={editedCustomer}
              onChange={(e) => setEditedCustomer(e.target.value)}
              disabled={isDuplicateBlocked}
              className="w-full sm:w-56 rounded-lg border border-[#0A1E3F]/15 bg-[#F4F7FB] px-3 py-1.5 text-sm font-medium text-[#0A1E3F] focus:border-[#009B52] focus:bg-white focus:outline-none disabled:opacity-60"
            />
          </div>

          {/* Type & TID Row */}
          <div className="flex flex-col gap-1.5 px-4 py-3 sm:flex-row sm:items-center sm:justify-between">
            <div>
              <label
                htmlFor="proposal-type"
                className="text-[11px] font-semibold uppercase tracking-[0.06em] text-[#7E8FA6]"
              >
                {t.entryTypeLabel}
              </label>
              {(proposal.payment_method || proposal.tid) && (
                <div className="mt-0.5 flex flex-wrap items-center gap-1.5">
                  {proposal.payment_method && (
                    <span className="text-[11px] text-[#4E607A]">{proposal.payment_method}</span>
                  )}
                  {proposal.tid && (
                    <span className="rounded-md border border-[#0A1E3F]/10 bg-[#F4F7FB] px-1.5 py-0.5 font-mono text-[10px] font-medium text-[#0A1E3F]">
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
              className="w-full sm:w-56 rounded-lg border border-[#0A1E3F]/15 bg-[#F4F7FB] px-3 py-1.5 text-xs font-semibold text-[#0A1E3F] focus:border-[#009B52] focus:bg-white focus:outline-none disabled:opacity-60"
            >
              <option value="UDHAAR">{t.typeUdhaar}</option>
              <option value="PAYMENT">{t.typePayment}</option>
              <option value="CASH_SALE">{t.typeCashSale}</option>
            </select>
          </div>

          {/* Amount & Before -> After Balance Row */}
          <div
            className={`flex flex-col gap-1.5 px-4 py-3 sm:flex-row sm:items-center sm:justify-between ${
              amountMissing && !isDuplicateBlocked ? 'bg-[#FFF9EB]/70' : ''
            }`}
          >
            <div>
              <label
                htmlFor="proposal-amount"
                className="text-[11px] font-semibold uppercase tracking-[0.06em] text-[#7E8FA6]"
              >
                {t.amountPkrLabel}
              </label>
              {amountMissing && !isDuplicateBlocked ? (
                <p className="text-[11px] font-medium text-[#D97706]">
                  {t.enterAmountPrompt}
                </p>
              ) : (
                <div className="mt-0.5 flex items-center gap-1.5 text-xs text-[#4E607A] tabular-nums">
                  <CurrencyAmount amount={proposal.current_balance_pkr} className="text-xs font-medium text-[#4E607A]" />
                  <span>&rarr;</span>
                  <CurrencyAmount
                    amount={projectedBalance}
                    className={`text-xs font-semibold ${
                      proposal.limit_exceeded ? 'text-[#DC2626]' : 'text-[#009B52]'
                    }`}
                  />
                </div>
              )}
            </div>
            <div className="flex w-full sm:w-56 items-center gap-1.5">
              <span className="text-xs font-medium text-[#7E8FA6]">Rs.</span>
              <input
                id="proposal-amount"
                type="number"
                min={1}
                placeholder="1450"
                value={editedAmount}
                onChange={(e) => setEditedAmount(e.target.value)}
                disabled={isDuplicateBlocked}
                className="w-full rounded-lg border border-[#0A1E3F]/15 bg-[#F4F7FB] px-3 py-1.5 text-sm font-semibold tabular-nums text-[#0A1E3F] focus:border-[#009B52] focus:bg-white focus:outline-none disabled:opacity-60"
              />
            </div>
          </div>

          {/* Items Row */}
          {proposal.items && proposal.items.length > 0 && (
            <div className="flex flex-wrap items-center gap-1.5 px-4 py-3">
              <span className="mr-1 text-[11px] font-semibold uppercase tracking-[0.06em] text-[#7E8FA6]">
                {t.itemsLabel}
              </span>
              {proposal.items.map((item, idx) => (
                <span
                  key={`${item}-${idx}`}
                  className="rounded-md border border-[#0A1E3F]/10 bg-[#F4F7FB] px-2 py-0.5 text-xs font-medium text-[#0A1E3F]"
                >
                  {item}
                </span>
              ))}
            </div>
          )}
        </div>

        {/* Urdu Summary + Audio Button */}
        {proposal.urdu_summary && (
          <div className="flex items-center justify-between gap-3 rounded-xl border border-[#0A1E3F]/[0.08] bg-[#F4F7FB] px-4 py-3">
            <p
              dir={hasArabicScript ? 'rtl' : 'ltr'}
              className={`text-sm text-[#0A1E3F] ${
                hasArabicScript ? 'urdu-text' : 'leading-relaxed'
              }`}
            >
              {proposal.urdu_summary}
            </p>
            <button
              type="button"
              onClick={() => void speakUrdu(proposal.urdu_summary)}
              aria-label={t.listenUrduSummary}
              className="shrink-0 rounded-xl border border-[#BCEAD5] bg-[#E8F7F0] p-2 text-[#009B52] transition-colors hover:bg-[#009B52] hover:text-white"
            >
              <Volume2 strokeWidth={1.75} className="h-4 w-4" />
            </button>
          </div>
        )}

        {/* Judge / Loop Inspector Metadata */}
        {inspectorMode && (
          <div className="rounded-xl border border-[#163668] bg-[#0A1E3F] p-3.5 text-xs text-[#E2E8F0]">
            <div className="mb-2 flex flex-wrap items-center justify-between gap-2">
              <span className="inline-flex items-center gap-1.5 font-mono text-[11px] text-[#E8F7F0]">
                <Cpu strokeWidth={1.75} className="h-3.5 w-3.5 text-[#10D475]" aria-hidden="true" />
                INNER LOOP / Extraction + Shell
              </span>
              <span className="rounded-md bg-[#163668] px-2 py-0.5 font-mono text-[10px] text-white tabular-nums">
                {Math.round((proposal.confidence ?? 0) * 100)}% • {proposal.proposal_id}
              </span>
            </div>
            {proposal.deterministic_checks && proposal.deterministic_checks.length > 0 && (
              <div className="flex flex-wrap gap-1.5">
                {proposal.deterministic_checks.map((chk, idx) => (
                  <span
                    key={idx}
                    className="inline-flex items-center gap-1 rounded-md bg-[#163668] px-2 py-0.5 font-mono text-[10px] text-white"
                  >
                    <Check strokeWidth={1.75} className="h-2.5 w-2.5 text-[#10D475]" aria-hidden="true" />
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
            className="rounded-xl border border-[#0A1E3F]/10 bg-white px-3.5 py-2 text-xs font-medium text-[#4E607A] transition-colors hover:bg-[#F4F7FB] hover:text-[#0A1E3F]"
          >
            {isDuplicateBlocked ? t.dismissBlockedAlert : t.cancel}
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
              className="inline-flex h-[38px] items-center gap-2 rounded-[10px] bg-[#0A1E3F] px-4 text-[13.5px] font-semibold text-white transition-colors hover:bg-[#163668] disabled:cursor-not-allowed disabled:opacity-40"
            >
              {isCommitting ? (
                <>
                  <span className="h-[15px] w-[15px] animate-spin rounded-full border-2 border-white border-t-transparent" />
                  <span>{t.syncing}</span>
                </>
              ) : (
                <>
                  <CheckCircle2 strokeWidth={1.85} className="h-[15px] w-[15px] text-[#10D475]" aria-hidden="true" />
                  <span>{t.confirmAndSync}</span>
                </>
              )}
            </button>
          )}
        </div>
      </div>
    </section>
  );
};
