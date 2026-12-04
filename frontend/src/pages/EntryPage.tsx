import React, { useEffect, useRef, useState } from 'react';
import {
  Mic,
  Square,
  Upload,
  FileText,
  Smartphone,
  Send,
  CheckCircle2,
  AlertCircle,
  X,
} from 'lucide-react';
import { AnimatePresence, motion } from 'framer-motion';
import type { DashboardResponse, PendingEntryProposal } from '../types/api';
import { apiClient, formatPKR } from '../lib/apiClient';
import { speakUrdu } from '../lib/speech';
import { useLanguage } from '../lib/i18n';
import { ProposalCard, type ProposalConfirmEdits } from '../components/ProposalCard';
import { InspectorBanner } from '../components/InspectorBanner';

interface EntryPageProps {
  dashboard: DashboardResponse;
  inspectorMode: boolean;
  onRefreshDashboard: () => Promise<void>;
  onGoToKhata?: () => void;
}

type CaptureMode = 'voice' | 'receipt';

function formatTimer(seconds: number): string {
  const mins = Math.floor(seconds / 60);
  const secs = seconds % 60;
  return `${String(mins).padStart(2, '0')}:${String(secs).padStart(2, '0')}`;
}

export const EntryPage: React.FC<EntryPageProps> = ({
  dashboard,
  inspectorMode,
  onRefreshDashboard,
}) => {
  const { t, isUrdu } = useLanguage();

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
  const [proposals, setProposals] = useState<PendingEntryProposal[]>([]);
  const [isCommitting, setIsCommitting] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [successMsg, setSuccessMsg] = useState<string | null>(null);

  const applyProposalResponse = (res: PendingEntryProposal) => {
    const all = [res, ...(res.additional_proposals ?? [])];
    setProposals(all);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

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

  useEffect(() => {
    if (!successMsg) return;
    const timer = window.setTimeout(() => setSuccessMsg(null), 5000);
    return () => window.clearTimeout(timer);
  }, [successMsg]);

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
      setErrorMsg(t.micNotSupported);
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
        stream.getTracks().forEach((track) => track.stop());
        const audioBlob = new Blob(audioChunksRef.current, {
          type: recorder.mimeType || 'audio/webm',
        });
        if (audioBlob.size === 0) {
          setErrorMsg('Aawaz record nahi hui — kam az kam 1 second bol kar stop karein.');
          return;
        }

        setIsProcessing(true);
        setProcessingLabel(t.voiceListening);
        try {
          const res = await apiClient.intakeVoiceAudio(audioBlob, 'voice.webm');
          applyProposalResponse(res);
        } catch (err) {
          setErrorMsg(err instanceof Error ? err.message : 'Voice processing failed');
        } finally {
          setIsProcessing(false);
          setProcessingLabel('');
        }
      };

      mediaRecorderRef.current = recorder;
      recorder.start(250);
      setIsRecording(true);
    } catch {
      setErrorMsg(t.micPermissionDenied);
    }
  };

  const handleVoiceTextSubmit = async (textToSend: string) => {
    const clean = textToSend.trim();
    if (!clean) return;
    clearBanners();
    setIsProcessing(true);
    setProcessingLabel(t.voicePreparing);
    try {
      const res = await apiClient.intakeVoiceText(clean);
      applyProposalResponse(res);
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
    setProcessingLabel(t.receiptScanning);
    try {
      const res = await apiClient.intakeReceipt(file, file.name, sourceHint);
      applyProposalResponse(res);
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
    setProcessingLabel(t.scanningFile(filename));
    try {
      const imgRes = await fetch(samplePath);
      if (!imgRes.ok) throw new Error(`Sample image load failed: ${samplePath}`);
      const blob = await imgRes.blob();
      const res = await apiClient.intakeReceipt(blob, filename, sourceHint);
      applyProposalResponse(res);
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : 'Sample scan failed');
    } finally {
      setIsProcessing(false);
      setProcessingLabel('');
    }
  };

  const handleConfirmProposal = async (
    targetProposal: PendingEntryProposal,
    edits: ProposalConfirmEdits
  ) => {
    clearBanners();
    setIsCommitting(true);
    try {
      const customerChanged =
        edits.customerName.trim().toLowerCase() !== targetProposal.customer_name.trim().toLowerCase();
      const res = await apiClient.commitTransaction({
        proposal_id: targetProposal.proposal_id,
        customer_id: customerChanged ? null : targetProposal.customer_id,
        customer_name: edits.customerName,
        type: edits.txType,
        amount_pkr: edits.amountPkr,
        items: targetProposal.items,
        tid: targetProposal.tid,
        payment_method: targetProposal.payment_method,
        confirmed: true,
        override_limit: edits.overrideLimit,
      });

      setProposals((prev) => prev.filter((p) => p.proposal_id !== targetProposal.proposal_id));
      setSuccessMsg(
        t.khataUpdatedToast(
          res.customer.name,
          formatPKR(res.transaction.amount_pkr),
          res.sheets_synced
        )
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
    <div className="mx-auto w-full max-w-3xl space-y-5">
      {/* Top-Right Emerald Toast on Commit */}
      <AnimatePresence>
        {successMsg && (
          <motion.div
            initial={{ opacity: 0, y: -10, scale: 0.98 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: -10, scale: 0.98 }}
            role="status"
            className="fixed top-20 right-5 z-50 flex max-w-sm items-center gap-2.5 rounded-2xl border border-[#BCEAD5] bg-[#009B52] px-4 py-3 text-xs font-medium text-white shadow-[0_12px_32px_-8px_rgba(0,155,82,0.45)]"
          >
            <CheckCircle2 strokeWidth={2} className="h-4 w-4 shrink-0" />
            <span className="flex-1">{successMsg}</span>
            <button
              type="button"
              onClick={() => setSuccessMsg(null)}
              aria-label="Dismiss toast"
              className="rounded p-0.5 text-white/80 hover:text-white"
            >
              <X strokeWidth={2} className="h-3.5 w-3.5" />
            </button>
          </motion.div>
        )}
      </AnimatePresence>

      {/* Page Title */}
      <div className="px-1">
        <h1
          className={`text-[28px] leading-[1.2] font-bold tracking-[-0.025em] text-[#0A1E3F] ${
            isUrdu ? 'urdu-text leading-[2.1]' : ''
          }`}
        >
          {t.entryTitle}
        </h1>
        <p className={`mt-1 text-[14px] leading-[1.45] font-normal text-[#4E607A] ${isUrdu ? 'urdu-text leading-[2.1]' : ''}`}>
          {t.entrySubtitle}
        </p>
      </div>

      {/* Error Banner */}
      {errorMsg && (
        <div
          role="alert"
          className="flex items-center gap-2.5 rounded-2xl border border-[#FECACA] bg-[#FEF2F2] px-4 py-3 text-sm font-medium text-[#DC2626]"
        >
          <AlertCircle strokeWidth={1.75} className="h-4 w-4 shrink-0" />
          <span>{errorMsg}</span>
        </div>
      )}

      {/* 2. Verification Slip(s) at TOP when proposals.length > 0 */}
      {proposals.length > 0 && (
        <div className="space-y-4">
          {proposals.length > 1 && (
            <div className="flex items-center justify-between rounded-2xl border border-[#BCEAD5] bg-[#E8F7F0] px-4 py-2.5 text-xs font-medium text-[#009B52]">
              <span>{t.batchEntriesNotice(proposals.length)}</span>
            </div>
          )}
          {proposals.map((item) => (
            <ProposalCard
              key={item.proposal_id}
              proposal={item}
              inspectorMode={inspectorMode}
              isCommitting={isCommitting}
              onConfirm={(edits) => handleConfirmProposal(item, edits)}
              onDismiss={() =>
                setProposals((prev) => prev.filter((p) => p.proposal_id !== item.proposal_id))
              }
            />
          ))}
        </div>
      )}

      {/* 3. Hero Capture Card */}
      <section className="overflow-hidden rounded-xl border border-[#0A1E3F]/[0.08] bg-white shadow-[0_1px_2px_rgba(10,30,63,0.04),0_12px_32px_-16px_rgba(10,30,63,0.08)]">
        <div className="px-5 py-5">
          {/* Segmented Mode Switch with layoutId="captureMode" */}
          <div
            role="tablist"
            aria-label="Entry Capture Mode"
            className="mx-auto grid max-w-sm grid-cols-2 rounded-xl border border-[#0A1E3F]/[0.08] bg-[#F4F7FB] p-1"
          >
            <button
              type="button"
              role="tab"
              aria-selected={captureMode === 'voice'}
              onClick={() => setCaptureMode('voice')}
              className={`relative rounded-lg px-3 py-2 text-xs font-semibold transition-colors ${
                captureMode === 'voice' ? 'text-[#0A1E3F]' : 'text-[#4E607A] hover:text-[#0A1E3F]'
              }`}
            >
              {captureMode === 'voice' && (
                <motion.span
                  layoutId="captureMode"
                  transition={{ type: 'spring', stiffness: 450, damping: 34 }}
                  className="absolute inset-0 rounded-lg bg-white shadow-[0_1px_2px_rgba(10,30,63,0.06)]"
                  aria-hidden="true"
                />
              )}
              <span className="relative z-10">{t.voiceEntry}</span>
            </button>
            <button
              type="button"
              role="tab"
              aria-selected={captureMode === 'receipt'}
              onClick={() => setCaptureMode('receipt')}
              className={`relative rounded-lg px-3 py-2 text-xs font-semibold transition-colors ${
                captureMode === 'receipt' ? 'text-[#0A1E3F]' : 'text-[#4E607A] hover:text-[#0A1E3F]'
              }`}
            >
              {captureMode === 'receipt' && (
                <motion.span
                  layoutId="captureMode"
                  transition={{ type: 'spring', stiffness: 450, damping: 34 }}
                  className="absolute inset-0 rounded-lg bg-white shadow-[0_1px_2px_rgba(10,30,63,0.06)]"
                  aria-hidden="true"
                />
              )}
              <span className="relative z-10">{t.receiptParchi}</span>
            </button>
          </div>

          {captureMode === 'voice' ? (
            <div className="mt-7 space-y-6">
              {/* Tactile 88px Quill Emerald Mic Orb */}
              <div className="flex flex-col items-center justify-center py-3">
                <div className="relative flex items-center justify-center">
                  {/* Concentric ambient breathing rings */}
                  <span
                    aria-hidden="true"
                    className={`absolute h-[116px] w-[116px] rounded-full border transition-all duration-500 ${
                      isRecording
                        ? 'border-[#DC2626]/25 bg-[#DC2626]/5 animate-ping'
                        : 'border-[#009B52]/15 bg-[#E8F7F0]/40'
                    }`}
                  />
                  <span
                    aria-hidden="true"
                    className={`absolute h-[102px] w-[102px] rounded-full border ${
                      isRecording ? 'border-[#DC2626]/30' : 'border-[#BCEAD5]/70'
                    }`}
                  />

                  <button
                    type="button"
                    disabled={isProcessing}
                    onClick={handleToggleMic}
                    aria-label={isRecording ? 'Stop Voice Recording' : 'Start Voice Recording'}
                    className={`relative z-10 flex h-[88px] w-[88px] items-center justify-center rounded-full text-white transition-all focus:outline-none focus:ring-2 focus:ring-[#009B52]/40 focus:ring-offset-2 disabled:opacity-50 ${
                      isRecording
                        ? 'bg-[#DC2626] hover:bg-[#DC2626]/90 recording-ring shadow-[inset_0_1px_1px_rgba(255,255,255,0.35)]'
                        : 'bg-[#009B52] hover:bg-[#009B52]/95 shadow-[inset_0_1px_1px_rgba(255,255,255,0.35),0_10px_25px_-6px_rgba(0,155,82,0.45)]'
                    }`}
                  >
                    {isRecording ? (
                      <Square strokeWidth={2} className="h-7 w-7 fill-current" />
                    ) : (
                      <Mic strokeWidth={2} className="h-8 w-8" />
                    )}
                  </button>
                </div>

                {/* Equalizer Bars + Timer when recording */}
                {isRecording && (
                  <div className="mt-4 flex items-center gap-2.5">
                    <div className="flex items-end gap-1 h-4" aria-hidden="true">
                      {[0, 100, 200, 80, 160].map((delay, idx) => (
                        <span
                          key={idx}
                          className="w-1 h-4 rounded-full bg-[#DC2626] origin-bottom animate-[eqBar_0.75s_ease-in-out_infinite]"
                          style={{ animationDelay: `${delay}ms` }}
                        />
                      ))}
                    </div>
                    <span className="font-mono text-xs font-semibold text-[#DC2626] tabular-nums">
                      {formatTimer(recordingSeconds)}
                    </span>
                  </div>
                )}

                <span
                  className={`mt-3 text-xs font-medium text-[#4E607A] ${
                    isUrdu ? 'urdu-text' : ''
                  }`}
                >
                  {isProcessing
                    ? processingLabel
                    : isRecording
                      ? t.micActivePrompt
                      : t.micIdlePrompt}
                </span>
              </div>

              {/* Sleek Inline Command Input */}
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
                  placeholder={t.quickTextPlaceholder}
                  className="flex-1 rounded-xl border border-[#0A1E3F]/15 bg-[#F4F7FB] px-3.5 py-2.5 text-sm text-[#0A1E3F] placeholder:text-[#7E8FA6] focus:border-[#009B52] focus:bg-white focus:outline-none"
                />
                <button
                  type="submit"
                  disabled={isProcessing || !quickText.trim()}
                  aria-label="Send text entry"
                  className="inline-flex items-center justify-center rounded-xl bg-[#0A1E3F] px-4 py-2.5 text-xs font-semibold text-white transition-colors hover:bg-[#163668] disabled:opacity-40"
                >
                  <Send strokeWidth={1.75} className="h-4 w-4" />
                </button>
              </form>
            </div>
          ) : (
            <div className="mt-6">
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
                className="flex cursor-pointer flex-col items-center justify-center rounded-xl border border-dashed border-[#0A1E3F]/20 bg-[#F4F7FB]/60 px-4 py-12 text-center transition-colors hover:border-[#009B52] hover:bg-[#E8F7F0]/30"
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
                <div className="flex h-12 w-12 items-center justify-center rounded-2xl border border-[#0A1E3F]/10 bg-white text-[#4E607A] shadow-sm">
                  <Upload strokeWidth={1.75} className="h-5 w-5" />
                </div>
                <p className="mt-3.5 text-sm font-semibold text-[#0A1E3F]">
                  {isProcessing ? processingLabel : t.uploadPrompt}
                </p>
                <p className="mt-1 text-xs text-[#7E8FA6]">{t.uploadHint}</p>
              </div>
            </div>
          )}
        </div>

        {/* Quiet Demo Footer */}
        <div className="border-t border-[#0A1E3F]/[0.06] bg-[#F8FAFC] px-6 py-3.5">
          <p className="text-[11px] font-semibold uppercase tracking-[0.06em] text-[#7E8FA6]">
            {t.quickDemoSamples}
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
              className="inline-flex items-center gap-1.5 rounded-xl border border-[#0A1E3F]/10 bg-white px-3 py-1.5 text-xs font-medium text-[#0A1E3F] transition-colors hover:border-[#009B52]/40 hover:bg-[#E8F7F0]/40 disabled:opacity-50"
            >
              <Mic strokeWidth={1.75} className="h-3.5 w-3.5 text-[#009B52]" />
              <span>{t.sampleTariq}</span>
            </button>
            <button
              type="button"
              disabled={isProcessing}
              onClick={() =>
                void handleVoiceTextSubmit('Cash sale 2200 rupay Atta 10kg aur Doodh Pack')
              }
              className="inline-flex items-center gap-1.5 rounded-xl border border-[#0A1E3F]/10 bg-white px-3 py-1.5 text-xs font-medium text-[#0A1E3F] transition-colors hover:border-[#009B52]/40 hover:bg-[#E8F7F0]/40 disabled:opacity-50"
            >
              <Mic strokeWidth={1.75} className="h-3.5 w-3.5 text-[#009B52]" />
              <span>{t.sampleCash}</span>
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
              className="inline-flex items-center gap-1.5 rounded-xl border border-[#0A1E3F]/10 bg-white px-3 py-1.5 text-xs font-medium text-[#0A1E3F] transition-colors hover:border-[#009B52]/40 hover:bg-[#E8F7F0]/40 disabled:opacity-50"
            >
              <Smartphone strokeWidth={1.75} className="h-3.5 w-3.5 text-[#4E607A]" />
              <span>{t.sampleEasypaisa}</span>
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
              className="inline-flex items-center gap-1.5 rounded-xl border border-[#0A1E3F]/10 bg-white px-3 py-1.5 text-xs font-medium text-[#0A1E3F] transition-colors hover:border-[#009B52]/40 hover:bg-[#E8F7F0]/40 disabled:opacity-50"
            >
              <FileText strokeWidth={1.75} className="h-3.5 w-3.5 text-[#4E607A]" />
              <span>{t.sampleParchi}</span>
            </button>
          </div>
        </div>
      </section>

      {inspectorMode && (
        <InspectorBanner
          loopType="INNER"
          title={t.innerLoopTitle}
          checks={[
            'Gemini Structured Extraction',
            'Deterministic PKR Balance Math',
            'Duplicate TID Blocker',
            'Credit Limit Human Gate',
          ]}
          sheetsSynced={dashboard.sheets_connected}
        />
      )}
    </div>
  );
};
