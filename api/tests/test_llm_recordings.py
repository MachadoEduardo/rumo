import json
from pathlib import Path
from typing import Any

import pytest

from app.integrations.llm.llm_client import LlmRecordingMissingError, LlmUnavailableError
from app.integrations.llm.recordings import (
    RecordedLlmClient,
    RecordingLlmClient,
    recording_path,
    request_key,
)
from tests.llm_fakes import FakeLlmClient, sample_request


def test_the_same_request_always_gets_the_same_key() -> None:
    key = request_key(sample_request())

    assert key == request_key(sample_request())
    assert len(key) == 64


@pytest.mark.parametrize(
    "change",
    [
        {"model": "other-model"},
        {"system_prompt": "Extraia os requisitos da vaga!"},
        {"user_prompt": "Outra vaga fictícia."},
        {"output_schema": {"type": "object"}},
    ],
)
def test_changing_any_field_changes_the_key(change: dict[str, Any]) -> None:
    assert request_key(sample_request(**change)) != request_key(sample_request())


def test_key_does_not_depend_on_the_order_of_schema_keys() -> None:
    schema = {"type": "object", "title": "Vaga"}
    reordered = {"title": "Vaga", "type": "object"}

    assert request_key(sample_request(output_schema=schema)) == request_key(
        sample_request(output_schema=reordered)
    )


def test_replay_without_recording_fails_with_the_request_key(tmp_path: Path) -> None:
    request = sample_request()

    with pytest.raises(LlmRecordingMissingError) as raised:
        RecordedLlmClient(tmp_path).generate(request)

    assert raised.value.key == request_key(request)
    assert raised.value.code == "llm_recording_missing"


def test_record_saves_the_answer_and_replay_returns_it(tmp_path: Path) -> None:
    real = FakeLlmClient(text='{"requirements": []}')
    request = sample_request()

    recorded = RecordingLlmClient(real, tmp_path).generate(request)
    replayed = RecordedLlmClient(tmp_path).generate(request)

    assert replayed == recorded
    assert len(real.requests) == 1


def test_recording_file_is_readable_json_with_request_and_response(tmp_path: Path) -> None:
    request = sample_request()
    RecordingLlmClient(FakeLlmClient(text='{"requirements": []}'), tmp_path).generate(request)

    content = recording_path(tmp_path, request).read_text(encoding="utf-8")
    saved = json.loads(content)

    assert "Vaga fictícia" in content
    assert saved["request"]["model"] == "test-model"
    assert saved["response"]["output_tokens"] == 30
    assert "recorded_at" in saved
    assert list(tmp_path.iterdir()) == [recording_path(tmp_path, request)]
    assert b"\r\n" not in recording_path(tmp_path, request).read_bytes()


def test_record_saves_nothing_when_the_real_call_fails(tmp_path: Path) -> None:
    failing = FakeLlmClient(error=LlmUnavailableError("timeout"))

    with pytest.raises(LlmUnavailableError):
        RecordingLlmClient(failing, tmp_path).generate(sample_request())

    assert list(tmp_path.iterdir()) == []


def test_each_client_reports_its_provider(tmp_path: Path) -> None:
    assert RecordedLlmClient(tmp_path).provider == "recorded"
    assert RecordingLlmClient(FakeLlmClient(), tmp_path).provider == "fake"
