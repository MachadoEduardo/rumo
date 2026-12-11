import json
from collections.abc import Callable
from typing import Any

import httpx2
import pytest

from app.integrations.llm.gemini_client import GEMINI_API_URL, GeminiLlmClient
from app.integrations.llm.llm_client import (
    LlmAuthError,
    LlmError,
    LlmInvalidResponseError,
    LlmQuotaExhaustedError,
    LlmRateLimitError,
    LlmRequestRejectedError,
    LlmUnavailableError,
)
from tests.llm_fakes import sample_request

Handler = Callable[[httpx2.Request], httpx2.Response]


def client_answering(handler: Handler) -> GeminiLlmClient:
    http = httpx2.Client(
        base_url=GEMINI_API_URL,
        headers={"x-goog-api-key": "test-key"},
        transport=httpx2.MockTransport(handler),
    )
    return GeminiLlmClient(http)


def success_body(**changes: Any) -> dict[str, Any]:
    body: dict[str, Any] = {
        "candidates": [
            {
                "content": {"role": "model", "parts": [{"text": '{"requirements": []}'}]},
                "finishReason": "STOP",
            }
        ],
        "usageMetadata": {
            "promptTokenCount": 210,
            "candidatesTokenCount": 40,
            "thoughtsTokenCount": 15,
        },
        "modelVersion": "gemini-3.5-flash-lite-001",
    }
    body.update(changes)
    return body


def answer(status: int, body: dict[str, Any]) -> Handler:
    return lambda request: httpx2.Response(status, json=body)


def google_error(status: int, status_name: str, details: list[dict[str, Any]]) -> dict[str, Any]:
    return {
        "error": {"code": status, "message": "error", "status": status_name, "details": details}
    }


def quota_failure(quota_id: str) -> dict[str, Any]:
    return {
        "@type": "type.googleapis.com/google.rpc.QuotaFailure",
        "violations": [{"quotaId": quota_id, "quotaMetric": "generate_content_requests"}],
    }


def test_request_goes_to_generate_content_with_schema_and_key_in_header() -> None:
    sent: list[httpx2.Request] = []

    def handler(request: httpx2.Request) -> httpx2.Response:
        sent.append(request)
        return httpx2.Response(200, json=success_body())

    llm_request = sample_request()
    client_answering(handler).generate(llm_request)

    request = sent[0]
    body = json.loads(request.content)
    assert request.url.path == "/v1beta/models/test-model:generateContent"
    assert request.headers["x-goog-api-key"] == "test-key"
    assert "key" not in request.url.params
    assert body["systemInstruction"]["parts"][0]["text"] == llm_request.system_prompt
    assert body["contents"][0]["parts"][0]["text"] == llm_request.user_prompt
    assert body["generationConfig"] == {
        "responseMimeType": "application/json",
        "responseJsonSchema": llm_request.output_schema,
    }


def test_answer_text_model_and_tokens_are_read() -> None:
    response = client_answering(answer(200, success_body())).generate(sample_request())

    assert response.text == '{"requirements": []}'
    assert response.model == "gemini-3.5-flash-lite-001"
    assert response.input_tokens == 210
    assert response.output_tokens == 55


def test_thought_parts_are_left_out_of_the_answer() -> None:
    body = success_body()
    body["candidates"][0]["content"]["parts"].insert(0, {"text": "pensando...", "thought": True})

    response = client_answering(answer(200, body)).generate(sample_request())

    assert response.text == '{"requirements": []}'


@pytest.mark.parametrize(
    "body",
    [
        success_body(candidates=[]),
        success_body(promptFeedback={"blockReason": "SAFETY"}, candidates=[]),
        success_body(
            candidates=[{"content": {"parts": [{"text": '{"requ'}]}, "finishReason": "MAX_TOKENS"}]
        ),
    ],
    ids=["no-candidates", "blocked-prompt", "cut-by-token-limit"],
)
def test_incomplete_answers_are_invalid_responses(body: dict[str, Any]) -> None:
    with pytest.raises(LlmInvalidResponseError):
        client_answering(answer(200, body)).generate(sample_request())


@pytest.mark.parametrize(
    ("status", "body", "expected"),
    [
        (
            429,
            google_error(429, "RESOURCE_EXHAUSTED", [quota_failure("GenerateRequestsPerMinute")]),
            LlmRateLimitError,
        ),
        (
            429,
            google_error(
                429,
                "RESOURCE_EXHAUSTED",
                [quota_failure("GenerateRequestsPerDayPerProjectPerModel-FreeTier")],
            ),
            LlmQuotaExhaustedError,
        ),
        (429, {}, LlmRateLimitError),
        (402, google_error(402, "RESOURCE_EXHAUSTED", []), LlmQuotaExhaustedError),
        (
            400,
            google_error(400, "INVALID_ARGUMENT", [{"reason": "API_KEY_INVALID"}]),
            LlmAuthError,
        ),
        (403, google_error(403, "PERMISSION_DENIED", []), LlmAuthError),
        (400, google_error(400, "INVALID_ARGUMENT", []), LlmRequestRejectedError),
        (404, google_error(404, "NOT_FOUND", []), LlmRequestRejectedError),
        (500, google_error(500, "INTERNAL", []), LlmUnavailableError),
        (503, google_error(503, "UNAVAILABLE", []), LlmUnavailableError),
    ],
    ids=[
        "429-per-minute",
        "429-per-day",
        "429-without-details",
        "402-credit",
        "400-invalid-key",
        "403",
        "400-bad-request",
        "404-unknown-model",
        "500",
        "503",
    ],
)
def test_error_statuses_become_the_right_errors(
    status: int, body: dict[str, Any], expected: type[LlmError]
) -> None:
    with pytest.raises(expected):
        client_answering(answer(status, body)).generate(sample_request())


def test_error_body_that_is_not_json_still_becomes_an_error() -> None:
    def handler(request: httpx2.Request) -> httpx2.Response:
        return httpx2.Response(502, text="<html>Bad Gateway</html>")

    with pytest.raises(LlmUnavailableError):
        client_answering(handler).generate(sample_request())


@pytest.mark.parametrize(
    "network_error",
    [httpx2.ReadTimeout("timed out"), httpx2.ConnectError("connection refused")],
    ids=["timeout", "connection"],
)
def test_network_failures_are_unavailable(network_error: Exception) -> None:
    def handler(request: httpx2.Request) -> httpx2.Response:
        raise network_error

    with pytest.raises(LlmUnavailableError):
        client_answering(handler).generate(sample_request())
