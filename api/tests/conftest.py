from collections.abc import Iterator
from contextlib import nullcontext
from pathlib import Path

import pytest
from alembic import command
from alembic.config import Config
from fastapi.testclient import TestClient
from redis import Redis
from sqlalchemy import Connection, Engine, text
from sqlmodel import Session, create_engine

from app.core.config import Settings, get_settings
from app.core.database import get_session, get_session_opener
from app.core.redis import create_redis_client
from app.main import app

API_DIR = Path(__file__).resolve().parents[1]


def ensure_test_database_exists(settings: Settings) -> None:
    admin_engine = create_engine(
        settings.database_url_for("postgres"), isolation_level="AUTOCOMMIT"
    )
    with admin_engine.connect() as connection:
        exists = connection.execute(
            text("SELECT 1 FROM pg_database WHERE datname = :name"),
            {"name": settings.postgres_test_db},
        ).scalar()
        if not exists:
            connection.execute(text(f'CREATE DATABASE "{settings.postgres_test_db}"'))
    admin_engine.dispose()


def migrate_to_latest(connection: Connection) -> None:
    config = Config(str(API_DIR / "alembic.ini"))
    config.set_main_option("script_location", str(API_DIR / "migrations"))
    config.attributes["connection"] = connection
    config.attributes["configure_logger"] = False
    command.upgrade(config, "head")


@pytest.fixture(scope="session")
def test_engine() -> Iterator[Engine]:
    settings = get_settings()
    ensure_test_database_exists(settings)
    engine = create_engine(settings.database_url_for(settings.postgres_test_db))
    with engine.begin() as connection:
        migrate_to_latest(connection)
    yield engine
    engine.dispose()


@pytest.fixture
def db(test_engine: Engine) -> Iterator[Session]:
    """Each test runs inside a transaction that is rolled back at the end. Commits made by
    the code under test become savepoints, so tests never see each other's data."""
    connection = test_engine.connect()
    transaction = connection.begin()
    session = Session(bind=connection, join_transaction_mode="create_savepoint")
    yield session
    session.close()
    transaction.rollback()
    connection.close()


@pytest.fixture
def api(db: Session) -> Iterator[TestClient]:
    app.dependency_overrides[get_session] = lambda: db
    app.dependency_overrides[get_session_opener] = lambda: lambda: nullcontext(db)
    with TestClient(app) as client:
        yield client
    app.dependency_overrides.clear()


@pytest.fixture
def redis_client() -> Iterator[Redis]:
    """Redis database reserved for tests, emptied before and after each test."""
    settings = get_settings()
    assert settings.redis_test_db != settings.redis_db, "tests must not use the app's Redis db"
    client = create_redis_client(db=settings.redis_test_db, socket_timeout=10)
    client.flushdb()
    yield client
    client.flushdb()
    client.close()
