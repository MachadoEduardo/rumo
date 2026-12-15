import logging
import time
from collections.abc import Callable
from datetime import timedelta

from sqlalchemy.exc import SQLAlchemyError

from app.core.database import SessionOpener
from app.integrations.llm.llm_client import LlmClient
from app.integrations.queue.job_queue import JobQueue, ReservedJob
from app.modules.executions.flows import Notifier
from app.modules.executions.processing import process_execution, requeue_stranded_executions
from app.shared.clock import utc_now

logger = logging.getLogger(__name__)

INFRASTRUCTURE_RETRY_DELAY = timedelta(seconds=5)


def handle_job(
    queue: JobQueue,
    worker_id: str,
    reserved: ReservedJob,
    open_session: SessionOpener,
    notify: Notifier,
    llm: LlmClient,
    sleep: Callable[[float], None] = time.sleep,
) -> None:
    """Process one reserved job and acknowledge it.

    The next attempt is scheduled before the acknowledgment: if the worker dies between the
    two, the job exists twice instead of zero times. At worst, the retry runs early.
    """
    job = reserved.job
    try:
        with open_session() as db:
            result = process_execution(db, job.execution_id, notify, llm, sleep)
        if result.retry_at is not None:
            queue.enqueue_at(job, result.retry_at)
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
