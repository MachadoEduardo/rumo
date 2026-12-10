import logging
import time
from collections.abc import Callable
from contextlib import AbstractContextManager
from datetime import timedelta

from sqlmodel import Session

from app.integrations.queue.job_queue import JobQueue, ReservedJob
from app.modules.executions.flows import Notifier
from app.modules.executions.service import process_execution
from app.shared.clock import utc_now

logger = logging.getLogger(__name__)

INFRASTRUCTURE_RETRY_DELAY = timedelta(seconds=5)

SessionOpener = Callable[[], AbstractContextManager[Session]]


def handle_job(
    queue: JobQueue,
    worker_id: str,
    reserved: ReservedJob,
    open_session: SessionOpener,
    notify: Notifier,
    sleep: Callable[[float], None] = time.sleep,
) -> None:
    """Process one reserved job and acknowledge it.

    The next attempt is scheduled before the acknowledgment: if the worker dies between the
    two, the job exists twice instead of zero times, and process_execution ignores the extra.
    """
    job = reserved.job
    try:
        with open_session() as db:
            result = process_execution(db, job.execution_id, notify, sleep)
        if result.retry_at is not None:
            queue.enqueue_at(job, result.retry_at)
    except Exception:
        # The database or Redis failed, not the flow: try the same job again shortly.
        logger.exception("Infrastructure failure on execution %s", job.execution_id)
        queue.enqueue_at(job, utc_now() + INFRASTRUCTURE_RETRY_DELAY)
    queue.acknowledge(worker_id, reserved)
