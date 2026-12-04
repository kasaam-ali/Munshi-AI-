import React, { useEffect, useRef, useState } from 'react';
import {
  Mic,
  Square,
  Upload,
  FileText,
  Smartphone,
  ArrowUpRight,
  ArrowDownLeft,
  Banknote,
  Send,
  CheckCircle2,
  AlertCircle,
  ExternalLink,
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

type CaptureMode = 'voice' | 'receipt';

function formatTimer(seconds: number): string {
  const mins = Math.floor(seconds / 60);
  const secs = seconds % 60;
  return `${String(mins).padStart(2, '0')}:${String(secs).padStart(2, '0')}`;
}

export const HomePage: React.FC<HomePageProps> = ({
  dashboard,
  inspectorMode,
  onRefreshDashboard,
}) => {
  const { kpis, recent_transactions, sheet_url } = dashboard;

  const [captureMode, setCaptureMode] = useState<CaptureMode>('voice');

  // Voice recording state
  const [isRecording, setIsRecording] = useState(false);
  const [recordingSeconds, setRecordingSeconds] = useState(0);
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

  useEffect(() => {
    if (!isRecording) {
      setRecordingSeconds(0);
      return;
    }
    const timer = window.setInterval(() => {
      setRecordingSeconds((prev) => prev + 1);
    }, 1000);
    return () => window.clearInterval(timer);
  }, [isRecording]);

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
      setErrorMsg('Microphone browser mein supported nahi hai. Neeche text ya demo sample istemal karein.');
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
        const audioBlob = new Blob(audioChunksRef.current, {
          type: recorder.mimeType || 'audio/webm',
        });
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

  const renderLedgerList = () => (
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
        <p className="py-10 text-center text-sm text-[#6B6860]">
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
                className="flex items-center justify-between gap-3 px-5 py-3 transition-colors hover:bg-[#FAF9F5]"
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
  );

  return (
    <div className="space-y-6">
      {/* Page Header */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-2xl font-semibold tracking-[-0.02em] text-[#141413]">
            Aaj Ka Khata
          </h1>
          <p className="mt-0.5 text-sm text-[#6B6860]">
            Bol kar ya receipt scan kar ke rozana khata darj karein.
          </p>
        </div>

        {sheet_url && (
          <a
            href={sheet_url}
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex items-center gap-1.5 rounded-lg border border-[#E5E2D9] bg-[#FFFFFF] px-3 py-1.5 text-xs font-medium text-[#141413] transition-colors hover:bg-[#FAF9F5]"
          >
            <span>Open Live Sheet</span>
            <ExternalLink strokeWidth={1.75} className="h-3.5 w-3.5 text-[#6B6860]" />
          </a>
        )}
      </div>

      {/* Unified KPI Strip */}
      <section
        aria-label="Today's Khata KPIs"
        className="grid grid-cols-1 divide-y divide-[#E5E2D9] rounded-xl border border-[#E5E2D9] bg-[#FFFFFF] shadow-[0_1px_2px_rgba(0,0,0,0.04)] md:grid-cols-3 md:divide-x md:divide-y-0"
      >
        <div className="p-5">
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

        <div className="p-5">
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

        <div className="p-5">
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

      {/* Feedback Banners */}
      {errorMsg && (
        <div
          role="alert"
          className="flex items-center gap-2.5 rounded-xl border border-[#C81E1E]/30 bg-[#FDF2F2] px-4 py-3 text-sm font-medium text-[#C81E1E]"
        >
          <AlertCircle strokeWidth={1.75} className="h-4 w-4 shrink-0" />
          <span>{errorMsg}</span>
        </div>
      )}

      {successMsg && (
        <div
          role="status"
          className="flex items-center gap-2.5 rounded-xl border border-[#0F6E4F]/30 bg-[#E7F5EF] px-4 py-3 text-sm font-medium text-[#0F6E4F]"
        >
          <CheckCircle2 strokeWidth={1.75} className="h-4 w-4 shrink-0" />
          <span>{successMsg}</span>
        </div>
      )}

      {/* Capture Studio (Asymmetric 2-Column Workspace) */}
      <section className="grid grid-cols-1 gap-6 lg:grid-cols-12">
        {/* Left: Capture Surface */}
        <div className="lg:col-span-6 flex flex-col justify-between overflow-hidden rounded-xl border border-[#E5E2D9] bg-[#FFFFFF] shadow-[0_1px_2px_rgba(0,0,0,0.04)]">
          <div className="p-5">
            {/* Segmented Mode Switch */}
            <div
              role="tablist"
              aria-label="Entry Capture Mode"
              className="grid grid-cols-2 rounded-lg border border-[#E5E2D9] bg-[#FAF9F5] p-1"
            >
              <button
                type="button"
                role="tab"
                aria-selected={captureMode === 'voice'}
                onClick={() => setCaptureMode('voice')}
                className={`rounded-md px-3 py-1.5 text-xs font-medium transition-colors ${
                  captureMode === 'voice'
                    ? 'bg-[#FFFFFF] text-[#141413] shadow-[0_1px_2px_rgba(0,0,0,0.04)]'
                    : 'text-[#6B6860] hover:text-[#141413]'
                }`}
              >
                Voice Entry
              </button>
              <button
                type="button"
                role="tab"
                aria-selected={captureMode === 'receipt'}
                onClick={() => setCaptureMode('receipt')}
                className={`rounded-md px-3 py-1.5 text-xs font-medium transition-colors ${
                  captureMode === 'receipt'
                    ? 'bg-[#FFFFFF] text-[#141413] shadow-[0_1px_2px_rgba(0,0,0,0.04)]'
                    : 'text-[#6B6860] hover:text-[#141413]'
                }`}
              >
                Receipt / Parchi
              </button>
            </div>

            {captureMode === 'voice' ? (
              <div className="mt-6 space-y-6">
                <div className="flex flex-col items-center justify-center py-4">
                  <button
                    type="button"
                    disabled={isProcessing}
                    onClick={handleToggleMic}
                    aria-label={isRecording ? 'Stop Voice Recording' : 'Start Voice Recording'}
                    className={`flex h-16 w-16 items-center justify-center rounded-full text-[#FFFFFF] transition-colors focus:outline-none focus:ring-2 focus:ring-[#0F6E4F]/30 focus:ring-offset-2 disabled:opacity-50 ${
                      isRecording
                        ? 'bg-[#C81E1E] hover:bg-[#C81E1E]/90 recording-ring'
                        : 'bg-[#0F6E4F] hover:bg-[#0F6E4F]/90'
                    }`}
                  >
                    {isRecording ? (
                      <Square strokeWidth={1.75} className="h-6 w-6 fill-current" />
                    ) : (
                      <Mic strokeWidth={1.75} className="h-6 w-6" />
                    )}
                  </button>

                  {isRecording && (
                    <span className="mt-3 font-mono text-xs font-medium text-[#C81E1E] tabular-nums">
                      {formatTimer(recordingSeconds)}
                    </span>
                  )}

                  <span className="mt-2.5 text-xs font-medium text-[#6B6860]">
                    {isProcessing
                      ? processingLabel
                      : isRecording
                        ? 'Sun raha hoon — stop karne ke liye dabayein'
                        : 'Urdu ya Roman Urdu mein bolein'}
                  </span>
                </div>

                {/* Text Fallback Input */}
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
                    className="flex-1 rounded-lg border border-[#E5E2D9] bg-[#FAF9F5] px-3 py-2 text-sm text-[#141413] placeholder:text-[#6B6860]/70 focus:border-[#0F6E4F] focus:bg-[#FFFFFF] focus:outline-none"
                  />
                  <button
                    type="submit"
                    disabled={isProcessing || !quickText.trim()}
                    aria-label="Send text entry"
                    className="inline-flex items-center justify-center rounded-lg bg-[#141413] px-3.5 py-2 text-xs font-medium text-[#FFFFFF] transition-colors hover:bg-[#2A2927] disabled:opacity-40"
                  >
                    <Send strokeWidth={1.75} className="h-4 w-4" />
                  </button>
                </form>
              </div>
            ) : (
              <div className="mt-5">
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
                  className="flex cursor-pointer flex-col items-center justify-center rounded-lg border border-dashed border-[#D6D2C7] bg-[#FAF9F5] px-4 py-10 text-center transition-colors hover:border-[#0F6E4F]"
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
                  <Upload strokeWidth={1.75} className="h-6 w-6 text-[#6B6860]" />
                  <p className="mt-3 text-sm font-medium text-[#141413]">
                    {isProcessing ? processingLabel : 'Easypaisa / JazzCash ya Parchi Upload Karein'}
                  </p>
                  <p className="mt-1 text-xs text-[#6B6860]">
                    PNG, JPG, WEBP — Click or drag &amp; drop
                  </p>
                </div>
              </div>
            )}
          </div>

          {/* Quiet Quick Demo Samples Footer */}
          <div className="border-t border-[#E5E2D9] bg-[#FAF9F5] px-5 py-3.5">
            <p className="text-[11px] font-medium uppercase tracking-[0.06em] text-[#6B6860]">
              Quick Demo Samples
            </p>
            <div className="mt-2 flex flex-wrap gap-1.5">
              <button
                type="button"
                disabled={isProcessing}
                onClick={() =>
                  void handleVoiceTextSubmit(
                    'Tariq Bhai ko 1450 rupay ki Cheeni 1kg aur Cooking Oil 1L udhaar likh do'
                  )
                }
                className="inline-flex items-center gap-1.5 rounded-lg border border-[#E5E2D9] bg-[#FFFFFF] px-2.5 py-1.5 text-xs font-medium text-[#141413] transition-colors hover:bg-[#EFECE4]/60 disabled:opacity-50"
              >
                <Mic strokeWidth={1.75} className="h-3.5 w-3.5 text-[#6B6860]" />
                <span>Tariq 1,450 Udhaar</span>
              </button>
              <button
                type="button"
                disabled={isProcessing}
                onClick={() =>
                  void handleVoiceTextSubmit('Cash sale 2200 rupay Atta 10kg aur Doodh Pack')
                }
                className="inline-flex items-center gap-1.5 rounded-lg border border-[#E5E2D9] bg-[#FFFFFF] px-2.5 py-1.5 text-xs font-medium text-[#141413] transition-colors hover:bg-[#EFECE4]/60 disabled:opacity-50"
              >
                <Mic strokeWidth={1.75} className="h-3.5 w-3.5 text-[#6B6860]" />
                <span>Cash Sale 2,200</span>
              </button>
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
                className="inline-flex items-center gap-1.5 rounded-lg border border-[#E5E2D9] bg-[#FFFFFF] px-2.5 py-1.5 text-xs font-medium text-[#141413] transition-colors hover:bg-[#EFECE4]/60 disabled:opacity-50"
              >
                <Smartphone strokeWidth={1.75} className="h-3.5 w-3.5 text-[#6B6860]" />
                <span>Easypaisa Rs. 1,500</span>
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
                className="inline-flex items-center gap-1.5 rounded-lg border border-[#E5E2D9] bg-[#FFFFFF] px-2.5 py-1.5 text-xs font-medium text-[#141413] transition-colors hover:bg-[#EFECE4]/60 disabled:opacity-50"
              >
                <FileText strokeWidth={1.75} className="h-3.5 w-3.5 text-[#6B6860]" />
                <span>Handwritten Parchi</span>
              </button>
            </div>
          </div>
        </div>

        {/* Right: Human Gate or Recent Ledger */}
        <div className="lg:col-span-6">
          {proposal ? (
            <ProposalCard
              proposal={proposal}
              inspectorMode={inspectorMode}
              isCommitting={isCommitting}
              onConfirm={handleConfirmProposal}
              onDismiss={() => setProposal(null)}
            />
          ) : (
            renderLedgerList()
          )}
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

      {/* Show Recent Ledger below when ProposalCard occupies the right column */}
      {proposal && renderLedgerList()}
    </div>
  );
};
