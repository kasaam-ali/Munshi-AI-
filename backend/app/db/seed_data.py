from __future__ import annotations

from urllib.parse import quote

from app.models.schemas import CustomerRecord, TransactionRecord


def build_vasooli_url(phone: str, name: str, balance_pkr: int) -> str:
    digits = "".join(ch for ch in phone if ch.isdigit())
    if digits.startswith("0") and len(digits) >= 10:
        digits = "92" + digits[1:]
    elif not digits:
        return ""
    if digits == "00000000000" or set(digits) == {"0"}:
        return ""
    msg = (
        f"Assalam-o-Alaikum {name}, aap ka MunshiAI khata balance "
        f"Rs. {balance_pkr:,} hai. Meherbani farma kar jald adaigi kar dein. JazakAllah!"
    )
    return f"https://wa.me/{digits}?text={quote(msg)}"


def get_seed_customers() -> list[CustomerRecord]:
    raw = [
        {
            "customer_id": "cust_tariq",
            "name": "Tariq Bhai",
            "phone": "0300-2345678",
            "balance_pkr": 11500,
            "credit_limit_pkr": 10000,
            "days_overdue": 11,
            "last_activity_date": "2026-11-23",
        },
        {
            "customer_id": "cust_bilal",
            "name": "Bilal General",
            "phone": "0321-8765432",
            "balance_pkr": 4200,
            "credit_limit_pkr": 15000,
            "days_overdue": 3,
            "last_activity_date": "2026-12-01",
        },
        {
            "customer_id": "cust_usman",
            "name": "Usman Chaiwala",
            "phone": "0333-1122334",
            "balance_pkr": 7800,
            "credit_limit_pkr": 8000,
            "days_overdue": 8,
            "last_activity_date": "2026-11-26",
        },
        {
            "customer_id": "cust_raza",
            "name": "Raza Bakery",
            "phone": "0345-9988776",
            "balance_pkr": 2100,
            "credit_limit_pkr": 12000,
            "days_overdue": 1,
            "last_activity_date": "2026-12-03",
        },
        {
            "customer_id": "cust_walkin",
            "name": "Walk-in Cash",
            "phone": "0000-0000000",
            "balance_pkr": 0,
            "credit_limit_pkr": 0,
            "days_overdue": 0,
            "last_activity_date": "2026-12-04",
        },
    ]
    customers: list[CustomerRecord] = []
    for c in raw:
        bal = c["balance_pkr"]
        lim = c["credit_limit_pkr"]
        days = c["days_overdue"]
        customers.append(
            CustomerRecord(
                customer_id=c["customer_id"],
                name=c["name"],
                phone=c["phone"],
                balance_pkr=bal,
                credit_limit_pkr=lim,
                days_overdue=days,
                last_activity_date=c["last_activity_date"],
                is_overdue=(days >= 7 and bal > 0),
                limit_breached=(lim > 0 and bal > lim),
                whatsapp_vasooli_url=build_vasooli_url(c["phone"], c["name"], bal)
                if bal > 0
                else "",
            )
        )
    return customers


def get_seed_transactions() -> list[TransactionRecord]:
    # 16 realistic transactions spanning 2026-11-28 to 2026-12-04 (last 7 days).
    # Cheeni 1kg: 12 mentions total (8 in last 48h: Dec 3-4, 4 in prior 5d) -> strong spike!
    # Cooking Oil 1L: 9 mentions total (6 in last 48h: Dec 3-4, 3 in prior 5d) -> strong spike!
    # Includes 1 settled EasyPaisa TID: EP-884120934.
    # Includes 4 transactions on today 2026-12-04.
    rows = [
        # Day -6: 2026-11-28
        (
            "tx_seed_01",
            "2026-11-28T09:15:00Z",
            "2026-11-28",
            "cust_walkin",
            "Walk-in Cash",
            "CASH_SALE",
            1450,
            ["Cheeni 1kg", "Atta 10kg"],
            None,
            "CASH",
            0,
            0,
            "Morning counter sale",
        ),
        (
            "tx_seed_02",
            "2026-11-28T16:40:00Z",
            "2026-11-28",
            "cust_bilal",
            "Bilal General",
            "UDHAAR",
            2800,
            ["Cooking Oil 1L", "Daal Chana"],
            None,
            "KHATA",
            1400,
            4200,
            "Evening supply udhaar",
        ),
        # Day -5: 2026-11-29
        (
            "tx_seed_03",
            "2026-11-29T10:30:00Z",
            "2026-11-29",
            "cust_walkin",
            "Walk-in Cash",
            "CASH_SALE",
            980,
            ["Tapal Danedar", "Doodh Pack"],
            None,
            "CASH",
            0,
            0,
            "Tea & milk walk-in",
        ),
        (
            "tx_seed_04",
            "2026-11-29T18:20:00Z",
            "2026-11-29",
            "cust_raza",
            "Raza Bakery",
            "PAYMENT",
            2500,
            [],
            "EP-884120934",
            "EASYPAISA",
            4600,
            2100,
            "EasyPaisa payment settled",
        ),
        # Day -4: 2026-11-30
        (
            "tx_seed_05",
            "2026-11-30T11:10:00Z",
            "2026-11-30",
            "cust_walkin",
            "Walk-in Cash",
            "CASH_SALE",
            1750,
            ["Cheeni 1kg", "Cooking Oil 1L", "Atta 10kg"],
            None,
            "CASH",
            0,
            0,
            "Household ration",
        ),
        (
            "tx_seed_06",
            "2026-11-30T19:05:00Z",
            "2026-11-30",
            "cust_walkin",
            "Walk-in Cash",
            "CASH_SALE",
            640,
            ["Doodh Pack", "Daal Chana"],
            None,
            "RAAST",
            0,
            0,
            "Raast QR sale",
        ),
        # Day -3: 2026-12-01
        (
            "tx_seed_07",
            "2026-12-01T12:00:00Z",
            "2026-12-01",
            "cust_bilal",
            "Bilal General",
            "UDHAAR",
            1900,
            ["Cheeni 1kg", "Tapal Danedar"],
            None,
            "KHATA",
            2300,
            4200,
            "Kirana restock on khata",
        ),
        (
            "tx_seed_08",
            "2026-12-01T17:30:00Z",
            "2026-12-01",
            "cust_walkin",
            "Walk-in Cash",
            "CASH_SALE",
            1220,
            ["Cooking Oil 1L", "Cheeni 1kg"],
            None,
            "CASH",
            0,
            0,
            "Evening cash counter",
        ),
        # Day -2: 2026-12-02
        (
            "tx_seed_09",
            "2026-12-02T14:15:00Z",
            "2026-12-02",
            "cust_walkin",
            "Walk-in Cash",
            "CASH_SALE",
            1600,
            ["Atta 10kg", "Daal Chana"],
            None,
            "CASH",
            0,
            0,
            "Atta & daal sale",
        ),
        # Day -1 (last 48h): 2026-12-03
        (
            "tx_seed_10",
            "2026-12-03T10:05:00Z",
            "2026-12-03",
            "cust_raza",
            "Raza Bakery",
            "UDHAAR",
            2100,
            ["Cheeni 1kg", "Cheeni 1kg", "Cooking Oil 1L"],
            None,
            "KHATA",
            0,
            2100,
            "Bakery bulk sugar & oil",
        ),
        (
            "tx_seed_11",
            "2026-12-03T13:45:00Z",
            "2026-12-03",
            "cust_walkin",
            "Walk-in Cash",
            "CASH_SALE",
            1850,
            ["Cheeni 1kg", "Cooking Oil 1L", "Tapal Danedar"],
            None,
            "JAZZCASH",
            0,
            0,
            "JazzCash counter sale",
        ),
        (
            "tx_seed_12",
            "2026-12-03T19:20:00Z",
            "2026-12-03",
            "cust_walkin",
            "Walk-in Cash",
            "CASH_SALE",
            1380,
            ["Cheeni 1kg", "Doodh Pack", "Cooking Oil 1L"],
            None,
            "CASH",
            0,
            0,
            "Night rush sale",
        ),
        # Today (last 48h): 2026-12-04 (4 transactions)
        (
            "tx_seed_13",
            "2026-12-04T08:40:00Z",
            "2026-12-04",
            "cust_walkin",
            "Walk-in Cash",
            "CASH_SALE",
            1520,
            ["Cheeni 1kg", "Cooking Oil 1L", "Tapal Danedar"],
            None,
            "CASH",
            0,
            0,
            "Subah ki pehli sale",
        ),
        (
            "tx_seed_14",
            "2026-12-04T11:25:00Z",
            "2026-12-04",
            "cust_bilal",
            "Bilal General",
            "PAYMENT",
            1500,
            [],
            None,
            "CASH",
            5700,
            4200,
            "Partial cash vasooli",
        ),
        (
            "tx_seed_15",
            "2026-12-04T14:50:00Z",
            "2026-12-04",
            "cust_walkin",
            "Walk-in Cash",
            "CASH_SALE",
            2240,
            ["Cheeni 1kg", "Cheeni 1kg", "Cooking Oil 1L", "Atta 10kg"],
            None,
            "EASYPAISA",
            0,
            0,
            "Bulk ration cash sale",
        ),
        (
            "tx_seed_16",
            "2026-12-04T17:10:00Z",
            "2026-12-04",
            "cust_walkin",
            "Walk-in Cash",
            "CASH_SALE",
            1190,
            ["Cheeni 1kg", "Cooking Oil 1L", "Doodh Pack"],
            None,
            "CASH",
            0,
            0,
            "Asr time counter sale",
        ),
    ]

    return [
        TransactionRecord(
            tx_id=r[0],
            created_at=r[1],
            date_str=r[2],
            customer_id=r[3],
            customer_name=r[4],
            type=r[5],
            amount_pkr=r[6],
            items=r[7],
            tid=r[8],
            payment_method=r[9],
            balance_before_pkr=r[10],
            balance_after_pkr=r[11],
            source="SEED",
            sheets_synced=False,
            notes=r[12],
        )
        for r in rows
    ]
