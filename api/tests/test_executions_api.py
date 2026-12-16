import json
import threading
from collections.abc import Iterator
from uuid import UUID

import pytest
from fastapi.testclient import TestClient
from httpx2 import Response
from redis import Redis
from sqlmodel import Session, select

from app.integrations.queue.redis_job_queue import RedisJobQueue
from app.main import app
from app.modules.auth.models import User
from app.modules.executions.dependencies import get_job_queue
from app.modules.executions.models import AgentExecution, ExecutionStatus
from app.modules.executions.notifier import redis_notifier
from tests.execution_helpers import start_flow


@pytest.fixture
def queue(redis_client: Redis) -> Iterator[RedisJobQueue]:
    queue = RedisJobQueue(redis_client, name="test")
    app.dependency_overrides[get_job_queue] = lambda: queue
    yield queue


def sign_up(api: TestClient, email: str = "ana@example.com") -> None:
    api.cookies.clear()
    response = api.post(
        "/auth/register", json={"name": "Ana", "email": email, "password": "senha-segura"}
    )
    assert response.status_code == 201


def start_demo(db: Session, queue: RedisJobQueue, email: str = "ana@example.com") -> UUID:
    user = db.exec(select(User).where(User.email == email)).one()
    return start_flow(db, queue, user.id, "demo.success").id


def error_code(response: Response) -> str:
    return response.json()["detail"]["code"]


def parse_events(body: str) -> list[dict[str, str]]:
    events = []
    for block in body.strip().split("\n\n"):
        fields = dict(line.split(": ", 1) for line in block.splitlines() if ": " in line)
        if "data" in fields:
            events.append(fields)
    return events


# Starting


def test_execution_routes_require_a_session(api: TestClient) -> None:
    assert api.get("/executions/active").status_code == 401


# Reading


def test_active_execution_is_empty_until_one_starts(
    api: TestClient, queue: RedisJobQueue, db: Session
) -> None:
    sign_up(api)
    assert api.get("/executions/active").status_code == 204

    started = start_demo(db, queue)

    response = api.get("/executions/active")
    assert response.status_code == 200
    assert response.json()["id"] == str(started)


def test_someone_elses_execution_looks_like_a_missing_one(
    api: TestClient, queue: RedisJobQueue, db: Session
) -> None:
    sign_up(api, "ana@example.com")
    execution_id = start_demo(db, queue)
    sign_up(api, "bia@example.com")

    for path in (f"/executions/{execution_id}", f"/executions/{execution_id}/events"):
        response = api.get(path)
        assert response.status_code == 404
        assert error_code(response) == "execution_not_found"


# Event stream


def test_stream_of_a_finished_execution_sends_one_snapshot_and_closes(
    api: TestClient, queue: RedisJobQueue, db: Session
) -> None:
    sign_up(api)
    execution_id = start_demo(db, queue)
    execution = db.get(AgentExecution, execution_id)
    execution.status = ExecutionStatus.SUCCEEDED
    db.add(execution)
    db.commit()

    response = api.get(f"/executions/{execution_id}/events")

    assert response.headers["content-type"].startswith("text/event-stream")
    assert "no-transform" in response.headers.get_list("cache-control")[-1]
    events = parse_events(response.text)
    assert [event["event"] for event in events] == ["snapshot"]
    assert json.loads(events[0]["data"])["status"] == "succeeded"
    assert events[0]["retry"] == "3000"


def test_stream_pushes_the_new_state_when_the_worker_rings(
    api: TestClient, queue: RedisJobQueue, db: Session, redis_client: Redis
) -> None:
    sign_up(api)
    execution_id = start_demo(db, queue)

    def worker_finishes_the_execution() -> None:
        execution = db.get(AgentExecution, execution_id)
        execution.status = ExecutionStatus.SUCCEEDED
        db.add(execution)
        db.commit()
        redis_notifier(redis_client)(execution_id)

    # Runs while the stream below is open and waiting for the bell.
    threading.Timer(0.5, worker_finishes_the_execution).start()
    response = api.get(f"/executions/{execution_id}/events")

    statuses = [json.loads(event["data"])["status"] for event in parse_events(response.text)]
    assert statuses == ["pending", "succeeded"]
