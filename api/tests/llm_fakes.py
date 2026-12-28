from dataclasses import replace
from typing import Any

from sqlmodel import Session

from app.integrations.llm.llm_client import LlmClient, LlmRequest, LlmResponse


class FakeLlmClient:
    provider = "fake"

    def __init__(self, text: str = "{}", error: Exception | None = None) -> None:
        self._text = text
        self._error = error
        self.requests: list[LlmRequest] = []

    def generate(self, request: LlmRequest) -> LlmResponse:
        self.requests.append(request)
        if self._error is not None:
            raise self._error
        return LlmResponse(text=self._text, model=request.model, input_tokens=120, output_tokens=30)


class TransactionSpyLlmClient:
    """Notes, on every call, whether the session still had a transaction open."""

    provider = "fake"

    def __init__(self, inner: LlmClient, db: Session) -> None:
        self._inner = inner
        self._db = db
        self.open_transactions: list[bool] = []

    def generate(self, request: LlmRequest) -> LlmResponse:
        self.open_transactions.append(self._db.in_transaction())
        return self._inner.generate(request)


DEMO_ANSWER = '{"requirements": [{"text": "Python e FastAPI", "type": "required"}]}'
"""A valid answer for the demonstration flow's contract."""

SAMPLE_REQUEST = LlmRequest(
    model="test-model",
    system_prompt="Extraia os requisitos da vaga.",
    user_prompt="Vaga fictícia: pessoa desenvolvedora Python com experiência em APIs.",
    output_schema={"type": "object", "properties": {"requirements": {"type": "array"}}},
)


def sample_request(**changes: Any) -> LlmRequest:
    return replace(SAMPLE_REQUEST, **changes)
