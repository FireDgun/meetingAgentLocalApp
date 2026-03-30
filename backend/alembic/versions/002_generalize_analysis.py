"""Generalize analysis: remove sales_intelligence, add meeting_type/decisions/follow_ups

Revision ID: 002
Revises: 001
Create Date: 2026-03-18

"""
from typing import Sequence, Union

from alembic import op
import sqlalchemy as sa
from sqlalchemy.dialects.postgresql import JSONB

revision: str = "002"
down_revision: Union[str, None] = "001"
branch_labels: Union[str, Sequence[str], None] = None
depends_on: Union[str, Sequence[str], None] = None


def upgrade() -> None:
    # Add new columns
    op.add_column("meeting_analyses", sa.Column("meeting_type", sa.String(50), server_default="general"))
    op.add_column("meeting_analyses", sa.Column("decisions", JSONB))
    op.add_column("meeting_analyses", sa.Column("follow_ups", JSONB))

    # Drop sales_intelligence column
    op.drop_column("meeting_analyses", "sales_intelligence")


def downgrade() -> None:
    op.add_column("meeting_analyses", sa.Column("sales_intelligence", JSONB))
    op.drop_column("meeting_analyses", "follow_ups")
    op.drop_column("meeting_analyses", "decisions")
    op.drop_column("meeting_analyses", "meeting_type")
