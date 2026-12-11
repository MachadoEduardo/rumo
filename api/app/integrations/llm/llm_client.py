from dataclasses import dataclass
from typing import Any, Protocol

JsonSchema = dict[str, Any]


@dataclass(frozen=True)
class LlmRequest:
    """Every field takes part in the recording key."""

    model: str
    system_prompt: str
    user_prompt: str
    output_schema: JsonSchema


@dataclass(frozen=True)
class LlmResponse:
    text: str
    model: str
    input_tokens: int
    output_tokens: int
    """Includes reasoning tokens, which count against the quota like any other output."""


class LlmClient(Protocol):
    provider: str

    def generate(self, request: LlmRequest) -> LlmResponse:
        """Make exactly one call; retrying is up to the caller."""
        ...


class LlmError(Exception):
    """A failed call. `code` is stable and becomes the execution's error_code."""

    code = "llm_error"


class LlmRateLimitError(LlmError):
    code = "llm_rate_limited"


class LlmQuotaExhaustedError(LlmError):
    code = "llm_quota_exhausted"


class LlmUnavailableError(LlmError):
    code = "llm_unavailable"


class LlmAuthError(LlmError):
    code = "llm_auth_failed"


class LlmRequestRejectedError(LlmError):
    code = "llm_request_rejected"


class LlmInvalidResponseError(LlmError):
    code = "llm_invalid_response"


class LlmRecordingMissingError(LlmError):
    code = "llm_recording_missing"

    def __init__(self, key: str) -> None:
        super().__init__(
            f"No recording for request {key}. Run once with LLM_MODE=record to create it."
        )
        self.key = key
