"""Email delivery log — stores what was sent, for idempotency and support.

One row per (user_id, email_type, event_key): welcome uses the fixed
account event, verification/reset use an existing token record ID. No raw
token, email address, provider payload or message body is stored.
"""

import uuid
from datetime import datetime

from sqlalchemy import DateTime, ForeignKey, Index, String, Text, UniqueConstraint
from sqlalchemy.orm import Mapped, mapped_column

from database import Base


class EmailDelivery(Base):
    __tablename__ = "email_deliveries"

    id: Mapped[str] = mapped_column(
        String(36),
        primary_key=True,
        default=lambda: str(uuid.uuid4()),
    )

    user_id: Mapped[str] = mapped_column(
        ForeignKey("users.id", ondelete="CASCADE"),
        nullable=False,
    )

    # welcome | verification | password_reset | security | payment
    email_type: Mapped[str] = mapped_column(String(32), nullable=False)

    event_key: Mapped[str] = mapped_column(String(64), nullable=False, default="account", server_default="account")

    status: Mapped[str] = mapped_column(String(16), nullable=False, default="pending")
    # pending | accepted | delayed | delivered | bounced | complained | failed

    provider: Mapped[str] = mapped_column(String(24), nullable=False, default="resend")

    provider_message_id: Mapped[str | None] = mapped_column(String(128), nullable=True)
    error: Mapped[str | None] = mapped_column(String(200), nullable=True)

    recipient_domain: Mapped[str | None] = mapped_column(String(255), nullable=True)

    created_at: Mapped[datetime] = mapped_column(
        DateTime, default=datetime.utcnow, nullable=False
    )
    sent_at: Mapped[datetime | None] = mapped_column(DateTime, nullable=True)

    __table_args__ = (
        UniqueConstraint("user_id", "email_type", "event_key", name="uq_email_deliveries_user_type_event"),
        Index("ix_email_deliveries_provider_message_id", "provider_message_id"),
        Index("ix_email_deliveries_user_id", "user_id"),
    )


class EmailDeliveryEvent(Base):
    """Minimal verified webhook receipt; event processing is replay-safe.

    Unknown messages are recorded without recipient data so an event racing
    the API acceptance can be reconciled after its delivery row is updated.
    """
    __tablename__ = "email_delivery_events"

    event_id: Mapped[str] = mapped_column(String(128), primary_key=True)
    provider_message_id: Mapped[str] = mapped_column(String(128), nullable=False)
    delivery_id: Mapped[str | None] = mapped_column(ForeignKey("email_deliveries.id", ondelete="CASCADE"), nullable=True)
    event_type: Mapped[str] = mapped_column(String(32), nullable=False)
    received_at: Mapped[datetime] = mapped_column(DateTime, nullable=False, default=datetime.utcnow)
    __table_args__ = (Index("ix_email_delivery_events_message_id", "provider_message_id"),)
