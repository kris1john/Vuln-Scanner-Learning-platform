"""add scan logs

Revision ID: 20260520_0002
Revises: 20260520_0001
Create Date: 2026-05-20
"""

from typing import Sequence, Union

from alembic import op
import sqlalchemy as sa

revision: str = "20260520_0002"
down_revision: Union[str, None] = "20260520_0001"
branch_labels: Union[str, Sequence[str], None] = None
depends_on: Union[str, Sequence[str], None] = None


def upgrade() -> None:
    op.create_table(
        "scan_logs",
        sa.Column("id", sa.String(length=36), nullable=False),
        sa.Column("scan_task_id", sa.String(length=36), nullable=False),
        sa.Column("level", sa.Enum("info", "success", "warning", "error", name="scanloglevel"), nullable=False),
        sa.Column("message", sa.Text(), nullable=False),
        sa.Column("plugin_name", sa.String(length=50), nullable=True),
        sa.Column("progress", sa.Integer(), nullable=True),
        sa.Column("created_at", sa.DateTime(), nullable=False),
        sa.ForeignKeyConstraint(["scan_task_id"], ["scan_tasks.id"], ondelete="CASCADE"),
        sa.PrimaryKeyConstraint("id"),
    )


def downgrade() -> None:
    op.drop_table("scan_logs")
