"""What the worker does with executions: run attempts and find the ones left without a job."""

import logging
import traceback
from dataclasses import dataclass
from datetime import datetime, timedelta
from enum import StrEnum
from uuid import UUID

from sqlalchemy import and_, func, or_
from sqlmodel import Session, col, select

from app.integrations.llm.llm_client import LlmClient
from app.integrations.queue.job_queue import Job, JobQueue
from app.modules.executions.error_logging import describe_error
from app.modules.executions.flows import (
    ExecutionContext,
    Flow,
    error_code_of,
    is_permanent,
)
from app.modules.executions.models import (
    ACTIVE_EXECUTION_STATUSES,
    AgentExecution,
    AgentExecutionAttempt,
    AgentExecutionStep,
    AttemptStatus,
    ExecutionStatus,
    StepStatus,
)
from app.modules.executions.registry import get_flow
from app.modules.executions.service import MAX_ATTEMPTS, latest_attempt
from app.shared.clock import utc_now

logger = logging.getLogger(__name__)

# Wait before attempt 2 and before attempt 3.
RETRY_DELAYS = (timedelta(seconds=5), timedelta(seconds=30))
STRANDED_AFTER = timedelta(minutes=1)
# Longer than any attempt takes: a worker may still be running a job that Redis lost.
RUNNING_STRANDED_AFTER = timedelta(minutes=5)
WORKER_LOST = "worker_lost"


class ProcessOutcome(StrEnum):
    SKIPPED = "skipped"
    SUCCEEDED = "succeeded"
    RETRY_SCHEDULED = "retry_scheduled"
    FAILED = "failed"


@dataclass(frozen=True)
class ProcessResult:
    outcome: ProcessOutcome
    retry_at: datetime | None = None


def count_attempts(db: Session, execution_id: UUID) -> int:
    query = (
        select(func.count())
        .select_from(AgentExecutionAttempt)
        .where(AgentExecutionAttempt.execution_id == execution_id)
    )
    return db.exec(query).one()


def close_abandoned_attempt(db: Session, execution_id: UUID) -> None:
    """An attempt still marked running means a worker died in the middle of it."""
    attempt = latest_attempt(db, execution_id)
    if attempt is None or attempt.status != AttemptStatus.RUNNING:
        return
    now = utc_now()
    attempt.status = AttemptStatus.FAILED
    attempt.error_code = WORKER_LOST
    attempt.finished_at = now
    running_steps = select(AgentExecutionStep).where(
        AgentExecutionStep.attempt_id == attempt.id,
        AgentExecutionStep.status == StepStatus.RUNNING,
    )
    for step in db.exec(running_steps):
        step.status = StepStatus.FAILED
        step.error_code = WORKER_LOST
        step.finished_at = now
        db.add(step)
    db.add(attempt)
    db.commit()


def begin_attempt(
    db: Session, execution: AgentExecution, flow: Flow, number: int
) -> tuple[AgentExecutionAttempt, list[AgentExecutionStep]]:
    attempt = AgentExecutionAttempt(execution_id=execution.id, number=number)
    db.add(attempt)
    db.flush()
    steps = [
        AgentExecutionStep(attempt_id=attempt.id, position=position, step_key=step_key)
        for position, step_key in enumerate(flow.step_keys)
    ]
    db.add_all(steps)
    execution.status = ExecutionStatus.RUNNING
    execution.next_attempt_at = None
    db.add(execution)
    db.commit()
    return attempt, steps


def finish(db: Session, execution: AgentExecution, status: ExecutionStatus) -> None:
    execution.status = status
    execution.next_attempt_at = None
    db.add(execution)
    db.commit()


def record_failure(
    db: Session,
    execution: AgentExecution,
    attempt: AgentExecutionAttempt,
    error: Exception,
) -> ProcessResult:
    logger.warning(
        "Attempt %s of execution %s failed (%s): %s",
        attempt.number,
        execution.id,
        error_code_of(error),
        describe_error(error),
    )
    attempt.status = AttemptStatus.FAILED
    attempt.error_code = error_code_of(error)
    attempt.error_detail = "".join(traceback.format_exception(error))
    attempt.finished_at = utc_now()
    db.add(attempt)

    if is_permanent(error) or attempt.number >= MAX_ATTEMPTS:
        finish(db, execution, ExecutionStatus.FAILED)
        return ProcessResult(ProcessOutcome.FAILED)

    retry_at = utc_now() + RETRY_DELAYS[attempt.number - 1]
    execution.status = ExecutionStatus.RETRY_SCHEDULED
    execution.next_attempt_at = retry_at
    db.add(execution)
    db.commit()
    return ProcessResult(ProcessOutcome.RETRY_SCHEDULED, retry_at=retry_at)


def process_execution(
    db: Session,
    execution_id: UUID,
    llm: LlmClient,
) -> ProcessResult:
    """Run one attempt of an execution. Safe to call twice for the same job: a finished
    execution is skipped, so a duplicated job never repeats the work."""
    execution = db.get(AgentExecution, execution_id)
    if execution is None or execution.status not in ACTIVE_EXECUTION_STATUSES:
        return ProcessResult(ProcessOutcome.SKIPPED)

    close_abandoned_attempt(db, execution.id)
    attempts_started = count_attempts(db, execution.id)
    if attempts_started >= MAX_ATTEMPTS:
        finish(db, execution, ExecutionStatus.FAILED)
        return ProcessResult(ProcessOutcome.FAILED)

    flow = get_flow(execution.flow_type)
    attempt, steps = begin_attempt(db, execution, flow, number=attempts_started + 1)

    try:
        flow.run(ExecutionContext(db, attempt, steps, llm))
    except Exception as error:
        return record_failure(db, execution, attempt, error)

    attempt.status = AttemptStatus.SUCCEEDED
    attempt.finished_at = utc_now()
    db.add(attempt)
    finish(db, execution, ExecutionStatus.SUCCEEDED)
    return ProcessResult(ProcessOutcome.SUCCEEDED)


def requeue_stranded_executions(db: Session, queue: JobQueue) -> int:
    """Enqueue executions whose job was lost: the API stopped between saving the execution and
    enqueueing it, Redis failed while a due retry moved between its two queues, or Redis lost
    its data while a worker was dying. Returns how many were enqueued."""
    now = utc_now()
    stranded_before = now - STRANDED_AFTER
    query = select(AgentExecution.id).where(
        or_(
            and_(
                col(AgentExecution.status) == ExecutionStatus.PENDING,
                col(AgentExecution.created_at) < stranded_before,
            ),
            and_(
                col(AgentExecution.status) == ExecutionStatus.RETRY_SCHEDULED,
                col(AgentExecution.next_attempt_at) < stranded_before,
            ),
            and_(
                col(AgentExecution.status) == ExecutionStatus.RUNNING,
                col(AgentExecution.updated_at) < now - RUNNING_STRANDED_AFTER,
            ),
        )
    )
    requeued = 0
    for execution_id in db.exec(query):
        job = Job(execution_id=execution_id)
        if not queue.is_waiting(job) and not queue.is_reserved(job):
            queue.enqueue(job)
            requeued += 1
    return requeued
