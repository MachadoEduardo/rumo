import uuid
from datetime import datetime
from enum import StrEnum
from typing import Any

from sqlalchemy import DateTime, String, Text, UniqueConstraint
from sqlalchemy.dialects.postgresql import JSONB
from sqlmodel import Field, SQLModel

from app.modules.executions.models import AgentExecution
from app.modules.jobs.models import JobOpportunity, JobRequirement
from app.modules.resumes.models import Resume
from app.shared.clock import utc_now
from app.shared.sql import values_check


class Classification(StrEnum):
    MEETS = "meets"
    PARTIAL = "partial"
    MISSING = "missing"
    NOT_ASSESSABLE = "not_assessable"


class ItemUncertainty(StrEnum):
    RESUME_EVIDENCE_NOT_FOUND = "resume_evidence_not_found"
    INCONSISTENT_CLASSIFICATION = "inconsistent_classification"


class GapAnswer(StrEnum):
    HAS_NOT_LISTED = "has_not_listed"
    DOES_NOT_HAVE = "does_not_have"
    IS_IN_RESUME = "is_in_resume"


class JobMatch(SQLModel, table=True):
    """One resume compared with one job. It keeps a copy of the resume as it was, so later
    edits do not leave evidence pointing at text that changed. The owner is the job's owner."""

    __tablename__ = "job_matches"

    id: uuid.UUID = Field(default_factory=uuid.uuid7, primary_key=True)
    job_id: uuid.UUID = Field(
        foreign_key=f"{JobOpportunity.__tablename__}.id", index=True, ondelete="CASCADE"
    )
    resume_id: uuid.UUID = Field(
        foreign_key=f"{Resume.__tablename__}.id", index=True, ondelete="CASCADE"
    )
    execution_id: uuid.UUID | None = Field(
        default=None,
        foreign_key=f"{AgentExecution.__tablename__}.id",
        unique=True,
        ondelete="SET NULL",
    )
    resume_content: dict[str, Any] = Field(sa_type=JSONB)
    resume_confirmed_at: datetime = Field(sa_type=DateTime(timezone=True))
    created_at: datetime = Field(default_factory=utc_now, sa_type=DateTime(timezone=True))


class JobMatchItem(SQLModel, table=True):
    """How the resume of a match stands against one requirement of its job."""

    __tablename__ = "job_match_items"
    __table_args__ = (
        UniqueConstraint("match_id", "requirement_id", name="uq_job_match_items_requirement"),
        values_check("job_match_items", "classification", Classification),
        values_check("job_match_items", "uncertain_reason", ItemUncertainty),
        values_check("job_match_items", "gap_answer", GapAnswer),
    )

    id: uuid.UUID = Field(default_factory=uuid.uuid7, primary_key=True)
    match_id: uuid.UUID = Field(foreign_key=f"{JobMatch.__tablename__}.id", ondelete="CASCADE")
    requirement_id: uuid.UUID = Field(
        foreign_key=f"{JobRequirement.__tablename__}.id", ondelete="CASCADE"
    )
    classification: Classification = Field(sa_type=String(15))
    reason: str | None = Field(default=None, sa_type=Text)
    evidence: list[dict[str, str]] = Field(default_factory=list, sa_type=JSONB)
    experience_months: int | None = None
    uncertain_reason: ItemUncertainty | None = Field(default=None, sa_type=String(40))
    gap_answer: GapAnswer | None = Field(default=None, sa_type=String(20))
