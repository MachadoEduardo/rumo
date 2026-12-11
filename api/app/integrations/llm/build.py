from app.core.config import Settings
from app.integrations.llm.gemini_client import gemini_client
from app.integrations.llm.llm_client import LlmClient
from app.integrations.llm.recordings import RecordedLlmClient, RecordingLlmClient


def build_llm_client(settings: Settings) -> LlmClient:
    if settings.llm_mode == "replay":
        return RecordedLlmClient(settings.llm_recordings_dir)
    gemini = gemini_client(settings.gemini_key(), settings.llm_timeout_seconds)
    if settings.llm_mode == "live":
        return gemini
    return RecordingLlmClient(gemini, settings.llm_recordings_dir)
