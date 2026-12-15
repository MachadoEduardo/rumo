import uuid
from datetime import datetime
from enum import StrEnum
from typing import Any

from sqlalchemy import CheckConstraint, DateTime, String, Text
from sqlalchemy.dialects.postgresql import JSONB
from sqlmodel import Field, SQLModel

from app.modules.auth.models import User
from app.modules.executions.models import AgentExecution
from app.shared.clock import utc_now


class ResumeFileType(StrEnum):
    PDF = "pdf"
    DOCX = "docx"


# By default None would be stored as the JSON value null, which Postgres does not treat as NULL.
JSON_DOCUMENT = JSONB(none_as_null=True)


class Resume(SQLModel, table=True):
    """An uploaded resume. `extraction` is what the Resume Parser read and never changes after
    the import; `confirmed_content` is what the person reviewed, in the same format."""

    __tablename__ = "resumes"
    __table_args__ = (
        CheckConstraint("file_type IN ('pdf', 'docx')", name="ck_resumes_file_type"),
        CheckConstraint(
            "(confirmed_content IS NULL) = (confirmed_at IS NULL)",
            name="ck_resumes_confirmed_together",
        ),
    )

    id: uuid.UUID = Field(default_factory=uuid.uuid7, primary_key=True)
    user_id: uuid.UUID = Field(
        foreign_key=f"{User.__tablename__}.id", index=True, ondelete="CASCADE"
    )
    title: str = Field(max_length=120)
    file_key: str = Field(max_length=200, unique=True)
    file_type: ResumeFileType = Field(sa_type=String(10))
    import_execution_id: uuid.UUID | None = Field(
        default=None,
        foreign_key=f"{AgentExecution.__tablename__}.id",
        unique=True,
        ondelete="SET NULL",
    )
    extracted_text: str | None = Field(default=None, sa_type=Text)
    extraction: dict[str, Any] | None = Field(default=None, sa_type=JSON_DOCUMENT)
    confirmed_content: dict[str, Any] | None = Field(default=None, sa_type=JSON_DOCUMENT)
    confirmed_at: datetime | None = Field(default=None, sa_type=DateTime(timezone=True))
    created_at: datetime = Field(default_factory=utc_now, sa_type=DateTime(timezone=True))
