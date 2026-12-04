from __future__ import annotations

from typing import Literal, Optional
from pydantic import BaseModel, Field


TransactionType = Literal["UDHAAR", "PAYMENT", "CASH_SALE"]
PaymentMethod = Literal["CASH", "EASYPAISA", "JAZZCASH", "RAAST", "KHATA"]
TransactionSource = Literal["VOICE", "RECEIPT", "PARCHI", "SEED"]
RestockUrgency = Literal["RESTOCK_URGENT", "FAST_MOVING"]


class CustomerRecord(BaseModel):
    customer_id: str
    name: str
    phone: str
    balance_pkr: int = 0
    credit_limit_pkr: int = 0
    days_overdue: int = 0
    last_activity_date: str
    is_overdue: bool = False
    limit_breached: bool = False
    whatsapp_vasooli_url: str = ""


class TransactionRecord(BaseModel):
    tx_id: str
    created_at: str
    date_str: str
    customer_id: str
    customer_name: str
    type: TransactionType
    amount_pkr: int = Field(ge=0)
    items: list[str] = Field(default_factory=list)
    tid: Optional[str] = None
    payment_method: PaymentMethod = "CASH"
    balance_before_pkr: int = 0
    balance_after_pkr: int = 0
    source: TransactionSource = "VOICE"
    sheets_synced: bool = False
    notes: Optional[str] = None


class PendingEntryProposal(BaseModel):
    proposal_id: str
    source: TransactionSource
    transcript_or_summary: str
    customer_id: Optional[str] = None
    customer_name: str
    matched_existing_customer: bool = False
    customer_ambiguous: bool = False
    type: TransactionType
    amount_pkr: int = Field(ge=0)
    items: list[str] = Field(default_factory=list)
    tid: Optional[str] = None
    payment_method: PaymentMethod = "CASH"
    confidence: float = Field(default=0.9, ge=0.0, le=1.0)
    duplicate_tid_blocked: bool = False
    duplicate_tid_reason: Optional[str] = None
    current_balance_pkr: int = 0
    projected_balance_pkr: int = 0
    credit_limit_pkr: int = 0
    limit_exceeded: bool = False
    requires_human_override: bool = False
    urdu_summary: str
    deterministic_checks: list[str] = Field(default_factory=list)
    additional_proposals: list["PendingEntryProposal"] = Field(default_factory=list)


PendingEntryProposal.model_rebuild()


class TransactionCommitRequest(BaseModel):
    proposal_id: Optional[str] = None
    confirmed: bool = True
    override_limit: bool = False
    customer_id: Optional[str] = None
    customer_name: str
    type: TransactionType
    amount_pkr: int = Field(ge=0)
    items: list[str] = Field(default_factory=list)
    tid: Optional[str] = None
    payment_method: PaymentMethod = "CASH"
    source: TransactionSource = "VOICE"
    notes: Optional[str] = None


class TransactionCommitResponse(BaseModel):
    status: Literal["COMMITTED", "BLOCKED", "CANCELLED"]
    transaction: Optional[TransactionRecord] = None
    customer: Optional[CustomerRecord] = None
    sheets_synced: bool = False
    urdu_confirmation: str
    reason: Optional[str] = None


class DailyClosingReport(BaseModel):
    closing_id: str
    date_str: str
    created_at: str
    total_sale_pkr: int
    cash_in_pkr: int
    udhaar_out_pkr: int
    tx_count: int
    customer_summaries: list[dict] = Field(default_factory=list)
    overdue_customers: list[dict] = Field(default_factory=list)
    urdu_brief: str
    sheets_synced: bool = False


class RestockAlertItem(BaseModel):
    item_name: str
    total_units_7d: int
    last_48h_units: int
    prior_5d_daily_avg: float
    spike_pct: int
    urgency: RestockUrgency
    recommended_order_qty: str
    urdu_advice: str
    whatsapp_supplier_url: str


class WeeklyPulseReport(BaseModel):
    report_id: str
    created_at: str
    period_label: str
    total_sale_7d_pkr: int
    total_cash_in_7d_pkr: int
    total_udhaar_7d_pkr: int
    recovery_rate_pct: float
    top_debtors: list[dict] = Field(default_factory=list)
    restock_alerts: list[RestockAlertItem] = Field(default_factory=list)
    urdu_weekly_brief: str
    sheets_synced: bool = False


class DashboardKPIs(BaseModel):
    total_lena_hai_pkr: int
    aaj_ki_sale_pkr: int
    aaj_cash_in_pkr: int
    aaj_udhaar_out_pkr: int
    overdue_count: int
    total_customers: int


class DashboardResponse(BaseModel):
    kpis: DashboardKPIs
    total_lena_hai_pkr: int
    aaj_ki_sale_pkr: int
    aaj_cash_in_pkr: int
    aaj_udhaar_out_pkr: int
    overdue_count: int
    customers: list[CustomerRecord]
    recent_transactions: list[TransactionRecord]
    latest_daily_closing: Optional[DailyClosingReport] = None
    latest_weekly_pulse: Optional[WeeklyPulseReport] = None
    past_closings: list[DailyClosingReport] = Field(default_factory=list)
    sheets_connected: bool = False
    google_sheet_url: Optional[str] = None
    sheet_url: Optional[str] = None


class LimitUpdateRequest(BaseModel):
    credit_limit_pkr: Optional[int] = Field(default=None, ge=0)
    new_limit_pkr: Optional[int] = Field(default=None, ge=0)


class UpdateLimitResponse(BaseModel):
    customer: CustomerRecord
    sheets_synced: bool = False


class HealthResponse(BaseModel):
    status: str = "ok"
    db_mode: Literal["local_json", "firestore"]
    sheets_connected: bool
    google_sheet_url: Optional[str] = None
    gemini_configured: bool
    active_model: str
