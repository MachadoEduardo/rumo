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


def test_delayed_job_is_only_available_after_its_time(queue: RedisJobQueue) -> None:
    job = new_job()
    queue.enqueue_at(job, datetime.now(UTC) + timedelta(seconds=30))

    assert queue.reserve("worker-a", NO_WAIT) is None
    assert queue.promote_due(now=datetime.now(UTC) + timedelta(seconds=31)) == 1
    assert queue.reserve("worker-a", NO_WAIT).job == job


def test_jobs_of_a_worker_without_heartbeat_are_recovered(queue: RedisJobQueue) -> None:
    job = new_job()
    queue.enqueue(job)
    queue.reserve("worker-dead", NO_WAIT)

    assert queue.recover_abandoned("worker-alive") == 1
    assert queue.reserve("worker-alive", NO_WAIT).job == job


def test_jobs_of_a_worker_that_is_beating_are_left_alone(queue: RedisJobQueue) -> None:
    queue.enqueue(new_job())
    queue.beat("worker-a", ttl=timedelta(seconds=30))
    queue.reserve("worker-a", NO_WAIT)

    assert queue.recover_abandoned("worker-alive") == 0


def test_heartbeat_expires_when_not_renewed(queue: RedisJobQueue, redis_client: Redis) -> None:
    queue.beat("worker-a", ttl=timedelta(seconds=1))
    assert redis_client.exists("rumo:workers:worker-a")

    time.sleep(1.2)

    assert not redis_client.exists("rumo:workers:worker-a")
