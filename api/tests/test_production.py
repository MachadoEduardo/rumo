import threading
from collections.abc import Iterator
from contextlib import contextmanager
from datetime import timedelta
from types import SimpleNamespace
from typing import Any

import pytest
from fastapi.testclient import TestClient
from pydantic import ValidationError
from redis.exceptions import ConnectionError as RedisConnectionError
from sqlalchemy import Connection, text
from sqlmodel import Session

from app import server, worker
from app.core.config import Settings, get_settings
from app.main import MAX_REQUEST_SIZE, create_app


def production_settings(**values: Any) -> Settings:
    current = get_settings().model_dump()
    production = {"app_env": "production", "session_cookie_secure": True}
    return Settings.model_validate(current | production | values)


def test_production_refuses_a_session_cookie_that_travels_without_https() -> None:
    with pytest.raises(ValidationError, match="requires SESSION_COOKIE_SECURE=true"):
        production_settings(session_cookie_secure=False)


def test_production_does_not_publish_the_api_documentation(
    monkeypatch: pytest.MonkeyPatch,
) -> None:
    monkeypatch.setattr("app.main.get_settings", production_settings)
    client = TestClient(create_app())

    answers = [client.get(path).status_code for path in ("/docs", "/redoc", "/openapi.json")]

    assert answers == [404, 404, 404]


class FakeHttpServer:
    """Stands for uvicorn: serves until someone asks it to exit."""

    def __init__(self) -> None:
        self.should_exit = False

    def run(self) -> None:
        for _ in range(500):
            if self.should_exit:
                return
            threading.Event().wait(0.01)
        raise AssertionError("the server was never asked to exit")


def test_server_exits_with_an_error_when_the_worker_dies(monkeypatch: pytest.MonkeyPatch) -> None:
    def broken_worker(stopping: threading.Event) -> None:
        raise ConnectionError("Redis is down")

    monkeypatch.setattr(server, "run_worker", broken_worker)

    assert server.serve(FakeHttpServer(), threading.Event()) == 1


def test_worker_finishes_its_job_before_the_server_exits(monkeypatch: pytest.MonkeyPatch) -> None:
    finished: list[str] = []

    def worker(stopping: threading.Event) -> None:
        stopping.wait(5)
        finished.append("job")

    http = FakeHttpServer()
    http.should_exit = True
    monkeypatch.setattr(server, "run_worker", worker)

    assert server.serve(http, threading.Event()) == 0
    assert finished == ["job"]


@pytest.mark.parametrize(("revision", "migrates"), [(None, True), ("from_the_future", False)])
def test_start_after_a_newer_version_already_migrated(
    db: Session, monkeypatch: pytest.MonkeyPatch, revision: str | None, migrates: bool
) -> None:
    if revision is not None:
        db.connection().execute(
            text("UPDATE alembic_version SET version_num = :r"), {"r": revision}
        )

    @contextmanager
    def connect() -> Iterator[Connection]:
        yield db.connection()

    targets: list[str] = []
    monkeypatch.setattr(server, "get_engine", lambda: SimpleNamespace(connect=connect))
    monkeypatch.setattr(server.command, "upgrade", lambda config, target: targets.append(target))

    server.migrate_database()

    assert targets == (["head"] if migrates else [])


def test_worker_waits_for_a_redis_that_is_down_at_the_start(
    monkeypatch: pytest.MonkeyPatch,
) -> None:
    stopping = threading.Event()
    calls: list[str] = []

    class QueueDownAtFirst:
        def beat(self, worker_id: str, ttl: timedelta) -> None:
            calls.append("beat")
            if len(calls) == 1:
                raise RedisConnectionError("Redis is starting")

        def reserve(self, worker_id: str, wait: timedelta) -> None:
            calls.append("reserve")
            stopping.set()

    monkeypatch.setattr(worker, "RedisJobQueue", lambda client: QueueDownAtFirst())
    monkeypatch.setattr(worker, "recover_jobs", lambda *args: None)
    monkeypatch.setattr(worker, "REDIS_DOWN_PAUSE", timedelta(0))

    worker.run_worker(stopping)

    assert calls == ["beat", "beat", "reserve"]


def test_huge_request_is_refused_before_filling_the_memory(api: TestClient) -> None:
    response = api.post("/auth/login", content=b"x" * (MAX_REQUEST_SIZE + 1))

    assert response.status_code == 413
