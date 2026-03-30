"""Add meeting_templates table with seed data

Revision ID: 005
Revises: 004
Create Date: 2026-03-18

"""
from typing import Sequence, Union

from alembic import op
import sqlalchemy as sa
from sqlalchemy.dialects.postgresql import UUID

revision: str = "005"
down_revision: Union[str, None] = "004"
branch_labels: Union[str, Sequence[str], None] = None
depends_on: Union[str, Sequence[str], None] = None


def upgrade() -> None:
    # Create meeting_templates table
    op.create_table(
        "meeting_templates",
        sa.Column("id", UUID(as_uuid=True), primary_key=True, server_default=sa.text("gen_random_uuid()")),
        sa.Column("name", sa.String(255), nullable=False),
        sa.Column("description", sa.Text, nullable=True),
        sa.Column("prompt_additions", sa.Text, nullable=True),
        sa.Column("organization_id", UUID(as_uuid=True), sa.ForeignKey("organizations.id"), nullable=True),
        sa.Column("is_default", sa.Boolean, server_default=sa.text("false")),
        sa.Column("created_at", sa.DateTime, server_default=sa.text("NOW()")),
    )

    op.create_index("ix_meeting_templates_org_id", "meeting_templates", ["organization_id"])

    # Insert default seed templates
    op.execute("""
        INSERT INTO meeting_templates (id, name, description, prompt_additions, is_default) VALUES
        (gen_random_uuid(), 'Standup', 'Daily standup / sync meeting', 'Focus on: what was done yesterday, what is planned for today, and any blockers. Keep the summary concise with bullet points per person.', true),
        (gen_random_uuid(), 'Sprint Review', 'Sprint review / demo meeting', 'Focus on: features demonstrated, stakeholder feedback, sprint metrics, and items accepted or rejected. Summarize by feature and include any follow-up action items.', true),
        (gen_random_uuid(), 'Client Call', 'External client or partner meeting', 'Focus on: client requirements, commitments made, open questions, and next steps. Clearly separate what was agreed upon from what needs follow-up. Flag any risks or concerns raised.', true),
        (gen_random_uuid(), 'Interview', 'Candidate interview session', 'Focus on: questions asked, candidate responses and strengths, areas of concern, and overall assessment. Maintain a neutral and professional tone. Do not include any discriminatory observations.', true)
    """)


def downgrade() -> None:
    op.drop_table("meeting_templates")
