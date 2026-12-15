import json
from dataclasses import dataclass
from datetime import datetime, timedelta
from typing import Protocol
from uuid import UUID


@dataclass(frozen=True)
class Job:
    """What travels through the queue: only the execution id. Everything else is read
    from the database, which is the source of truth."""

    execution_id: UUID

    def to_message(self) -> str:
        return json.dumps({"execution_id": str(self.execution_id)})

    @classmethod
    def from_message(cls, message: str) -> Job:
        return cls(execution_id=UUID(json.loads(message)["execution_id"]))


@dataclass(frozen=True)
class ReservedJob:
    """A job taken by a worker. The original message is kept because acknowledging
    removes exactly that message from the worker's processing list."""

    job: Job
    message: str


class JobQueue(Protocol):
    def enqueue(self, job: Job) -> None:
        """Make the job available to workers right away."""
        ...

    def enqueue_at(self, job: Job, ready_at: datetime) -> None:
        """Make the job available only from ready_at on (used for retries). A job already
        scheduled is kept once, at the earlier of the two times."""
        ...

    def is_waiting(self, job: Job) -> bool:
        """Whether the job is in the queue, ready or scheduled, and not yet reserved."""
        ...

    def reserve(self, worker_id: str, wait: timedelta) -> ReservedJob | None:
        """Take the next job, waiting up to `wait` for one to arrive. The job stays in the
        worker's processing list until acknowledged."""
        ...

    def acknowledge(self, worker_id: str, reserved: ReservedJob) -> None:
        """Confirm the job is done, removing it from the worker's processing list."""
        ...

    def beat(self, worker_id: str, ttl: timedelta) -> None:
        """Signal that the worker is alive for the next `ttl`."""
        ...

    def recover_abandoned(self) -> int:
        """Return to the queue every job held by a worker that stopped beating. Returns how
        many jobs were recovered."""
        ...
