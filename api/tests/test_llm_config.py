from pathlib import Path
from typing import Any

import pytest
from pydantic import ValidationError

from app.core.config import Settings, get_settings
from app.integrations.llm.build import build_llm_client
from app.integrations.llm.gemini_client import GeminiLlmClient
from app.integrations.llm.recordings import RecordedLlmClient, RecordingLlmClient

FAKE_KEY = "test-key-not-real"


def settings_with(**values: Any) -> Settings:
    return get_settings().model_copy(update=values)


def validated(**values: Any) -> Settings:
    """Settings built from scratch, so the model validator runs on the given values."""
    return Settings.model_validate(get_settings().model_dump() | values)


def test_the_test_suite_runs_in_test_env_and_replay_mode() -> None:
    settings = get_settings()

    assert settings.app_env == "test"
    assert settings.llm_mode == "replay"


@pytest.mark.parametrize("mode", ["live", "record"])
def test_test_env_refuses_any_mode_that_calls_a_provider(mode: str) -> None:
    with pytest.raises(ValidationError, match="APP_ENV=test requires LLM_MODE=replay"):
        validated(app_env="test", llm_mode=mode, gemini_api_key=FAKE_KEY)


@pytest.mark.parametrize("key", [None, ""])
def test_live_mode_requires_a_gemini_key(key: str | None) -> None:
    with pytest.raises(ValidationError, match="requires GEMINI_API_KEY"):
        validated(app_env="development", llm_mode="live", gemini_api_key=key)


def test_replay_mode_needs_no_key() -> None:
    assert validated(app_env="development", llm_mode="replay", gemini_api_key=None)


def test_replay_builds_the_recordings_reader(tmp_path: Path) -> None:
    client = build_llm_client(settings_with(llm_mode="replay", llm_recordings_dir=tmp_path))

    assert isinstance(client, RecordedLlmClient)


def test_live_builds_the_gemini_client() -> None:
    settings = validated(app_env="development", llm_mode="live", gemini_api_key=FAKE_KEY)

    assert isinstance(build_llm_client(settings), GeminiLlmClient)


def test_record_wraps_gemini_with_the_recorder() -> None:
    settings = validated(app_env="development", llm_mode="record", gemini_api_key=FAKE_KEY)

    client = build_llm_client(settings)

    assert isinstance(client, RecordingLlmClient)
    assert client.provider == "gemini"
