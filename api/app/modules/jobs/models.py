import uuid
from datetime import datetime
from enum import StrEnum

from sqlalchemy import CheckConstraint, DateTime, String, Text, UniqueConstraint
from sqlmodel import Field, SQLModel

from app.modules.auth.models import User
from app.shared.clock import utc_now
from app.shared.sql import values_check


class RequirementType(StrEnum):
    REQUIRED = "required"
    PREFERRED = "preferred"


class RequirementCategory(StrEnum):
    TECHNICAL = "technical"
    EXPERIENCE = "experience"
    EDUCATION = "education"
    LANGUAGE = "language"
    BEHAVIORAL = "behavioral"
    AVAILABILITY = "availability"


class RequirementUncertainty(StrEnum):
    JOB_QUOTE_NOT_FOUND = "job_quote_not_found"


class JobOpportunity(SQLModel, table=True):
    """A job posting pasted by a person. Title and company come from the analysis."""

    __tablename__ = "job_opportunities"

    id: uuid.UUID = Field(default_factory=uuid.uuid7, primary_key=True)
    user_id: uuid.UUID = Field(
        foreign_key=f"{User.__tablename__}.id", index=True, ondelete="CASCADE"
    )
    description: str = Field(sa_type=Text)
    title: str | None = Field(default=None, max_length=160)
    company: str | None = Field(default=None, max_length=160)
    created_at: datetime = Field(default_factory=utc_now, sa_type=DateTime(timezone=True))


class JobRequirement(SQLModel, table=True):
    """One thing the posting asks for. A removed requirement keeps its row, so it can be
    restored."""

    __tablename__ = "job_requirements"
    __table_args__ = (
        UniqueConstraint("job_id", "position", name="uq_job_requirements_position"),
        values_check("job_requirements", "type", RequirementType),
        values_check("job_requirements", "category", RequirementCategory),
        values_check("job_requirements", "uncertain_reason", RequirementUncertainty),
        CheckConstraint(
            "min_experience_months > 0",
            name="ck_job_requirements_min_experience_months_positive",
        ),
    )

    id: uuid.UUID = Field(default_factory=uuid.uuid7, primary_key=True)
    job_id: uuid.UUID = Field(foreign_key=f"{JobOpportunity.__tablename__}.id", ondelete="CASCADE")
    position: int
    text: str = Field(sa_type=Text)
    source_quote: str = Field(sa_type=Text)
    type: RequirementType = Field(sa_type=String(10))
    category: RequirementCategory = Field(sa_type=String(15))
    min_experience_months: int | None = None
    uncertain_reason: RequirementUncertainty | None = Field(default=None, sa_type=String(40))
    removed_at: datetime | None = Field(default=None, sa_type=DateTime(timezone=True))
