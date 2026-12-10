"""create agent executions

Revision ID: e7295ed81a55
Revises: fab8a5b18fad
Create Date: 2026-12-10 17:05:49.757691

"""

from collections.abc import Sequence

import sqlalchemy as sa
import sqlmodel
from alembic import op

revision: str = "e7295ed81a55"
down_revision: str | Sequence[str] | None = "fab8a5b18fad"
branch_labels: str | Sequence[str] | None = None
depends_on: str | Sequence[str] | None = None


def upgrade() -> None:
    op.create_table(
        "agent_executions",
        sa.Column("id", sa.Uuid(), nullable=False),
        sa.Column("user_id", sa.Uuid(), nullable=False),
        sa.Column("flow_type", sqlmodel.sql.sqltypes.AutoString(length=40), nullable=False),
        sa.Column("status", sa.String(length=20), nullable=False),
        sa.Column("next_attempt_at", sa.DateTime(timezone=True), nullable=True),
        sa.Column("created_at", sa.DateTime(timezone=True), nullable=False),
        sa.Column("updated_at", sa.DateTime(timezone=True), nullable=False),
        sa.CheckConstraint(
            "status IN ('pending', 'running', 'retry_scheduled', 'succeeded', 'failed')",
            name="ck_agent_executions_status",
        ),
        sa.ForeignKeyConstraint(["user_id"], ["users.id"], ondelete="CASCADE"),
        sa.PrimaryKeyConstraint("id"),
    )
    op.create_index(
        op.f("ix_agent_executions_user_id"), "agent_executions", ["user_id"], unique=False
    )
    op.create_index(
        "uq_agent_executions_one_active_per_user",
        "agent_executions",
        ["user_id"],
        unique=True,
        postgresql_where=sa.text("status IN ('pending', 'running', 'retry_scheduled')"),
    )
    op.create_table(
        "agent_execution_attempts",
        sa.Column("id", sa.Uuid(), nullable=False),
        sa.Column("execution_id", sa.Uuid(), nullable=False),
        sa.Column("number", sa.Integer(), nullable=False),
        sa.Column("status", sa.String(length=20), nullable=False),
        sa.Column("error_code", sqlmodel.sql.sqltypes.AutoString(length=60), nullable=True),
        sa.Column("error_detail", sa.Text(), nullable=True),
        sa.Column("started_at", sa.DateTime(timezone=True), nullable=False),
        sa.Column("finished_at", sa.DateTime(timezone=True), nullable=True),
        sa.CheckConstraint(
            "status IN ('running', 'succeeded', 'failed')",
            name="ck_agent_execution_attempts_status",
        ),
        sa.CheckConstraint(
            "finished_at IS NULL OR finished_at >= started_at",
            name="ck_agent_execution_attempts_finished_after_started",
        ),
        sa.CheckConstraint("number >= 1", name="ck_agent_execution_attempts_number_positive"),
        sa.ForeignKeyConstraint(["execution_id"], ["agent_executions.id"], ondelete="CASCADE"),
        sa.PrimaryKeyConstraint("id"),
        sa.UniqueConstraint("execution_id", "number", name="uq_agent_execution_attempts_number"),
    )
    op.create_table(
        "agent_execution_steps",
        sa.Column("id", sa.Uuid(), nullable=False),
        sa.Column("attempt_id", sa.Uuid(), nullable=False),
        sa.Column("position", sa.Integer(), nullable=False),
        sa.Column("step_key", sqlmodel.sql.sqltypes.AutoString(length=40), nullable=False),
        sa.Column("status", sa.String(length=20), nullable=False),
        sa.Column("error_code", sqlmodel.sql.sqltypes.AutoString(length=60), nullable=True),
        sa.Column("started_at", sa.DateTime(timezone=True), nullable=True),
        sa.Column("finished_at", sa.DateTime(timezone=True), nullable=True),
        sa.CheckConstraint(
            "status IN ('pending', 'running', 'succeeded', 'failed')",
            name="ck_agent_execution_steps_status",
        ),
        sa.CheckConstraint(
            "finished_at IS NULL OR finished_at >= started_at",
            name="ck_agent_execution_steps_finished_after_started",
        ),
        sa.CheckConstraint("position >= 0", name="ck_agent_execution_steps_position_not_negative"),
        sa.ForeignKeyConstraint(
            ["attempt_id"], ["agent_execution_attempts.id"], ondelete="CASCADE"
        ),
        sa.PrimaryKeyConstraint("id"),
        sa.UniqueConstraint("attempt_id", "position", name="uq_agent_execution_steps_position"),
    )


def downgrade() -> None:
    op.drop_table("agent_execution_steps")
    op.drop_table("agent_execution_attempts")
    op.drop_index(
        "uq_agent_executions_one_active_per_user",
        table_name="agent_executions",
        postgresql_where=sa.text("status IN ('pending', 'running', 'retry_scheduled')"),
    )
    op.drop_index(op.f("ix_agent_executions_user_id"), table_name="agent_executions")
    op.drop_table("agent_executions")
