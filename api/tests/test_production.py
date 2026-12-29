import threading
from typing import Any

import pytest
from fastapi.testclient import TestClient
from pydantic import ValidationError

from app import server
from app.core.config import Settings, get_settings
from app.main import create_app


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
