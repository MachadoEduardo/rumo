import logging
import time
import traceback
from collections.abc import Callable
from dataclasses import dataclass
from datetime import datetime, timedelta
from enum import StrEnum
from uuid import UUID

from sqlalchemy import func
from sqlalchemy.exc import IntegrityError
from sqlmodel import Session, col, select

from app.integrations.llm.llm_client import LlmClient
from app.integrations.queue.job_queue import Job, JobQueue
from app.modules.executions.flows import (
    ExecutionContext,
    Flow,
    Notifier,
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
from app.modules.executions.schemas import ExecutionPublic, ExecutionStepPublic
from app.shared.clock import utc_now

logger = logging.getLogger(__name__)

MAX_ATTEMPTS = 3
# Wait before attempt 2 and before attempt 3.
RETRY_DELAYS = (timedelta(seconds=5), timedelta(seconds=30))
STRANDED_AFTER = timedelta(minutes=1)
ONE_ACTIVE_PER_USER_INDEX = "uq_agent_executions_one_active_per_user"
WORKER_LOST = "worker_lost"


class ExecutionInProgressError(Exception):
    def __init__(self, active_execution_id: UUID | None) -> None:
        super().__init__("The user already has an active execution")
        self.active_execution_id = active_execution_id


class QueueUnavailableError(Exception):
    pass


# Reading


def find_active_execution(db: Session, user_id: UUID) -> AgentExecution | None:
    query = select(AgentExecution).where(
        AgentExecution.user_id == user_id,
        col(AgentExecution.status).in_(ACTIVE_EXECUTION_STATUSES),
    )
    return db.exec(query).first()


def find_user_execution(db: Session, user_id: UUID, execution_id: UUID) -> AgentExecution | None:
    execution = db.get(AgentExecution, execution_id)
    if execution is None or execution.user_id != user_id:
        return None
    return execution


def scheduled_retry(db: Session, execution_id: UUID) -> datetime | None:
    execution = db.get(AgentExecution, execution_id)
    return execution.next_attempt_at if execution else None


def latest_attempt(db: Session, execution_id: UUID) -> AgentExecutionAttempt | None:
    query = (
        select(AgentExecutionAttempt)
        .where(AgentExecutionAttempt.execution_id == execution_id)
        .order_by(col(AgentExecutionAttempt.number).desc())
    )
    return db.exec(query).first()


def describe_execution(db: Session, execution: AgentExecution) -> ExecutionPublic:
    attempt = latest_attempt(db, execution.id)
    if attempt is None:
        # Not picked up yet: show the flow's plan so the screen has the whole path from the start.
        steps = [
            ExecutionStepPublic(
                key=key, status=StepStatus.PENDING, started_at=None, finished_at=None
            )
            for key in get_flow(execution.flow_type).step_keys
        ]
    else:
        query = (
            select(AgentExecutionStep)
            .where(AgentExecutionStep.attempt_id == attempt.id)
            .order_by(col(AgentExecutionStep.position))
        )
        steps = [
            ExecutionStepPublic(
                key=step.step_key,
                status=step.status,
                started_at=step.started_at,
                finished_at=step.finished_at,
            )
            for step in db.exec(query)
        ]

    return ExecutionPublic(
        id=execution.id,
        flow_type=execution.flow_type,
        status=execution.status,
        attempt_number=attempt.number if attempt else 0,
        max_attempts=MAX_ATTEMPTS,
        next_attempt_at=execution.next_attempt_at,
        error_code=attempt.error_code if attempt else None,
        created_at=execution.created_at,
        steps=steps,
    )


# Starting (API side)


def violated_constraint(error: IntegrityError) -> str | None:
    diagnostics = getattr(error.orig, "diag", None)
    return getattr(diagnostics, "constraint_name", None)


def start_execution(db: Session, queue: JobQueue, user_id: UUID, flow_type: str) -> AgentExecution:
    get_flow(flow_type)
    execution = AgentExecution(user_id=user_id, flow_type=flow_type)
    db.add(execution)
    try:
        db.commit()
    except IntegrityError as error:
        db.rollback()
        if violated_constraint(error) != ONE_ACTIVE_PER_USER_INDEX:
            raise
        active = find_active_execution(db, user_id)
        raise ExecutionInProgressError(active.id if active else None) from error
    db.refresh(execution)

    try:
        queue.enqueue(Job(execution_id=execution.id))
    except Exception as error:
        # An execution that never reached the queue would stay pending forever.
        logger.exception("Could not enqueue execution %s", execution.id)
        db.delete(execution)
        db.commit()
        raise QueueUnavailableError from error
    return execution


# Processing (worker side)


def requeue_stranded_executions(db: Session, queue: JobQueue) -> int:
    """Enqueue executions whose job never reached the queue because the API stopped between
    saving the execution and enqueueing it. Returns how many were enqueued."""
    query = select(AgentExecution.id).where(
        AgentExecution.status == ExecutionStatus.PENDING,
        AgentExecution.created_at < utc_now() - STRANDED_AFTER,
    )
    requeued = 0
    for execution_id in db.exec(query):
        job = Job(execution_id=execution_id)
        if not queue.is_waiting(job):
            queue.enqueue(job)
            requeued += 1
    return requeued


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


def finish(
    db: Session, execution: AgentExecution, status: ExecutionStatus, notify: Notifier
) -> None:
    execution.status = status
    execution.next_attempt_at = None
    db.add(execution)
    db.commit()
    notify(execution.id)


def record_failure(
    db: Session,
    execution: AgentExecution,
    attempt: AgentExecutionAttempt,
    error: Exception,
    notify: Notifier,
) -> ProcessResult:
    logger.warning(
        "Attempt %s of execution %s failed", attempt.number, execution.id, exc_info=error
    )
    attempt.status = AttemptStatus.FAILED
    attempt.error_code = error_code_of(error)
    attempt.error_detail = "".join(traceback.format_exception(error))
    attempt.finished_at = utc_now()
    db.add(attempt)

    if is_permanent(error) or attempt.number >= MAX_ATTEMPTS:
        finish(db, execution, ExecutionStatus.FAILED, notify)
        return ProcessResult(ProcessOutcome.FAILED)

    retry_at = utc_now() + RETRY_DELAYS[attempt.number - 1]
    execution.status = ExecutionStatus.RETRY_SCHEDULED
    execution.next_attempt_at = retry_at
    db.add(execution)
    db.commit()
    notify(execution.id)
    return ProcessResult(ProcessOutcome.RETRY_SCHEDULED, retry_at=retry_at)


def process_execution(
    db: Session,
    execution_id: UUID,
    notify: Notifier,
    llm: LlmClient,
    sleep: Callable[[float], None] = time.sleep,
) -> ProcessResult:
    """Run one attempt of an execution. Safe to call twice for the same job: a finished
    execution is skipped, so a duplicated job never repeats the work."""
    execution = db.get(AgentExecution, execution_id)
    if execution is None or execution.status not in ACTIVE_EXECUTION_STATUSES:
        return ProcessResult(ProcessOutcome.SKIPPED)

    close_abandoned_attempt(db, execution.id)
    attempts_started = count_attempts(db, execution.id)
    if attempts_started >= MAX_ATTEMPTS:
        finish(db, execution, ExecutionStatus.FAILED, notify)
        return ProcessResult(ProcessOutcome.FAILED)

    flow = get_flow(execution.flow_type)
    attempt, steps = begin_attempt(db, execution, flow, number=attempts_started + 1)
    notify(execution.id)

    try:
        flow.run(ExecutionContext(db, attempt, steps, notify, llm, sleep))
    except Exception as error:
        return record_failure(db, execution, attempt, error, notify)

    attempt.status = AttemptStatus.SUCCEEDED
    attempt.finished_at = utc_now()
    db.add(attempt)
    finish(db, execution, ExecutionStatus.SUCCEEDED, notify)
    return ProcessResult(ProcessOutcome.SUCCEEDED)
