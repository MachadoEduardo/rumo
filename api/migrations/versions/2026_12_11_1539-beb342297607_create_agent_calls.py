"""create agent calls

Revision ID: beb342297607
Revises: e7295ed81a55
Create Date: 2026-12-11 15:39:44.997097

"""

from collections.abc import Sequence

import sqlalchemy as sa
import sqlmodel
from alembic import op
from sqlalchemy.dialects import postgresql

revision: str = "beb342297607"
down_revision: str | Sequence[str] | None = "e7295ed81a55"
branch_labels: str | Sequence[str] | None = None
depends_on: str | Sequence[str] | None = None


def upgrade() -> None:
    op.create_table(
        "agent_calls",
        sa.Column("id", sa.Uuid(), nullable=False),
        sa.Column("step_id", sa.Uuid(), nullable=False),
        sa.Column("provider", sqlmodel.sql.sqltypes.AutoString(length=20), nullable=False),
        sa.Column("model", sqlmodel.sql.sqltypes.AutoString(length=60), nullable=False),
        sa.Column("status", sa.String(length=20), nullable=False),
        sa.Column("error_code", sqlmodel.sql.sqltypes.AutoString(length=60), nullable=True),
        sa.Column("error_detail", sa.Text(), nullable=True),
        sa.Column("system_prompt", sa.Text(), nullable=False),
        sa.Column("user_prompt", sa.Text(), nullable=False),
        sa.Column("output_schema", postgresql.JSONB(astext_type=sa.Text()), nullable=False),
        sa.Column("response_text", sa.Text(), nullable=True),
        sa.Column("input_tokens", sa.Integer(), nullable=True),
        sa.Column("output_tokens", sa.Integer(), nullable=True),
        sa.Column("started_at", sa.DateTime(timezone=True), nullable=False),
        sa.Column("finished_at", sa.DateTime(timezone=True), nullable=False),
        sa.CheckConstraint(
            "status = 'failed' OR (response_text IS NOT NULL"
            " AND input_tokens IS NOT NULL AND output_tokens IS NOT NULL)",
            name="ck_agent_calls_succeeded_has_answer",
        ),
        sa.CheckConstraint(
            "status = 'succeeded' OR error_code IS NOT NULL",
            name="ck_agent_calls_failed_has_error_code",
        ),
        sa.CheckConstraint("status IN ('succeeded', 'failed')", name="ck_agent_calls_status"),
        sa.CheckConstraint(
            "finished_at IS NULL OR finished_at >= started_at",
            name="ck_agent_calls_finished_after_started",
        ),
        sa.CheckConstraint("input_tokens >= 0", name="ck_agent_calls_input_tokens_not_negative"),
        sa.CheckConstraint("output_tokens >= 0", name="ck_agent_calls_output_tokens_not_negative"),
        sa.ForeignKeyConstraint(["step_id"], ["agent_execution_steps.id"], ondelete="CASCADE"),
        sa.PrimaryKeyConstraint("id"),
    )
    op.create_index(op.f("ix_agent_calls_step_id"), "agent_calls", ["step_id"], unique=False)


def downgrade() -> None:
    op.drop_index(op.f("ix_agent_calls_step_id"), table_name="agent_calls")
    op.drop_table("agent_calls")
