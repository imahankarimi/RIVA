"""Email delivery log — stores what was sent, for idempotency and support.

One row per (user_id, email_type). The unique constraint is what makes the
Welcome Email send-once even if a signup is retried or a job is replayed.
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

    status: Mapped[str] = mapped_column(String(16), nullable=False, default="pending")
    # pending | accepted | failed

    provider: Mapped[str] = mapped_column(String(24), nullable=False, default="resend")

    provider_message_id: Mapped[str | None] = mapped_column(String(128), nullable=True)
    error: Mapped[str | None] = mapped_column(String(200), nullable=True)

    recipient_domain: Mapped[str | None] = mapped_column(String(255), nullable=True)

    created_at: Mapped[datetime] = mapped_column(
        DateTime, default=datetime.utcnow, nullable=False
    )
    sent_at: Mapped[datetime | None] = mapped_column(DateTime, nullable=True)

    __table_args__ = (
        UniqueConstraint("user_id", "email_type", name="uq_email_deliveries_user_type"),
        Index("ix_email_deliveries_user_id", "user_id"),
    )
