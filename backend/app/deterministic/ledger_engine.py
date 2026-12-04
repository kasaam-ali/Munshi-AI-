from __future__ import annotations

from collections import Counter
from datetime import date, datetime, timedelta, timezone
from difflib import SequenceMatcher
from typing import Optional
from urllib.parse import quote
from uuid import uuid4

from app.db.seed_data import build_vasooli_url
from app.models.schemas import (
    CustomerRecord,
    PendingEntryProposal,
    PaymentMethod,
    RestockAlertItem,
    TransactionRecord,
    TransactionSource,
    TransactionType,
)


def compute_new_balance(old_balance_pkr: int, tx_type: TransactionType, amount_pkr: int) -> int:
    """Pure deterministic PKR balance arithmetic. Never uses floats or LLMs."""
    if amount_pkr < 0:
        raise ValueError("amount_pkr must be non-negative")
    if tx_type == "UDHAAR":
        return old_balance_pkr + amount_pkr
    if tx_type == "PAYMENT":
        return max(0, old_balance_pkr - amount_pkr)
    if tx_type == "CASH_SALE":
        return old_balance_pkr
    raise ValueError(f"Unsupported transaction type: {tx_type}")


def check_duplicate_tid(
    tid: Optional[str], existing_transactions: list[TransactionRecord]
) -> tuple[bool, Optional[str]]:
    """Rejects any digital payment screenshot whose TID already exists in the ledger."""
    if not tid or not tid.strip():
        return False, None
    norm = tid.strip().upper()
    norm_cf = tid.strip().casefold()
    for tx in existing_transactions:
        if tx.tid and tx.tid.strip().casefold() == norm_cf:
            reason = (
                f"HIGH_RISK_DUPLICATE_TID: TID {norm} pehle hi {tx.date_str} ko "
                f"{tx.customer_name} (Rs. {tx.amount_pkr:,}) ke naam par darj hai."
            )
            return True, reason
    return False, None


def match_customer(
    query_name: str,
    customers: list[CustomerRecord],
    tx_type: TransactionType = "UDHAAR",
) -> tuple[Optional[CustomerRecord], bool, bool]:
    """
    Exact and fuzzy customer matcher.
    Returns (matched_customer, matched_existing_customer, customer_ambiguous).
    """
    cleaned = (query_name or "").strip().lower()
    if not cleaned or cleaned in {"walk-in", "walk in", "cash", "walk-in cash", "customer"}:
        if tx_type == "CASH_SALE":
            for c in customers:
                if c.customer_id == "cust_walkin" or "walk" in c.name.lower():
                    return c, True, False
        return None, False, False

    # 1. Exact case-insensitive match
    for c in customers:
        if c.name.strip().lower() == cleaned:
            return c, True, False

    # 2. Token / substring / fuzzy similarity scoring (ignoring honorifics like 'bhai')
    stop_tokens = {
        "bhai", "sahab", "sahib", "ji", "janab", "sb",
        "general", "store", "bakery", "chaiwala", "shop", "uncle", "baji", "aunty",
    }
    scored: list[tuple[float, CustomerRecord]] = []
    q_tokens = {t for t in cleaned.split() if t not in stop_tokens} or set(cleaned.split())
    q_core = " ".join(sorted(q_tokens))
    for c in customers:
        c_low = c.name.strip().lower()
        c_tokens = {t for t in c_low.split() if t not in stop_tokens} or set(c_low.split())
        c_core = " ".join(sorted(c_tokens))
        if q_core == c_core or (len(q_core) >= 4 and (q_core in c_core or c_core in q_core)):
            scored.append((0.92, c))
            continue
        overlap = len(q_tokens & c_tokens)
        ratio = SequenceMatcher(None, q_core, c_core).ratio()
        if overlap > 0:
            ratio = max(ratio, 0.85)
        if ratio >= 0.72:
            scored.append((ratio, c))

    if not scored:
        return None, False, False

    scored.sort(key=lambda pair: pair[0], reverse=True)
    best_score, best_cust = scored[0]
    ambiguous = False
    if len(scored) > 1 and (best_score - scored[1][0]) <= 0.08:
        ambiguous = True
    return best_cust, True, ambiguous


def build_pending_proposal(
    *,
    source: TransactionSource,
    transcript_or_summary: str,
    customer_name: str,
    tx_type: TransactionType,
    amount_pkr: int,
    items: list[str],
    tid: Optional[str],
    payment_method: PaymentMethod,
    confidence: float,
    customers: list[CustomerRecord],
    existing_transactions: list[TransactionRecord],
) -> PendingEntryProposal:
    """Runs all deterministic Inner-Loop checks and returns a Human Gate proposal."""
    matched_cust, matched_existing, ambiguous = match_customer(
        customer_name, customers, tx_type=tx_type
    )

    dup_blocked, dup_reason = check_duplicate_tid(tid, existing_transactions)

    current_balance = matched_cust.balance_pkr if matched_cust else 0
    credit_limit = matched_cust.credit_limit_pkr if matched_cust else 10000
    projected_balance = compute_new_balance(current_balance, tx_type, amount_pkr)

    limit_exceeded = (
        tx_type == "UDHAAR" and credit_limit > 0 and projected_balance > credit_limit
    )
    requires_human_override = bool(limit_exceeded and not dup_blocked)

    checks: list[str] = []
    if dup_blocked:
        checks.append(f"BLOCKED: Duplicate TID detected ({tid})")
    else:
        if tid:
            checks.append(f"TID_OK: {tid.strip().upper()} is unique")

    if matched_existing and matched_cust:
        checks.append(
            f"CUSTOMER_MATCH: {matched_cust.name} (Current: Rs. {current_balance:,})"
        )
    else:
        checks.append(f"NEW_CUSTOMER: {customer_name or 'Walk-in Cash'}")

    if ambiguous:
        checks.append("AMBIGUOUS_MATCH: Multiple similar customers found")

    checks.append(
        f"MATH_PROOF: Rs. {current_balance:,} -> Rs. {projected_balance:,} ({tx_type} Rs. {amount_pkr:,})"
    )

    if limit_exceeded:
        checks.append(
            f"LIMIT_EXCEEDED: Projected Rs. {projected_balance:,} > Limit Rs. {credit_limit:,}"
        )
    elif tx_type == "UDHAAR" and credit_limit > 0:
        checks.append(
            f"LIMIT_OK: Projected Rs. {projected_balance:,} <= Limit Rs. {credit_limit:,}"
        )

    display_name = matched_cust.name if matched_cust else (customer_name or "Walk-in Cash")
    if dup_blocked:
        urdu_summary = (
            f"Khabardar! TID {tid} pehle hi istemal ho chuka hai. "
            f"Yeh dobara entry block kar di gayi hai."
        )
    elif limit_exceeded:
        urdu_summary = (
            f"{display_name} par Rs. {amount_pkr:,} ka naya udhaar darj karne se "
            f"balance Rs. {projected_balance:,} ho jayega jo limit Rs. {credit_limit:,} se zyada hai. "
            f"Kya aap override karna chahte hain?"
        )
    elif tx_type == "PAYMENT":
        urdu_summary = (
            f"{display_name} se Rs. {amount_pkr:,} wasool hue. "
            f"Naya baqaya Rs. {projected_balance:,} hoga."
        )
    elif tx_type == "CASH_SALE":
        urdu_summary = f"Naqad farokht Rs. {amount_pkr:,} darj karne ke liye tayyar hai."
    else:
        urdu_summary = (
            f"{display_name} ke khate mein Rs. {amount_pkr:,} udhaar likhna hai. "
            f"Naya baqaya Rs. {projected_balance:,} hoga."
        )

    return PendingEntryProposal(
        proposal_id=f"prop_{uuid4().hex[:10]}",
        source=source,
        transcript_or_summary=transcript_or_summary,
        customer_id=matched_cust.customer_id if matched_cust else None,
        customer_name=display_name,
        matched_existing_customer=matched_existing,
        customer_ambiguous=ambiguous,
        type=tx_type,
        amount_pkr=amount_pkr,
        items=items,
        tid=tid.strip().upper() if tid and tid.strip() else None,
        payment_method=payment_method,
        confidence=confidence,
        duplicate_tid_blocked=dup_blocked,
        duplicate_tid_reason=dup_reason,
        current_balance_pkr=current_balance,
        projected_balance_pkr=projected_balance,
        credit_limit_pkr=credit_limit,
        limit_exceeded=limit_exceeded,
        requires_human_override=requires_human_override,
        urdu_summary=urdu_summary,
        deterministic_checks=checks,
    )


def apply_commit_rules(
    *,
    customer_id: Optional[str],
    customer_name: str,
    tx_type: TransactionType,
    amount_pkr: int,
    items: list[str],
    tid: Optional[str],
    payment_method: PaymentMethod,
    source: TransactionSource,
    notes: Optional[str],
    override_limit: bool,
    customers: list[CustomerRecord],
    existing_transactions: list[TransactionRecord],
    today_str: str = "2026-12-04",
) -> tuple[str, Optional[TransactionRecord], Optional[CustomerRecord], Optional[str]]:
    """
    Validates and commits a transaction deterministically.
    Returns (status, transaction, updated_customer, block_reason).
    """
    dup_blocked, dup_reason = check_duplicate_tid(tid, existing_transactions)
    if dup_blocked:
        return "BLOCKED", None, None, dup_reason

    target_cust: Optional[CustomerRecord] = None
    if customer_id:
        for c in customers:
            if c.customer_id == customer_id:
                target_cust = c
                break
    if target_cust is None:
        matched, _, _ = match_customer(customer_name, customers, tx_type=tx_type)
        target_cust = matched

    if target_cust is None:
        # Create a new customer record cleanly
        new_id = f"cust_{uuid4().hex[:8]}"
        target_cust = CustomerRecord(
            customer_id=new_id,
            name=customer_name.strip() or "Walk-in Cash",
            phone="0300-0000000",
            balance_pkr=0,
            credit_limit_pkr=10000 if tx_type != "CASH_SALE" else 0,
            days_overdue=0,
            last_activity_date=today_str,
            is_overdue=False,
            limit_breached=False,
            whatsapp_vasooli_url="",
        )

    old_balance = target_cust.balance_pkr
    new_balance = compute_new_balance(old_balance, tx_type, amount_pkr)

    if (
        tx_type == "UDHAAR"
        and target_cust.credit_limit_pkr > 0
        and new_balance > target_cust.credit_limit_pkr
        and not override_limit
    ):
        reason = (
            f"CREDIT_LIMIT_EXCEEDED: {target_cust.name} ka naya balance Rs. {new_balance:,} "
            f"credit limit Rs. {target_cust.credit_limit_pkr:,} se zyada hai. Override required."
        )
        return "BLOCKED", None, None, reason

    updated_customer = target_cust.model_copy(
        update={
            "balance_pkr": new_balance,
            "last_activity_date": today_str,
            "days_overdue": 0 if tx_type == "PAYMENT" else target_cust.days_overdue,
            "is_overdue": (
                False
                if new_balance == 0 or tx_type == "PAYMENT"
                else (target_cust.days_overdue >= 7 and new_balance > 0)
            ),
            "limit_breached": (
                target_cust.credit_limit_pkr > 0 and new_balance > target_cust.credit_limit_pkr
            ),
            "whatsapp_vasooli_url": (
                build_vasooli_url(target_cust.phone, target_cust.name, new_balance)
                if new_balance > 0
                else ""
            ),
        }
    )

    now_iso = datetime.now(timezone.utc).strftime("%Y-%m-%dT%H:%M:%SZ")
    tx = TransactionRecord(
        tx_id=f"tx_{uuid4().hex[:10]}",
        created_at=now_iso,
        date_str=today_str,
        customer_id=updated_customer.customer_id,
        customer_name=updated_customer.name,
        type=tx_type,
        amount_pkr=amount_pkr,
        items=items,
        tid=tid.strip().upper() if tid and tid.strip() else None,
        payment_method=payment_method,
        balance_before_pkr=old_balance,
        balance_after_pkr=new_balance,
        source=source,
        sheets_synced=False,
        notes=notes,
    )
    return "COMMITTED", tx, updated_customer, None


def compute_daily_closing(
    transactions: list[TransactionRecord],
    customers: list[CustomerRecord],
    target_date: str = "2026-12-04",
) -> dict:
    """Deterministic Nightly Closing aggregation for a single target_date."""
    day_txs = [tx for tx in transactions if tx.date_str == target_date]

    total_sale_pkr = sum(
        tx.amount_pkr for tx in day_txs if tx.type in {"CASH_SALE", "UDHAAR"}
    )
    cash_in_pkr = sum(
        tx.amount_pkr for tx in day_txs if tx.type in {"CASH_SALE", "PAYMENT"}
    )
    udhaar_out_pkr = sum(tx.amount_pkr for tx in day_txs if tx.type == "UDHAAR")

    # Per-customer today activity
    cust_map: dict[str, dict] = {}
    cust_lookup = {c.customer_id: c for c in customers}
    for tx in day_txs:
        entry = cust_map.setdefault(
            tx.customer_id,
            {
                "customer_id": tx.customer_id,
                "customer_name": tx.customer_name,
                "cash_in_pkr": 0,
                "udhaar_out_pkr": 0,
                "closing_balance_pkr": (
                    cust_lookup[tx.customer_id].balance_pkr
                    if tx.customer_id in cust_lookup
                    else tx.balance_after_pkr
                ),
            },
        )
        if tx.type in {"CASH_SALE", "PAYMENT"}:
            entry["cash_in_pkr"] += tx.amount_pkr
        elif tx.type == "UDHAAR":
            entry["udhaar_out_pkr"] += tx.amount_pkr

    overdue_customers = [
        {
            "customer_id": c.customer_id,
            "name": c.name,
            "balance_pkr": c.balance_pkr,
            "days_overdue": c.days_overdue,
            "limit_breached": c.limit_breached,
            "whatsapp_vasooli_url": c.whatsapp_vasooli_url,
        }
        for c in customers
        if c.is_overdue or c.limit_breached
    ]
    overdue_customers.sort(key=lambda x: x["balance_pkr"], reverse=True)

    return {
        "date_str": target_date,
        "total_sale_pkr": total_sale_pkr,
        "cash_in_pkr": cash_in_pkr,
        "udhaar_out_pkr": udhaar_out_pkr,
        "tx_count": len(day_txs),
        "customer_summaries": list(cust_map.values()),
        "overdue_customers": overdue_customers,
    }


def _build_supplier_whatsapp_url(item_name: str, qty_label: str) -> str:
    msg = (
        f"Assalam-o-Alaikum, MunshiAI Stock Alert: Hamari dukaan par {item_name} "
        f"tezi se bik raha hai. Meherbani farma kar {qty_label} {item_name} bhej dein."
    )
    return f"https://wa.me/923001112233?text={quote(msg)}"


def compute_weekly_pulse_and_restock(
    transactions: list[TransactionRecord],
    customers: list[CustomerRecord],
    ref_date: str = "2026-12-04",
) -> dict:
    """
    Deterministic 7-day sales & recovery aggregation + Item Sales Velocity & 48h Spike Detector.
    """
    end_dt = date.fromisoformat(ref_date)
    start_dt = end_dt - timedelta(days=6)
    recent_48h_start = end_dt - timedelta(days=1)

    window_txs: list[TransactionRecord] = []
    for tx in transactions:
        try:
            d = date.fromisoformat(tx.date_str)
        except ValueError:
            continue
        if start_dt <= d <= end_dt:
            window_txs.append(tx)

    total_sale_7d = sum(
        tx.amount_pkr for tx in window_txs if tx.type in {"CASH_SALE", "UDHAAR"}
    )
    total_cash_in_7d = sum(
        tx.amount_pkr for tx in window_txs if tx.type in {"CASH_SALE", "PAYMENT"}
    )
    total_udhaar_7d = sum(tx.amount_pkr for tx in window_txs if tx.type == "UDHAAR")

    recovery_rate_pct = (
        round(min(100.0, (total_cash_in_7d / total_sale_7d) * 100.0), 1)
        if total_sale_7d > 0
        else 100.0
    )

    top_debtors = [
        {
            "customer_id": c.customer_id,
            "name": c.name,
            "balance_pkr": c.balance_pkr,
            "credit_limit_pkr": c.credit_limit_pkr,
            "days_overdue": c.days_overdue,
            "limit_breached": c.limit_breached,
            "whatsapp_vasooli_url": c.whatsapp_vasooli_url,
        }
        for c in customers
        if c.balance_pkr > 0
    ]
    top_debtors.sort(key=lambda x: x["balance_pkr"], reverse=True)

    # Item velocity & 48h spike detector
    total_counts: Counter[str] = Counter()
    recent_48h_counts: Counter[str] = Counter()
    prior_5d_counts: Counter[str] = Counter()

    for tx in window_txs:
        d = date.fromisoformat(tx.date_str)
        for raw_item in tx.items:
            item = raw_item.strip()
            if not item:
                continue
            total_counts[item] += 1
            if d >= recent_48h_start:
                recent_48h_counts[item] += 1
            else:
                prior_5d_counts[item] += 1

    ranked_items = sorted(
        total_counts.keys(),
        key=lambda name: (recent_48h_counts[name], total_counts[name]),
        reverse=True,
    )[:3]

    restock_alerts: list[RestockAlertItem] = []
    for item in ranked_items:
        total_7d = total_counts[item]
        last_48h = recent_48h_counts[item]
        prior_5d = prior_5d_counts[item]
        prior_daily_avg = round(prior_5d / 5.0, 2)
        recent_daily_avg = last_48h / 2.0

        if prior_daily_avg > 0:
            spike_pct = int(round(((recent_daily_avg - prior_daily_avg) / prior_daily_avg) * 100))
        else:
            spike_pct = 100 if last_48h > 0 else 0

        urgency = "RESTOCK_URGENT" if (spike_pct >= 50 or last_48h >= 4) else "FAST_MOVING"
        rec_qty = "25 packs/kg" if total_7d >= 10 else "15 packs/kg"
        urdu_advice = (
            f"{item} pichle 48 ghanton mein {last_48h} martaba bika hai "
            f"(+{max(spike_pct, 0)}% tezi). Foran {rec_qty} mangwa lein."
        )
        restock_alerts.append(
            RestockAlertItem(
                item_name=item,
                total_units_7d=total_7d,
                last_48h_units=last_48h,
                prior_5d_daily_avg=prior_daily_avg,
                spike_pct=spike_pct,
                urgency=urgency,
                recommended_order_qty=rec_qty,
                urdu_advice=urdu_advice,
                whatsapp_supplier_url=_build_supplier_whatsapp_url(item, rec_qty),
            )
        )

    return {
        "period_label": f"{start_dt.isoformat()} to {end_dt.isoformat()}",
        "total_sale_7d_pkr": total_sale_7d,
        "total_cash_in_7d_pkr": total_cash_in_7d,
        "total_udhaar_7d_pkr": total_udhaar_7d,
        "recovery_rate_pct": recovery_rate_pct,
        "top_debtors": top_debtors,
        "restock_alerts": restock_alerts,
    }
