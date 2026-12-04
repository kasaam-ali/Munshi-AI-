from __future__ import annotations

import json
import logging
from pathlib import Path
from typing import Optional

from app.config import get_settings
from app.models.schemas import CustomerRecord, DailyClosingReport, TransactionRecord

logger = logging.getLogger(__name__)

SCOPES = [
    "https://www.googleapis.com/auth/spreadsheets",
    "https://www.googleapis.com/auth/drive.file",
]

TX_HEADERS = [
    "Tx ID",
    "Date",
    "Time (UTC)",
    "Customer ID",
    "Customer Name",
    "Type",
    "Amount (PKR)",
    "Items",
    "TID",
    "Method",
    "Prev Bal (PKR)",
    "New Bal (PKR)",
    "Source",
    "Notes",
]

CUSTOMER_HEADERS = [
    "Customer ID",
    "Customer Name",
    "Phone",
    "Current Udhaar (PKR)",
    "Credit Limit (PKR)",
    "Days Overdue",
    "Last Activity",
    "Overdue?",
    "Limit Breached?",
]

CLOSING_HEADERS = [
    "Closing ID",
    "Date",
    "Time (UTC)",
    "Total Sale (PKR)",
    "Cash In (PKR)",
    "Udhaar Out (PKR)",
    "Tx Count",
    "Urdu Munshi Brief",
]


class GoogleSheetsSync:
    """Graceful Google Sheets 3-tab sync service using gspread."""

    def __init__(self) -> None:
        settings = get_settings()
        self._sheet_id = settings.GOOGLE_SHEET_ID
        self._creds_path = settings.GOOGLE_SHEETS_CREDS_PATH
        self._creds_json = settings.GOOGLE_SHEETS_CREDS_JSON
        self._client = None
        self._spreadsheet = None
        self._connected = False
        self._connect()

    def _resolve_creds_file(self) -> Optional[Path]:
        if not self._creds_path or self._creds_path.lstrip().startswith("{"):
            return None
        try:
            raw = Path(self._creds_path)
            if raw.is_absolute():
                return raw if raw.exists() else None
            backend_dir = Path(__file__).resolve().parents[2]
            repo_dir = backend_dir.parent
            for candidate in (raw, backend_dir / raw, repo_dir / raw):
                if candidate.exists():
                    return candidate
        except OSError:
            return None
        return None

    def _connect(self) -> None:
        if not self._sheet_id:
            return
        try:
            import gspread  # type: ignore
            from google.oauth2.service_account import Credentials  # type: ignore

            creds = None
            if self._creds_json:
                info = json.loads(self._creds_json)
                if isinstance(info.get("private_key"), str):
                    info["private_key"] = info["private_key"].replace("\\n", "\n")
                creds = Credentials.from_service_account_info(info, scopes=SCOPES)
            else:
                creds_file = self._resolve_creds_file()
                if creds_file is not None:
                    creds = Credentials.from_service_account_file(
                        str(creds_file), scopes=SCOPES
                    )

            if creds is None:
                return

            self._client = gspread.authorize(creds)
            self._spreadsheet = self._client.open_by_key(self._sheet_id)
            self._ensure_tabs()
            self._connected = True
            logger.info("Google Sheets connected: %s", self._sheet_id)
        except Exception as exc:
            logger.warning("Google Sheets sync disabled (%s)", exc)
            self._connected = False

    def _style_header_and_totals(self, ws, total_row: Optional[list] = None) -> None:
        try:
            ws.freeze(rows=1)
            ws.format(
                "1:1",
                {
                    "backgroundColor": {"red": 0.06, "green": 0.43, "blue": 0.31},
                    "textFormat": {"bold": True, "foregroundColor": {"red": 1.0, "green": 1.0, "blue": 1.0}},
                    "horizontalAlignment": "CENTER",
                },
            )
            if total_row is not None:
                ws.update("A2", [total_row], value_input_option="USER_ENTERED")
                ws.format(
                    "2:2",
                    {
                        "backgroundColor": {"red": 0.99, "green": 0.97, "blue": 0.90},
                        "textFormat": {"bold": True, "foregroundColor": {"red": 0.08, "green": 0.08, "blue": 0.07}},
                    },
                )
        except Exception as exc:
            logger.debug("Sheet styling skipped (%s)", exc)

    def _ensure_worksheet(self, title: str, headers: list[str], total_row: Optional[list] = None):
        assert self._spreadsheet is not None
        try:
            ws = self._spreadsheet.worksheet(title)
        except Exception:
            ws = self._spreadsheet.add_worksheet(title=title, rows=500, cols=len(headers) + 2)
        existing = ws.row_values(1)
        if not existing or existing[0] != headers[0]:
            ws.update("A1", [headers], value_input_option="USER_ENTERED")
            self._style_header_and_totals(ws, total_row=total_row)
        return ws

    def _tx_total_row(self) -> list:
        return [
            "TOTAL",
            '=COUNTA(A3:A500)&" Entries"',
            "",
            "",
            "",
            "",
            "=SUM(G3:G500)",
            "",
            "",
            "",
            "",
            "",
            "",
            "Auto-calculated live",
        ]

    def _ensure_tabs(self) -> None:
        self._ensure_worksheet("Transactions", TX_HEADERS, total_row=self._tx_total_row())
        self._ensure_worksheet("Customer_Balances", CUSTOMER_HEADERS)
        self._ensure_worksheet("Closings_Reports", CLOSING_HEADERS)

    def sync_customers_if_empty(self, customers: list[CustomerRecord]) -> bool:
        if not self._connected or self._spreadsheet is None:
            return False
        try:
            ws = self._ensure_worksheet("Customer_Balances", CUSTOMER_HEADERS)
            if len(ws.get_all_values()) <= 1 and customers:
                return self.sync_customers(customers)
            return True
        except Exception as exc:
            logger.warning("Failed initial Customer_Balances check: %s", exc)
            return False

    @property
    def is_connected(self) -> bool:
        return self._connected

    @property
    def sheet_url(self) -> Optional[str]:
        if not self._sheet_id:
            return None
        return f"https://docs.google.com/spreadsheets/d/{self._sheet_id}"

    def sync_customers(self, customers: list[CustomerRecord]) -> bool:
        if not self._connected or self._spreadsheet is None:
            return False
        try:
            ws = self._ensure_worksheet("Customer_Balances", CUSTOMER_HEADERS)
            total_row = [
                "TOTAL",
                f"{len(customers)} Customers",
                "",
                "=SUM(D3:D200)",
                "=SUM(E3:E200)",
                "",
                "",
                '=COUNTIF(H3:H200,"TRUE")&" Overdue"',
                '=COUNTIF(I3:I200,"TRUE")&" Breached"',
            ]
            rows = [CUSTOMER_HEADERS, total_row] + [
                [
                    c.customer_id,
                    c.name,
                    c.phone,
                    c.balance_pkr,
                    c.credit_limit_pkr,
                    c.days_overdue,
                    c.last_activity_date,
                    str(c.is_overdue).upper(),
                    str(c.limit_breached).upper(),
                ]
                for c in customers
            ]
            ws.clear()
            ws.update("A1", rows, value_input_option="USER_ENTERED")
            self._style_header_and_totals(ws, total_row=total_row)
            for idx, c in enumerate(customers, start=3):
                if c.is_overdue or c.limit_breached:
                    ws.format(
                        f"A{idx}:I{idx}",
                        {
                            "backgroundColor": {"red": 0.99, "green": 0.95, "blue": 0.95},
                            "textFormat": {"bold": True, "foregroundColor": {"red": 0.78, "green": 0.12, "blue": 0.12}},
                        },
                    )
            return True
        except Exception as exc:
            logger.warning("Failed syncing Customer_Balances: %s", exc)
            return False

    def sync_transaction(
        self, tx: TransactionRecord, customers: list[CustomerRecord]
    ) -> bool:
        if not self._connected or self._spreadsheet is None:
            return False
        try:
            ws = self._ensure_worksheet("Transactions", TX_HEADERS, total_row=self._tx_total_row())
            ws.append_row(
                [
                    tx.tx_id,
                    tx.date_str,
                    tx.created_at,
                    tx.customer_id,
                    tx.customer_name,
                    tx.type,
                    tx.amount_pkr,
                    ", ".join(tx.items),
                    tx.tid or "",
                    tx.payment_method,
                    tx.balance_before_pkr,
                    tx.balance_after_pkr,
                    tx.source,
                    tx.notes or "",
                ],
                value_input_option="USER_ENTERED",
            )
            self.sync_customers(customers)
            return True
        except Exception as exc:
            logger.warning("Failed syncing Transaction: %s", exc)
            return False

    def sync_daily_closing(self, report: DailyClosingReport) -> bool:
        if not self._connected or self._spreadsheet is None:
            return False
        try:
            ws = self._ensure_worksheet("Closings_Reports", CLOSING_HEADERS)
            ws.append_row(
                [
                    report.closing_id,
                    report.date_str,
                    report.created_at,
                    report.total_sale_pkr,
                    report.cash_in_pkr,
                    report.udhaar_out_pkr,
                    report.tx_count,
                    report.urdu_brief,
                ],
                value_input_option="USER_ENTERED",
            )
            return True
        except Exception as exc:
            logger.warning("Failed syncing DailyClosing: %s", exc)
            return False


_sheets_instance: Optional[GoogleSheetsSync] = None


def get_sheets_sync() -> GoogleSheetsSync:
    global _sheets_instance
    if _sheets_instance is None:
        _sheets_instance = GoogleSheetsSync()
    return _sheets_instance
