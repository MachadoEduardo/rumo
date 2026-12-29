from functools import lru_cache
from pathlib import Path
from typing import Literal, Self

from pydantic import Field, SecretStr, model_validator
from pydantic_settings import BaseSettings, SettingsConfigDict

API_DIR = Path(__file__).resolve().parents[2]
ROOT_ENV_FILE = API_DIR.parent / ".env"


class Settings(BaseSettings):
    model_config = SettingsConfigDict(env_file=ROOT_ENV_FILE, extra="ignore")

    app_env: Literal["development", "test", "production"] = "development"

    postgres_user: str
    postgres_password: SecretStr
    postgres_db: str
    postgres_test_db: str = "rumo_test"
    postgres_host: str = "127.0.0.1"
    postgres_port: int = 5432

    redis_password: SecretStr
    redis_host: str = "127.0.0.1"
    redis_port: int = 6379
    redis_db: int = 0
    redis_test_db: int = 15

    storage_access_key: str
    storage_secret_key: SecretStr
    storage_bucket: str
    storage_endpoint_url: str = "http://127.0.0.1:8333"

    jwt_secret: SecretStr = Field(min_length=32)
    session_cookie_secure: bool = False
    # Public demonstration: temporary accounts with example data, and nothing personal is sent.
    demo_mode: bool = False

    llm_mode: Literal["replay", "live", "record"] = "replay"
    llm_model: str = "gemini-3.5-flash-lite"
    llm_timeout_seconds: float = Field(default=60, gt=0)
    llm_recordings_dir: Path = API_DIR / "llm_recordings"
    gemini_api_key: SecretStr | None = None

    @model_validator(mode="after")
    def check_production(self) -> Self:
        if self.app_env == "production" and not self.session_cookie_secure:
            raise ValueError("APP_ENV=production requires SESSION_COOKIE_SECURE=true")
        return self

    @model_validator(mode="after")
    def check_llm_mode(self) -> Self:
        if self.app_env == "test" and self.llm_mode != "replay":
            raise ValueError("APP_ENV=test requires LLM_MODE=replay: tests never call a provider")
        if self.llm_mode != "replay" and not self.gemini_key():
            raise ValueError(f"LLM_MODE={self.llm_mode} requires GEMINI_API_KEY")
        return self

    def gemini_key(self) -> str:
        return self.gemini_api_key.get_secret_value() if self.gemini_api_key else ""

    def database_url_for(self, database: str) -> str:
        password = self.postgres_password.get_secret_value()
        return (
            f"postgresql+psycopg://{self.postgres_user}:{password}"
            f"@{self.postgres_host}:{self.postgres_port}/{database}"
        )

    @property
    def database_url(self) -> str:
        return self.database_url_for(self.postgres_db)


@lru_cache
def get_settings() -> Settings:
    return Settings()
