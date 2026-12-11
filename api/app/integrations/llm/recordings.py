"""Recordings are versioned in the public repository: only fictional or anonymized content."""

import hashlib
import json
from dataclasses import asdict
from datetime import datetime
from pathlib import Path

from pydantic import BaseModel

from app.integrations.llm.llm_client import (
    LlmClient,
    LlmRecordingMissingError,
    LlmRequest,
    LlmResponse,
)
from app.shared.clock import utc_now


class Recording(BaseModel):
    request: LlmRequest
    response: LlmResponse
    recorded_at: datetime


def request_key(request: LlmRequest) -> str:
    """Sorted keys and fixed separators make the same request always hash the same."""
    canonical = json.dumps(
        asdict(request), sort_keys=True, ensure_ascii=False, separators=(",", ":")
    )
    return hashlib.sha256(canonical.encode("utf-8")).hexdigest()


def recording_path(directory: Path, request: LlmRequest) -> Path:
    return directory / f"{request_key(request)}.json"


def load_recording(directory: Path, request: LlmRequest) -> LlmResponse | None:
    path = recording_path(directory, request)
    if not path.exists():
        return None
    return Recording.model_validate_json(path.read_text(encoding="utf-8")).response


def save_recording(directory: Path, request: LlmRequest, response: LlmResponse) -> Path:
    path = recording_path(directory, request)
    recording = Recording(request=request, response=response, recorded_at=utc_now())
    directory.mkdir(parents=True, exist_ok=True)
    # Written aside and then renamed, so an interruption never leaves half a recording.
    partial = path.with_suffix(".json.partial")
    partial.write_text(recording.model_dump_json(indent=2) + "\n", encoding="utf-8", newline="\n")
    partial.replace(path)
    return path


class RecordedLlmClient:
    """Replay mode: never calls a real provider."""

    provider = "recorded"

    def __init__(self, directory: Path) -> None:
        self._directory = directory

    def generate(self, request: LlmRequest) -> LlmResponse:
        response = load_recording(self._directory, request)
        if response is None:
            raise LlmRecordingMissingError(request_key(request))
        return response


class RecordingLlmClient:
    """Record mode: calls the wrapped client and saves each successful answer."""

    def __init__(self, inner: LlmClient, directory: Path) -> None:
        self._inner = inner
        self._directory = directory
        self.provider = inner.provider

    def generate(self, request: LlmRequest) -> LlmResponse:
        response = self._inner.generate(request)
        save_recording(self._directory, request, response)
        return response
