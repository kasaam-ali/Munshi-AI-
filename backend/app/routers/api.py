from __future__ import annotations

from datetime import datetime, timezone
from typing import Optional
from uuid import uuid4

from fastapi import APIRouter, File, Form, HTTPException, Query, Request, UploadFile
from fastapi.responses import Response

from app.agents.gemini_intake import (
    cached_urdu_tts,
    convert_brief_script,
    extract_from_receipt,
    extract_from_voice,
    generate_daily_closing_brief,
    generate_weekly_pulse_brief,
    is_gemini_configured,
)
from app.config import get_settings
from app.db.repository import get_repository
from app.deterministic.ledger_engine import (
    apply_commit_rules,
    build_pending_proposal,
    compute_daily_closing,
    compute_weekly_pulse_and_restock,
)
from app.models.schemas import (
    CustomerRecord,
    DailyClosingReport,
    DashboardKPIs,
    DashboardResponse,
    HealthResponse,
    LimitUpdateRequest,
    PendingEntryProposal,
    TransactionCommitRequest,
    TransactionCommitResponse,
    UpdateLimitResponse,
    WeeklyPulseReport,
)
from app.services.sheets_sync import get_sheets_sync

router = APIRouter(prefix="/api/v1", tags=["munshi-ai"])


@router.get("/health", response_model=HealthResponse)
def health() -> HealthResponse:
    settings = get_settings()
    repo = get_repository()
    sheets = get_sheets_sync()
    return HealthResponse(
        status="ok",
        db_mode=repo.db_mode,  # type: ignore[arg-type]
        sheets_connected=sheets.is_connected,
        google_sheet_url=sheets.sheet_url,
        gemini_configured=is_gemini_configured(),
        active_model=settings.GEMINI_MODEL,
    )


@router.get("/tts")
def tts(text: str = Query(..., min_length=1)) -> Response:
    wav_bytes = cached_urdu_tts(text)
    return Response(content=wav_bytes, media_type="audio/wav")


@router.get("/translate-brief")
def translate_brief(
    text: str = Query(..., min_length=1),
    target: str = Query("urdu", pattern="^(urdu|roman)$"),
) -> dict:
    converted = convert_brief_script(text, target)  # type: ignore[arg-type]
    return {"text": converted, "target": target}


@router.get("/dashboard", response_model=DashboardResponse)
def dashboard() -> DashboardResponse:
    settings = get_settings()
    repo = get_repository()
    sheets = get_sheets_sync()

    customers = repo.list_customers()
    transactions = repo.list_transactions()
    closings = repo.list_daily_closings()
    pulses = repo.list_weekly_pulses()

    today_str = settings.REFERENCE_TODAY
    today_closing = compute_daily_closing(transactions, customers, target_date=today_str)

    total_lena_hai = sum(c.balance_pkr for c in customers if c.balance_pkr > 0)
    overdue_count = sum(1 for c in customers if c.is_overdue or c.limit_breached)

    kpis = DashboardKPIs(
        total_lena_hai_pkr=total_lena_hai,
        aaj_ki_sale_pkr=today_closing["total_sale_pkr"],
        aaj_cash_in_pkr=today_closing["cash_in_pkr"],
        aaj_udhaar_out_pkr=today_closing["udhaar_out_pkr"],
        overdue_count=overdue_count,
        total_customers=len(customers),
    )

    return DashboardResponse(
        kpis=kpis,
        total_lena_hai_pkr=total_lena_hai,
        aaj_ki_sale_pkr=today_closing["total_sale_pkr"],
        aaj_cash_in_pkr=today_closing["cash_in_pkr"],
        aaj_udhaar_out_pkr=today_closing["udhaar_out_pkr"],
        overdue_count=overdue_count,
        customers=customers,
        recent_transactions=transactions[:25],
        latest_daily_closing=closings[0] if closings else None,
        latest_weekly_pulse=pulses[0] if pulses else None,
        past_closings=closings[:10],
        sheets_connected=sheets.is_connected,
        google_sheet_url=sheets.sheet_url,
        sheet_url=sheets.sheet_url,
    )


@router.post("/intake/voice", response_model=PendingEntryProposal)
async def intake_voice(request: Request) -> PendingEntryProposal:
    repo = get_repository()
    customers = repo.list_customers()
    transactions = repo.list_transactions()
    customer_names = [c.name for c in customers]

    text_val: Optional[str] = None
    audio_bytes: Optional[bytes] = None
    mime_type: Optional[str] = None

    content_type = request.headers.get("content-type", "")
    if "application/json" in content_type:
        body = await request.json()
        text_val = body.get("text") or body.get("transcript_text")
    else:
        form = await request.form()
        raw_text = form.get("text") or form.get("transcript_text")
        if isinstance(raw_text, str) and raw_text.strip():
            text_val = raw_text.strip()
        audio_file = form.get("audio") or form.get("file")
        if audio_file is not None and hasattr(audio_file, "read"):
            audio_bytes = await audio_file.read()
            mime_type = getattr(audio_file, "content_type", "audio/webm")

    if not text_val and not audio_bytes:
        raise HTTPException(
            status_code=400, detail="Provide either 'text' or 'audio' file."
        )

    extracted_entries = extract_from_voice(
        text=text_val,
        audio_bytes=audio_bytes,
        mime_type=mime_type,
        customer_names=customer_names,
    )
    if not isinstance(extracted_entries, list):
        extracted_entries = [extracted_entries]

    proposals: list[PendingEntryProposal] = []
    for item in extracted_entries:
        proposals.append(
            build_pending_proposal(
                source="VOICE",
                transcript_or_summary=item.transcript_or_summary or (text_val or "Voice entry"),
                customer_name=item.customer_name,
                tx_type=item.type,
                amount_pkr=item.amount_pkr,
                items=item.items,
                tid=item.tid,
                payment_method=item.payment_method,
                confidence=item.confidence,
                customers=customers,
                existing_transactions=transactions,
            )
        )

    primary = proposals[0]
    if len(proposals) > 1:
        primary.additional_proposals = proposals[1:]
    return primary


@router.post("/intake/receipt", response_model=PendingEntryProposal)
async def intake_receipt(
    file: Optional[UploadFile] = File(None),
    image: Optional[UploadFile] = File(None),
    source_hint: Optional[str] = Form(None),
) -> PendingEntryProposal:
    upload = image or file
    if upload is None:
        raise HTTPException(status_code=400, detail="Provide 'image' or 'file' upload.")

    repo = get_repository()
    customers = repo.list_customers()
    transactions = repo.list_transactions()
    customer_names = [c.name for c in customers]

    image_bytes = await upload.read()
    if not image_bytes:
        raise HTTPException(status_code=400, detail="Uploaded receipt file is empty.")

    filename = upload.filename or "receipt.png"
    mime_type = upload.content_type or "image/png"

    extracted = extract_from_receipt(
        image_bytes=image_bytes,
        mime_type=mime_type,
        customer_names=customer_names,
        filename=filename,
    )

    hint = (source_hint or "").upper()
    source = (
        "PARCHI"
        if hint == "PARCHI" or "parchi" in filename.lower() or extracted.payment_method == "KHATA"
        else "RECEIPT"
    )
    return build_pending_proposal(
        source=source,  # type: ignore[arg-type]
        transcript_or_summary=extracted.transcript_or_summary or f"Scanned {filename}",
        customer_name=extracted.customer_name,
        tx_type=extracted.type,
        amount_pkr=extracted.amount_pkr,
        items=extracted.items,
        tid=extracted.tid,
        payment_method=extracted.payment_method,
        confidence=extracted.confidence,
        customers=customers,
        existing_transactions=transactions,
    )


@router.post("/transactions/commit", response_model=TransactionCommitResponse)
def commit_transaction(req: TransactionCommitRequest) -> TransactionCommitResponse:
    if not req.confirmed:
        return TransactionCommitResponse(
            status="CANCELLED",
            urdu_confirmation="Entry mansookh kar di gayi hai.",
            reason="User cancelled at Human Gate.",
        )

    settings = get_settings()
    repo = get_repository()
    sheets = get_sheets_sync()

    customers = repo.list_customers()
    transactions = repo.list_transactions()

    status, tx, updated_cust, block_reason = apply_commit_rules(
        customer_id=req.customer_id,
        customer_name=req.customer_name,
        tx_type=req.type,
        amount_pkr=req.amount_pkr,
        items=req.items,
        tid=req.tid,
        payment_method=req.payment_method,
        source=req.source,
        notes=req.notes,
        override_limit=req.override_limit,
        customers=customers,
        existing_transactions=transactions,
        today_str=settings.REFERENCE_TODAY,
    )

    if status == "BLOCKED" or tx is None or updated_cust is None:
        return TransactionCommitResponse(
            status="BLOCKED",
            urdu_confirmation=block_reason or "Yeh entry block kar di gayi hai.",
            reason=block_reason,
        )

    repo.save_customer(updated_cust)
    all_customers = repo.list_customers()
    synced = sheets.sync_transaction(tx, all_customers)
    if synced:
        tx = tx.model_copy(update={"sheets_synced": True})
    repo.save_transaction(tx)

    if tx.type == "PAYMENT":
        urdu_conf = (
            f"Shukriya! {updated_cust.name} se Rs. {tx.amount_pkr:,} wasool ho gaye. "
            f"Naya baqaya Rs. {updated_cust.balance_pkr:,} hai."
        )
    elif tx.type == "CASH_SALE":
        urdu_conf = f"Naqad farokht Rs. {tx.amount_pkr:,} khate mein darj ho gayi."
    else:
        urdu_conf = (
            f"{updated_cust.name} ke khate mein Rs. {tx.amount_pkr:,} udhaar likh diya gaya. "
            f"Kul baqaya Rs. {updated_cust.balance_pkr:,} hai."
        )

    return TransactionCommitResponse(
        status="COMMITTED",
        transaction=tx,
        customer=updated_cust,
        sheets_synced=synced,
        urdu_confirmation=urdu_conf,
    )


@router.post("/loops/daily-closing", response_model=DailyClosingReport)
def run_daily_closing() -> DailyClosingReport:
    settings = get_settings()
    repo = get_repository()
    sheets = get_sheets_sync()

    customers = repo.list_customers()
    transactions = repo.list_transactions()
    agg = compute_daily_closing(
        transactions, customers, target_date=settings.REFERENCE_TODAY
    )
    urdu_brief = generate_daily_closing_brief(agg)

    report = DailyClosingReport(
        closing_id=f"close_{uuid4().hex[:8]}",
        date_str=agg["date_str"],
        created_at=datetime.now(timezone.utc).strftime("%Y-%m-%dT%H:%M:%SZ"),
        total_sale_pkr=agg["total_sale_pkr"],
        cash_in_pkr=agg["cash_in_pkr"],
        udhaar_out_pkr=agg["udhaar_out_pkr"],
        tx_count=agg["tx_count"],
        customer_summaries=agg["customer_summaries"],
        overdue_customers=agg["overdue_customers"],
        urdu_brief=urdu_brief,
        sheets_synced=False,
    )
    synced = sheets.sync_daily_closing(report)
    if synced:
        report = report.model_copy(update={"sheets_synced": True})
    repo.save_daily_closing(report)
    return report


@router.post("/loops/weekly-pulse", response_model=WeeklyPulseReport)
def run_weekly_pulse() -> WeeklyPulseReport:
    settings = get_settings()
    repo = get_repository()
    sheets = get_sheets_sync()

    customers = repo.list_customers()
    transactions = repo.list_transactions()
    agg = compute_weekly_pulse_and_restock(
        transactions, customers, ref_date=settings.REFERENCE_TODAY
    )
    urdu_brief = generate_weekly_pulse_brief(agg)

    report = WeeklyPulseReport(
        report_id=f"pulse_{uuid4().hex[:8]}",
        created_at=datetime.now(timezone.utc).strftime("%Y-%m-%dT%H:%M:%SZ"),
        period_label=agg["period_label"],
        total_sale_7d_pkr=agg["total_sale_7d_pkr"],
        total_cash_in_7d_pkr=agg["total_cash_in_7d_pkr"],
        total_udhaar_7d_pkr=agg["total_udhaar_7d_pkr"],
        recovery_rate_pct=agg["recovery_rate_pct"],
        top_debtors=agg["top_debtors"],
        restock_alerts=agg["restock_alerts"],
        urdu_weekly_brief=urdu_brief,
        sheets_synced=sheets.is_connected,
    )
    repo.save_weekly_pulse(report)
    return report


@router.patch("/customers/{customer_id}/limit", response_model=UpdateLimitResponse)
def update_customer_limit(
    customer_id: str, payload: LimitUpdateRequest
) -> UpdateLimitResponse:
    repo = get_repository()
    sheets = get_sheets_sync()
    customer = repo.get_customer(customer_id)
    if customer is None:
        raise HTTPException(status_code=404, detail="Customer not found")

    new_limit = (
        payload.new_limit_pkr
        if payload.new_limit_pkr is not None
        else payload.credit_limit_pkr
    )
    if new_limit is None:
        raise HTTPException(
            status_code=422, detail="Provide credit_limit_pkr or new_limit_pkr."
        )

    updated = customer.model_copy(
        update={
            "credit_limit_pkr": new_limit,
            "limit_breached": (new_limit > 0 and customer.balance_pkr > new_limit),
        }
    )
    repo.save_customer(updated)
    synced = sheets.sync_customers(repo.list_customers())
    return UpdateLimitResponse(customer=updated, sheets_synced=synced)
