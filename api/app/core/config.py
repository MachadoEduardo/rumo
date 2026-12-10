from functools import lru_cache
from pathlib import Path
from typing import Literal

from pydantic import Field, SecretStr
from pydantic_settings import BaseSettings, SettingsConfigDict

ROOT_ENV_FILE = Path(__file__).resolve().parents[3] / ".env"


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
