import React, { useRef, useState } from 'react';
import {
  Mic,
  Square,
  Upload,
  Sparkles,
  FileText,
  Smartphone,
  ExternalLink,
  ArrowUpRight,
  ArrowDownLeft,
  Banknote,
  Send,
  CheckCircle2,
  AlertCircle,
} from 'lucide-react';
import type { DashboardResponse, PendingEntryProposal } from '../types/api';
import { apiClient, formatPKR } from '../lib/apiClient';
import { speakUrdu } from '../lib/speech';
import { ProposalCard, type ProposalConfirmEdits } from '../components/ProposalCard';
import { InspectorBanner } from '../components/InspectorBanner';

interface HomePageProps {
  dashboard: DashboardResponse;
  inspectorMode: boolean;
  onRefreshDashboard: () => Promise<void>;
}

export const HomePage: React.FC<HomePageProps> = ({
  dashboard,
  inspectorMode,
  onRefreshDashboard,
}) => {
  const { kpis, recent_transactions, sheet_url } = dashboard;

  // Voice recording state
  const [isRecording, setIsRecording] = useState(false);
  const mediaRecorderRef = useRef<MediaRecorder | null>(null);
  const audioChunksRef = useRef<Blob[]>([]);

  // Text fallback input
  const [quickText, setQuickText] = useState('');

  // File upload ref
  const fileInputRef = useRef<HTMLInputElement | null>(null);

  // Proposal / loading / feedback state
  const [isProcessing, setIsProcessing] = useState(false);
  const [processingLabel, setProcessingLabel] = useState('');
  const [proposal, setProposal] = useState<PendingEntryProposal | null>(null);
  const [isCommitting, setIsCommitting] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [successMsg, setSuccessMsg] = useState<string | null>(null);

  const clearBanners = () => {
    setErrorMsg(null);
    setSuccessMsg(null);
  };

  const handleToggleMic = async () => {
    clearBanners();
    if (isRecording) {
      mediaRecorderRef.current?.stop();
      setIsRecording(false);
      return;
    }

    if (!navigator.mediaDevices?.getUserMedia) {
      setErrorMsg('Microphone browser mein supported nahi hai. Neeche text ya demo chip istemal karein.');
      return;
    }

    try {
      const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
      const recorder = new MediaRecorder(stream);
      audioChunksRef.current = [];

      recorder.ondataavailable = (e) => {
        if (e.data.size > 0) {
          audioChunksRef.current.push(e.data);
        }
      };

      recorder.onstop = async () => {
        stream.getTracks().forEach((t) => t.stop());
        const audioBlob = new Blob(audioChunksRef.current, { type: recorder.mimeType || 'audio/webm' });
        if (audioBlob.size === 0) return;

        setIsProcessing(true);
        setProcessingLabel('Munshi aap ki aawaz samajh raha hai...');
        try {
          const res = await apiClient.intakeVoiceAudio(audioBlob, 'voice.webm');
          setProposal(res);
        } catch (err) {
          setErrorMsg(err instanceof Error ? err.message : 'Voice processing failed');
        } finally {
          setIsProcessing(false);
          setProcessingLabel('');
        }
      };

      mediaRecorderRef.current = recorder;
      recorder.start();
      setIsRecording(true);
    } catch {
      setErrorMsg('Mic permission nahi mili. Neeche text box ya demo buttons use karein.');
    }
  };

  const handleVoiceTextSubmit = async (textToSend: string) => {
    const clean = textToSend.trim();
    if (!clean) return;
    clearBanners();
    setIsProcessing(true);
    setProcessingLabel('Munshi entry tayyar kar raha hai...');
    try {
      const res = await apiClient.intakeVoiceText(clean);
      setProposal(res);
      setQuickText('');
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : 'Voice text intake failed');
    } finally {
      setIsProcessing(false);
      setProcessingLabel('');
    }
  };

  const handleFileUpload = async (file: File, sourceHint?: string) => {
    clearBanners();
    setIsProcessing(true);
    setProcessingLabel('Receipt / Parchi scan ho rahi hai...');
    try {
      const res = await apiClient.intakeReceipt(file, file.name, sourceHint);
      setProposal(res);
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : 'Receipt scan failed');
    } finally {
      setIsProcessing(false);
      setProcessingLabel('');
    }
  };

  const handleSampleScan = async (samplePath: string, filename: string, sourceHint: string) => {
    clearBanners();
    setIsProcessing(true);
    setProcessingLabel(`Scanning ${filename}...`);
    try {
      const imgRes = await fetch(samplePath);
      if (!imgRes.ok) throw new Error(`Sample image load failed: ${samplePath}`);
      const blob = await imgRes.blob();
      const res = await apiClient.intakeReceipt(blob, filename, sourceHint);
      setProposal(res);
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : 'Sample scan failed');
    } finally {
      setIsProcessing(false);
      setProcessingLabel('');
    }
  };

  const handleConfirmProposal = async (edits: ProposalConfirmEdits) => {
    if (!proposal) return;
    clearBanners();
    setIsCommitting(true);
    try {
      const customerChanged =
        edits.customerName.trim().toLowerCase() !== proposal.customer_name.trim().toLowerCase();
      const res = await apiClient.commitTransaction({
        proposal_id: proposal.proposal_id,
        customer_id: customerChanged ? null : proposal.customer_id,
        customer_name: edits.customerName,
        type: edits.txType,
        amount_pkr: edits.amountPkr,
        items: proposal.items,
        tid: proposal.tid,
        payment_method: proposal.payment_method,
        confirmed: true,
        override_limit: edits.overrideLimit,
      });

      setProposal(null);
      setSuccessMsg(
        `${res.customer.name} ka khata update ho gaya (${formatPKR(res.transaction.amount_pkr)}). ${
          res.sheets_synced ? 'Google Sheet bhi sync ho gayi!' : ''
        }`
      );
      await onRefreshDashboard();
      if (res.urdu_confirmation) {
        void speakUrdu(res.urdu_confirmation);
      }
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : 'Transaction commit failed');
    } finally {
      setIsCommitting(false);
    }
  };

  return (
    <div className="space-y-6">
      {/* KPI Row (3 Cards) */}
      <section aria-label="Today's Khata KPIs" className="grid grid-cols-1 gap-4 sm:grid-cols-3">
        <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
          <div className="flex items-center justify-between">
            <span className="text-xs font-bold uppercase tracking-wider text-slate-500">
              Total Lena Hai (Receivable)
            </span>
            {kpis.overdue_count > 0 && (
              <span className="rounded-full bg-red-50 px-2.5 py-0.5 text-xs font-bold text-[#DC2626] border border-red-200">
                {kpis.overdue_count} Overdue
              </span>
            )}
          </div>
          <p className="mt-2 text-3xl font-extrabold tracking-tight text-slate-900">
            {formatPKR(kpis.total_lena_hai_pkr)}
          </p>
          <p className="mt-1 text-xs text-slate-500">
            Across {kpis.total_customers} active customers
          </p>
        </div>

        <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
          <div className="flex items-center justify-between">
            <span className="text-xs font-bold uppercase tracking-wider text-slate-500">
              Aaj Ki Sale
            </span>
            <span className="rounded-full bg-emerald-50 px-2.5 py-0.5 text-xs font-bold text-[#047857] border border-emerald-200">
              Today
            </span>
          </div>
          <p className="mt-2 text-3xl font-extrabold tracking-tight text-[#047857]">
            {formatPKR(kpis.aaj_ki_sale_pkr)}
          </p>
          <p className="mt-1 text-xs text-slate-500">
            Cash + Udhaar total business
          </p>
        </div>

        <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
          <div className="flex items-center justify-between">
            <span className="text-xs font-bold uppercase tracking-wider text-slate-500">
              Cash vs Udhaar (Aaj)
            </span>
            {sheet_url && (
              <a
                href={sheet_url}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-1 text-xs font-bold text-[#047857] hover:underline"
              >
                <span>Google Sheet</span>
                <ExternalLink className="h-3 w-3" />
              </a>
            )}
          </div>
          <div className="mt-2 flex items-baseline gap-4">
            <div>
              <span className="block text-[11px] font-semibold text-slate-400">Cash In</span>
              <span className="text-xl font-extrabold text-[#047857]">
                {formatPKR(kpis.aaj_cash_in_pkr)}
              </span>
            </div>
            <div className="h-7 w-px bg-slate-200" />
            <div>
              <span className="block text-[11px] font-semibold text-slate-400">Udhaar Out</span>
              <span className="text-xl font-extrabold text-[#D97706]">
                {formatPKR(kpis.aaj_udhaar_out_pkr)}
              </span>
            </div>
          </div>
        </div>
      </section>

      {/* Feedback Banners */}
      {errorMsg && (
        <div
          role="alert"
          className="flex items-center gap-2.5 rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-sm font-semibold text-[#DC2626]"
        >
          <AlertCircle className="h-5 w-5 shrink-0" />
          <span>{errorMsg}</span>
        </div>
      )}

      {successMsg && (
        <div
          role="status"
          className="flex items-center gap-2.5 rounded-xl border border-emerald-200 bg-emerald-50 px-4 py-3 text-sm font-semibold text-[#047857]"
        >
          <CheckCircle2 className="h-5 w-5 shrink-0" />
          <span>{successMsg}</span>
        </div>
      )}

      {/* Human Gate Proposal Card */}
      {proposal && (
        <ProposalCard
          proposal={proposal}
          inspectorMode={inspectorMode}
          isCommitting={isCommitting}
          onConfirm={handleConfirmProposal}
          onDismiss={() => setProposal(null)}
        />
      )}

      {/* Action Intake Grid: Voice + Receipt/Parchi */}
      <section className="grid grid-cols-1 gap-5 lg:grid-cols-2">
        {/* Left: Giant Emerald Voice Mic */}
        <div className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm flex flex-col justify-between">
          <div>
            <h2 className="text-lg font-extrabold text-slate-900">
              Bol Kar Khata Likhwayein
            </h2>
            <p className="mt-1 text-sm text-slate-500">
              Urdu ya Roman Urdu mein bolein — Munshi khud samajh kar entry tayyar karega.
            </p>
          </div>

          <div className="my-6 flex flex-col items-center justify-center">
            <button
              type="button"
              disabled={isProcessing}
              onClick={handleToggleMic}
              aria-label={isRecording ? 'Stop Voice Recording' : 'Start Voice Recording'}
              className={`flex h-24 w-24 items-center justify-center rounded-full text-white shadow-lg transition focus:outline-none focus:ring-4 focus:ring-emerald-200 disabled:opacity-60 ${
                isRecording
                  ? 'bg-[#DC2626] hover:bg-red-700 animate-pulse'
                  : 'bg-[#047857] hover:bg-[#065F46] mic-pulse'
              }`}
            >
              {isRecording ? (
                <Square className="h-9 w-9 fill-current" />
              ) : (
                <Mic className="h-10 w-10" />
              )}
            </button>
            <span className="mt-3 text-sm font-bold text-slate-700">
              {isProcessing
                ? processingLabel
                : isRecording
                  ? 'Sun raha hoon... Stop karne ke liye dabayein'
                  : 'Mic Dabayein aur Bolein'}
            </span>
          </div>

          {/* Quick Text Input + 2 Demo Chips */}
          <div className="space-y-3">
            <form
              onSubmit={(e) => {
                e.preventDefault();
                void handleVoiceTextSubmit(quickText);
              }}
              className="flex gap-2"
            >
              <input
                type="text"
                value={quickText}
                onChange={(e) => setQuickText(e.target.value)}
                placeholder="Ya type karein: Tariq ko 1450 cheeni udhaar..."
                className="flex-1 rounded-xl border border-slate-200 bg-slate-50 px-3.5 py-2 text-sm text-slate-900 placeholder:text-slate-400 focus:border-[#047857] focus:bg-white focus:outline-none"
              />
              <button
                type="submit"
                disabled={isProcessing || !quickText.trim()}
                aria-label="Send text entry"
                className="inline-flex items-center gap-1.5 rounded-xl bg-slate-900 px-3.5 py-2 text-sm font-bold text-white hover:bg-slate-800 disabled:opacity-40"
              >
                <Send className="h-4 w-4" />
              </button>
            </form>

            <div className="flex flex-wrap gap-2">
              <button
                type="button"
                disabled={isProcessing}
                onClick={() =>
                  void handleVoiceTextSubmit(
                    'Tariq Bhai ko 1450 rupay ki Cheeni 1kg aur Cooking Oil 1L udhaar likh do'
                  )
                }
                className="inline-flex items-center gap-1.5 rounded-full border border-amber-200 bg-amber-50 px-3 py-1.5 text-xs font-bold text-amber-900 transition hover:bg-amber-100 disabled:opacity-50"
              >
                <Sparkles className="h-3.5 w-3.5 text-[#D97706]" />
                <span>Voice: Tariq 1,450 Cheeni + Oil Udhaar</span>
              </button>
              <button
                type="button"
                disabled={isProcessing}
                onClick={() =>
                  void handleVoiceTextSubmit('Cash sale 2200 rupay Atta 10kg aur Doodh Pack')
                }
                className="inline-flex items-center gap-1.5 rounded-full border border-emerald-200 bg-emerald-50 px-3 py-1.5 text-xs font-bold text-[#047857] transition hover:bg-emerald-100 disabled:opacity-50"
              >
                <Sparkles className="h-3.5 w-3.5" />
                <span>Voice: Cash Sale 2,200</span>
              </button>
            </div>
          </div>
        </div>

        {/* Right: Receipt / Parchi Uploader + 2 Sample Scan Buttons */}
        <div className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm flex flex-col justify-between">
          <div>
            <h2 className="text-lg font-extrabold text-slate-900">
              Easypaisa / JazzCash ya Parchi Scan Karein
            </h2>
            <p className="mt-1 text-sm text-slate-500">
              Screenshot ya haath se likhi parchi upload karein — duplicate TID khud pakra jayega.
            </p>
          </div>

          <div
            onDragOver={(e) => e.preventDefault()}
            onDrop={(e) => {
              e.preventDefault();
              const file = e.dataTransfer.files?.[0];
              if (file) void handleFileUpload(file);
            }}
            onClick={() => fileInputRef.current?.click()}
            role="button"
            tabIndex={0}
            onKeyDown={(e) => {
              if (e.key === 'Enter' || e.key === ' ') fileInputRef.current?.click();
            }}
            className="my-5 flex cursor-pointer flex-col items-center justify-center rounded-2xl border-2 border-dashed border-slate-300 bg-slate-50 px-4 py-8 text-center transition hover:border-[#047857] hover:bg-emerald-50/40"
          >
            <input
              ref={fileInputRef}
              type="file"
              accept="image/*"
              className="hidden"
              onChange={(e) => {
                const file = e.target.files?.[0];
                if (file) void handleFileUpload(file);
                e.target.value = '';
              }}
            />
            <div className="flex h-12 w-12 items-center justify-center rounded-xl bg-white text-[#047857] shadow-sm border border-slate-200">
              <Upload className="h-6 w-6" />
            </div>
            <p className="mt-3 text-sm font-bold text-slate-800">
              Screenshot ya Parchi ki Photo Upload Karein
            </p>
            <p className="mt-1 text-xs text-slate-500">
              PNG, JPG, WEBP • Click or Drag &amp; Drop
            </p>
          </div>

          {/* 2 One-Click Demo Sample Buttons */}
          <div className="space-y-2">
            <p className="text-xs font-bold uppercase tracking-wider text-slate-400">
              1-Click Live Demo Samples
            </p>
            <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-2">
              <button
                type="button"
                disabled={isProcessing}
                onClick={() =>
                  void handleSampleScan(
                    '/samples/sample_easypaisa_valid.png',
                    'sample_easypaisa_valid.png',
                    'easypaisa'
                  )
                }
                className="flex items-center justify-center gap-2 rounded-xl border border-emerald-300 bg-emerald-50 px-3.5 py-2.5 text-xs font-bold text-[#047857] transition hover:bg-emerald-100 disabled:opacity-50"
              >
                <Smartphone className="h-4 w-4 shrink-0" />
                <span>Scan Sample Easypaisa Rs. 1,500</span>
              </button>

              <button
                type="button"
                disabled={isProcessing}
                onClick={() =>
                  void handleSampleScan(
                    '/samples/sample_parchi.png',
                    'sample_parchi.png',
                    'parchi'
                  )
                }
                className="flex items-center justify-center gap-2 rounded-xl border border-amber-300 bg-amber-50 px-3.5 py-2.5 text-xs font-bold text-amber-900 transition hover:bg-amber-100 disabled:opacity-50"
              >
                <FileText className="h-4 w-4 shrink-0" />
                <span>Scan Sample Handwritten Parchi</span>
              </button>
            </div>
          </div>
        </div>
      </section>

      {inspectorMode && (
        <InspectorBanner
          loopType="INNER"
          title="Real-Time Khata Intake & Fraud Guard"
          checks={[
            'Gemini Structured Extraction',
            'Deterministic PKR Balance Math',
            'Duplicate TID Blocker',
            'Credit Limit Human Gate',
          ]}
          sheetsSynced={dashboard.sheets_connected}
        />
      )}

      {/* Recent Transactions Feed */}
      <section aria-label="Recent Transactions" className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
        <div className="flex items-center justify-between mb-4">
          <h2 className="text-base font-extrabold text-slate-900">
            Haalia Khata Entries (Recent Transactions)
          </h2>
          <span className="text-xs font-semibold text-slate-500">
            Last {recent_transactions.length} entries
          </span>
        </div>

        {recent_transactions.length === 0 ? (
          <p className="py-8 text-center text-sm text-slate-500">
            Abhi koi transaction nahi hai.
          </p>
        ) : (
          <div className="divide-y divide-slate-100">
            {recent_transactions.map((tx) => {
              const isPayment = tx.type === 'PAYMENT';
              const isCash = tx.type === 'CASH_SALE';
              return (
                <div
                  key={tx.tx_id}
                  className="flex flex-wrap items-center justify-between gap-3 py-3.5"
                >
                  <div className="flex items-center gap-3">
                    <div
                      className={`flex h-10 w-10 items-center justify-center rounded-xl ${
                        isPayment
                          ? 'bg-emerald-50 text-[#047857]'
                          : isCash
                            ? 'bg-sky-50 text-sky-700'
                            : 'bg-amber-50 text-[#D97706]'
                      }`}
                    >
                      {isPayment ? (
                        <ArrowDownLeft className="h-5 w-5" />
                      ) : isCash ? (
                        <Banknote className="h-5 w-5" />
                      ) : (
                        <ArrowUpRight className="h-5 w-5" />
                      )}
                    </div>
                    <div>
                      <div className="flex flex-wrap items-center gap-2">
                        <span className="text-sm font-bold text-slate-900">
                          {tx.customer_name}
                        </span>
                        <span
                          className={`rounded px-1.5 py-0.5 text-[10px] font-bold ${
                            isPayment
                              ? 'bg-emerald-100 text-[#047857]'
                              : isCash
                                ? 'bg-sky-100 text-sky-800'
                                : 'bg-amber-100 text-amber-900'
                          }`}
                        >
                          {tx.type}
                        </span>
                        {tx.tid && (
                          <span className="rounded bg-slate-100 px-1.5 py-0.5 font-mono text-[10px] font-semibold text-slate-600">
                            TID: {tx.tid}
                          </span>
                        )}
                      </div>
                      <p className="mt-0.5 text-xs text-slate-500">
                        {tx.items?.length ? tx.items.join(', ') : tx.payment_method || 'Khata entry'}
                        {tx.created_at ? ` • ${new Date(tx.created_at).toLocaleString('en-PK', { dateStyle: 'medium', timeStyle: 'short' })}` : ''}
                      </p>
                    </div>
                  </div>

                  <div className="text-right">
                    <p
                      className={`text-base font-extrabold ${
                        isPayment || isCash ? 'text-[#047857]' : 'text-slate-900'
                      }`}
                    >
                      {isPayment ? '+' : ''}
                      {formatPKR(tx.amount_pkr)}
                    </p>
                    {typeof tx.balance_after_pkr === 'number' && (
                      <p className="text-[11px] text-slate-500">
                        Bal: {formatPKR(tx.balance_after_pkr)}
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
