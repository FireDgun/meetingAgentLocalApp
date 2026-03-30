"""Add GIN index on transcripts.full_text for full-text search performance

Revision ID: 006
Revises: 005
Create Date: 2026-03-18

NOTE: This migration uses CREATE INDEX CONCURRENTLY which cannot run inside
a transaction. We explicitly commit the current transaction first.
"""
from typing import Sequence, Union

from alembic import op

revision: str = "006"
down_revision: Union[str, None] = "005"
branch_labels: Union[str, Sequence[str], None] = None
depends_on: Union[str, Sequence[str], None] = None


def upgrade() -> None:
    # CONCURRENTLY cannot run inside a transaction - end it first
    op.execute("COMMIT")

    # Create a GIN index on the tsvector of full_text for fast full-text search
    op.execute("""
        CREATE INDEX CONCURRENTLY IF NOT EXISTS ix_transcripts_fulltext_gin
        ON transcripts
        USING GIN (to_tsvector('english', COALESCE(full_text, '')))
    """)

    # Also add a GIN index on meeting titles for combined search
    op.execute("""
        CREATE INDEX CONCURRENTLY IF NOT EXISTS ix_meetings_title_gin
        ON meetings
        USING GIN (to_tsvector('english', COALESCE(title, '')))
    """)


def downgrade() -> None:
    op.execute("DROP INDEX IF EXISTS ix_meetings_title_gin")
    op.execute("DROP INDEX IF EXISTS ix_transcripts_fulltext_gin")
