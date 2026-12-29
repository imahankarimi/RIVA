"""Alembic migration: email delivery log.

Adds the table used to make Welcome Email delivery idempotent.
Revision id is deliberately short and fixed so it does not collide with the
random hex ids Alembic normally generates.
"""
from alembic import op
import sqlalchemy as sa

revision = "e1a4c7d9b220"
down_revision = "f72a81e5d6c3"


def upgrade():
    op.create_table(
        "email_deliveries",
        sa.Column("id", sa.String(36), primary_key=True),
        sa.Column(
            "user_id",
            sa.String(36),
            sa.ForeignKey("users.id", ondelete="CASCADE"),
            nullable=False,
        ),
        sa.Column("email_type", sa.String(32), nullable=False),
        sa.Column("status", sa.String(16), nullable=False),
        sa.Column("provider", sa.String(24), nullable=False),
        sa.Column("provider_message_id", sa.String(128), nullable=True),
        sa.Column("error", sa.String(200), nullable=True),
        sa.Column("recipient_domain", sa.String(255), nullable=True),
        sa.Column("created_at", sa.DateTime(), nullable=False),
        sa.Column("sent_at", sa.DateTime(), nullable=True),
        sa.UniqueConstraint(
            "user_id", "email_type", name="uq_email_deliveries_user_type"
        ),
    )
    op.create_index(
        "ix_email_deliveries_user_id", "email_deliveries", ["user_id"]
    )


def downgrade():
    op.drop_index("ix_email_deliveries_user_id", table_name="email_deliveries")
    op.drop_table("email_deliveries")
