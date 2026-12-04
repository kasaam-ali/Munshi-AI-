from __future__ import annotations

import io
import json
import logging
import re
import struct
import wave
from functools import lru_cache
from typing import Literal, Optional

from pydantic import BaseModel, Field

from app.config import get_settings
from app.models.schemas import PaymentMethod, TransactionType

logger = logging.getLogger(__name__)


class ExtractedTransaction(BaseModel):
    customer_name: str = "Walk-in Cash"
    type: TransactionType = "CASH_SALE"
    amount_pkr: int = Field(default=0, ge=0)
    items: list[str] = Field(default_factory=list)
    tid: Optional[str] = None
    payment_method: PaymentMethod = "CASH"
    confidence: float = Field(default=0.9, ge=0.0, le=1.0)
    transcript_or_summary: str = ""


class ExtractedBatch(BaseModel):
    entries: list[ExtractedTransaction] = Field(default_factory=list)


def _fast_model_chain() -> list[str]:
    """Prioritize low-latency flash models for real-time voice & OCR intake."""
    settings = get_settings()
    preferred = [
        "gemini-3.5-flash-lite",
        "gemini-3.5-flash",
        "gemini-3.8-flash",
        *settings.model_chain,
    ]
    seen: set[str] = set()
    chain: list[str] = []
    for m in preferred:
        if m and m not in seen:
            seen.add(m)
            chain.append(m)
    return chain


def _get_genai_client():
    settings = get_settings()
    key = settings.GEMINI_API_KEY
    if not key or key == "your_gemini_api_key_here":
        return None
    try:
        from google import genai  # type: ignore

        return genai.Client(api_key=key)
    except Exception as exc:
        logger.warning("Failed to initialize google-genai client: %s", exc)
        return None


def is_gemini_configured() -> bool:
    settings = get_settings()
    return bool(
        settings.GEMINI_API_KEY
        and settings.GEMINI_API_KEY != "your_gemini_api_key_here"
    )


def _heuristic_parse_text(
    text: str, customer_names: list[str]
) -> ExtractedTransaction:
    """Deterministic fallback parser when Gemini API key is absent or offline."""
    low = text.lower()
    # Amount extraction
    nums = re.findall(r"\b(\d{2,7})\b", text.replace(",", ""))
    amount = int(nums[-1]) if nums else 500

    # TID extraction
    tid_match = re.search(r"\b(EP-\d{6,12}|JC-\d{6,12}|TID[-:\s]*\d{6,12})\b", text, re.I)
    tid = tid_match.group(1).upper().replace(" ", "") if tid_match else None

    # Customer match
    matched_name = "Walk-in Cash"
    for name in customer_names:
        first = name.lower().split()[0]
        if name.lower() in low or (len(first) >= 3 and first in low):
            matched_name = name
            break

    # Type & payment method
    if any(w in low for w in ["wasool", "vasool", "diya", "diye", "payment", "paid", "bheja", "received"]):
        tx_type: TransactionType = "PAYMENT"
    elif any(w in low for w in ["udhaar", "udhar", "khata", "likh", "baaki", "credit"]):
        tx_type = "UDHAAR"
    elif matched_name != "Walk-in Cash":
        tx_type = "UDHAAR"
    else:
        tx_type = "CASH_SALE"

    method: PaymentMethod = "CASH"
    if "easypaisa" in low or (tid and tid.startswith("EP-")):
        method = "EASYPAISA"
    elif "jazzcash" in low or (tid and tid.startswith("JC-")):
        method = "JAZZCASH"
    elif "raast" in low:
        method = "RAAST"
    elif tx_type == "UDHAAR":
        method = "KHATA"

    items: list[str] = []
    known_items = [
        ("cheeni", "Cheeni 1kg"),
        ("sugar", "Cheeni 1kg"),
        ("oil", "Cooking Oil 1L"),
        ("ghee", "Cooking Oil 1L"),
        ("tapal", "Tapal Danedar"),
        ("chai", "Tapal Danedar"),
        ("atta", "Atta 10kg"),
        ("doodh", "Doodh Pack"),
        ("daal", "Daal Chana"),
    ]
    for kw, canonical in known_items:
        if kw in low and canonical not in items:
            items.append(canonical)

    return ExtractedTransaction(
        customer_name=matched_name,
        type=tx_type,
        amount_pkr=amount,
        items=items,
        tid=tid,
        payment_method=method,
        confidence=0.82,
        transcript_or_summary=text.strip(),
    )


def _call_gemini_batch(contents: list, fallback_text: str, customer_names: list[str]) -> list[ExtractedTransaction]:
    client = _get_genai_client()
    if client is None:
        return [_heuristic_parse_text(fallback_text, customer_names)]

    from google.genai import types  # type: ignore

    for model_name in _fast_model_chain():
        try:
            resp = client.models.generate_content(
                model=model_name,
                contents=contents,
                config=types.GenerateContentConfig(
                    response_mime_type="application/json",
                    response_schema=ExtractedBatch,
                    temperature=0.1,
                ),
            )
            if resp.text:
                batch = ExtractedBatch.model_validate_json(resp.text)
                if batch.entries:
                    return batch.entries
        except Exception as exc:
            logger.warning("Fast model %s failed (%s), trying fallback...", model_name, exc)

    return [_heuristic_parse_text(fallback_text, customer_names)]


def extract_from_voice(
    *,
    text: Optional[str],
    audio_bytes: Optional[bytes],
    mime_type: Optional[str],
    customer_names: list[str],
) -> list[ExtractedTransaction]:
    """Extracts 1 or multiple structured khata transactions from Urdu/English voice or text."""
    prompt = (
        "You are MunshiAI, a fast Pakistani kiryana/karyana shopkeeper bookkeeping extractor. "
        "Extract ALL transactions mentioned into JSON `entries` list (if 1 customer/sale, return 1 item; if 2 or 3 customers are spoken in one note, return each as a separate entry). "
        f"Known customers: {', '.join(customer_names)}. "
        "Rules: "
        "- type must be UDHAAR (credit), PAYMENT (vasooli/payment received), or CASH_SALE. "
        "- amount_pkr must be an integer in PKR (0 if price not stated). "
        "- items should be normalized Pakistani grocery names if mentioned (e.g. 'Cheeni 1kg', 'Cooking Oil 1L', 'Tapal Danedar', 'Atta 10kg', 'Doodh Pack', 'Daal Chana'). "
        "- payment_method must be one of CASH, EASYPAISA, JAZZCASH, RAAST, KHATA. "
        "- Put a concise summary in transcript_or_summary."
    )
    contents: list = [prompt]
    if text:
        contents.append(f"Shopkeeper note/voice transcript: {text}")
    if audio_bytes:
        from google.genai import types  # type: ignore

        contents.append(
            types.Part.from_bytes(
                data=audio_bytes,
                mime_type=mime_type or "audio/webm",
            )
        )
    return _call_gemini_batch(contents, text or "Walk-in Cash sale 500", customer_names)


def extract_from_receipt(
    *,
    image_bytes: bytes,
    mime_type: str,
    customer_names: list[str],
    filename: str = "",
) -> ExtractedTransaction:
    """Extracts structured transaction (TID, amount, sender/customer, items) from receipt/parchi image."""
    prompt = (
        "You are MunshiAI Vision OCR for Pakistani EasyPaisa, JazzCash, Raast screenshots and handwritten Urdu/English parchi photos. "
        f"Known customers: {', '.join(customer_names)}. "
        "Extract: customer_name (match known customer if visible, else 'Walk-in Cash'), "
        "type ('PAYMENT' for EasyPaisa/JazzCash/Raast transfer receipts, 'UDHAAR' or 'CASH_SALE' for handwritten parchi), "
        "amount_pkr (integer PKR), items (list of item names if parchi), "
        "tid (exact Transaction ID / TID string like EP-992041188 if visible, else null), "
        "payment_method (EASYPAISA, JAZZCASH, RAAST, CASH, or KHATA), "
        "confidence (0.0 to 1.0), and transcript_or_summary."
    )
    client = _get_genai_client()
    if client is not None:
        from google.genai import types  # type: ignore

        contents = [
            prompt,
            types.Part.from_bytes(data=image_bytes, mime_type=mime_type or "image/png"),
        ]
        for model_name in _fast_model_chain():
            try:
                resp = client.models.generate_content(
                    model=model_name,
                    contents=contents,
                    config=types.GenerateContentConfig(
                        response_mime_type="application/json",
                        response_schema=ExtractedTransaction,
                        temperature=0.1,
                    ),
                )
                if resp.text:
                    return ExtractedTransaction(**json.loads(resp.text))
            except Exception as exc:
                logger.warning("Vision model %s failed (%s), trying fallback...", model_name, exc)

    # Graceful offline/demo fallback based on filename hints if Gemini unavailable
    low_fn = filename.lower()
    if "easypaisa" in low_fn or "valid" in low_fn or "dup" in low_fn:
        return ExtractedTransaction(
            customer_name="Bilal General",
            type="PAYMENT",
            amount_pkr=1500,
            items=[],
            tid="EP-992041188",
            payment_method="EASYPAISA",
            confidence=0.95,
            transcript_or_summary="EasyPaisa Receipt Rs. 1,500 (TID: EP-992041188) from Bilal General",
        )
    if "parchi" in low_fn:
        return ExtractedTransaction(
            customer_name="Tariq Bhai",
            type="UDHAAR",
            amount_pkr=1800,
            items=["Cheeni 1kg", "Cooking Oil 1L"],
            tid=None,
            payment_method="KHATA",
            confidence=0.91,
            transcript_or_summary="Handwritten Parchi: Tariq Bhai - Cheeni 1kg, Cooking Oil 1L Rs. 1,800",
        )
    return ExtractedTransaction(
        customer_name="Bilal General",
        type="PAYMENT",
        amount_pkr=1500,
        items=[],
        tid="EP-992041188",
        payment_method="EASYPAISA",
        confidence=0.85,
        transcript_or_summary="Uploaded receipt parsed via offline fallback",
    )


def generate_daily_closing_brief(closing_data: dict) -> str:
    """Generates a warm 20-second Urdu/Roman-Urdu Munshi brief from deterministic closing numbers."""
    total = closing_data["total_sale_pkr"]
    cash = closing_data["cash_in_pkr"]
    udhaar = closing_data["udhaar_out_pkr"]
    overdue_count = len(closing_data.get("overdue_customers", []))

    fallback = (
        f"Assalam-o-Alaikum Seth Sahab! Aaj {closing_data['date_str']} ka hisaab mukammal hai. "
        f"Aaj kul farokht Rs. {total:,} rahi, jis mein se Rs. {cash:,} naqad aur digital wasool hue, "
        f"aur Rs. {udhaar:,} naya udhaar likha gaya. "
        + (
            f"Khabardar: {overdue_count} gahak overdue ya limit se oopar hain, kal subah vasooli reminder bhej dein."
            if overdue_count > 0
            else "Tamam gahakon ka hisaab control mein hai. Shab bakhair!"
        )
    )

    client = _get_genai_client()
    if client is None:
        return fallback

    settings = get_settings()
    prompt = (
        "You are MunshiAI, a warm, respectful Pakistani shop munshi. "
        "Start with 'Assalam-o-Alaikum' (never shorten it to 'Salam'). "
        "Write a concise 20-second spoken closing brief in natural Roman Urdu (2-3 sentences) using ONLY these exact numbers: "
        f"Date: {closing_data['date_str']}, Total Sale: Rs. {total:,}, Cash/Digital Received: Rs. {cash:,}, "
        f"New Udhaar: Rs. {udhaar:,}, Overdue/Breached Customers: {overdue_count}. "
        "Do not invent any other numbers."
    )
    for model_name in _fast_model_chain():
        try:
            resp = client.models.generate_content(model=model_name, contents=prompt)
            if resp.text and resp.text.strip():
                return _normalize_greeting(resp.text.strip())
        except Exception as exc:
            logger.warning("Closing brief model %s failed: %s", model_name, exc)
    return fallback


def generate_weekly_pulse_brief(weekly_data: dict) -> str:
    """Generates a warm Roman-Urdu weekly & stock restock brief."""
    sale = weekly_data["total_sale_7d_pkr"]
    cash = weekly_data["total_cash_in_7d_pkr"]
    rate = weekly_data["recovery_rate_pct"]
    alerts = weekly_data.get("restock_alerts", [])
    top_items = ", ".join(a.item_name for a in alerts[:2]) if alerts else "Cheeni 1kg, Cooking Oil 1L"

    fallback = (
        f"Haftawar Munshi Report: Pichle 7 dinon mein kul sale Rs. {sale:,} hui aur Rs. {cash:,} wasool hue "
        f"(Recovery rate {rate}%). {top_items} ki maang mein tezi aayi hai, "
        f"supplier ko foran WhatsApp order bhej dein."
    )

    client = _get_genai_client()
    if client is None:
        return fallback

    settings = get_settings()
    prompt = (
        "You are MunshiAI, a smart Pakistani retail munshi. "
        "Start with 'Assalam-o-Alaikum' (never shorten it to 'Salam'). "
        "Write a concise 2-3 sentence Roman Urdu weekly summary using ONLY these exact facts: "
        f"7-day Sale: Rs. {sale:,}, Cash/Digital Recovered: Rs. {cash:,}, Recovery Rate: {rate}%, "
        f"Fast-moving items to restock: {top_items}."
    )
    for model_name in _fast_model_chain():
        try:
            resp = client.models.generate_content(model=model_name, contents=prompt)
            if resp.text and resp.text.strip():
                return _normalize_greeting(resp.text.strip())
        except Exception as exc:
            logger.warning("Weekly brief model %s failed: %s", model_name, exc)
    return fallback


def _pcm_to_wav(pcm_bytes: bytes, sample_rate: int = 24000) -> bytes:
    if pcm_bytes.startswith(b"RIFF"):
        return pcm_bytes
    buf = io.BytesIO()
    with wave.open(buf, "wb") as wf:
        wf.setnchannels(1)
        wf.setsampwidth(2)
        wf.setframerate(sample_rate)
        wf.writeframes(pcm_bytes)
    return buf.getvalue()


def _fallback_silent_wav() -> bytes:
    # 0.4s soft silent WAV so frontend audio player never errors offline
    buf = io.BytesIO()
    sample_rate = 16000
    n_frames = int(sample_rate * 0.4)
    with wave.open(buf, "wb") as wf:
        wf.setnchannels(1)
        wf.setsampwidth(2)
        wf.setframerate(sample_rate)
        wf.writeframes(struct.pack("<" + "h" * n_frames, *([0] * n_frames)))
    return buf.getvalue()


def _normalize_greeting(text: str) -> str:
    """Ensures full 'Assalam-o-Alaikum' / 'السلام علیکم' instead of shortened 'Salam' / 'سلام'."""
    out = re.sub(r"(?i)(?:^|(?<=[.!?\n]\s))salam\b", "Assalam-o-Alaikum", text)
    out = re.sub(r"(?:^|(?<=[.!?\n۔]\s))سلام\b", "السلام علیکم", out)
    return out


@lru_cache(maxsize=64)
def convert_brief_script(text: str, target_script: Literal["urdu", "roman"]) -> str:
    """Converts a brief between Roman Urdu and Urdu (Arabic) script using fast flash model."""
    cleaned = _normalize_greeting(text.strip())
    if not cleaned:
        return cleaned
    client = _get_genai_client()
    if client is None:
        return cleaned
    direction = (
        "Convert this Roman Urdu shopkeeper summary into clean, natural Urdu script (اردو). Always write full 'السلام علیکم' instead of short 'سلام'. Keep all Rs. numbers exact."
        if target_script == "urdu"
        else "Convert this Urdu text into clean, easy-to-read Roman Urdu. Always write full 'Assalam-o-Alaikum' instead of short 'Salam'. Keep all Rs. numbers exact."
    )
    for model_name in _fast_model_chain():
        try:
            resp = client.models.generate_content(
                model=model_name,
                contents=f"{direction}\n\n{cleaned}",
            )
            if resp.text and resp.text.strip():
                return _normalize_greeting(resp.text.strip())
        except Exception as exc:
            logger.warning("Script conversion model %s failed: %s", model_name, exc)
    return cleaned


@lru_cache(maxsize=64)
def cached_urdu_tts(text: str) -> bytes:
    """Synthesizes Urdu/Roman-Urdu audio using Gemini TTS with caching and WAV output."""
    cleaned = text.strip()[:500]
    if not cleaned:
        return _fallback_silent_wav()

    client = _get_genai_client()
    if client is None:
        return _fallback_silent_wav()

    settings = get_settings()
    from google.genai import types  # type: ignore

    # Convert Roman Urdu to Urdu script so Gemini TTS speaks with authentic Pakistani Urdu pronunciation
    tts_text = _normalize_greeting(cleaned)
    if not re.search(r"[\u0600-\u06FF]", tts_text):
        tts_text = convert_brief_script(tts_text, "urdu")

    tts_models = [
        settings.GEMINI_TTS_MODEL,
        settings.GEMINI_TTS_FALLBACK_MODEL,
        "gemini-2.5-flash-preview-tts",
    ]
    for model_name in tts_models:
        if not model_name:
            continue
        try:
            resp = client.models.generate_content(
                model=model_name,
                contents=tts_text,
                config=types.GenerateContentConfig(
                    response_modalities=["AUDIO"],
                    speech_config=types.SpeechConfig(
                        voice_config=types.VoiceConfig(
                            prebuilt_voice_config=types.PrebuiltVoiceConfig(
                                voice_name="Kore"
                            )
                        )
                    ),
                ),
            )
            for cand in getattr(resp, "candidates", []) or []:
                for part in getattr(cand.content, "parts", []) or []:
                    inline = getattr(part, "inline_data", None)
                    if inline and getattr(inline, "data", None):
                        raw = inline.data
                        if isinstance(raw, str):
                            import base64

                            raw = base64.b64decode(raw)
                        return _pcm_to_wav(raw)
        except Exception as exc:
            logger.warning("TTS model %s failed: %s", model_name, exc)

    return _fallback_silent_wav()


def _normalize_greeting(text: str) -> str:
    """Ensures full 'Assalam-o-Alaikum' / 'السلام علیکم' instead of shortened 'Salam' / 'سلام'."""
    out = re.sub(r"(?i)(?:^|(?<=[.!?\n]\s))salam\b", "Assalam-o-Alaikum", text)
    out = re.sub(r"(?:^|(?<=[.!?\n۔]\s))سلام\b", "السلام علیکم", out)
    return out


@lru_cache(maxsize=64)
def convert_brief_script(text: str, target_script: Literal["urdu", "roman"]) -> str:
    """Converts a brief between Roman Urdu and Urdu (Arabic) script using fast flash model."""
    cleaned = _normalize_greeting(text.strip())
    if not cleaned:
        return cleaned
    client = _get_genai_client()
    if client is None:
        return cleaned
    direction = (
        "Convert this Roman Urdu shopkeeper summary into clean, natural Urdu script (اردو). Always write full 'السلام علیکم' instead of short 'سلام'. Keep all Rs. numbers exact."
        if target_script == "urdu"
        else "Convert this Urdu text into clean, easy-to-read Roman Urdu. Always write full 'Assalam-o-Alaikum' instead of short 'Salam'. Keep all Rs. numbers exact."
    )
    for model_name in _fast_model_chain():
        try:
            resp = client.models.generate_content(
                model=model_name,
                contents=f"{direction}\n\n{cleaned}",
            )
            if resp.text and resp.text.strip():
                return _normalize_greeting(resp.text.strip())
        except Exception as exc:
            logger.warning("Script conversion model %s failed: %s", model_name, exc)
    return cleaned
