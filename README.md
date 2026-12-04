# MunshiAI — Autonomous Voice, Receipt & Google Sheets Khata Agent

[![DevFest Pakistan 2026](https://img.shields.io/badge/DevFest%20Pakistan%202026-Agents%20of%20Change-0F6E4F?style=flat-square)](https://github.com/kasaam-ali/Munshi-AI-)
[![CI](https://github.com/kasaam-ali/Munshi-AI-/actions/workflows/ci.yml/badge.svg)](https://github.com/kasaam-ali/Munshi-AI-/actions/workflows/ci.yml)
[![Gemini](https://img.shields.io/badge/Gemini-4%20Hydrogen%20%2B%203.8%20TTS-1A73E8?style=flat-square&logo=google&logoColor=white)](https://ai.google.dev/)
[![FastAPI](https://img.shields.io/badge/Backend-FastAPI%20%2B%20Python%203.11-009688?style=flat-square&logo=fastapi&logoColor=white)](https://fastapi.tiangolo.com/)
[![React](https://img.shields.io/badge/Frontend-React%2018%20%2B%20TypeScript-141413?style=flat-square&logo=react&logoColor=61DAFB)](https://react.dev/)
[![Google Cloud](https://img.shields.io/badge/Deploy-Cloud%20Run%20%2B%20Firestore%20%2B%20Sheets-4285F4?style=flat-square&logo=googlecloud&logoColor=white)](https://cloud.google.com/run)

> **Zero Chatbox. One voice note or receipt photo replaces a 7-step manual khata workflow for Pakistani karyana shopkeepers — backed by deterministic PKR math, duplicate-TID fraud blocking, and live Google Sheets sync.**

---

## 1. Opportunity Thinking: 7 Manual Steps → 1 Voice Note or Photo

| Traditional Shopkeeper Workflow (7 Steps) | MunshiAI Autonomous Flow (1 Action) |
| :--- | :--- |
| 1. Find customer's paper khata page | **1. Tap Mic / Drop Receipt or Parchi** |
| 2. Read handwritten items or EasyPaisa SMS | *Probabilistic Core extracts customer, items, amount, TID* |
| 3. Manually check if EasyPaisa TID was already used | *Deterministic Shell blocks duplicate TIDs instantly* |
| 4. Calculate new balance on calculator | *Pure Python computes exact PKR arithmetic (`old + udhaar - payment`)* |
| 5. Check credit limit in memory | *Deterministic Credit Limit Gate flags or blocks over-limit udhaar* |
| 6. Write entry in register & update total | *1-Tap Human Gate commits to Firestore + Live Google Sheets* |
| 7. Tally nightly cash & chase overdue payments | *10 PM Nightly Urdu Audio Brief + Weekly Restock & Vasooli Radar* |

---

## 2. Architecture: Deterministic Shell vs. Probabilistic Core

MunshiAI strictly separates **probabilistic AI perception** from **deterministic financial state**:

| Layer | Responsibility | Implementation |
| :--- | :--- | :--- |
| **Probabilistic Core** | Speech-to-intent, Vision OCR (EasyPaisa / JazzCash / handwritten Urdu/English parchi), warm Urdu Munshi audio narration | `gemini-4-hydrogen` (with `gemini-3.8-flash` / `gemini-3.5-flash` / `gemini-3.5-flash-lite` fallback) + `gemini-3.8-flash-tts` |
| **Deterministic Shell** | Exact PKR arithmetic, fuzzy customer resolution, **Duplicate TID Fraud Blocker** (`HIGH_RISK_DUPLICATE_TID`), **Credit Limit Gate**, 7-day **Item Sales Velocity & 48h Spike Detector** | Pure Python (`backend/app/deterministic/ledger_engine.py`), verified by `pytest` + `hypothesis` property-based tests |
| **Human Gate** | 1-tap confirmation before any ledger mutation, plus explicit override for credit limit breaches and 1-tap limit tightening | React 18 UI (`PendingEntryProposal` → `POST /api/v1/transactions/commit`) |
| **System of Record** | Persistent customer balances, transactions, daily closings, weekly pulses | **Google Cloud Firestore** (with `local_db.json` fallback) + **Live Google Sheets** (`Transactions`, `Customer_Balances`, `Closings_Reports`) |

---

## 3. Dual Autonomous Loops

### Inner Loop (All Day — Instant Entry & Fraud Guard)
1. **Trigger:** Urdu/English voice recording, EasyPaisa/JazzCash/Raast screenshot, or handwritten parchi photo.
2. **Probabilistic Extraction:** Gemini extracts `customer_name`, `type` (`UDHAAR` | `PAYMENT` | `CASH_SALE`), `amount_pkr`, `items`, `tid`, `payment_method`, and `confidence`.
3. **Deterministic Pre-Checks:**
   - **Duplicate TID Fraud Blocker:** Rejects any screenshot whose `TID` already exists in the ledger (`duplicate_tid_blocked = True`).
   - **Credit Limit Gate:** Flags or blocks `UDHAAR` exceeding `customer.credit_limit_pkr` unless overridden at the Human Gate.
4. **Human Gate & Sync:** 1-tap confirm commits to Firestore, syncs live to Google Sheets, and plays Urdu voice confirmation via `GET /api/v1/tts`.

### Outer Loop (Nightly 10 PM Closing + Weekly Pulse & Restock Radar)
1. **Nightly 10 PM Daily Closing (`POST /api/v1/loops/daily-closing`):**
   - Triggered by **Google Cloud Scheduler** (or 1-click on *Raat Ka Hisaab*).
   - Deterministically computes Total Sale, Cash/Digital Received, New Udhaar, Customer-wise Closing Balances, and Overdue Risk flags.
   - Generates a warm Urdu Audio Munshi Brief (`gemini-3.8-flash-tts`) and appends a row to Google Sheets `Closings_Reports`.
2. **Weekly Pulse & Fast-Moving Restock Radar (`POST /api/v1/loops/weekly-pulse`):**
   - Aggregates 7-day sales, cash recovery rate %, top debtors, and **Item Sales Velocity** (48h spike vs. prior 5-day average).
   - Flags fast-moving items (e.g., `Cheeni 1kg`, `Cooking Oil 1L`) with **1-tap `wa.me` WhatsApp Supplier Order** links, **1-tap `wa.me` Vasooli Reminders**, and **1-tap Credit Limit Tightening**.

---

## 4. Google Cloud Architecture & Deployment

- **AI Models:** `gemini-4-hydrogen` (primary multimodal reasoning) + `gemini-3.8-flash` fallback + `gemini-3.8-flash-tts` (Urdu audio)
- **Compute:** **Google Cloud Run** (multi-stage Docker container serving FastAPI `/api/v1/*` and built React SPA)
- **Database & Sync:** **Cloud Firestore** + **Google Sheets API** (`gspread`)
- **Automation:** **Google Cloud Scheduler** → `POST /api/v1/loops/daily-closing` & `POST /api/v1/loops/weekly-pulse`

### Deploy to Google Cloud Run (`gdp-event-xqsc4v`)

```bash
gcloud run deploy munshi-ai \
  --source . \
  --project gdp-event-xqsc4v \
  --region us-central1 \
  --allow-unauthenticated \
  --set-env-vars "USE_LOCAL_DB=false,GOOGLE_CLOUD_PROJECT=gdp-event-xqsc4v,GEMINI_MODEL=gemini-4-hydrogen"
```

---

## 5. Local Development & Testing

```bash
# Backend tests (deterministic engine + Hypothesis property tests + API smoke tests)
cd backend
python -m pytest tests/test_ledger.py -v

# Frontend production build
cd frontend
npm ci
npm run build
```
