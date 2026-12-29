"""Add private business planning workspaces."""
from alembic import op
import sqlalchemy as sa

revision = "c9dd413fa726"
down_revision = "b7e4c2a9f1d3"


def upgrade():
    op.create_table(
        "advisor_workspaces",
        sa.Column("business_id", sa.String(36), sa.ForeignKey("businesses.id", ondelete="CASCADE"), primary_key=True),
        sa.Column("user_id", sa.String(36), sa.ForeignKey("users.id", ondelete="CASCADE"), primary_key=True),
        sa.Column("revision", sa.Integer(), nullable=False),
        sa.Column("payload", sa.Text(), nullable=False),
    )


def downgrade():
    op.drop_table("advisor_workspaces")
