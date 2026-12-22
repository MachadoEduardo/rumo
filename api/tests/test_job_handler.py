from collections.abc import Iterator
from contextlib import contextmanager, nullcontext
from datetime import datetime, timedelta
from uuid import UUID

import pytest
from redis import Redis
from redis.backoff import NoBackoff
from redis.exceptions import ConnectionError as RedisConnectionError
from redis.retry import Retry
from sqlalchemy.exc import OperationalError
from sqlmodel import Session

from app.core.security import hash_password
from app.integrations.queue.job_queue import Job, ReservedJob
from app.integrations.queue.redis_job_queue import RedisJobQueue
from app.modules.auth.models import User
from app.modules.executions.job_handler import handle_job, recover_jobs
from app.modules.executions.models import (
    AgentExecution,
    ExecutionStatus,
)
from app.modules.executions.notifier import execution_channel, redis_notifier
from app.shared.clock import utc_now
from tests.execution_helpers import start_flow
from tests.llm_fakes import DEMO_ANSWER, FakeLlmClient

WORKER = "worker-a"
READY_KEY = "rumo:queue:test:ready"
DELAYED_KEY = "rumo:queue:test:delayed"
PROCESSING_KEY = f"rumo:queue:test:processing:{WORKER}"
RESUME_EXCERPT = "Trecho do currículo"


def ignore(execution_id: UUID) -> None:
    return None


@pytest.fixture
def queue(redis_client: Redis) -> RedisJobQueue:
    return RedisJobQueue(redis_client, name="test")


@pytest.fixture
def user(db: Session) -> User:
    user = User(name="Ana", email="ana@example.com", password_hash=hash_password("senha-segura"))
    db.add(user)
    db.commit()
    return user


def start_and_reserve(
    db: Session, queue: RedisJobQueue, user: User, flow_type: str
) -> tuple[AgentExecution, ReservedJob]:
    execution = start_flow(db, queue, user.id, flow_type)
    reserved = queue.reserve(WORKER, timedelta(seconds=0.1))
    assert reserved is not None
    return execution, reserved


def handle(db: Session, queue: RedisJobQueue, reserved: ReservedJob) -> None:
    handle_job(
        queue,
        WORKER,
        reserved,
        lambda: nullcontext(db),
        ignore,
        FakeLlmClient(DEMO_ANSWER),
    )


def scheduled_in_seconds(redis_client: Redis) -> list[float]:
    return [
        score - utc_now().timestamp()
        for _, score in redis_client.zrange(DELAYED_KEY, 0, -1, withscores=True)
    ]


def test_successful_job_is_processed_and_acknowledged(
    db: Session, queue: RedisJobQueue, redis_client: Redis, user: User
) -> None:
    execution, reserved = start_and_reserve(db, queue, user, "demo.success")

    handle(db, queue, reserved)

    db.refresh(execution)
    assert execution.status == ExecutionStatus.SUCCEEDED
    assert redis_client.llen(PROCESSING_KEY) == 0
    assert redis_client.zcard(DELAYED_KEY) == 0


def test_failed_attempt_goes_to_the_delayed_set_for_its_retry(
    db: Session, queue: RedisJobQueue, redis_client: Redis, user: User
) -> None:
    execution, reserved = start_and_reserve(db, queue, user, "demo.fail_once")

    handle(db, queue, reserved)

    db.refresh(execution)
    assert execution.status == ExecutionStatus.RETRY_SCHEDULED
    assert redis_client.llen(PROCESSING_KEY) == 0
    assert scheduled_in_seconds(redis_client) == [pytest.approx(5, abs=1)]


def test_infrastructure_failure_puts_the_job_back_shortly(
    db: Session, queue: RedisJobQueue, redis_client: Redis, user: User
) -> None:
    _, reserved = start_and_reserve(db, queue, user, "demo.success")

    @contextmanager
    def database_down() -> Iterator[Session]:
        raise ConnectionError("database is down")
        yield db

    handle_job(queue, WORKER, reserved, database_down, ignore, FakeLlmClient())

    assert redis_client.llen(PROCESSING_KEY) == 0
    assert scheduled_in_seconds(redis_client) == [pytest.approx(5, abs=1)]


@contextmanager
def database_failing_with_values() -> Iterator[Session]:
    values = {"text": RESUME_EXCERPT}
    raise OperationalError("UPDATE", values, Exception(RESUME_EXCERPT))
    yield


def test_log_of_an_infrastructure_failure_has_no_values(
    db: Session, queue: RedisJobQueue, user: User, caplog: pytest.LogCaptureFixture
) -> None:
    execution, reserved = start_and_reserve(db, queue, user, "demo.success")

    handle_job(queue, WORKER, reserved, database_failing_with_values, ignore, FakeLlmClient())

    assert RESUME_EXCERPT not in caplog.text
    assert f"Infrastructure failure on execution {execution.id}: OperationalError" in caplog.text


def test_log_of_a_failed_recovery_has_no_values(
    queue: RedisJobQueue, caplog: pytest.LogCaptureFixture
) -> None:
    recover_jobs(queue, WORKER, database_failing_with_values)

    assert RESUME_EXCERPT not in caplog.text
    assert "Could not look for executions without a job: OperationalError" in caplog.text


def test_job_survives_redis_failing_while_the_retry_is_scheduled(
    db: Session,
    queue: RedisJobQueue,
    redis_client: Redis,
    user: User,
    monkeypatch: pytest.MonkeyPatch,
) -> None:
    _, reserved = start_and_reserve(db, queue, user, "demo.fail_once")
    queue.beat(WORKER, timedelta(seconds=30))

    def redis_down(job: Job, ready_at: datetime) -> None:
        raise RedisConnectionError("Redis is down")

    with monkeypatch.context() as patch:
        patch.setattr(queue, "enqueue_at", redis_down)
        with pytest.raises(RedisConnectionError):
            handle(db, queue, reserved)
    recover_jobs(queue, WORKER, lambda: nullcontext(db))

    assert redis_client.lrange(READY_KEY, 0, -1) == [reserved.message]
    assert redis_client.llen(PROCESSING_KEY) == 0


def retry_due_since(db: Session, user: User, age: timedelta) -> Job:
    execution = AgentExecution(
        user_id=user.id,
        flow_type="demo.success",
        status=ExecutionStatus.RETRY_SCHEDULED,
        next_attempt_at=utc_now() - age,
    )
    db.add(execution)
    db.commit()
    return Job(execution_id=execution.id)


def test_overdue_retry_lost_while_being_promoted_is_requeued_once(
    db: Session,
    queue: RedisJobQueue,
    redis_client: Redis,
    user: User,
    monkeypatch: pytest.MonkeyPatch,
) -> None:
    job = retry_due_since(db, user, timedelta(minutes=2))
    queue.enqueue_at(job, utc_now() - timedelta(minutes=2))

    def redis_down(key: str, message: str) -> None:
        raise RedisConnectionError("Redis is down")

    with monkeypatch.context() as patch:
        patch.setattr(redis_client, "lpush", redis_down)
        with pytest.raises(RedisConnectionError):
            queue.promote_due()
    recover_jobs(queue, WORKER, lambda: nullcontext(db))
    recover_jobs(queue, WORKER, lambda: nullcontext(db))

    assert redis_client.lrange(READY_KEY, 0, -1) == [job.to_message()]


def test_retry_that_has_just_become_due_is_left_alone(
    db: Session, queue: RedisJobQueue, redis_client: Redis, user: User
) -> None:
    retry_due_since(db, user, timedelta(seconds=10))

    recover_jobs(queue, WORKER, lambda: nullcontext(db))

    assert redis_client.llen(READY_KEY) == 0


def pending_since(db: Session, user: User, age: timedelta) -> Job:
    execution = AgentExecution(
        user_id=user.id, flow_type="demo.success", created_at=utc_now() - age
    )
    db.add(execution)
    db.commit()
    return Job(execution_id=execution.id)


def test_pending_execution_without_a_job_is_requeued_once(
    db: Session, queue: RedisJobQueue, redis_client: Redis, user: User
) -> None:
    job = pending_since(db, user, timedelta(minutes=2))

    recover_jobs(queue, WORKER, lambda: nullcontext(db))
    recover_jobs(queue, WORKER, lambda: nullcontext(db))

    assert redis_client.lrange(READY_KEY, 0, -1) == [job.to_message()]


def test_recent_pending_execution_is_left_alone(
    db: Session, queue: RedisJobQueue, redis_client: Redis, user: User
) -> None:
    pending_since(db, user, timedelta(seconds=10))

    recover_jobs(queue, WORKER, lambda: nullcontext(db))

    assert redis_client.llen(READY_KEY) == 0


def test_recovery_survives_the_database_being_down(queue: RedisJobQueue) -> None:
    def database_down() -> nullcontext[Session]:
        raise OperationalError("SELECT 1", {}, Exception("database is down"))

    recover_jobs(queue, WORKER, database_down)


def test_notifier_publishes_on_the_execution_channel(redis_client: Redis, user: User) -> None:
    channel = execution_channel(user.id)
    subscription = redis_client.pubsub()
    subscription.subscribe(channel)
    assert subscription.get_message(timeout=1)["type"] == "subscribe"

    redis_notifier(redis_client)(user.id)

    message = subscription.get_message(timeout=1)
    assert (message["channel"], message["data"]) == (channel, "changed")
    subscription.close()


def test_notifier_never_breaks_the_execution_when_redis_is_down() -> None:
    unreachable = Redis(port=1, socket_connect_timeout=0.2, retry=Retry(NoBackoff(), retries=0))

    redis_notifier(unreachable)(UUID(int=1))
