import uuid
from datetime import datetime
from enum import StrEnum
from typing import Any

from sqlalchemy import CheckConstraint, DateTime, Index, String, Text, UniqueConstraint, text
from sqlalchemy.dialects.postgresql import JSONB
from sqlmodel import Field, SQLModel

from app.modules.auth.models import User
from app.shared.clock import utc_now


class ExecutionStatus(StrEnum):
    PENDING = "pending"
    RUNNING = "running"
    RETRY_SCHEDULED = "retry_scheduled"
    SUCCEEDED = "succeeded"
    FAILED = "failed"


ACTIVE_EXECUTION_STATUSES = (
    ExecutionStatus.PENDING,
    ExecutionStatus.RUNNING,
    ExecutionStatus.RETRY_SCHEDULED,
)


class AttemptStatus(StrEnum):
    RUNNING = "running"
    SUCCEEDED = "succeeded"
    FAILED = "failed"


class StepStatus(StrEnum):
    PENDING = "pending"
    RUNNING = "running"
    SUCCEEDED = "succeeded"
    FAILED = "failed"


def sql_values(statuses: type[StrEnum] | tuple[StrEnum, ...]) -> str:
    return ", ".join(f"'{status.value}'" for status in statuses)


def status_check(table: str, statuses: type[StrEnum]) -> CheckConstraint:
    return CheckConstraint(f"status IN ({sql_values(statuses)})", name=f"ck_{table}_status")


def finished_after_started_check(table: str) -> CheckConstraint:
    return CheckConstraint(
        "finished_at IS NULL OR finished_at >= started_at",
        name=f"ck_{table}_finished_after_started",
    )


class AgentExecution(SQLModel, table=True):
    """A request to run a flow. Its attempts and steps live in their own tables."""

    __tablename__ = "agent_executions"
    __table_args__ = (
        status_check("agent_executions", ExecutionStatus),
        # Enforced by the database, so two simultaneous requests cannot both create one.
        Index(
            "uq_agent_executions_one_active_per_user",
            "user_id",
            unique=True,
            postgresql_where=text(f"status IN ({sql_values(ACTIVE_EXECUTION_STATUSES)})"),
        ),
    )

    id: uuid.UUID = Field(default_factory=uuid.uuid7, primary_key=True)
    # Referencing the table through User also registers it in processes that never import
    # the auth module themselves, such as the worker.
    user_id: uuid.UUID = Field(
        foreign_key=f"{User.__tablename__}.id", index=True, ondelete="CASCADE"
    )
    flow_type: str = Field(max_length=40)
    status: ExecutionStatus = Field(default=ExecutionStatus.PENDING, sa_type=String(20))
    next_attempt_at: datetime | None = Field(default=None, sa_type=DateTime(timezone=True))
    created_at: datetime = Field(default_factory=utc_now, sa_type=DateTime(timezone=True))
    updated_at: datetime = Field(
        default_factory=utc_now,
        sa_type=DateTime(timezone=True),
        sa_column_kwargs={"onupdate": utc_now},
    )


class AgentExecutionAttempt(SQLModel, table=True):
    """One time the worker processed an execution."""

    __tablename__ = "agent_execution_attempts"
    __table_args__ = (
        UniqueConstraint("execution_id", "number", name="uq_agent_execution_attempts_number"),
        CheckConstraint("number >= 1", name="ck_agent_execution_attempts_number_positive"),
        status_check("agent_execution_attempts", AttemptStatus),
        finished_after_started_check("agent_execution_attempts"),
    )

    id: uuid.UUID = Field(default_factory=uuid.uuid7, primary_key=True)
    execution_id: uuid.UUID = Field(foreign_key="agent_executions.id", ondelete="CASCADE")
    number: int
    status: AttemptStatus = Field(default=AttemptStatus.RUNNING, sa_type=String(20))
    error_code: str | None = Field(default=None, max_length=60)
    error_detail: str | None = Field(default=None, sa_type=Text)
    started_at: datetime = Field(default_factory=utc_now, sa_type=DateTime(timezone=True))
    finished_at: datetime | None = Field(default=None, sa_type=DateTime(timezone=True))


class AgentExecutionStep(SQLModel, table=True):
    """One step of an attempt, in the order of the flow's plan."""

    __tablename__ = "agent_execution_steps"
    __table_args__ = (
        UniqueConstraint("attempt_id", "position", name="uq_agent_execution_steps_position"),
        CheckConstraint("position >= 0", name="ck_agent_execution_steps_position_not_negative"),
        status_check("agent_execution_steps", StepStatus),
        finished_after_started_check("agent_execution_steps"),
    )

    id: uuid.UUID = Field(default_factory=uuid.uuid7, primary_key=True)
    attempt_id: uuid.UUID = Field(foreign_key="agent_execution_attempts.id", ondelete="CASCADE")
    position: int
    step_key: str = Field(max_length=40)
    status: StepStatus = Field(default=StepStatus.PENDING, sa_type=String(20))
    error_code: str | None = Field(default=None, max_length=60)
    started_at: datetime | None = Field(default=None, sa_type=DateTime(timezone=True))
    finished_at: datetime | None = Field(default=None, sa_type=DateTime(timezone=True))


class AgentCallStatus(StrEnum):
    SUCCEEDED = "succeeded"
    FAILED = "failed"


class AgentCall(SQLModel, table=True):
    """One call to a language model, made inside a step. Prompts and answer are stored as
    sent and received: prompts change over time, and evaluation needs the exact text."""

    __tablename__ = "agent_calls"
    __table_args__ = (
        status_check("agent_calls", AgentCallStatus),
        finished_after_started_check("agent_calls"),
        CheckConstraint(
            "status = 'failed' OR (response_text IS NOT NULL"
            " AND input_tokens IS NOT NULL AND output_tokens IS NOT NULL)",
            name="ck_agent_calls_succeeded_has_answer",
        ),
        CheckConstraint(
            "status = 'succeeded' OR error_code IS NOT NULL",
            name="ck_agent_calls_failed_has_error_code",
        ),
        CheckConstraint("input_tokens >= 0", name="ck_agent_calls_input_tokens_not_negative"),
        CheckConstraint("output_tokens >= 0", name="ck_agent_calls_output_tokens_not_negative"),
    )

    id: uuid.UUID = Field(default_factory=uuid.uuid7, primary_key=True)
    step_id: uuid.UUID = Field(
        foreign_key="agent_execution_steps.id", index=True, ondelete="CASCADE"
    )
    provider: str = Field(max_length=20)
    model: str = Field(max_length=60)
    status: AgentCallStatus = Field(sa_type=String(20))
    error_code: str | None = Field(default=None, max_length=60)
    error_detail: str | None = Field(default=None, sa_type=Text)
    system_prompt: str = Field(sa_type=Text)
    user_prompt: str = Field(sa_type=Text)
    output_schema: dict[str, Any] = Field(sa_type=JSONB)
    response_text: str | None = Field(default=None, sa_type=Text)
    input_tokens: int | None = None
    output_tokens: int | None = None
    started_at: datetime = Field(sa_type=DateTime(timezone=True))
    finished_at: datetime = Field(sa_type=DateTime(timezone=True))
