"""What the resumes and jobs modules need from the analyses linked to them. They receive these
functions from module_wiring, because they cannot import this module."""

from uuid import UUID

from sqlalchemy import ColumnElement
from sqlmodel import Session, col, func, select

from app.modules.executions.models import ACTIVE_EXECUTION_STATUSES, AgentExecution
from app.modules.matching.models import JobMatch


class AnalysisInProgressError(Exception):
    """Deleting now would pull the rows from under the worker."""


def count_matches_by_resume(db: Session, resume_ids: list[UUID]) -> dict[UUID, int]:
    query = (
        select(JobMatch.resume_id, func.count())
        .where(col(JobMatch.resume_id).in_(resume_ids))
        .group_by(col(JobMatch.resume_id))
    )
    return dict(db.exec(query).all())


def mark_resume_executions_for_deletion(db: Session, resume_id: UUID) -> None:
    mark_executions_for_deletion(db, col(JobMatch.resume_id) == resume_id)


def mark_job_executions_for_deletion(db: Session, job_id: UUID) -> None:
    mark_executions_for_deletion(db, col(JobMatch.job_id) == job_id)


def mark_executions_for_deletion(db: Session, owner: ColumnElement[bool]) -> None:
    """The database removes the matches together with their resume or job, but not their
    executions, whose model calls hold the texts. The caller commits both together."""
    query = select(AgentExecution).join(JobMatch).where(owner)
    executions = db.exec(query).all()
    if any(execution.status in ACTIVE_EXECUTION_STATUSES for execution in executions):
        raise AnalysisInProgressError
    for execution in executions:
        db.delete(execution)
