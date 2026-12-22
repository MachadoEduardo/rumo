import logging
from datetime import timedelta

from sqlalchemy.exc import SQLAlchemyError

from app.core.database import SessionOpener
from app.integrations.llm.llm_client import LlmClient
from app.integrations.queue.job_queue import JobQueue, ReservedJob
from app.modules.executions.error_logging import describe_error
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
) -> None:
    """Process one reserved job and acknowledge it.

    The next attempt is scheduled before the acknowledgment: if the worker dies between the
    two, the job exists twice instead of zero times. At worst, the retry runs early.
    """
    job = reserved.job
    try:
        with open_session() as db:
            result = process_execution(db, job.execution_id, notify, llm)
        if result.retry_at is not None:
            queue.enqueue_at(job, result.retry_at)
    except Exception as error:
        # The database or Redis failed, not the flow: try the same job again shortly.
        logger.error(
            "Infrastructure failure on execution %s: %s", job.execution_id, describe_error(error)
        )
        queue.enqueue_at(job, utc_now() + INFRASTRUCTURE_RETRY_DELAY)
    queue.acknowledge(worker_id, reserved)


def recover_jobs(queue: JobQueue, worker_id: str, open_session: SessionOpener) -> None:
    """Put back in the queue the jobs that were lost. Call it between jobs: whatever is still
    in this worker's processing list then is a job it could not hand back."""
    if recovered := queue.recover_abandoned(worker_id):
        logger.info("Recovered %s job(s) left in processing", recovered)
    try:
        with open_session() as db:
            requeued = requeue_stranded_executions(db, queue)
    except SQLAlchemyError as error:
        logger.error("Could not look for executions without a job: %s", describe_error(error))
        return
    if requeued:
        logger.warning("Requeued %s execution(s) that had no job", requeued)
