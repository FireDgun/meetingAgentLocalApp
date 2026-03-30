"""Initial schema

Revision ID: 001
Revises:
Create Date: 2026-03-17

"""
from typing import Sequence, Union

from alembic import op
import sqlalchemy as sa
from sqlalchemy.dialects.postgresql import UUID, JSONB

revision: str = "001"
down_revision: Union[str, None] = None
branch_labels: Union[str, Sequence[str], None] = None
depends_on: Union[str, Sequence[str], None] = None


def upgrade() -> None:
    op.create_table(
        "plans",
        sa.Column("id", UUID(as_uuid=True), primary_key=True, server_default=sa.text("gen_random_uuid()")),
        sa.Column("name", sa.String(100), nullable=False),
        sa.Column("max_meetings_per_month", sa.Integer),
        sa.Column("max_hours_per_month", sa.Integer),
        sa.Column("price_monthly", sa.Numeric(10, 2), server_default="0.00"),
        sa.Column("grow_plan_id", sa.String(255)),
    )

    op.create_table(
        "users",
        sa.Column("id", UUID(as_uuid=True), primary_key=True, server_default=sa.text("gen_random_uuid()")),
        sa.Column("email", sa.String(255), unique=True, nullable=False),
        sa.Column("password_hash", sa.Text, nullable=False),
        sa.Column("full_name", sa.String(255)),
        sa.Column("company_name", sa.String(255)),
        sa.Column("role", sa.String(50), server_default="user"),
        sa.Column("plan_id", UUID(as_uuid=True), sa.ForeignKey("plans.id"), nullable=True),
        sa.Column("grow_customer_id", sa.String(255)),
        sa.Column("created_at", sa.DateTime, server_default=sa.text("NOW()")),
    )
    op.create_index("ix_users_email", "users", ["email"])

    op.create_table(
        "computers",
        sa.Column("id", UUID(as_uuid=True), primary_key=True, server_default=sa.text("gen_random_uuid()")),
        sa.Column("user_id", UUID(as_uuid=True), sa.ForeignKey("users.id"), nullable=False),
        sa.Column("name", sa.String(255)),
        sa.Column("machine_id", sa.String(255), unique=True),
        sa.Column("last_seen", sa.DateTime),
        sa.Column("created_at", sa.DateTime, server_default=sa.text("NOW()")),
    )

    op.create_table(
        "meetings",
        sa.Column("id", UUID(as_uuid=True), primary_key=True, server_default=sa.text("gen_random_uuid()")),
        sa.Column("user_id", UUID(as_uuid=True), sa.ForeignKey("users.id"), nullable=False),
        sa.Column("computer_id", UUID(as_uuid=True), sa.ForeignKey("computers.id"), nullable=True),
        sa.Column("title", sa.String(255)),
        sa.Column("recorded_at", sa.DateTime, nullable=False),
        sa.Column("duration_seconds", sa.Integer),
        sa.Column("local_video_path", sa.Text),
        sa.Column("status", sa.String(50), server_default="uploaded"),
        sa.Column("created_at", sa.DateTime, server_default=sa.text("NOW()")),
    )

    op.create_table(
        "transcripts",
        sa.Column("id", UUID(as_uuid=True), primary_key=True, server_default=sa.text("gen_random_uuid()")),
        sa.Column("meeting_id", UUID(as_uuid=True), sa.ForeignKey("meetings.id"), unique=True, nullable=False),
        sa.Column("full_text", sa.Text),
        sa.Column("language", sa.String(10), server_default="he"),
        sa.Column("segments", JSONB),
        sa.Column("created_at", sa.DateTime, server_default=sa.text("NOW()")),
    )

    op.create_table(
        "meeting_analyses",
        sa.Column("id", UUID(as_uuid=True), primary_key=True, server_default=sa.text("gen_random_uuid()")),
        sa.Column("meeting_id", UUID(as_uuid=True), sa.ForeignKey("meetings.id"), unique=True, nullable=False),
        sa.Column("summary", sa.Text),
        sa.Column("key_topics", JSONB),
        sa.Column("action_items", JSONB),
        sa.Column("questions", JSONB),
        sa.Column("keywords", JSONB),
        sa.Column("sentiment_timeline", JSONB),
        sa.Column("speaker_stats", JSONB),
        sa.Column("sales_intelligence", JSONB),
        sa.Column("created_at", sa.DateTime, server_default=sa.text("NOW()")),
    )

    op.create_table(
        "usage_logs",
        sa.Column("id", UUID(as_uuid=True), primary_key=True, server_default=sa.text("gen_random_uuid()")),
        sa.Column("user_id", UUID(as_uuid=True), sa.ForeignKey("users.id"), nullable=False),
        sa.Column("meeting_id", UUID(as_uuid=True), sa.ForeignKey("meetings.id"), nullable=True),
        sa.Column("duration_seconds", sa.Integer),
        sa.Column("month", sa.String(7)),
        sa.Column("created_at", sa.DateTime, server_default=sa.text("NOW()")),
    )

    # Seed default plans
    op.execute("""
        INSERT INTO plans (id, name, max_meetings_per_month, max_hours_per_month, price_monthly, grow_plan_id) VALUES
        (gen_random_uuid(), 'Free', 5, 2, 0.00, NULL),
        (gen_random_uuid(), 'Starter', 30, 15, 29.00, NULL),
        (gen_random_uuid(), 'Pro', 100, 50, 79.00, NULL),
        (gen_random_uuid(), 'Enterprise', NULL, NULL, 199.00, NULL)
    """)


def downgrade() -> None:
    op.drop_table("usage_logs")
    op.drop_table("meeting_analyses")
    op.drop_table("transcripts")
    op.drop_table("meetings")
    op.drop_table("computers")
    op.drop_table("users")
    op.drop_table("plans")
