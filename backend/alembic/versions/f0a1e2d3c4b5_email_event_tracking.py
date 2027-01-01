"""Track distinct auth email attempts and minimal signed webhook receipts.

Only new email tables/columns are affected; existing Welcome records retain
one send-once account key. Production migration requires explicit approval.
"""
from alembic import op
import sqlalchemy as sa

revision = "f0a1e2d3c4b5"
down_revision = "e1a4c7d9b220"


def upgrade():
    with op.batch_alter_table("email_deliveries") as batch:
        batch.add_column(sa.Column("event_key", sa.String(64), nullable=False, server_default="account"))
        batch.drop_constraint("uq_email_deliveries_user_type", type_="unique")
        batch.create_unique_constraint("uq_email_deliveries_user_type_event", ["user_id", "email_type", "event_key"])
        batch.create_index("ix_email_deliveries_provider_message_id", ["provider_message_id"])
    op.create_table(
        "email_delivery_events",
        sa.Column("event_id", sa.String(128), primary_key=True),
        sa.Column("provider_message_id", sa.String(128), nullable=False),
        sa.Column("delivery_id", sa.String(36), sa.ForeignKey("email_deliveries.id", ondelete="CASCADE"), nullable=True),
        sa.Column("event_type", sa.String(32), nullable=False),
        sa.Column("received_at", sa.DateTime(), nullable=False),
    )
    op.create_index("ix_email_delivery_events_message_id", "email_delivery_events", ["provider_message_id"])


def downgrade():
    # Distinct repeated auth attempts cannot fit the old uniqueness constraint.
    # Fail safely rather than silently deleting email history on rollback.
    duplicates = op.get_bind().execute(sa.text("SELECT COUNT(*) FROM (SELECT user_id, email_type FROM email_deliveries GROUP BY user_id, email_type HAVING COUNT(*) > 1) AS conflicting_groups")).scalar()
    if duplicates:
        raise RuntimeError("Archive/reconcile duplicate auth delivery rows before downgrading email event tracking")
    op.drop_index("ix_email_delivery_events_message_id", table_name="email_delivery_events")
    op.drop_table("email_delivery_events")
    with op.batch_alter_table("email_deliveries") as batch:
        batch.drop_index("ix_email_deliveries_provider_message_id")
        batch.drop_constraint("uq_email_deliveries_user_type_event", type_="unique")
        batch.create_unique_constraint("uq_email_deliveries_user_type", ["user_id", "email_type"])
        batch.drop_column("event_key")
