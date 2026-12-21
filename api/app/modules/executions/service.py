"""What the API does with executions: read them and start them."""

import logging
from uuid import UUID

from sqlalchemy.exc import IntegrityError
from sqlmodel import Session, col, select

from app.integrations.queue.job_queue import Job, JobQueue
from app.modules.executions.models import (
    ACTIVE_EXECUTION_STATUSES,
    AgentExecution,
    AgentExecutionAttempt,
    AgentExecutionStep,
    StepStatus,
)
from app.modules.executions.registry import get_flow
from app.modules.executions.schemas import (
    ActiveExecution,
    ExecutionPublic,
    ExecutionStepPublic,
)

logger = logging.getLogger(__name__)

MAX_ATTEMPTS = 3
ONE_ACTIVE_PER_USER_INDEX = "uq_agent_executions_one_active_per_user"


class ExecutionInProgressError(Exception):
    def __init__(self, active: ActiveExecution | None) -> None:
        super().__init__("The user already has an active execution")
        self.active = active


class QueueUnavailableError(Exception):
    pass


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


def describe_active(db: Session, execution: AgentExecution) -> ActiveExecution | None:
    """What the screen needs to take the person to what is running."""
    find_subject = get_flow(execution.flow_type).find_subject
    subject_id = find_subject(db, execution.id) if find_subject else None
    if subject_id is None:
        return None
    return ActiveExecution(flow_type=execution.flow_type, subject_id=subject_id)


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


def violated_constraint(error: IntegrityError) -> str | None:
    diagnostics = getattr(error.orig, "diag", None)
    return getattr(diagnostics, "constraint_name", None)


def start_execution(db: Session, queue: JobQueue, execution: AgentExecution) -> None:
    """Save the execution and enqueue it. Rows the caller already added to the session, such
    as a resume, are saved in the same transaction. The job is enqueued only after the commit,
    so a worker never looks for rows that do not exist yet."""
    get_flow(execution.flow_type)
    user_id = execution.user_id
    db.add(execution)
    try:
        db.commit()
    except IntegrityError as error:
        db.rollback()
        if violated_constraint(error) != ONE_ACTIVE_PER_USER_INDEX:
            raise
        active = find_active_execution(db, user_id)
        described = describe_active(db, active) if active else None
        raise ExecutionInProgressError(described) from error
    db.refresh(execution)

    try:
        queue.enqueue(Job(execution_id=execution.id))
    except Exception as error:
        # An execution that never reached the queue would stay pending forever.
        logger.exception("Could not enqueue execution %s", execution.id)
        db.delete(execution)
        db.commit()
        raise QueueUnavailableError from error
