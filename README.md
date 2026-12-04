<div align="center">

<img src="frontend/public/munshi-logo.png" alt="MunshiAI Logo" width="220" />

# 📒 MunshiAI — Autonomous Voice, Receipt & Google Sheets Khata Agent

**Zero Chatbox. One Urdu/English voice note or receipt photo replaces a 7-step manual khata workflow for Pakistani retail shopkeepers — backed by deterministic PKR math, duplicate-TID fraud blocking, and live Google Sheets sync.**

[![DevFest Pakistan 2026](https://img.shields.io/badge/DevFest%20Pakistan%202026-Agents%20of%20Change-009B52?style=for-the-badge&logo=google&logoColor=white)](https://github.com/kasaam-ali/Munshi-AI-)
[![Live App](https://img.shields.io/badge/Live%20Demo-Vercel-0A1E3F?style=for-the-badge&logo=vercel&logoColor=white)](https://munshi-ai-phi.vercel.app/)
[![Demo Video](https://img.shields.io/badge/Watch%20Demo-Google%20Drive-1E3A5F?style=for-the-badge&logo=googledrive&logoColor=white)](https://drive.google.com/file/d/1HDz3BqEnGRI08gUIptJHSukHEaDVpsg5/view?usp=drivesdk)
[![Live Sheet](https://img.shields.io/badge/Live%20Ledger-Google%20Sheets-0F9D58?style=for-the-badge&logo=googlesheets&logoColor=white)](https://docs.google.com/spreadsheets/d/1ea23Zd3gnSqN94K_UNXBt7HQzYR5F0GREKmapqoC5IE)

<br/>

[![CI](https://github.com/kasaam-ali/Munshi-AI-/actions/workflows/ci.yml/badge.svg)](https://github.com/kasaam-ali/Munshi-AI-/actions/workflows/ci.yml)
[![Gemini](https://img.shields.io/badge/Gemini-Multimodal%20%2B%20TTS-1A73E8?style=flat-square&logo=google&logoColor=white)](https://ai.google.dev/)
[![FastAPI](https://img.shields.io/badge/FastAPI-Python%203.11-009688?style=flat-square&logo=fastapi&logoColor=white)](https://fastapi.tiangolo.com/)
[![React](https://img.shields.io/badge/React%2018-TypeScript%20%2B%20Tailwind-0A1E3F?style=flat-square&logo=react&logoColor=61DAFB)](https://react.dev/)
[![Framer Motion](https://img.shields.io/badge/Motion-Framer%20Motion-0055FF?style=flat-square&logo=framer&logoColor=white)](https://www.framer.com/motion/)
[![RTL Urdu](https://img.shields.io/badge/i18n-Roman%20%7C%20Noto%20Nastaliq%20Urdu%20RTL-009B52?style=flat-square)](https://fonts.google.com/noto/specimen/Noto+Nastaliq+Urdu)

</div>

---

## 🔗 Quick Links

- 🌐 **Live Web App:** [munshi-ai-phi.vercel.app](https://munshi-ai-phi.vercel.app/)
- 🎬 **Demo Video (English Voiceover + Captions):** [Watch on Google Drive](https://drive.google.com/file/d/1HDz3BqEnGRI08gUIptJHSukHEaDVpsg5/view?usp=drivesdk)
- 📊 **Live Synced Khata Sheet:** [Open Google Sheets](https://docs.google.com/spreadsheets/d/1ea23Zd3gnSqN94K_UNXBt7HQzYR5F0GREKmapqoC5IE)

---

## 📸 Product Showcase

| 🎙️ Voice & Receipt Capture (`Bol Kar`) | 📊 Real-Time Ledger (`Khata`) |
| :---: | :---: |
| ![Bol Kar Capture](docs/screenshots/01-bol-kar.png) | ![Khata Ledger](docs/screenshots/02-khata-ledger.png) |

| 🌐 Right-to-Left Nastaliq Urdu (`Vasooli`) | 🌙 10 PM Urdu Audio Brief (`Raat`) |
| :---: | :---: |
| ![Vasooli Urdu RTL](docs/screenshots/03-vasooli-urdu-rtl.png) | ![Raat Closing Brief](docs/screenshots/04-raat-closing.png) |

| 📦 Weekly Demand Spike & Restock Radar (`Stock`) |
| :---: |
| ![Weekly Stock Radar](docs/screenshots/05-stock-radar.png) |

---

## 💡 1. Opportunity Thinking: 7 Manual Steps → 1 Voice Note or Photo

| Traditional Shopkeeper Workflow (7 Steps) | MunshiAI Autonomous Flow (1 Action) |
| :--- | :--- |
| 1. Find customer's paper khata page | **1. Tap Mic / Drop Receipt or Parchi** |
| 2. Read handwritten items or payment SMS | *Probabilistic Core extracts customer, items, amount, TID* |
| 3. Manually check if a TID was already used | *Deterministic Shell blocks duplicate transactions instantly* |
| 4. Calculate new balance on a calculator | *Pure Python computes exact PKR arithmetic (`old + udhaar - payment`)* |
| 5. Check credit limit from memory | *Deterministic Credit Limit Gate flags over-limit udhaar* |
| 6. Write entry in register & update total | *1-Tap Human Gate commits to DB + Live Google Sheets* |
| 7. Tally nightly cash & chase overdue payments | *10 PM Nightly Urdu Audio Brief + Weekly Restock & 1-Tap WhatsApp Vasooli* |

---

## 🏗️ 2. Architecture: Deterministic Shell vs. Probabilistic Core

```mermaid
flowchart LR
    A["🎙️ Voice / 📸 Receipt / ⌨️ Quick Text"] --> B["🧠 Gemini Multimodal Core\n(Intent, Items, TID Extraction)"]
    B --> C{"🛡️ Deterministic Python Shell\n(ledger_engine.py)"}
    C -->|"Duplicate TID?"| D["🚫 Blocked Fraud Alert"]
    C -->|"Credit Limit Breach?"| E["⚠️ Human Override Gate"]
    C -->|"Valid"| F["✅ 1-Tap Confirm & Sync"]
    E --> F
    F --> G[("🗄️ Firestore / Local DB")]
    F --> H["📊 Live Google Sheets\n(Transactions, Balances, Closings)"]
    F --> I["🔊 Gemini Pakistani Urdu TTS"]
```

| Layer | Responsibility | Implementation |
| :--- | :--- | :--- |
| **Probabilistic Core** | Speech-to-intent, Vision OCR (payment receipts & handwritten Urdu/English parchi), Pakistani Urdu audio narration | Gemini Multimodal + `gemini-2.5-flash-preview-tts` |
| **Deterministic Shell** | Exact PKR arithmetic, fuzzy customer resolution, **Duplicate Transaction Blocker**, **Credit Limit Gate**, 7-day **Item Sales Velocity & 48h Spike Detector** | Pure Python (`backend/app/deterministic/ledger_engine.py`), verified by `pytest` + `hypothesis` |
| **Human Gate** | 1-tap confirmation before any ledger mutation, explicit override for credit limit breaches, and 1-tap limit tightening | React 18 UI (`PendingEntryProposal` → `POST /api/v1/transactions/commit`) |
| **System of Record** | Persistent customer balances, transactions, daily closings, weekly pulses | **Google Cloud Firestore** (with `local_db.json` fallback) + **Live Google Sheets** (`gspread`) |

---

## 🔄 3. Dual Autonomous Loops

### ⚡ Inner Loop (All Day — Instant Entry & Guardrails)
1. **Trigger:** Urdu/English voice note, quick text command, or handwritten parchi / payment receipt photo.
2. **Probabilistic Extraction:** Gemini extracts `customer_name`, `type` (`UDHAAR` | `PAYMENT` | `CASH_SALE`), `amount_pkr`, `items`, `tid`, `payment_method`, and `confidence`.
3. **Deterministic Pre-Checks:**
   - **Duplicate Transaction Blocker:** Rejects any entry whose `TID` already exists in the ledger (`duplicate_tid_blocked = True`).
   - **Credit Limit Gate:** Flags `UDHAAR` exceeding `customer.credit_limit_pkr` unless explicitly overridden at the Human Gate.
4. **Human Gate & Sync:** 1-tap confirm commits to the database, syncs live to Google Sheets, and speaks an Urdu confirmation.

### 🌙 Outer Loop (10 PM Closing + Weekly Stock Radar)
1. **Nightly 10 PM Daily Closing (`POST /api/v1/loops/daily-closing`):**
   - Smart Auto-Trigger runs automatically after `10:00 PM PKT` (or 1-click on *Raat*).
   - Deterministically computes Total Sale, Cash/Digital Received, New Udhaar, Customer-wise Closing Balances, and Overdue Risk flags.
   - Generates a warm Pakistani Urdu Audio Brief (`GET /api/v1/tts`) accessible from any tab via the floating **"10 PM Brief Sunein"** pill.
2. **Weekly Pulse & Restock Radar (`POST /api/v1/loops/weekly-pulse`):**
   - Aggregates 7-day sales, cash recovery rate %, top debtors, and **Item Sales Velocity** (48h spike vs. prior 5-day average).
   - Provides **1-tap WhatsApp Supplier Order** links, **1-tap pre-filled WhatsApp Vasooli Reminders** (`Assalam-o-Alaikum ...`), and **1-tap Credit Limit Tightening**.

---

## 🔌 4. Core API Endpoints

| Method | Endpoint | Purpose |
| :--- | :--- | :--- |
| `GET` | `/api/v1/dashboard` | Hydrates KPIs, customers, recent ledger, latest closing & weekly pulse |
| `POST` | `/api/v1/intake/voice` | Parses Urdu/English voice audio or text into a `PendingEntryProposal` |
| `POST` | `/api/v1/intake/receipt` | Extracts amount, items, and TID from receipt/parchi images |
| `POST` | `/api/v1/transactions/commit` | Enforces deterministic math + guardrails, commits & syncs to Sheets |
| `POST` | `/api/v1/loops/daily-closing` | Computes 10 PM closing summary & generates Urdu brief |
| `POST` | `/api/v1/loops/weekly-pulse` | Computes 7-day velocity, restock spikes & top debtors |
| `GET` | `/api/v1/tts` | Synthesizes Pakistani Urdu WAV audio via Gemini TTS |

---

## 🛠️ 5. Local Development & Testing

```bash
# 1. Backend tests (deterministic engine + Hypothesis property tests + API smoke tests)
cd backend
python -m pytest tests/test_ledger.py -v

# 2. Run local FastAPI server (serves API + built React SPA at http://localhost:8000)
python -m uvicorn app.main:app --host 127.0.0.1 --port 8000

# 3. Frontend development / production build
cd frontend
npm ci
npm run build
```

---

<div align="center">

Built with ❤️ for **DevFest Pakistan 2026 — Agents of Change**

</div>
