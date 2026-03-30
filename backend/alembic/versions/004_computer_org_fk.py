"""Add organization_id to computers"""
revision = "004"
down_revision = "003"

from alembic import op
import sqlalchemy as sa
from sqlalchemy.dialects import postgresql


def upgrade():
    op.add_column("computers", sa.Column("organization_id", postgresql.UUID(as_uuid=True), sa.ForeignKey("organizations.id"), nullable=True))


def downgrade():
    op.drop_column("computers", "organization_id")
