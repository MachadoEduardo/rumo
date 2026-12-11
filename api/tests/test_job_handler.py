from collections.abc import Iterator
from contextlib import contextmanager, nullcontext
from datetime import timedelta
from uuid import UUID

import pytest
from redis import Redis
from redis.backoff import NoBackoff
from redis.retry import Retry
from sqlmodel import Session

from app.core.security import hash_password
from app.integrations.queue.job_queue import ReservedJob
from app.integrations.queue.redis_job_queue import RedisJobQueue
from app.modules.auth.models import User
from app.modules.executions.job_handler import handle_job
from app.modules.executions.models import AgentExecution, ExecutionStatus
from app.modules.executions.notifier import execution_channel, redis_notifier
from app.modules.executions.service import start_execution
from app.shared.clock import utc_now
from tests.llm_fakes import DEMO_ANSWER, FakeLlmClient

WORKER = "worker-a"
DELAYED_KEY = "rumo:queue:test:delayed"
PROCESSING_KEY = f"rumo:queue:test:processing:{WORKER}"


def no_sleep(seconds: float) -> None:
    return None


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
    execution = start_execution(db, queue, user.id, flow_type)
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
        sleep=no_sleep,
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

    handle_job(queue, WORKER, reserved, database_down, ignore, FakeLlmClient(), sleep=no_sleep)

    assert redis_client.llen(PROCESSING_KEY) == 0
    assert scheduled_in_seconds(redis_client) == [pytest.approx(5, abs=1)]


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
