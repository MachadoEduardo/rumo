from dataclasses import replace
from typing import Any

from app.integrations.llm.llm_client import LlmRequest, LlmResponse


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
