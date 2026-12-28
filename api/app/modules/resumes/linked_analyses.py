"""What this module needs to know about the analyses made with a resume. The module that makes
them is built on this one, so its functions are registered when the process starts."""

from collections.abc import Callable
from dataclasses import dataclass
from uuid import UUID

from sqlmodel import Session


@dataclass(frozen=True)
class LinkedAnalyses:
    count_by_resume: Callable[[Session, list[UUID]], dict[UUID, int]]
    mark_for_deletion: Callable[[Session, UUID], None]
    """Receives the resume id. Refuses while an analysis is running. The caller commits."""


_registered: LinkedAnalyses | None = None


def register_linked_analyses(linked_analyses: LinkedAnalyses) -> None:
    global _registered
    _registered = linked_analyses


def get_linked_analyses() -> LinkedAnalyses:
    # Going on without them would delete a resume and leave its text in the executions.
    if _registered is None:
        raise RuntimeError("connect_modules() must run when the process starts")
    return _registered
