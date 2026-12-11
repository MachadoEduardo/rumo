"""Reference: https://aistudio.google.com/api-reference"""

from typing import Any

import httpx2

from app.integrations.llm.llm_client import (
    LlmAuthError,
    LlmError,
    LlmInvalidResponseError,
    LlmQuotaExhaustedError,
    LlmRateLimitError,
    LlmRequest,
    LlmRequestRejectedError,
    LlmResponse,
    LlmUnavailableError,
)

GEMINI_API_URL = "https://generativelanguage.googleapis.com/v1beta"
CONNECT_TIMEOUT_SECONDS = 10
COMPLETE_FINISH_REASON = "STOP"


def gemini_client(api_key: str, timeout_seconds: float) -> GeminiLlmClient:
    http = httpx2.Client(
        base_url=GEMINI_API_URL,
        # In a header rather than in the URL, so the key never shows up in access logs.
        headers={"x-goog-api-key": api_key},
        timeout=httpx2.Timeout(timeout_seconds, connect=CONNECT_TIMEOUT_SECONDS),
    )
    return GeminiLlmClient(http)


class GeminiLlmClient:
    provider = "gemini"

    def __init__(self, http: httpx2.Client) -> None:
        self._http = http

    def generate(self, request: LlmRequest) -> LlmResponse:
        try:
            response = self._http.post(
                f"/models/{request.model}:generateContent", json=request_body(request)
            )
        except httpx2.TimeoutException as error:
            raise LlmUnavailableError("Gemini did not answer in time") from error
        except httpx2.TransportError as error:
            raise LlmUnavailableError(f"Could not reach Gemini: {error}") from error
        if response.status_code != 200:
            raise error_from_response(response)
        return response_from_body(response.json(), request.model)


def request_body(request: LlmRequest) -> dict[str, Any]:
    return {
        "systemInstruction": {"parts": [{"text": request.system_prompt}]},
        "contents": [{"role": "user", "parts": [{"text": request.user_prompt}]}],
        "generationConfig": {
            "responseMimeType": "application/json",
            "responseJsonSchema": request.output_schema,
        },
    }


def response_from_body(body: dict[str, Any], requested_model: str) -> LlmResponse:
    block_reason = body.get("promptFeedback", {}).get("blockReason")
    if block_reason:
        raise LlmInvalidResponseError(f"Gemini blocked the prompt: {block_reason}")
    candidates = body.get("candidates") or []
    if not candidates:
        raise LlmInvalidResponseError("Gemini returned no candidates")
    candidate = candidates[0]
    finish_reason = candidate.get("finishReason")
    if finish_reason != COMPLETE_FINISH_REASON:
        raise LlmInvalidResponseError(f"Gemini stopped before the end: {finish_reason}")

    parts = candidate.get("content", {}).get("parts", [])
    # Thought summaries come as parts flagged with "thought"; only the answer matters here.
    text = "".join(part.get("text", "") for part in parts if not part.get("thought"))
    usage = body.get("usageMetadata", {})
    return LlmResponse(
        text=text,
        model=body.get("modelVersion") or requested_model,
        input_tokens=usage.get("promptTokenCount", 0),
        output_tokens=usage.get("candidatesTokenCount", 0) + usage.get("thoughtsTokenCount", 0),
    )


def error_from_response(response: httpx2.Response) -> LlmError:
    error = error_payload(response)
    detail = f"Gemini answered {response.status_code}: {error.get('message', response.text)}"
    status = response.status_code
    if status == 429:
        if is_daily_quota(error):
            return LlmQuotaExhaustedError(detail)
        return LlmRateLimitError(detail)
    if status == 402:
        return LlmQuotaExhaustedError(detail)
    if status in (401, 403) or "API_KEY_INVALID" in error_reasons(error):
        return LlmAuthError(detail)
    if status >= 500 or status in (408, 499):
        return LlmUnavailableError(detail)
    return LlmRequestRejectedError(detail)


def error_payload(response: httpx2.Response) -> dict[str, Any]:
    try:
        body = response.json()
    except ValueError:
        return {}
    error = body.get("error") if isinstance(body, dict) else None
    return error if isinstance(error, dict) else {}


def error_reasons(error: dict[str, Any]) -> set[str]:
    return {detail.get("reason", "") for detail in error.get("details", [])}


def is_daily_quota(error: dict[str, Any]) -> bool:
    """A 429 is daily when one of the violated quotas is counted per day. Google APIs list
    them in a QuotaFailure detail, e.g. GenerateRequestsPerDayPerProjectPerModel-FreeTier."""
    for detail in error.get("details", []):
        if not detail.get("@type", "").endswith("QuotaFailure"):
            continue
        for violation in detail.get("violations", []):
            quota = f"{violation.get('quotaId', '')} {violation.get('quotaMetric', '')}"
            if "perday" in quota.lower():
                return True
    return False
