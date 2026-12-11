from typing import Literal

import pytest
from pydantic import BaseModel

from app.integrations.llm.llm_client import LlmInvalidResponseError
from app.integrations.llm.structured import generate_structured
from tests.llm_fakes import FakeLlmClient


class Requirement(BaseModel):
    text: str
    type: Literal["required", "preferred"]


class JobRequirements(BaseModel):
    requirements: list[Requirement]


def ask(client: FakeLlmClient) -> JobRequirements:
    return generate_structured(
        client,
        model="test-model",
        system_prompt="Extraia os requisitos.",
        user_prompt="Vaga fictícia.",
        output_type=JobRequirements,
    )


def test_valid_answer_becomes_the_contract_object() -> None:
    client = FakeLlmClient(text='{"requirements": [{"text": "Python", "type": "required"}]}')

    result = ask(client)

    assert result == JobRequirements(requirements=[Requirement(text="Python", type="required")])


def test_request_carries_the_schema_of_the_contract() -> None:
    client = FakeLlmClient(text='{"requirements": []}')

    ask(client)

    assert client.requests[0].output_schema == JobRequirements.model_json_schema()


@pytest.mark.parametrize(
    "text",
    [
        "isto não é JSON",
        '{"requirements": [{"text": "Python", "type": "desejável"}]}',
        '{"items": []}',
    ],
)
def test_answer_outside_the_contract_is_an_invalid_response(text: str) -> None:
    with pytest.raises(LlmInvalidResponseError):
        ask(FakeLlmClient(text=text))
