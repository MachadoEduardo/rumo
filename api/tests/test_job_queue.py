import time
from datetime import UTC, datetime, timedelta
from uuid import uuid7

import pytest
from redis import Redis

from app.integrations.queue.job_queue import Job
from app.integrations.queue.redis_job_queue import RedisJobQueue

NO_WAIT = timedelta(seconds=0.1)


@pytest.fixture
def queue(redis_client: Redis) -> RedisJobQueue:
    return RedisJobQueue(redis_client, name="test")


def new_job() -> Job:
    return Job(execution_id=uuid7())


def test_jobs_come_out_in_the_order_they_went_in(queue: RedisJobQueue) -> None:
    first, second = new_job(), new_job()
    queue.enqueue(first)
    queue.enqueue(second)

    assert queue.reserve("worker-a", NO_WAIT).job == first
    assert queue.reserve("worker-a", NO_WAIT).job == second


def test_reserve_returns_none_after_waiting_on_an_empty_queue(queue: RedisJobQueue) -> None:
    started = time.monotonic()

    assert queue.reserve("worker-a", timedelta(seconds=0.5)) is None
    assert time.monotonic() - started >= 0.4


def test_reserved_job_stays_in_processing_until_acknowledged(
    queue: RedisJobQueue, redis_client: Redis
) -> None:
    queue.enqueue(new_job())
    reserved = queue.reserve("worker-a", NO_WAIT)
    assert reserved is not None

    assert redis_client.llen("rumo:queue:test:processing:worker-a") == 1
    queue.acknowledge("worker-a", reserved)
    assert redis_client.llen("rumo:queue:test:processing:worker-a") == 0


def test_two_workers_never_get_the_same_job(queue: RedisJobQueue) -> None:
    queue.enqueue(new_job())

    taken = [queue.reserve("worker-a", NO_WAIT), queue.reserve("worker-b", NO_WAIT)]

    assert sum(reserved is not None for reserved in taken) == 1


def test_delayed_job_is_only_available_after_its_time(queue: RedisJobQueue) -> None:
    job = new_job()
    queue.enqueue_at(job, datetime.now(UTC) + timedelta(seconds=30))

    assert queue.reserve("worker-a", NO_WAIT) is None
    assert queue.promote_due(now=datetime.now(UTC) + timedelta(seconds=31)) == 1
    assert queue.reserve("worker-a", NO_WAIT).job == job


def test_job_scheduled_twice_is_kept_once_at_the_earlier_time(
    queue: RedisJobQueue, redis_client: Redis
) -> None:
    job = new_job()
    soon = datetime.now(UTC) + timedelta(seconds=5)

    queue.enqueue_at(job, soon)
    queue.enqueue_at(job, soon + timedelta(seconds=25))

    scheduled = redis_client.zrange("rumo:queue:test:delayed", 0, -1, withscores=True)
    assert scheduled == [(job.to_message(), pytest.approx(soon.timestamp()))]


def test_job_is_waiting_until_a_worker_reserves_it(queue: RedisJobQueue) -> None:
    ready, scheduled = new_job(), new_job()
    queue.enqueue(ready)
    queue.enqueue_at(scheduled, datetime.now(UTC) + timedelta(seconds=30))

    assert queue.is_waiting(ready)
    assert queue.is_waiting(scheduled)
    queue.reserve("worker-a", NO_WAIT)
    assert not queue.is_waiting(ready)


def test_jobs_of_a_worker_without_heartbeat_are_recovered(queue: RedisJobQueue) -> None:
    job = new_job()
    queue.enqueue(job)
    queue.reserve("worker-dead", NO_WAIT)

    assert queue.recover_abandoned() == 1
    assert queue.reserve("worker-alive", NO_WAIT).job == job


def test_jobs_of_a_worker_that_is_beating_are_left_alone(queue: RedisJobQueue) -> None:
    queue.enqueue(new_job())
    queue.beat("worker-a", ttl=timedelta(seconds=30))
    queue.reserve("worker-a", NO_WAIT)

    assert queue.recover_abandoned() == 0


def test_heartbeat_expires_when_not_renewed(queue: RedisJobQueue, redis_client: Redis) -> None:
    queue.beat("worker-a", ttl=timedelta(seconds=1))
    assert redis_client.exists("rumo:workers:worker-a")

    time.sleep(1.2)

    assert not redis_client.exists("rumo:workers:worker-a")
