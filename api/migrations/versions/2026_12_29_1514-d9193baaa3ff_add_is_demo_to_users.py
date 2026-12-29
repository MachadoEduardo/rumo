"""add is_demo to users

Revision ID: d9193baaa3ff
Revises: 5d225971c56b
Create Date: 2026-12-29 15:14:17.042541

"""

from collections.abc import Sequence

import sqlalchemy as sa
import sqlmodel
from alembic import op

revision: str = "d9193baaa3ff"
down_revision: str | Sequence[str] | None = "5d225971c56b"
branch_labels: str | Sequence[str] | None = None
depends_on: str | Sequence[str] | None = None


def upgrade() -> None:
    op.add_column(
        "users", sa.Column("is_demo", sa.Boolean(), server_default=sa.text("false"), nullable=False)
    )


def downgrade() -> None:
    op.drop_column("users", "is_demo")
