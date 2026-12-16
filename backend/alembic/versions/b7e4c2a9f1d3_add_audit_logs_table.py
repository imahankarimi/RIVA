"""add audit_logs table

Revision ID: b7e4c2a9f1d3
Revises: d4e5f6a7b8c9
Create Date: 2026-11-26

The AuditLog model (backend/models.py) has existed for a long time, but no
migration ever created its table.  Production therefore raises
psycopg.errors.UndefinedTable ('relation "audit_logs" does not exist') on
every audited write — including POST /api/chat/confirm, which is the endpoint
the manual "Log a transaction" form uses.  The audit insert runs inside the
same transaction as the journal entry, so the missing table also aborts the
transaction itself and the user's manual transaction is never saved.

This migration creates the table with the exact schema declared by the
AuditLog model.  In environments where the table was already created
out-of-band by Base.metadata.create_all() (local development databases), it
reconciles any columns added to the model later instead of failing or
dropping existing audit rows.
"""

from typing import Sequence, Union

from alembic import op
import sqlalchemy as sa


# revision identifiers, used by Alembic.
revision: str = "b7e4c2a9f1d3"
down_revision: Union[str, Sequence[str], None] = "d4e5f6a7b8c9"
branch_labels: Union[str, Sequence[str], None] = None
depends_on: Union[str, Sequence[str], None] = None


# Columns that make up the model's definition.  Kept explicit (instead of
# importing models.AuditLog) so this migration stays correct even if the model
# changes in the future.
_REQUIRED_COLUMNS = {
    "id",
    "user_id",
    "business_id",
    "action",
    "resource_type",
    "resource_id",
    "timestamp",
}


def _create_audit_logs_table() -> None:
    op.create_table(
        "audit_logs",
        sa.Column("id", sa.String(length=36), nullable=False),
        sa.Column("user_id", sa.String(length=36), nullable=False),
        sa.Column("business_id", sa.String(length=36), nullable=True),
        sa.Column("action", sa.String(length=50), nullable=False),
        sa.Column("resource_type", sa.String(length=50), nullable=False),
        sa.Column("resource_id", sa.String(length=36), nullable=True),
        sa.Column("timestamp", sa.DateTime(), nullable=False),
        sa.Column("previous_value", sa.Text(), nullable=True),
        sa.Column("new_value", sa.Text(), nullable=True),
        # The model attribute is metadata_json; the database column is
        # "metadata" (metadata is reserved on declarative classes).
        sa.Column("metadata", sa.Text(), nullable=True),
        sa.ForeignKeyConstraint(["user_id"], ["users.id"]),
        sa.ForeignKeyConstraint(["business_id"], ["businesses.id"]),
        sa.PrimaryKeyConstraint("id"),
    )


def upgrade() -> None:
    bind = op.get_bind()
    inspector = sa.inspect(bind)

    if not inspector.has_table("audit_logs"):
        _create_audit_logs_table()
        return

    # The table may already exist in development databases that were bootstrapped
    # with Base.metadata.create_all() before this migration was added.  Never
    # drop it: reconcile the schema instead so existing audit rows are preserved.
    existing_columns = {
        column["name"] for column in inspector.get_columns("audit_logs")
    }
    missing_required = _REQUIRED_COLUMNS - existing_columns
    if missing_required:
        raise RuntimeError(
            "audit_logs already exists but is missing required column(s): "
            + ", ".join(sorted(missing_required))
            + ". Refusing to guess a schema for an existing audit table."
        )

    if "previous_value" not in existing_columns:
        op.add_column(
            "audit_logs", sa.Column("previous_value", sa.Text(), nullable=True)
        )
    if "new_value" not in existing_columns:
        op.add_column(
            "audit_logs", sa.Column("new_value", sa.Text(), nullable=True)
        )
    if "metadata" not in existing_columns:
        op.add_column(
            "audit_logs", sa.Column("metadata", sa.Text(), nullable=True)
        )


def downgrade() -> None:
    # Only run this on a database where this migration created the table.
    # Dropping it discards the append-only audit trail.
    bind = op.get_bind()
    if sa.inspect(bind).has_table("audit_logs"):
        op.drop_table("audit_logs")
