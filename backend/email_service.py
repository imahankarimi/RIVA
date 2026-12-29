"""Email service — the one entry point the app uses to send mail.

Design:
- Welcome Email uses the published Resend template (RESEND_WELCOME_TEMPLATE_ID).
- Delivery is recorded in `email_deliveries` keyed by (user_id, email_type), so
  the Welcome Email is sent once per account, no matter how often signup retries.
- Nothing here raises: a mail failure must never break registration.
"""

from __future__ import annotations

import logging
import os
from datetime import datetime

from sqlalchemy.exc import IntegrityError
from sqlalchemy.orm import Session

from email_delivery import EmailDelivery
from resend_service import SendResult, get_resend_service

logger = logging.getLogger(__name__)


def _recipient_domain(email: str) -> str | None:
    return email.split("@")[-1].lower() if email and "@" in email else None


def _app_url() -> str:
    return os.getenv("FRONTEND_BASE_URL", "https://app.theriva.ir").rstrip("/")


def welcome_variables(user, business) -> dict:
    """Variables the published Welcome template can reference.

    Keep this list documented and stable — the Resend template must use
    exactly these names.
    """
    name = (user.first_name or "").strip()
    return {
        "first_name": name,
        "user_name": name or "there",
        "business_name": (business.name if business else "") or "",
        "email": user.email,
        "app_url": _app_url(),
        "site_url": "https://theriva.ir",
        "year": datetime.utcnow().year,
    }


def _claim(db: Session, user_id: str, email_type: str, email: str) -> EmailDelivery | None:
    """Insert a pending row. Returns None if this delivery already exists."""
    row = EmailDelivery(
        user_id=user_id,
        email_type=email_type,
        status="pending",
        provider="resend",
        recipient_domain=_recipient_domain(email),
    )
    db.add(row)
    try:
        db.commit()
    except IntegrityError:
        db.rollback()
        return None
    return row


def _finish(db: Session, row: EmailDelivery, result: SendResult) -> None:
    row.status = "accepted" if result.ok else "failed"
    row.provider_message_id = result.email_id
    row.error = None if result.ok else (result.error or "error")
    row.sent_at = datetime.utcnow() if result.ok else None
    try:
        db.commit()
    except Exception:
        db.rollback()
        logger.warning("email delivery log update failed type=%s", row.email_type)


def send_welcome_email(db: Session, user, business=None) -> SendResult:
    """Send the Welcome Email once for this account.

    Returns the SendResult. Never raises.
    """
    service = get_resend_service()
    if not service.is_welcome_configured():
        logger.info("welcome email skipped: resend or template not configured")
        return SendResult(ok=False, error="welcome_not_configured")

    row = _claim(db, user.id, "welcome", user.email)
    if row is None:
        # Already sent (or already attempted) for this account.
        return SendResult(ok=False, error="already_sent")

    result = service.send_welcome(user.email, welcome_variables(user, business))
    _finish(db, row, result)
    if result.ok:
        logger.info(
            "welcome email accepted user_id=%s message_id=%s", user.id, result.email_id
        )
    else:
        logger.warning(
            "welcome email failed user_id=%s error=%s", user.id, result.error
        )
    return result


def _session_factory():
    """Indirection so tests can point background work at their own engine."""
    from database import SessionLocal

    return SessionLocal()


def send_welcome_email_bg(user_id: str, business_id: str | None = None) -> None:
    """Background-task wrapper: opens its own session, swallows all errors."""
    try:
        from models import Business, User

        db = _session_factory()
        try:
            user = db.query(User).filter(User.id == user_id).first()
            if not user:
                return
            business = (
                db.query(Business).filter(Business.id == business_id).first()
                if business_id
                else None
            )
            send_welcome_email(db, user, business)
        finally:
            db.close()
    except Exception:
        logger.exception("welcome email background task failed user_id=%s", user_id)
