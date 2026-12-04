from __future__ import annotations

import json
import logging
import os
import threading
from pathlib import Path
from typing import Optional

from app.config import get_settings
from app.db.seed_data import get_seed_customers, get_seed_transactions
from app.models.schemas import (
    CustomerRecord,
    DailyClosingReport,
    TransactionRecord,
    WeeklyPulseReport,
)

logger = logging.getLogger(__name__)


class LedgerRepository:
    """Thread-safe repository backed by Firestore or local JSON fallback."""

    def __init__(self, db_path: Optional[Path] = None, use_local: Optional[bool] = None) -> None:
        settings = get_settings()
        self._lock = threading.RLock()
        is_serverless = bool(
            os.getenv("VERCEL")
            or os.getenv("VERCEL_ENV")
            or os.getenv("AWS_LAMBDA_FUNCTION_NAME")
        )
        default_db_path = Path("/tmp/local_db.json") if is_serverless else settings.LOCAL_DB_PATH
        self._db_path = db_path or default_db_path
        self._firestore_client = None
        self._use_local = settings.USE_LOCAL_DB if use_local is None else use_local

        if not self._use_local:
            try:
                from google.cloud import firestore  # type: ignore

                project = settings.GOOGLE_CLOUD_PROJECT or None
                self._firestore_client = firestore.Client(project=project)
                logger.info("Connected to Google Cloud Firestore")
            except Exception as exc:
                logger.warning("Firestore unavailable (%s); falling back to local JSON.", exc)
                self._use_local = True

        self._ensure_seeded()

    @property
    def db_mode(self) -> str:
        return "local_json" if self._use_local else "firestore"

    # ------------------------------------------------------------------
    # Local JSON persistence helpers
    # ------------------------------------------------------------------
    def _read_local(self) -> dict:
        if not self._db_path.exists():
            return {
                "customers": [],
                "transactions": [],
                "daily_closings": [],
                "weekly_pulses": [],
            }
        try:
            with self._db_path.open("r", encoding="utf-8") as f:
                data = json.load(f)
            return {
                "customers": data.get("customers", []),
                "transactions": data.get("transactions", []),
                "daily_closings": data.get("daily_closings", []),
                "weekly_pulses": data.get("weekly_pulses", []),
            }
        except Exception:
            return {
                "customers": [],
                "transactions": [],
                "daily_closings": [],
                "weekly_pulses": [],
            }

    def _write_local(self, data: dict) -> None:
        try:
            self._db_path.parent.mkdir(parents=True, exist_ok=True)
            tmp_path = self._db_path.with_suffix(".tmp")
            with tmp_path.open("w", encoding="utf-8") as f:
                json.dump(data, f, indent=2, ensure_ascii=False)
            tmp_path.replace(self._db_path)
        except OSError:
            fallback = Path("/tmp/local_db.json")
            if self._db_path != fallback:
                self._db_path = fallback
                fallback.parent.mkdir(parents=True, exist_ok=True)
                tmp_path = fallback.with_suffix(".tmp")
                with tmp_path.open("w", encoding="utf-8") as f:
                    json.dump(data, f, indent=2, ensure_ascii=False)
                tmp_path.replace(fallback)
            else:
                raise

    def _ensure_seeded(self) -> None:
        with self._lock:
            if self._use_local:
                data = self._read_local()
                if not data["customers"]:
                    data["customers"] = [c.model_dump() for c in get_seed_customers()]
                    data["transactions"] = [t.model_dump() for t in get_seed_transactions()]
                    self._write_local(data)
            else:
                assert self._firestore_client is not None
                existing = list(self._firestore_client.collection("customers").limit(1).stream())
                if not existing:
                    for c in get_seed_customers():
                        self._firestore_client.collection("customers").document(c.customer_id).set(
                            c.model_dump()
                        )
                    for t in get_seed_transactions():
                        self._firestore_client.collection("transactions").document(t.tx_id).set(
                            t.model_dump()
                        )

    # ------------------------------------------------------------------
    # Customers
    # ------------------------------------------------------------------
    def list_customers(self) -> list[CustomerRecord]:
        with self._lock:
            if self._use_local:
                data = self._read_local()
                return [CustomerRecord(**c) for c in data["customers"]]
            assert self._firestore_client is not None
            docs = self._firestore_client.collection("customers").stream()
            return [CustomerRecord(**(d.to_dict() or {})) for d in docs]

    def get_customer(self, customer_id: str) -> Optional[CustomerRecord]:
        with self._lock:
            if self._use_local:
                for c in self._read_local()["customers"]:
                    if c["customer_id"] == customer_id:
                        return CustomerRecord(**c)
                return None
            assert self._firestore_client is not None
            doc = self._firestore_client.collection("customers").document(customer_id).get()
            return CustomerRecord(**(doc.to_dict() or {})) if doc.exists else None

    def save_customer(self, customer: CustomerRecord) -> CustomerRecord:
        with self._lock:
            if self._use_local:
                data = self._read_local()
                customers = data["customers"]
                idx = next(
                    (i for i, c in enumerate(customers) if c["customer_id"] == customer.customer_id),
                    None,
                )
                if idx is None:
                    customers.append(customer.model_dump())
                else:
                    customers[idx] = customer.model_dump()
                self._write_local(data)
                return customer
            assert self._firestore_client is not None
            self._firestore_client.collection("customers").document(customer.customer_id).set(
                customer.model_dump()
            )
            return customer

    # ------------------------------------------------------------------
    # Transactions
    # ------------------------------------------------------------------
    def list_transactions(self) -> list[TransactionRecord]:
        with self._lock:
            if self._use_local:
                data = self._read_local()
                txs = [TransactionRecord(**t) for t in data["transactions"]]
            else:
                assert self._firestore_client is not None
                docs = self._firestore_client.collection("transactions").stream()
                txs = [TransactionRecord(**(d.to_dict() or {})) for d in docs]
            txs.sort(key=lambda x: x.created_at, reverse=True)
            return txs

    def find_transaction_by_tid(self, tid: str) -> Optional[TransactionRecord]:
        norm = tid.strip().upper()
        if not norm:
            return None
        for tx in self.list_transactions():
            if tx.tid and tx.tid.strip().upper() == norm:
                return tx
        return None

    def save_transaction(self, tx: TransactionRecord) -> TransactionRecord:
        with self._lock:
            if self._use_local:
                data = self._read_local()
                txs = data["transactions"]
                idx = next((i for i, t in enumerate(txs) if t["tx_id"] == tx.tx_id), None)
                if idx is None:
                    txs.append(tx.model_dump())
                else:
                    txs[idx] = tx.model_dump()
                self._write_local(data)
                return tx
            assert self._firestore_client is not None
            self._firestore_client.collection("transactions").document(tx.tx_id).set(
                tx.model_dump()
            )
            return tx

    # ------------------------------------------------------------------
    # Daily Closings & Weekly Pulses
    # ------------------------------------------------------------------
    def list_daily_closings(self) -> list[DailyClosingReport]:
        with self._lock:
            if self._use_local:
                rows = [DailyClosingReport(**r) for r in self._read_local()["daily_closings"]]
            else:
                assert self._firestore_client is not None
                docs = self._firestore_client.collection("daily_closings").stream()
                rows = [DailyClosingReport(**(d.to_dict() or {})) for d in docs]
            rows.sort(key=lambda x: x.created_at, reverse=True)
            return rows

    def save_daily_closing(self, report: DailyClosingReport) -> DailyClosingReport:
        with self._lock:
            if self._use_local:
                data = self._read_local()
                data["daily_closings"].append(report.model_dump())
                self._write_local(data)
                return report
            assert self._firestore_client is not None
            self._firestore_client.collection("daily_closings").document(report.closing_id).set(
                report.model_dump()
            )
            return report

    def list_weekly_pulses(self) -> list[WeeklyPulseReport]:
        with self._lock:
            if self._use_local:
                rows = [WeeklyPulseReport(**r) for r in self._read_local()["weekly_pulses"]]
            else:
                assert self._firestore_client is not None
                docs = self._firestore_client.collection("weekly_pulses").stream()
                rows = [WeeklyPulseReport(**(d.to_dict() or {})) for d in docs]
            rows.sort(key=lambda x: x.created_at, reverse=True)
            return rows

    def save_weekly_pulse(self, report: WeeklyPulseReport) -> WeeklyPulseReport:
        with self._lock:
            if self._use_local:
                data = self._read_local()
                data["weekly_pulses"].append(report.model_dump())
                self._write_local(data)
                return report
            assert self._firestore_client is not None
            self._firestore_client.collection("weekly_pulses").document(report.report_id).set(
                report.model_dump()
            )
            return report


_repo_instance: Optional[LedgerRepository] = None


def get_repository() -> LedgerRepository:
    global _repo_instance
    if _repo_instance is None:
        _repo_instance = LedgerRepository()
    return _repo_instance
