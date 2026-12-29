from datetime import UTC, datetime, timedelta
from typing import cast

from redis import Redis

from app.integrations.queue.job_queue import Job, ReservedJob


class RedisJobQueue:
    """Reliable queue on Redis lists.

    - ready: list of jobs waiting; producers push on the left, workers take from the right,
      so the oldest job runs first.
    - processing:<worker_id>: jobs a worker took and has not acknowledged yet.
    - delayed: sorted set of jobs scheduled for later, scored by the time they become ready.
    - workers:<worker_id>: heartbeat key that expires if the worker stops renewing it.
    """

    def __init__(self, client: Redis, name: str = "executions") -> None:
        self._client = client
        self._ready_key = f"rumo:queue:{name}:ready"
        self._delayed_key = f"rumo:queue:{name}:delayed"
        self._processing_prefix = f"rumo:queue:{name}:processing:"

    def _processing_key(self, worker_id: str) -> str:
        return f"{self._processing_prefix}{worker_id}"

    @staticmethod
    def _heartbeat_key(worker_id: str) -> str:
        return f"rumo:workers:{worker_id}"

    def enqueue(self, job: Job) -> None:
        self._client.lpush(self._ready_key, job.to_message())

    def enqueue_at(self, job: Job, ready_at: datetime) -> None:
        self._client.zadd(self._delayed_key, {job.to_message(): ready_at.timestamp()})

    def is_waiting(self, job: Job) -> bool:
        message = job.to_message()
        return (
            self._client.lpos(self._ready_key, message) is not None
            or self._client.zscore(self._delayed_key, message) is not None
        )

    def is_reserved(self, job: Job) -> bool:
        message = job.to_message()
        for processing_key in self._client.scan_iter(match=f"{self._processing_prefix}*"):
            if self._client.lpos(processing_key, message) is not None:
                return True
        return False

    def promote_due(self, now: datetime | None = None) -> int:
        """Move delayed jobs whose time has come into the ready list."""
        moment = (now or datetime.now(UTC)).timestamp()
        # The types of the library ignore `decode_responses`, which makes every answer a str.
        due_messages = cast(
            list[str], self._client.zrangebyscore(self._delayed_key, "-inf", moment)
        )
        promoted = 0
        for message in due_messages:
            # Only the worker whose ZREM actually removed the job pushes it, so two workers
            # promoting at the same time never duplicate a job.
            if self._client.zrem(self._delayed_key, message):
                self._client.lpush(self._ready_key, message)
                promoted += 1
        return promoted

    def reserve(self, worker_id: str, wait: timedelta) -> ReservedJob | None:
        self.promote_due()
        # Redis accepts fractions of a second, but the library declares the timeout as int.
        message: str | None = self._client.blmove(  # ty: ignore[no-matching-overload]
            self._ready_key,
            self._processing_key(worker_id),
            timeout=wait.total_seconds(),
            src="RIGHT",
            dest="LEFT",
        )
        if message is None:
            return None
        return ReservedJob(job=Job.from_message(message), message=message)

    def acknowledge(self, worker_id: str, reserved: ReservedJob) -> None:
        self._client.lrem(self._processing_key(worker_id), 1, reserved.message)

    def beat(self, worker_id: str, ttl: timedelta) -> None:
        self._client.set(self._heartbeat_key(worker_id), "alive", ex=ttl)

    def recover_abandoned(self, worker_id: str) -> int:
        recovered = 0
        for processing_key in self._client.scan_iter(match=f"{self._processing_prefix}*"):
            owner_id = processing_key.removeprefix(self._processing_prefix)
            if owner_id != worker_id and self._client.exists(self._heartbeat_key(owner_id)):
                continue
            # Oldest first, onto the side workers take from: recovered jobs run next.
            while self._client.lmove(processing_key, self._ready_key, "RIGHT", "RIGHT"):
                recovered += 1
        return recovered
