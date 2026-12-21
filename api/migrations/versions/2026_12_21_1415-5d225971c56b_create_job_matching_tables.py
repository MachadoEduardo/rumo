"""create job matching tables

Revision ID: 5d225971c56b
Revises: 4d5c718c7667
Create Date: 2026-12-21 14:15:02.964524

"""

from collections.abc import Sequence

import sqlalchemy as sa
import sqlmodel
from alembic import op
from sqlalchemy.dialects import postgresql

revision: str = "5d225971c56b"
down_revision: str | Sequence[str] | None = "4d5c718c7667"
branch_labels: str | Sequence[str] | None = None
depends_on: str | Sequence[str] | None = None


def upgrade() -> None:
    op.create_table(
        "job_opportunities",
        sa.Column("id", sa.Uuid(), nullable=False),
        sa.Column("user_id", sa.Uuid(), nullable=False),
        sa.Column("description", sa.Text(), nullable=False),
        sa.Column("title", sqlmodel.sql.sqltypes.AutoString(length=160), nullable=True),
        sa.Column("company", sqlmodel.sql.sqltypes.AutoString(length=160), nullable=True),
        sa.Column("created_at", sa.DateTime(timezone=True), nullable=False),
        sa.ForeignKeyConstraint(["user_id"], ["users.id"], ondelete="CASCADE"),
        sa.PrimaryKeyConstraint("id"),
    )
    op.create_index(
        op.f("ix_job_opportunities_user_id"), "job_opportunities", ["user_id"], unique=False
    )
    op.create_table(
        "job_requirements",
        sa.Column("id", sa.Uuid(), nullable=False),
        sa.Column("job_id", sa.Uuid(), nullable=False),
        sa.Column("position", sa.Integer(), nullable=False),
        sa.Column("text", sa.Text(), nullable=False),
        sa.Column("source_quote", sa.Text(), nullable=False),
        sa.Column("type", sa.String(length=10), nullable=False),
        sa.Column("category", sa.String(length=15), nullable=False),
        sa.Column("min_experience_months", sa.Integer(), nullable=True),
        sa.Column("uncertain_reason", sa.String(length=40), nullable=True),
        sa.Column("removed_at", sa.DateTime(timezone=True), nullable=True),
        sa.CheckConstraint(
            "category IN ('technical', 'experience', 'education', 'language',"
            " 'behavioral', 'availability')",
            name="ck_job_requirements_category",
        ),
        sa.CheckConstraint("type IN ('required', 'preferred')", name="ck_job_requirements_type"),
        sa.CheckConstraint(
            "uncertain_reason IN ('job_quote_not_found')",
            name="ck_job_requirements_uncertain_reason",
        ),
        sa.CheckConstraint(
            "min_experience_months > 0", name="ck_job_requirements_min_experience_months_positive"
        ),
        sa.ForeignKeyConstraint(["job_id"], ["job_opportunities.id"], ondelete="CASCADE"),
        sa.PrimaryKeyConstraint("id"),
        sa.UniqueConstraint("job_id", "position", name="uq_job_requirements_position"),
    )
    op.create_table(
        "job_matches",
        sa.Column("id", sa.Uuid(), nullable=False),
        sa.Column("job_id", sa.Uuid(), nullable=False),
        sa.Column("resume_id", sa.Uuid(), nullable=False),
        sa.Column("execution_id", sa.Uuid(), nullable=True),
        sa.Column("resume_content", postgresql.JSONB(astext_type=sa.Text()), nullable=False),
        sa.Column("resume_confirmed_at", sa.DateTime(timezone=True), nullable=False),
        sa.Column("created_at", sa.DateTime(timezone=True), nullable=False),
        sa.ForeignKeyConstraint(["execution_id"], ["agent_executions.id"], ondelete="SET NULL"),
        sa.ForeignKeyConstraint(["job_id"], ["job_opportunities.id"], ondelete="CASCADE"),
        sa.ForeignKeyConstraint(["resume_id"], ["resumes.id"], ondelete="CASCADE"),
        sa.PrimaryKeyConstraint("id"),
        sa.UniqueConstraint("execution_id"),
    )
    op.create_index(op.f("ix_job_matches_job_id"), "job_matches", ["job_id"], unique=False)
    op.create_index(op.f("ix_job_matches_resume_id"), "job_matches", ["resume_id"], unique=False)
    op.create_table(
        "job_match_items",
        sa.Column("id", sa.Uuid(), nullable=False),
        sa.Column("match_id", sa.Uuid(), nullable=False),
        sa.Column("requirement_id", sa.Uuid(), nullable=False),
        sa.Column("classification", sa.String(length=15), nullable=False),
        sa.Column("reason", sa.Text(), nullable=True),
        sa.Column("evidence", postgresql.JSONB(astext_type=sa.Text()), nullable=False),
        sa.Column("experience_months", sa.Integer(), nullable=True),
        sa.Column("uncertain_reason", sa.String(length=40), nullable=True),
        sa.Column("gap_answer", sa.String(length=20), nullable=True),
        sa.CheckConstraint(
            "classification IN ('meets', 'partial', 'missing', 'not_assessable')",
            name="ck_job_match_items_classification",
        ),
        sa.CheckConstraint(
            "gap_answer IN ('has_not_listed', 'does_not_have', 'is_in_resume')",
            name="ck_job_match_items_gap_answer",
        ),
        sa.CheckConstraint(
            "uncertain_reason IN ('resume_evidence_not_found', 'inconsistent_classification')",
            name="ck_job_match_items_uncertain_reason",
        ),
        sa.ForeignKeyConstraint(["match_id"], ["job_matches.id"], ondelete="CASCADE"),
        sa.ForeignKeyConstraint(["requirement_id"], ["job_requirements.id"], ondelete="CASCADE"),
        sa.PrimaryKeyConstraint("id"),
        sa.UniqueConstraint("match_id", "requirement_id", name="uq_job_match_items_requirement"),
    )


def downgrade() -> None:
    op.drop_table("job_match_items")
    op.drop_index(op.f("ix_job_matches_resume_id"), table_name="job_matches")
    op.drop_index(op.f("ix_job_matches_job_id"), table_name="job_matches")
    op.drop_table("job_matches")
    op.drop_table("job_requirements")
    op.drop_index(op.f("ix_job_opportunities_user_id"), table_name="job_opportunities")
    op.drop_table("job_opportunities")
