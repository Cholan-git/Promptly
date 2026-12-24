"""Modular AI service integrating Google Gemini API (official google-genai SDK)
with a clearly labelled deterministic DEMO MODE fallback when no API key is configured.
"""

from __future__ import annotations

import json
import logging
import re
import time
from dataclasses import dataclass
from typing import Any

from app.config import get_settings
from app.constants import DISCOVERY_AREA_IDS, SPEC_SECTIONS
from app.services.demo_service import (
    generate_demo_ba_document,
    generate_demo_dev_prompt,
    generate_demo_discovery_reply,
    generate_demo_specification,
    infer_covered_areas,
)
from app.services.prompts import (
    DISCOVERY_SYSTEM_PROMPT,
    build_ba_document_prompt,
    build_dev_prompt_prompt,
    build_discovery_prompt,
    build_specification_prompt,
)

logger = logging.getLogger("promptly.ai")


class AIServiceError(Exception):
    """Safe, user-facing exception for AI provider errors."""

    def __init__(self, message: str, status_code: int = 502):
        super().__init__(message)
        self.message = message
        self.status_code = status_code


@dataclass
class AIResult:
    content: Any
    is_demo: bool
    mode: str  # "live" | "demo"
    notice: str | None = None


def _strip_code_fences(text: str) -> str:
    cleaned = text.strip()
    match = re.match(r"^```(?:json|markdown|md)?\s*\n(.*?)\n```$", cleaned, re.DOTALL | re.IGNORECASE)
    if match:
        return match.group(1).strip()
    return cleaned


def _parse_json_response(raw: str) -> dict[str, Any]:
    cleaned = _strip_code_fences(raw)
    try:
        data = json.loads(cleaned)
        if not isinstance(data, dict):
            raise ValueError("Expected JSON object.")
        return data
    except ValueError:
        # Attempt to extract first JSON object from mixed text
        start = cleaned.find("{")
        end = cleaned.rfind("}")
        if start != -1 and end != -1 and end > start:
            try:
                data = json.loads(cleaned[start : end + 1])
                if isinstance(data, dict):
                    return data
            except ValueError:
                pass
        raise AIServiceError(
            "The AI service returned an unexpected response format. Please try again.",
            status_code=502,
        )


def _classify_gemini_error(exc: Exception) -> AIServiceError:
    """Map Gemini SDK / network exceptions to safe, actionable user messages without leaking secrets."""
    raw_msg = str(exc).lower()
    if any(k in raw_msg for k in ("api_key_invalid", "invalid api key", "api key not valid", "401", "unauthenticated", "permission_denied", "403")):
        return AIServiceError(
            "Your Gemini API key appears invalid or lacks permission. Please verify GEMINI_API_KEY in your server environment settings (Render or backend/.env), or leave it blank to use Demo Mode.",
            status_code=401,
        )
    if any(k in raw_msg for k in ("503", "unavailable", "high demand", "overloaded", "500", "internal")):
        return AIServiceError(
            "Google Gemini is temporarily experiencing high demand. Please wait a few seconds and click Retry.",
            status_code=503,
        )
    if any(k in raw_msg for k in ("resource_exhausted", "rate limit", "quota", "429")):
        return AIServiceError(
            "Gemini API rate limit or quota reached. Please wait a moment and try again.",
            status_code=429,
        )
    if any(k in raw_msg for k in ("not_found", "no longer available", "404")):
        return AIServiceError(
            "The configured Gemini model was not found or is unavailable for this API key. Update GEMINI_MODEL in backend/.env (for example, gemini-3.5-flash-lite) and restart the backend.",
            status_code=404,
        )
    if any(k in raw_msg for k in ("timeout", "timed out", "connection", "network", "dns", "socket", "getaddrinfo")):
        return AIServiceError(
            "Unable to reach the Gemini API due to a network issue. Check your internet connection and try again.",
            status_code=503,
        )
    return AIServiceError(
        "The AI service encountered an error while generating a response. Please try again.",
        status_code=502,
    )


def _call_gemini(prompt: str, system_instruction: str | None = None, json_mode: bool = False) -> str:
    current = get_settings()
    if not current.ai_configured:
        raise AIServiceError("GEMINI_API_KEY is not configured.", status_code=503)

    try:
        from google import genai
        from google.genai import types
    except ImportError as exc:
        logger.exception("google-genai package is not installed")
        raise AIServiceError(
            "The google-genai SDK is not installed on the server. Install backend dependencies and restart.",
            status_code=500,
        ) from exc

    try:
        client = genai.Client(api_key=current.gemini_api_key)
        config_kwargs: dict[str, Any] = {"temperature": 0.4}
        if system_instruction:
            config_kwargs["system_instruction"] = system_instruction
        if json_mode:
            config_kwargs["response_mime_type"] = "application/json"

        fallback_models = [current.gemini_model]
        for candidate in ("gemini-3.5-flash-lite", "gemini-3.1-flash-lite"):
            if candidate not in fallback_models:
                fallback_models.append(candidate)

        last_exc: Exception | None = None
        response = None
        for model_name in fallback_models:
            for attempt in range(2):
                try:
                    response = client.models.generate_content(
                        model=model_name,
                        contents=prompt,
                        config=types.GenerateContentConfig(**config_kwargs),
                    )
                    if model_name != current.gemini_model:
                        logger.info("Succeeded using fallback Gemini model: %s", model_name)
                    break
                except Exception as exc:
                    msg = str(exc).lower()
                    is_transient = any(
                        k in msg for k in ("503", "unavailable", "high demand", "overloaded", "500")
                    )
                    last_exc = exc
                    if is_transient and attempt == 0:
                        logger.warning(
                            "Transient Gemini error on %s (%s), retrying...",
                            model_name,
                            type(exc).__name__,
                        )
                        time.sleep(1.0)
                        continue
                    if is_transient and model_name != fallback_models[-1]:
                        logger.warning(
                            "Model %s unavailable (%s); trying fallback model...",
                            model_name,
                            type(exc).__name__,
                        )
                        break
                    raise
            if response is not None:
                break

        if response is None and last_exc is not None:
            raise last_exc

        text = getattr(response, "text", None)
        if not text or not str(text).strip():
            raise AIServiceError(
                "The AI service returned an empty response. Please try again.",
                status_code=502,
            )
        return str(text).strip()
    except AIServiceError:
        raise
    except Exception as exc:
        logger.warning("Gemini API call failed: %s", type(exc).__name__)
        raise _classify_gemini_error(exc) from exc


def get_ai_status() -> dict[str, Any]:
    current = get_settings()
    if current.ai_configured:
        return {
            "mode": "live",
            "ai_configured": True,
            "model": current.gemini_model,
            "message": f"Connected to Google Gemini ({current.gemini_model}).",
        }
    return {
        "mode": "demo",
        "ai_configured": False,
        "model": "deterministic-demo",
        "message": "Running in DEMO MODE. Add GEMINI_API_KEY to backend/.env to enable live Google Gemini AI.",
    }


def generate_discovery_reply(
    project: dict[str, Any],
    messages: list[dict[str, Any]],
    is_opening: bool = False,
) -> AIResult:
    current = get_settings()
    if not current.ai_configured:
        data = generate_demo_discovery_reply(project, messages, is_opening=is_opening)
        return AIResult(
            content=data,
            is_demo=True,
            mode="demo",
            notice="DEMO MODE: Response generated locally without Gemini API.",
        )

    prompt = build_discovery_prompt(project, messages, is_opening=is_opening)
    raw = _call_gemini(prompt, system_instruction=DISCOVERY_SYSTEM_PROMPT, json_mode=True)
    data = _parse_json_response(raw)

    reply = str(data.get("reply", "")).strip()
    if not reply:
        raise AIServiceError("AI discovery response was missing a question. Please try again.", status_code=502)

    next_topic = str(data.get("next_topic", "functional_requirements")).strip()
    if next_topic not in DISCOVERY_AREA_IDS:
        next_topic = "functional_requirements"

    raw_covered = data.get("covered_topics", [])
    covered = [t for t in raw_covered if isinstance(t, str) and t in DISCOVERY_AREA_IDS]
    # Merge deterministically inferred baseline areas from project fields
    for area in infer_covered_areas(project, messages):
        if area not in covered:
            covered.append(area)
    ordered_covered = [a for a in DISCOVERY_AREA_IDS if a in covered]

    return AIResult(
        content={"reply": reply, "next_topic": next_topic, "covered_topics": ordered_covered},
        is_demo=False,
        mode="live",
    )


def _normalize_specification(data: dict[str, Any]) -> str:
    raw_sections = data.get("sections", [])
    if not isinstance(raw_sections, list):
        raise AIServiceError("AI specification format was invalid. Please regenerate.", status_code=502)

    by_key: dict[str, dict[str, Any]] = {}
    for sec in raw_sections:
        if isinstance(sec, dict) and isinstance(sec.get("key"), str):
            by_key[sec["key"]] = sec

    normalized_sections: list[dict[str, Any]] = []
    for meta in SPEC_SECTIONS:
        raw_sec = by_key.get(meta["key"], {})
        raw_items = raw_sec.get("items", [])
        clean_items: list[dict[str, str]] = []
        if isinstance(raw_items, list):
            for idx, item in enumerate(raw_items, start=1):
                if isinstance(item, str) and item.strip():
                    clean_items.append(
                        {"id": f"{meta['key']}-{idx}", "text": item.strip(), "source": "assumption"}
                    )
                elif isinstance(item, dict) and str(item.get("text", "")).strip():
                    source = "confirmed" if item.get("source") == "confirmed" else "assumption"
                    item_id = str(item.get("id") or f"{meta['key']}-{idx}")
                    clean_items.append(
                        {"id": item_id, "text": str(item["text"]).strip(), "source": source}
                    )
        if not clean_items:
            clean_items.append(
                {
                    "id": f"{meta['key']}-1",
                    "text": f"No specific items provided for {meta['title'].split('. ', 1)[-1]} yet — add or edit as needed.",
                    "source": "assumption",
                }
            )
        normalized_sections.append(
            {"key": meta["key"], "title": meta["title"], "items": clean_items}
        )

    payload = {
        "summary": str(data.get("summary", "")).strip()
        or "Structured project specification generated from discovery responses.",
        "sections": normalized_sections,
    }
    return json.dumps(payload, indent=2)


def generate_specification(project: dict[str, Any], messages: list[dict[str, Any]]) -> AIResult:
    current = get_settings()
    if not current.ai_configured:
        content = generate_demo_specification(project, messages)
        return AIResult(
            content=content,
            is_demo=True,
            mode="demo",
            notice="DEMO MODE: Specification generated locally from your inputs and deterministic templates.",
        )

    prompt = build_specification_prompt(project, messages)
    raw = _call_gemini(prompt, json_mode=True)
    data = _parse_json_response(raw)
    normalized = _normalize_specification(data)
    return AIResult(content=normalized, is_demo=False, mode="live")


def generate_ba_document(project: dict[str, Any], spec_content: str) -> AIResult:
    current = get_settings()
    if not current.ai_configured:
        content = generate_demo_ba_document(project, spec_content)
        return AIResult(
            content=content,
            is_demo=True,
            mode="demo",
            notice="DEMO MODE: BA Document generated deterministically from your approved specification.",
        )

    prompt = build_ba_document_prompt(project, spec_content)
    raw = _call_gemini(prompt)
    return AIResult(content=_strip_code_fences(raw), is_demo=False, mode="live")


def generate_dev_prompt(
    project: dict[str, Any],
    spec_content: str,
    preferred_stack: str | None = None,
) -> AIResult:
    current = get_settings()
    if not current.ai_configured:
        content = generate_demo_dev_prompt(project, spec_content, preferred_stack=preferred_stack)
        return AIResult(
            content=content,
            is_demo=True,
            mode="demo",
            notice="DEMO MODE: Development prompt generated deterministically from your approved specification.",
        )

    prompt = build_dev_prompt_prompt(project, spec_content, preferred_stack=preferred_stack)
    raw = _call_gemini(prompt)
    return AIResult(content=_strip_code_fences(raw), is_demo=False, mode="live")
