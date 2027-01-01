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
from email_templates import APP_URL, trusted_origin
from resend_webhook import reconcile_delivery_events

logger = logging.getLogger(__name__)


def _recipient_domain(email: str) -> str | None:
    return email.split("@")[-1].lower() if email and "@" in email else None


def _app_url() -> str:
    return trusted_origin(os.getenv("FRONTEND_BASE_URL", APP_URL))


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


def _claim(db: Session, user_id: str, email_type: str, email: str, event_key: str = "account") -> EmailDelivery | None:
    """Insert a pending row. Returns None if this delivery already exists."""
    row = EmailDelivery(
        user_id=user_id,
        email_type=email_type,
        event_key=event_key,
        status="pending",
        provider="resend",
        recipient_domain=_recipient_domain(email),
    )
    db.add(row)
    try:
        db.commit()
    except IntegrityError:
        db.rollback()
        if db.query(EmailDelivery).filter_by(user_id=user_id, email_type=email_type, event_key=event_key).first() is not None:
            return None
        raise
    return row


def _finish(db: Session, row: EmailDelivery, result: SendResult) -> None:
    email_type = row.email_type
    try:
        row.status = "accepted" if result.ok else "failed"
        row.provider_message_id = result.email_id
        row.error = None if result.ok else (result.error or "error")
        row.sent_at = datetime.utcnow() if result.ok else None
        if result.ok:
            # A signed notification can beat the synchronous HTTP response.
            reconcile_delivery_events(db, row)
        db.commit()
    except Exception:
        db.rollback()
        logger.warning("email delivery log update failed type=%s", email_type)


def send_welcome_email(db: Session, user, business=None) -> SendResult:
    """Send the existing published Welcome template once per account."""
    try:
        service = get_resend_service()
        if not service.is_welcome_configured():
            logger.info("welcome email skipped: resend or template not configured")
            return SendResult(ok=False, error="welcome_not_configured")
        variables = welcome_variables(user, business)
        row = _claim(db, user.id, "welcome", user.email)
        if row is None:
            return SendResult(ok=False, error="already_sent")
        result = service.send_welcome(user.email, variables, idempotency_key=f"riva-mail/{row.id}")
        _finish(db, row, result)
        logger.log(logging.INFO if result.ok else logging.WARNING,
                   "welcome email result type=welcome accepted=%s error=%s", result.ok, result.error)
        return result
    except (ValueError, TypeError):
        db.rollback()
        return SendResult(ok=False, error="invalid_email_configuration")
    except Exception:
        db.rollback()
        logger.warning("welcome email processing failed")
        return SendResult(ok=False, error="delivery_log_error")


def send_tracked_html(db: Session, user_id: str, email_type: str, event_id: str, email: str, rendered) -> SendResult:
    """Send an auth email once for an existing, committed token record.

    This is not a generic event dispatcher: billing/security renderers remain
    inert until their actual, verified backend event sources are available.
    """
    if email_type not in {"verification", "password_reset"} or not event_id or len(event_id) > 64:
        return SendResult(ok=False, error="invalid_email_event")
    try:
        service = get_resend_service()
        if not service.is_configured():
            return SendResult(ok=False, error="not_configured")
        row = _claim(db, user_id, email_type, email, event_key=event_id)
        if row is None:
            return SendResult(ok=False, error="already_sent")
        result = service.send_html(email, rendered.subject, rendered.html, rendered.text,
                                   idempotency_key=f"riva-mail/{row.id}")
        _finish(db, row, result)
        logger.log(logging.INFO if result.ok else logging.WARNING,
                   "auth email result type=%s accepted=%s error=%s", email_type, result.ok, result.error)
        return result
    except Exception:
        db.rollback()
        logger.warning("auth email processing failed type=%s", email_type)
        return SendResult(ok=False, error="delivery_log_error")


def send_password_reset_email_bg(user_id: str, event_id: str, email: str, raw_token: str, base_url: str) -> None:
    """Run provider I/O after the generic response, without logging secrets."""
    try:
        from email_provider import send_password_reset_email
        db = _session_factory()
        try:
            send_password_reset_email(email, raw_token, base_url, delivery_db=db, user_id=user_id, event_id=event_id)
        finally:
            db.close()
    except Exception:
        logger.warning("password reset email background delivery failed")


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
        logger.warning("welcome email background task failed")
