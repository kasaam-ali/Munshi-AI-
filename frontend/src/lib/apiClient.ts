import type {
  CommitTransactionRequest,
  CommitTransactionResponse,
  DailyClosingReport,
  DashboardResponse,
  HealthResponse,
  PendingEntryProposal,
  UpdateLimitResponse,
  WeeklyPulseReport,
} from '../types/api';

const API_BASE = '/api/v1';

async function handleResponse<T>(res: Response): Promise<T> {
  if (!res.ok) {
    let message = `Request failed (${res.status})`;
    try {
      const data = await res.json();
      if (typeof data?.detail === 'string') {
        message = data.detail;
      } else if (typeof data?.message === 'string') {
        message = data.message;
      }
    } catch {
      const text = await res.text().catch(() => '');
      if (text) message = text;
    }
    throw new Error(message);
  }
  return res.json() as Promise<T>;
}

export const apiClient = {
  async getHealth(): Promise<HealthResponse> {
    const res = await fetch(`${API_BASE}/health`);
    return handleResponse<HealthResponse>(res);
  },

  async getDashboard(): Promise<DashboardResponse> {
    const res = await fetch(`${API_BASE}/dashboard`);
    return handleResponse<DashboardResponse>(res);
  },

  async intakeVoiceAudio(audioBlob: Blob, filename = 'voice.webm'): Promise<PendingEntryProposal> {
    const formData = new FormData();
    formData.append('audio', audioBlob, filename);
    const res = await fetch(`${API_BASE}/intake/voice`, {
      method: 'POST',
      body: formData,
    });
    return handleResponse<PendingEntryProposal>(res);
  },

  async intakeVoiceText(transcriptText: string): Promise<PendingEntryProposal> {
    const formData = new FormData();
    formData.append('transcript_text', transcriptText);
    const res = await fetch(`${API_BASE}/intake/voice`, {
      method: 'POST',
      body: formData,
    });
    return handleResponse<PendingEntryProposal>(res);
  },

  async intakeReceipt(image: File | Blob, filename = 'receipt.png', sourceHint?: string): Promise<PendingEntryProposal> {
    const formData = new FormData();
    formData.append('image', image, filename);
    if (sourceHint) {
      formData.append('source_hint', sourceHint);
    }
    const res = await fetch(`${API_BASE}/intake/receipt`, {
      method: 'POST',
      body: formData,
    });
    return handleResponse<PendingEntryProposal>(res);
  },

  async commitTransaction(payload: CommitTransactionRequest): Promise<CommitTransactionResponse> {
    const res = await fetch(`${API_BASE}/transactions/commit`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(payload),
    });
    return handleResponse<CommitTransactionResponse>(res);
  },

  async runDailyClosing(): Promise<DailyClosingReport> {
    const res = await fetch(`${API_BASE}/loops/daily-closing`, {
      method: 'POST',
    });
    return handleResponse<DailyClosingReport>(res);
  },

  async runWeeklyPulse(): Promise<WeeklyPulseReport> {
    const res = await fetch(`${API_BASE}/loops/weekly-pulse`, {
      method: 'POST',
    });
    return handleResponse<WeeklyPulseReport>(res);
  },

  async updateCustomerLimit(customerId: string, newLimitPkr: number): Promise<UpdateLimitResponse> {
    const res = await fetch(`${API_BASE}/customers/${encodeURIComponent(customerId)}/limit`, {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ new_limit_pkr: newLimitPkr }),
    });
    return handleResponse<UpdateLimitResponse>(res);
  },
};

export function formatPKR(amount: number | undefined | null): string {
  const safe = Number.isFinite(Number(amount)) ? Number(amount) : 0;
  return `Rs. ${Math.round(safe).toLocaleString('en-PK')}`;
}

export function buildVasooliWhatsAppUrl(name: string, phone: string, balancePkr: number): string {
  const digits = phone.replace(/[^0-9]/g, '');
  const intl = digits.startsWith('0') ? `92${digits.slice(1)}` : digits || '923000000000';
  const msg = `Assalam-o-Alaikum ${name} bhai, aap ke khate mein Rs. ${Math.round(balancePkr).toLocaleString('en-PK')} baqi hain. Baraye meherbani jald ada kar dein. Shukriya — Al-Madina Karyana`;
  return `https://wa.me/${intl}?text=${encodeURIComponent(msg)}`;
}
