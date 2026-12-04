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
    "tx_id",
    "date_str",
    "created_at",
    "customer_id",
    "customer_name",
    "type",
    "amount_pkr",
    "items",
    "tid",
    "payment_method",
    "balance_before_pkr",
    "balance_after_pkr",
    "source",
    "notes",
]

CUSTOMER_HEADERS = [
    "customer_id",
    "name",
    "phone",
    "balance_pkr",
    "credit_limit_pkr",
    "days_overdue",
    "last_activity_date",
    "is_overdue",
    "limit_breached",
]

CLOSING_HEADERS = [
    "closing_id",
    "date_str",
    "created_at",
    "total_sale_pkr",
    "cash_in_pkr",
    "udhaar_out_pkr",
    "tx_count",
    "urdu_brief",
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

    def _ensure_worksheet(self, title: str, headers: list[str]):
        assert self._spreadsheet is not None
        try:
            ws = self._spreadsheet.worksheet(title)
        except Exception:
            ws = self._spreadsheet.add_worksheet(title=title, rows=500, cols=len(headers) + 2)
        existing = ws.row_values(1)
        if not existing:
            ws.append_row(headers, value_input_option="USER_ENTERED")
        return ws

    def _ensure_tabs(self) -> None:
        self._ensure_worksheet("Transactions", TX_HEADERS)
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
            rows = [CUSTOMER_HEADERS] + [
                [
                    c.customer_id,
                    c.name,
                    c.phone,
                    c.balance_pkr,
                    c.credit_limit_pkr,
                    c.days_overdue,
                    c.last_activity_date,
                    str(c.is_overdue),
                    str(c.limit_breached),
                ]
                for c in customers
            ]
            ws.clear()
            ws.update("A1", rows, value_input_option="USER_ENTERED")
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
            ws = self._ensure_worksheet("Transactions", TX_HEADERS)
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
