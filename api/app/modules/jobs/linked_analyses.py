"""What this module needs to know about the analyses of a job. The module that makes them is
built on this one, so its function is registered when the process starts."""

from collections.abc import Callable
from uuid import UUID

from sqlmodel import Session

MarkForDeletion = Callable[[Session, UUID], None]
"""Receives the job id. Refuses while an analysis is running. The caller commits."""

_registered: MarkForDeletion | None = None


def register_mark_for_deletion(mark_for_deletion: MarkForDeletion) -> None:
    global _registered
    _registered = mark_for_deletion


def mark_linked_analyses_for_deletion(db: Session, job_id: UUID) -> None:
    # Going on without it would delete a job and leave its text in the executions.
    if _registered is None:
        raise RuntimeError("connect_modules() must run when the process starts")
    _registered(db, job_id)
