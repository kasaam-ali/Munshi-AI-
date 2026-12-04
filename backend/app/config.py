from __future__ import annotations

import os
from functools import lru_cache
from pathlib import Path
from typing import List

from dotenv import load_dotenv

BASE_DIR = Path(__file__).resolve().parent.parent  # .../munshi-ai/backend
PROJECT_ROOT = BASE_DIR.parent  # .../munshi-ai

# Load munshi-ai/.env if present
load_dotenv(PROJECT_ROOT / ".env", override=False)


class Settings:
    """Application settings loaded from environment and munshi-ai/.env."""

    def __init__(self) -> None:
        self.GEMINI_API_KEY: str = os.getenv("GEMINI_API_KEY", "").strip()
        self.GOOGLE_CLOUD_PROJECT: str = os.getenv("GOOGLE_CLOUD_PROJECT", "").strip()
        self.USE_LOCAL_DB: bool = (
            os.getenv("USE_LOCAL_DB", "true").strip().lower() in {"1", "true", "yes"}
        )

        self.GEMINI_MODEL: str = os.getenv("GEMINI_MODEL", "gemini-4-hydrogen").strip()
        fallback_raw = os.getenv(
            "GEMINI_FALLBACK_MODELS",
            "gemini-3.8-flash,gemini-3.5-flash,gemini-3.5-flash-lite",
        )
        self.GEMINI_FALLBACK_MODELS: List[str] = [
            m.strip() for m in fallback_raw.split(",") if m.strip()
        ]
        self.GEMINI_TTS_MODEL: str = os.getenv(
            "GEMINI_TTS_MODEL", "gemini-3.8-flash-tts"
        ).strip()
        self.GEMINI_TTS_FALLBACK_MODEL: str = os.getenv(
            "GEMINI_TTS_FALLBACK_MODEL", "gemini-3.8-flash-lite-tts"
        ).strip()

        self.GOOGLE_SHEET_ID: str = os.getenv("GOOGLE_SHEET_ID", "").strip()
        raw_creds_path = os.getenv("GOOGLE_SHEETS_CREDS_PATH", "service_account.json").strip()
        raw_creds_json = os.getenv("GOOGLE_SHEETS_CREDS_JSON", "").strip()

        if raw_creds_path.lstrip().startswith("{"):
            if not raw_creds_json:
                raw_creds_json = raw_creds_path
            raw_creds_path = ""
        elif raw_creds_path and not os.path.isabs(raw_creds_path):
            root_candidate = PROJECT_ROOT / raw_creds_path
            backend_candidate = BASE_DIR / raw_creds_path
            try:
                if root_candidate.exists():
                    raw_creds_path = str(root_candidate)
                else:
                    raw_creds_path = str(backend_candidate)
            except OSError:
                raw_creds_path = ""

        self.GOOGLE_SHEETS_CREDS_PATH: str = raw_creds_path
        self.GOOGLE_SHEETS_CREDS_JSON: str = raw_creds_json

        self.LOCAL_DB_PATH: Path = BASE_DIR / "data" / "local_db.json"
        self.FRONTEND_DIST_DIR: Path = PROJECT_ROOT / "frontend" / "dist"
        self.REFERENCE_TODAY: str = os.getenv("MUNSHI_TODAY", "2026-12-04").strip()

    @property
    def model_chain(self) -> List[str]:
        chain = [self.GEMINI_MODEL] + self.GEMINI_FALLBACK_MODELS
        seen = set()
        result: List[str] = []
        for m in chain:
            if m and m not in seen:
                seen.add(m)
                result.append(m)
        return result


@lru_cache(maxsize=1)
def get_settings() -> Settings:
    return Settings()
