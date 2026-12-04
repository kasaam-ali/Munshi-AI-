# SPEC.md — MunshiAI (Autonomous Voice, Screenshot & Google Sheets Khata Agent)

## 1. Core Concept (ZERO CHATBOX)
MunshiAI replaces manual Pakistani shopkeeper bookkeeping ("khata") with an autonomous Inner + Outer Loop agent synced live to **Google Sheets** + **Firestore**:
- **Inner Loop (All Day — Instant Entry & Fraud Guard):**
  - Triggers: Urdu/English **Voice recording**, **JazzCash/Easypaisa/Raast screenshot**, or **handwritten parchi photo**.
  - Probabilistic Core (`gemini-4-hydrogen` with `gemini-3.8-flash` / `gemini-3.5-flash` / `gemini-3.5-flash-lite` fallback): Extracts structured transaction JSON (`customer_name`, `type: UDHAAR | PAYMENT | CASH_SALE`, `amount_pkr`, `items: list[str]`, `tid`, `payment_method`, `confidence`).
  - Deterministic Shell (Pure Python — ZERO LLM Math):
    1. Exact PKR balance arithmetic (`old_balance + udhaar - payment`).
    2. **Duplicate TID Fraud Blocker:** Rejects any JazzCash/Easypaisa screenshot whose `TID` already exists in DB (`HIGH_RISK_DUPLICATE_TID`).
    3. **Credit Limit Gate:** Hard-blocks or flags `UDHAAR` if `new_balance > customer.credit_limit_pkr` unless shopkeeper explicitly overrides via Human Gate.
    4. **Customer Resolution:** Exact/fuzzy match against known customers; flags ambiguity if multiple matches exist.
  - Action: On 1-tap Human Gate confirm -> writes to Firestore/DB + **real-time appends/updates Google Sheets** (`Transactions` & `Customer_Balances` tabs) + plays Urdu audio confirmation (`/api/v1/tts` via Gemini 3.8 Flash TTS).

- **Outer Loop (Nightly 10 PM Closing + Weekly Pulse & Restock Radar):**
  - Triggered by **Google Cloud Scheduler** (daily 10 PM / weekly Sunday) + 1-click dashboard triggers for live demos.
  - **Daily Closing (`POST /api/v1/loops/daily-closing`):** Deterministically calculates today's Total Sale, Cash/Digital Received, New Udhaar Given, Customer-wise Closing Balances, and Overdue Risk flags -> Gemini generates a warm 20-second **Urdu Audio Munshi Brief** -> appends closing row to Google Sheet `Closings_Reports` tab.
  - **Weekly Pulse & Fast-Moving Restock Radar (`POST /api/v1/loops/weekly-pulse`):** Deterministically aggregates last 7 days of sales, cash recovery rate %, top debtors, AND **Item Sales Velocity** (pure Python frequency + recent 48h spike detector across `items`). Automatically flags Top 3 Fast-Moving Items (e.g., *Cheeni 1kg, Cooking Oil 1L, Tapal Danedar*) with restock recommendations and **1-tap WhatsApp Supplier Order** (`wa.me`) + **1-tap WhatsApp Vasooli Reminder** + **1-tap Credit Limit Tightening** (Human Gate updates deterministic limit in DB & Sheet!).

## 2. Tech Stack & Architecture
- **Backend:** FastAPI (Python 3.11+), Pydantic v2, `google-genai` (`gemini-4-hydrogen` + `gemini-3.8-flash` fallback + `gemini-3.8-flash-tts`), `google-cloud-firestore` (with automatic `backend/data/local_db.json` fallback when `USE_LOCAL_DB=true`), `gspread` + `google-auth` (live Google Sheets 3-tab sync, gracefully optional if env vars unset), `pytest` + `hypothesis` (property-based tests).
- **Frontend:** React 18, TypeScript, Vite, Tailwind CSS, Lucide Icons, `Plus Jakarta Sans` + `Noto Nastaliq Urdu` (`leading-[2.1]`).
- **Deployment:** Single multi-stage `Dockerfile` on **Google Cloud Run** (FastAPI serves `/api/v1/*` and `frontend/dist`).

## 3. Seeded 7-Day Realistic Pakistani Karyana Dataset
Auto-seed on startup if DB is empty so Daily Closing, Weekly Report, Overdue Vasooli, and Restock Radar work immediately:
- **5 Customers:**
  1. `Tariq Bhai` (`0300-2345678`, Balance: `Rs. 11,500`, Limit: `Rs. 10,000`, `11 days overdue` -> triggers Overdue & Limit Breach!)
  2. `Bilal General` (`0321-8765432`, Balance: `Rs. 4,200`, Limit: `Rs. 15,000`, `3 days ago`)
  3. `Usman Chaiwala` (`0333-1122334`, Balance: `Rs. 7,800`, Limit: `Rs. 8,000`, `8 days overdue` -> near limit + overdue!)
  4. `Raza Bakery` (`0345-9988776`, Balance: `Rs. 2,100`, Limit: `Rs. 12,000`, `1 day ago`)
  5. `Walk-in Cash` (`0000-0000000`, Balance: `Rs. 0`, Limit: `Rs. 0` -> for cash sales)
- **16 Seeded Transactions across the last 7 days** (including 4 from today `2026-12-04`) with realistic items (`Cheeni 1kg`, `Cooking Oil 1L`, `Tapal Danedar`, `Atta 10kg`, `Doodh Pack`, `Daal Chana`) heavily weighted toward `Cheeni 1kg` (12 mentions, spike in last 2 days) and `Cooking Oil 1L` (9 mentions) so the deterministic Restock Radar immediately flags them as **FAST-MOVING: RESTOCK NOW**.
- **1 Pre-recorded TID (`EP-884120934`)** already settled, PLUS a built-in demo sample EasyPaisa receipt image (`sample_easypaisa_valid.png` with fresh TID `EP-992041188` for Bilal General Rs. 1,500, and when scanned a second time it triggers the live Duplicate TID Scam Block!).

## 4. REST API Contract (`/api/v1`)
- `GET /api/v1/health` -> DB mode + Google Sheets sync status + direct Google Sheet URL (if configured)
- `GET /api/v1/tts?text=...` -> Gemini TTS (`gemini-3.8-flash-tts`) returning `audio/wav` for instant Urdu playback
- `GET /api/v1/dashboard` -> Live KPIs (Total Lena Hai, Aaj Ki Sale, Cash vs Udhaar, Overdue Count), customers list, recent transactions, latest daily closing, latest weekly pulse
- `POST /api/v1/intake/voice` -> Multipart audio OR text -> Gemini structured extraction -> Deterministic pre-check (customer match, credit limit check, duplicate check) -> returns `PendingEntryProposal` (does NOT commit until Human Gate confirms!)
- `POST /api/v1/intake/receipt` -> Image upload (Easypaisa/JazzCash screenshot or handwritten parchi) -> Gemini Vision extraction -> Deterministic TID duplicate check & math preview -> returns `PendingEntryProposal` (or instant `DUPLICATE_TID_BLOCKED` alert!)
- `POST /api/v1/transactions/commit` -> Human Gate confirm (`confirmed=True`, optional `override_limit=True`) -> Deterministic balance update -> Save to Firestore/DB -> Live sync to Google Sheets (`Transactions` + `Customer_Balances`) -> Returns updated balance + Urdu confirmation text
- `POST /api/v1/loops/daily-closing` -> Runs Deterministic Nightly Closing -> Gemini Urdu Audio Brief -> Saves to DB & appends to Google Sheets `Closings_Reports`
- `POST /api/v1/loops/weekly-pulse` -> Runs Deterministic 7-Day Aggregation + Item Velocity Restock Radar -> Gemini Urdu Weekly & Stock Advice -> Generates 1-tap WhatsApp Vasooli & Supplier Restock links -> Saves to DB
- `PATCH /api/v1/customers/{customer_id}/limit` -> Human Gate Outer-Loop action to tighten/update a risky customer's deterministic credit limit (syncs to Google Sheet too!)

## 5. UI/UX Design Rules (Product Designer Bar)
- **Zero Developer Jargon by Default:** Clean, warm Pakistani dukandar aesthetic (Emerald `#047857`, Slate `#F8FAFC`, White cards, Crimson `#DC2626` for fraud/overdue, Amber `#D97706` for restock/warnings).
- **Subtle Navbar Toggle: `Judge / Loop Inspector`:** When toggled ON, reveals Inner/Outer Loop badges, deterministic math/TID/velocity proof chips, and Google Sheets sync log.
- **4 Clean Navigation Tabs:**
  1. **Aaj Ka Khata (Home):** 3 KPI cards + Giant Emerald Mic Button ("Bol Kar Likhwayein") + Upload Receipt/Parchi Dropzone + 1-Click Demo Buttons (Voice Sample, Easypaisa Screenshot, Handwritten Parchi) + Human Gate Confirmation Card + Live "Open Google Sheet" button.
  2. **Customers & Vasooli:** Searchable customer balances, credit limit progress bars, 1-click WhatsApp Vasooli button (`wa.me`), and 1-click "Reduce Limit" button.
  3. **Raat Ka Hisaab (Daily Closing):** Big "Run 10 PM Nightly Closing" button -> Today's Sale vs Cash vs Udhaar breakdown, Customer-wise today summary, Urdu Audio Player ("Munshi Brief Sunein"), and past closing history.
  4. **Hafta & Stock Radar (Weekly + Restock):** Big "Run Weekly & Stock Audit" button -> 7-day sales & recovery KPIs, **Fast-Moving Items Restock Alert Cards** (with velocity badge e.g. `12x sold — +140% spike` + 1-tap **"WhatsApp Supplier Order"** button), and Urdu Weekly Audio Summary.
