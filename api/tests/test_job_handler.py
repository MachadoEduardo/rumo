from collections.abc import Iterator
from concurrent.futures import ThreadPoolExecutor
from contextlib import contextmanager, nullcontext
from datetime import timedelta
from threading import Event
from uuid import UUID, uuid7

import pytest
from redis import Redis
from redis.backoff import NoBackoff
from redis.retry import Retry
from sqlalchemy import Engine
from sqlalchemy.exc import OperationalError
from sqlmodel import Session, select

from app.core.security import hash_password
from app.integrations.queue.job_queue import Job, ReservedJob
from app.integrations.queue.redis_job_queue import RedisJobQueue
from app.modules.auth.models import User
from app.modules.executions.execution_lock import ExecutionLock, postgres_execution_lock
from app.modules.executions.job_handler import handle_job, recover_jobs
from app.modules.executions.models import (
    AgentExecution,
    AgentExecutionAttempt,
    AttemptStatus,
    ExecutionStatus,
)
from app.modules.executions.notifier import execution_channel, redis_notifier
from app.modules.executions.service import start_execution
from app.shared.clock import utc_now
from tests.llm_fakes import DEMO_ANSWER, FakeLlmClient

WORKER = "worker-a"
READY_KEY = "rumo:queue:test:ready"
DELAYED_KEY = "rumo:queue:test:delayed"
PROCESSING_KEY = f"rumo:queue:test:processing:{WORKER}"


def no_sleep(seconds: float) -> None:
    return None


def ignore(execution_id: UUID) -> None:
    return None


def lock_free(execution_id: UUID) -> nullcontext[bool]:
    return nullcontext(True)


def lock_busy(execution_id: UUID) -> nullcontext[bool]:
    return nullcontext(False)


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


def handle(
    db: Session, queue: RedisJobQueue, reserved: ReservedJob, lock: ExecutionLock = lock_free
) -> None:
    handle_job(
        queue,
        WORKER,
        reserved,
        lambda: nullcontext(db),
        lock,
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

    handle_job(
        queue, WORKER, reserved, database_down, lock_free, ignore, FakeLlmClient(), sleep=no_sleep
    )

    assert redis_client.llen(PROCESSING_KEY) == 0
    assert scheduled_in_seconds(redis_client) == [pytest.approx(5, abs=1)]


def test_job_of_a_busy_execution_is_postponed_instead_of_lost(
    db: Session, queue: RedisJobQueue, redis_client: Redis, user: User
) -> None:
    execution, reserved = start_and_reserve(db, queue, user, "demo.success")

    handle(db, queue, reserved, lock_busy)

    db.refresh(execution)
    assert execution.status == ExecutionStatus.PENDING
    assert redis_client.llen(PROCESSING_KEY) == 0
    assert scheduled_in_seconds(redis_client) == [pytest.approx(30, abs=1)]


def test_duplicated_job_does_not_run_the_retry_early(
    db: Session, queue: RedisJobQueue, redis_client: Redis, user: User
) -> None:
    execution, reserved = start_and_reserve(db, queue, user, "demo.fail_once")
    handle(db, queue, reserved)
    queue.enqueue(reserved.job)
    duplicate = queue.reserve(WORKER, timedelta(seconds=0.1))
    assert duplicate is not None

    handle(db, queue, duplicate)

    db.refresh(execution)
    assert execution.status == ExecutionStatus.RETRY_SCHEDULED
    assert len(db.exec(select(AgentExecutionAttempt)).all()) == 1
    assert scheduled_in_seconds(redis_client) == [pytest.approx(5, abs=1)]


@pytest.fixture
def committed_execution(test_engine: Engine) -> Iterator[UUID]:
    """Really committed, unlike the data of the db fixture, so other connections can see it."""
    with Session(test_engine) as session:
        user = User(name="Bia", email=f"{uuid7()}@example.com", password_hash="unused")
        session.add(user)
        session.flush()
        execution = AgentExecution(user_id=user.id, flow_type="demo.success")
        session.add(execution)
        session.commit()
        user_id, execution_id = user.id, execution.id
    yield execution_id
    with Session(test_engine) as session:
        session.delete(session.get_one(User, user_id))
        session.commit()


def test_two_workers_never_process_the_same_execution_together(
    test_engine: Engine, queue: RedisJobQueue, redis_client: Redis, committed_execution: UUID
) -> None:
    job = Job(execution_id=committed_execution)
    queue.enqueue(job)
    queue.enqueue(job)
    first = queue.reserve("worker-a", timedelta(seconds=0.1))
    second = queue.reserve("worker-b", timedelta(seconds=0.1))
    assert first is not None and second is not None
    running, may_finish = Event(), Event()
    lock = postgres_execution_lock(test_engine)
    llm = FakeLlmClient(DEMO_ANSWER)

    def pause_until_released(seconds: float) -> None:
        running.set()
        assert may_finish.wait(timeout=10)

    def open_session() -> Session:
        return Session(test_engine)

    with ThreadPoolExecutor(max_workers=1) as pool:
        worker_a = pool.submit(
            handle_job,
            queue,
            "worker-a",
            first,
            open_session,
            lock,
            ignore,
            llm,
            pause_until_released,
        )
        try:
            assert running.wait(timeout=10)
            handle_job(queue, "worker-b", second, open_session, lock, ignore, llm, no_sleep)
            assert scheduled_in_seconds(redis_client) == [pytest.approx(30, abs=1)]
        finally:
            may_finish.set()
        worker_a.result(timeout=10)

    with Session(test_engine) as session:
        execution = session.get_one(AgentExecution, committed_execution)
        attempts = session.exec(
            select(AgentExecutionAttempt).where(
                AgentExecutionAttempt.execution_id == committed_execution
            )
        ).all()
        assert execution.status == ExecutionStatus.SUCCEEDED
        assert [attempt.status for attempt in attempts] == [AttemptStatus.SUCCEEDED]
    assert len(llm.requests) == 1


def test_execution_lock_is_released_even_when_the_job_breaks(test_engine: Engine) -> None:
    lock = postgres_execution_lock(test_engine)
    execution_id = uuid7()

    with pytest.raises(RuntimeError), lock(execution_id) as acquired:
        assert acquired
        raise RuntimeError("the job broke")

    with lock(execution_id) as acquired_again, lock(execution_id) as acquired_by_other:
        assert acquired_again
        assert not acquired_by_other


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

    recover_jobs(queue, lambda: nullcontext(db))
    recover_jobs(queue, lambda: nullcontext(db))

    assert redis_client.lrange(READY_KEY, 0, -1) == [job.to_message()]


def test_recent_pending_execution_is_left_alone(
    db: Session, queue: RedisJobQueue, redis_client: Redis, user: User
) -> None:
    pending_since(db, user, timedelta(seconds=10))

    recover_jobs(queue, lambda: nullcontext(db))

    assert redis_client.llen(READY_KEY) == 0


def test_recovery_survives_the_database_being_down(queue: RedisJobQueue) -> None:
    def database_down() -> nullcontext[Session]:
        raise OperationalError("SELECT 1", {}, Exception("database is down"))

    recover_jobs(queue, database_down)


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
