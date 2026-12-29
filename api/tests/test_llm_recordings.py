from pathlib import Path

import pytest

from app.integrations.llm.llm_client import LlmRecordingMissingError
from app.integrations.llm.recordings import (
    RecordedLlmClient,
    RecordingLlmClient,
    request_key,
)
from tests.llm_fakes import FakeLlmClient, sample_request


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
