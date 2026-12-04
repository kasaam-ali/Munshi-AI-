export type TransactionType = 'UDHAAR' | 'PAYMENT' | 'CASH_SALE';

export interface HealthResponse {
  status: string;
  service: string;
  db_mode: string;
  gemini_configured: boolean;
  gemini_model: string;
  sheets_connected: boolean;
  sheet_url: string | null;
}

export interface DashboardKPIs {
  total_lena_hai_pkr: number;
  aaj_ki_sale_pkr: number;
  aaj_cash_in_pkr: number;
  aaj_udhaar_out_pkr: number;
  overdue_count: number;
  total_customers: number;
}

export interface Customer {
  customer_id: string;
  name: string;
  phone: string;
  balance_pkr: number;
  credit_limit_pkr: number;
  days_overdue: number;
  last_activity?: string;
  updated_at?: string;
  whatsapp_vasooli_url?: string;
}

export interface Transaction {
  tx_id: string;
  customer_id: string;
  customer_name: string;
  type: TransactionType;
  amount_pkr: number;
  items: string[];
  tid?: string | null;
  payment_method?: string | null;
  source?: string;
  created_at: string;
  balance_after_pkr?: number;
  sheets_synced?: boolean;
}

export interface PendingEntryProposal {
  proposal_id: string;
  source: string;
  transcript_or_summary: string;
  customer_id: string | null;
  customer_name: string;
  matched_existing_customer: boolean;
  customer_ambiguous: boolean;
  type: TransactionType;
  amount_pkr: number;
  items: string[];
  tid: string | null;
  payment_method: string | null;
  confidence: number;
  duplicate_tid_blocked: boolean;
  duplicate_tid_reason: string | null;
  current_balance_pkr: number;
  projected_balance_pkr: number;
  credit_limit_pkr: number;
  limit_exceeded: boolean;
  requires_human_override: boolean;
  urdu_summary: string;
  deterministic_checks: string[];
  additional_proposals?: PendingEntryProposal[];
}

export interface CommitTransactionRequest {
  proposal_id: string;
  customer_id: string | null;
  customer_name: string;
  type: TransactionType;
  amount_pkr: number;
  items: string[];
  tid: string | null;
  payment_method: string | null;
  confirmed: true;
  override_limit: boolean;
}

export interface CommitTransactionResponse {
  transaction: Transaction;
  customer: Customer;
  sheets_synced: boolean;
  urdu_confirmation: string;
}

export interface DailyCustomerSummary {
  customer_id?: string;
  customer_name: string;
  aaj_udhaar_pkr?: number;
  aaj_payment_pkr?: number;
  closing_balance_pkr: number;
  tx_count?: number;
}

export interface DailyClosingReport {
  closing_id: string;
  date_str: string;
  created_at: string;
  total_sale_pkr: number;
  cash_in_pkr: number;
  udhaar_out_pkr: number;
  tx_count: number;
  customer_summaries: DailyCustomerSummary[];
  overdue_customers: Customer[];
  urdu_brief: string;
  sheets_synced: boolean;
}

export interface RestockAlert {
  item_name: string;
  total_units_7d: number;
  last_48h_units: number;
  prior_5d_daily_avg: number;
  spike_pct: number;
  urgency: string;
  recommended_order_qty: string | number;
  urdu_advice: string;
  whatsapp_supplier_url: string;
}

export interface TopDebtor {
  customer_id: string;
  name: string;
  phone?: string;
  balance_pkr: number;
  credit_limit_pkr?: number;
  days_overdue: number;
  whatsapp_vasooli_url?: string;
}

export interface WeeklyPulseReport {
  report_id: string;
  created_at: string;
  period_label: string;
  total_sale_7d_pkr: number;
  total_cash_in_7d_pkr: number;
  total_udhaar_7d_pkr: number;
  recovery_rate_pct: number;
  top_debtors: TopDebtor[];
  restock_alerts: RestockAlert[];
  urdu_weekly_brief: string;
  sheets_synced: boolean;
}

export interface DashboardResponse {
  kpis: DashboardKPIs;
  customers: Customer[];
  recent_transactions: Transaction[];
  latest_daily_closing: DailyClosingReport | null;
  latest_weekly_pulse: WeeklyPulseReport | null;
  sheets_connected: boolean;
  sheet_url: string | null;
}

export interface UpdateLimitResponse {
  customer: Customer;
  sheets_synced: boolean;
}

export type TabId = 'home' | 'entry' | 'customers' | 'closing' | 'weekly';
