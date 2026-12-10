import json
import threading
from collections.abc import Iterator
from uuid import UUID

import pytest
from fastapi.testclient import TestClient
from httpx2 import Response
from redis import Redis
from sqlmodel import Session, select

from app.core.config import Settings, get_settings
from app.integrations.queue.job_queue import Job
from app.integrations.queue.redis_job_queue import RedisJobQueue
from app.main import app
from app.modules.executions.dependencies import get_job_queue
from app.modules.executions.models import AgentExecution, ExecutionStatus
from app.modules.executions.notifier import redis_notifier

READY_KEY = "rumo:queue:test:ready"


class BrokenQueue:
    def enqueue(self, job: Job) -> None:
        raise ConnectionError("Redis is down")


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


def start_demo(api: TestClient, outcome: str = "success") -> Response:
    return api.post("/executions/demo", json={"outcome": outcome})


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


def test_demo_start_returns_the_pending_plan_and_enqueues_it(
    api: TestClient, queue: RedisJobQueue, redis_client: Redis
) -> None:
    sign_up(api)

    response = start_demo(api, "fail_once")

    assert response.status_code == 201
    body = response.json()
    assert (body["status"], body["flow_type"], body["attempt_number"]) == (
        "pending",
        "demo.fail_once",
        0,
    )
    assert [step["key"] for step in body["steps"]] == [
        "reading_resume",
        "analyzing_job",
        "comparing_requirements",
    ]
    assert redis_client.lrange(READY_KEY, 0, -1) == [Job(UUID(body["id"])).to_message()]


def test_second_start_while_one_is_active_is_rejected(
    api: TestClient, queue: RedisJobQueue
) -> None:
    sign_up(api)
    start_demo(api)

    response = start_demo(api)

    assert response.status_code == 409
    assert error_code(response) == "execution_in_progress"


def test_unavailable_queue_returns_503_and_keeps_nothing(api: TestClient, db: Session) -> None:
    app.dependency_overrides[get_job_queue] = lambda: BrokenQueue()
    sign_up(api)

    response = start_demo(api)

    assert response.status_code == 503
    assert error_code(response) == "queue_unavailable"
    assert db.exec(select(AgentExecution)).all() == []


def test_demo_rejects_an_unknown_outcome(api: TestClient, queue: RedisJobQueue) -> None:
    sign_up(api)

    assert start_demo(api, "explode").status_code == 422


def test_demo_route_does_not_exist_in_production(api: TestClient, queue: RedisJobQueue) -> None:
    app.dependency_overrides[get_settings] = lambda: Settings(app_env="production")
    sign_up(api)

    response = start_demo(api)

    assert response.status_code == 404
    assert error_code(response) == "not_found"


def test_execution_routes_require_a_session(api: TestClient) -> None:
    assert start_demo(api).status_code == 401
    assert api.get("/executions/active").status_code == 401


# Reading


def test_active_execution_is_empty_until_one_starts(api: TestClient, queue: RedisJobQueue) -> None:
    sign_up(api)
    assert api.get("/executions/active").status_code == 204

    started = start_demo(api).json()

    response = api.get("/executions/active")
    assert response.status_code == 200
    assert response.json()["id"] == started["id"]


def test_someone_elses_execution_looks_like_a_missing_one(
    api: TestClient, queue: RedisJobQueue
) -> None:
    sign_up(api, "ana@example.com")
    execution_id = start_demo(api).json()["id"]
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
    execution_id = start_demo(api).json()["id"]
    execution = db.get(AgentExecution, UUID(execution_id))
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
    execution_id = UUID(start_demo(api).json()["id"])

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
