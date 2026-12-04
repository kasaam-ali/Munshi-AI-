from __future__ import annotations

from fastapi.testclient import TestClient
from hypothesis import given, settings as hyp_settings
from hypothesis import strategies as st

from app.db.seed_data import get_seed_customers, get_seed_transactions
from app.deterministic.ledger_engine import (
    apply_commit_rules,
    build_pending_proposal,
    check_duplicate_tid,
    compute_daily_closing,
    compute_new_balance,
    compute_weekly_pulse_and_restock,
    match_customer,
)
from app.main import app


def test_duplicate_tid_blocked_from_seed():
    customers = get_seed_customers()
    txs = get_seed_transactions()

    proposal = build_pending_proposal(
        source="RECEIPT",
        transcript_or_summary="EasyPaisa EP-884120934",
        customer_name="Raza Bakery",
        tx_type="PAYMENT",
        amount_pkr=2500,
        items=[],
        tid="ep-884120934",
        payment_method="EASYPAISA",
        confidence=0.95,
        customers=customers,
        existing_transactions=txs,
    )
    assert proposal.duplicate_tid_blocked is True
    assert proposal.duplicate_tid_reason is not None
    assert "HIGH_RISK_DUPLICATE_TID" in proposal.duplicate_tid_reason

    status, tx, _, reason = apply_commit_rules(
        customer_id="cust_raza",
        customer_name="Raza Bakery",
        tx_type="PAYMENT",
        amount_pkr=2500,
        items=[],
        tid="EP-884120934",
        payment_method="EASYPAISA",
        source="RECEIPT",
        notes=None,
        override_limit=True,
        customers=customers,
        existing_transactions=txs,
    )
    assert status == "BLOCKED"
    assert tx is None
    assert reason is not None


def test_credit_limit_gate_and_override():
    customers = get_seed_customers()
    txs = get_seed_transactions()

    proposal = build_pending_proposal(
        source="VOICE",
        transcript_or_summary="Tariq Bhai ko 2000 udhaar",
        customer_name="Tariq Bhai",
        tx_type="UDHAAR",
        amount_pkr=2000,
        items=["Cheeni 1kg"],
        tid=None,
        payment_method="KHATA",
        confidence=0.92,
        customers=customers,
        existing_transactions=txs,
    )
    assert proposal.limit_exceeded is True
    assert proposal.requires_human_override is True
    assert proposal.current_balance_pkr == 11500
    assert proposal.projected_balance_pkr == 13500

    # Without override -> BLOCKED
    status_no, _, _, _ = apply_commit_rules(
        customer_id="cust_tariq",
        customer_name="Tariq Bhai",
        tx_type="UDHAAR",
        amount_pkr=2000,
        items=["Cheeni 1kg"],
        tid=None,
        payment_method="KHATA",
        source="VOICE",
        notes=None,
        override_limit=False,
        customers=customers,
        existing_transactions=txs,
    )
    assert status_no == "BLOCKED"

    # With override -> COMMITTED
    status_yes, tx, updated_cust, _ = apply_commit_rules(
        customer_id="cust_tariq",
        customer_name="Tariq Bhai",
        tx_type="UDHAAR",
        amount_pkr=2000,
        items=["Cheeni 1kg"],
        tid=None,
        payment_method="KHATA",
        source="VOICE",
        notes=None,
        override_limit=True,
        customers=customers,
        existing_transactions=txs,
    )
    assert status_yes == "COMMITTED"
    assert tx is not None
    assert updated_cust is not None
    assert updated_cust.balance_pkr == 13500
    assert updated_cust.limit_breached is True


def test_fuzzy_customer_matching():
    customers = get_seed_customers()
    cust, matched, ambiguous = match_customer("tariq", customers)
    assert matched is True
    assert cust is not None
    assert cust.name == "Tariq Bhai"
    assert ambiguous is False


def test_daily_closing_and_weekly_pulse_seed():
    customers = get_seed_customers()
    txs = get_seed_transactions()

    closing = compute_daily_closing(txs, customers, target_date="2026-12-04")
    assert closing["tx_count"] == 4
    assert closing["total_sale_pkr"] == 1520 + 2240 + 1190
    assert closing["cash_in_pkr"] == 1520 + 1500 + 2240 + 1190
    assert closing["udhaar_out_pkr"] == 0
    overdue_names = {c["name"] for c in closing["overdue_customers"]}
    assert "Tariq Bhai" in overdue_names
    assert "Usman Chaiwala" in overdue_names

    weekly = compute_weekly_pulse_and_restock(txs, customers, ref_date="2026-12-04")
    assert weekly["total_sale_7d_pkr"] > 0
    assert len(weekly["restock_alerts"]) >= 2
    top_names = [a.item_name for a in weekly["restock_alerts"]]
    assert "Cheeni 1kg" in top_names
    assert "Cooking Oil 1L" in top_names
    assert weekly["restock_alerts"][0].urgency == "RESTOCK_URGENT"
    assert weekly["restock_alerts"][0].whatsapp_supplier_url.startswith("https://wa.me/")


# ----------------------------------------------------------------------
# Hypothesis Property-Based Tests
# ----------------------------------------------------------------------


@given(
    initial=st.integers(min_value=0, max_value=100_000),
    ops=st.lists(
        st.tuples(
            st.sampled_from(["UDHAAR", "PAYMENT", "CASH_SALE"]),
            st.integers(min_value=0, max_value=25_000),
        ),
        min_size=1,
        max_size=30,
    ),
)
@hyp_settings(max_examples=75)
def test_balance_math_exact_across_random_sequences(initial: int, ops: list[tuple[str, int]]):
    bal = initial
    for tx_type, amt in ops:
        new_bal = compute_new_balance(bal, tx_type, amt)  # type: ignore[arg-type]
        assert new_bal >= 0
        if tx_type == "UDHAAR":
            assert new_bal == bal + amt
        elif tx_type == "PAYMENT":
            assert new_bal == max(0, bal - amt)
        elif tx_type == "CASH_SALE":
            assert new_bal == bal
        bal = new_bal


@given(
    tid=st.text(
        alphabet="ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789-",
        min_size=4,
        max_size=16,
    ).filter(lambda s: bool(s.strip("-")))
)
@hyp_settings(max_examples=50)
def test_duplicate_tid_never_allowed(tid: str):
    customers = get_seed_customers()
    txs = get_seed_transactions()
    existing = txs[0].model_copy(update={"tid": tid.upper()})
    blocked, reason = check_duplicate_tid(tid.lower(), [existing])
    assert blocked is True
    assert reason is not None

    status, committed_tx, _, _ = apply_commit_rules(
        customer_id="cust_bilal",
        customer_name="Bilal General",
        tx_type="PAYMENT",
        amount_pkr=500,
        items=[],
        tid=tid.lower(),
        payment_method="EASYPAISA",
        source="RECEIPT",
        notes=None,
        override_limit=True,
        customers=customers,
        existing_transactions=[existing],
    )
    assert status == "BLOCKED"
    assert committed_tx is None


@given(
    balance=st.integers(min_value=0, max_value=50_000),
    limit=st.integers(min_value=1, max_value=50_000),
    udhaar=st.integers(min_value=1, max_value=50_000),
)
@hyp_settings(max_examples=50)
def test_credit_limit_breach_always_flagged(balance: int, limit: int, udhaar: int):
    cust = get_seed_customers()[1].model_copy(
        update={"balance_pkr": balance, "credit_limit_pkr": limit}
    )
    proposal = build_pending_proposal(
        source="VOICE",
        transcript_or_summary="test",
        customer_name=cust.name,
        tx_type="UDHAAR",
        amount_pkr=udhaar,
        items=[],
        tid=None,
        payment_method="KHATA",
        confidence=0.9,
        customers=[cust],
        existing_transactions=[],
    )
    expected_exceeded = (balance + udhaar) > limit
    assert proposal.limit_exceeded is expected_exceeded
    assert proposal.requires_human_override is expected_exceeded


# ----------------------------------------------------------------------
# FastAPI Endpoint Smoke Tests
# ----------------------------------------------------------------------


def test_api_endpoints_smoke():
    client = TestClient(app)

    r_health = client.get("/api/v1/health")
    assert r_health.status_code == 200
    assert r_health.json()["status"] == "ok"

    r_dash = client.get("/api/v1/dashboard")
    assert r_dash.status_code == 200
    dash = r_dash.json()
    assert len(dash["customers"]) >= 5
    assert len(dash["recent_transactions"]) >= 16

    r_close = client.post("/api/v1/loops/daily-closing")
    assert r_close.status_code == 200
    assert r_close.json()["date_str"] == "2026-12-04"

    r_pulse = client.post("/api/v1/loops/weekly-pulse")
    assert r_pulse.status_code == 200
    assert len(r_pulse.json()["restock_alerts"]) >= 2

    r_tts = client.get("/api/v1/tts", params={"text": "Assalam-o-Alaikum Seth Sahab"})
    assert r_tts.status_code == 200
    assert r_tts.headers["content-type"].startswith("audio/wav")
    assert r_tts.content[:4] == b"RIFF"
