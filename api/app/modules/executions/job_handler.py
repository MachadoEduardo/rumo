import logging
import time
from collections.abc import Callable
from datetime import datetime, timedelta
from uuid import UUID

from sqlalchemy.exc import SQLAlchemyError

from app.core.database import SessionOpener
from app.integrations.llm.llm_client import LlmClient
from app.integrations.queue.job_queue import JobQueue, ReservedJob
from app.modules.executions.execution_lock import ExecutionLock
from app.modules.executions.flows import Notifier
from app.modules.executions.service import (
    process_execution,
    requeue_stranded_executions,
    scheduled_retry,
)
from app.shared.clock import utc_now

logger = logging.getLogger(__name__)

INFRASTRUCTURE_RETRY_DELAY = timedelta(seconds=5)
BUSY_EXECUTION_DELAY = timedelta(seconds=30)


def run_execution(
    execution_id: UUID,
    open_session: SessionOpener,
    lock_execution: ExecutionLock,
    notify: Notifier,
    llm: LlmClient,
    sleep: Callable[[float], None],
) -> datetime | None:
    """Run one attempt, unless it is not this job's turn. Returns when the job must come
    back, or None when there is nothing left to do."""
    with lock_execution(execution_id) as acquired:
        if not acquired:
            logger.info("Execution %s is running in another worker", execution_id)
            return utc_now() + BUSY_EXECUTION_DELAY
        with open_session() as db:
            retry_at = scheduled_retry(db, execution_id)
            if retry_at is not None and retry_at > utc_now():
                return retry_at
            return process_execution(db, execution_id, notify, llm, sleep).retry_at


def handle_job(
    queue: JobQueue,
    worker_id: str,
    reserved: ReservedJob,
    open_session: SessionOpener,
    lock_execution: ExecutionLock,
    notify: Notifier,
    llm: LlmClient,
    sleep: Callable[[float], None] = time.sleep,
) -> None:
    """Process one reserved job and acknowledge it.

    A job that must come back is scheduled before the acknowledgment: if the worker dies
    between the two, the job exists twice instead of zero times, and the extra is harmless.
    """
    job = reserved.job
    try:
        retry_at = run_execution(job.execution_id, open_session, lock_execution, notify, llm, sleep)
        if retry_at is not None:
            queue.enqueue_at(job, retry_at)
    except Exception:
        # The database or Redis failed, not the flow: try the same job again shortly.
        logger.exception("Infrastructure failure on execution %s", job.execution_id)
        queue.enqueue_at(job, utc_now() + INFRASTRUCTURE_RETRY_DELAY)
    queue.acknowledge(worker_id, reserved)


def recover_jobs(queue: JobQueue, open_session: SessionOpener) -> None:
    """Put back in the queue the jobs lost by a worker or by the API."""
    if recovered := queue.recover_abandoned():
        logger.info("Recovered %s job(s) from stopped workers", recovered)
    try:
        with open_session() as db:
            requeued = requeue_stranded_executions(db, queue)
    except SQLAlchemyError:
        logger.exception("Could not look for executions without a job")
        return
    if requeued:
        logger.warning("Requeued %s pending execution(s) that had no job", requeued)
