"""Resend webhook signature verification and event handling.

Resend signs webhooks with Svix: headers `svix-id`, `svix-timestamp`,
`svix-signature`, and the signing secret is `whsec_<base64>`.

Verification is implemented here directly (HMAC-SHA256) so no extra
dependency is needed. Not configured -> verification always fails closed.
"""

from __future__ import annotations

import base64
import hashlib
import hmac
import json
import logging
import os
import time

logger = logging.getLogger(__name__)

MAX_CLOCK_SKEW_SECONDS = 300
MAX_WEBHOOK_BODY_BYTES = 1024 * 1024

# Events we care about from Resend.
TRACKED_EVENTS = {
    "email.sent",
    "email.delivered",
    "email.delivery_delayed",
    "email.bounced",
    "email.complained",
    "email.failed",
}


def _secret_bytes() -> bytes | None:
    secret = os.getenv("RESEND_WEBHOOK_SECRET", "").strip()
    if not secret:
        return None
    if secret.startswith("whsec_"):
        secret = secret[len("whsec_"):]
    try:
        return base64.b64decode(secret, validate=True)
    except Exception:
        return None


def verify_signature(
    payload: bytes,
    svix_id: str | None,
    svix_timestamp: str | None,
    svix_signature: str | None,
) -> bool:
    """Verify a Resend/Svix webhook signature. Fails closed."""
    key = _secret_bytes()
    if not key or not svix_id or not svix_timestamp or not svix_signature:
        return False

    try:
        ts = int(svix_timestamp)
    except ValueError:
        return False
    if abs(time.time() - ts) > MAX_CLOCK_SKEW_SECONDS:
        return False

    signed = f"{svix_id}.{svix_timestamp}.".encode() + payload
    expected = base64.b64encode(
        hmac.new(key, signed, hashlib.sha256).digest()
    ).decode()

    # Header can carry multiple signatures: "v1,<b64> v1,<b64>"
    for part in svix_signature.split():
        version, _, candidate = part.partition(",")
        if version == "v1" and candidate and hmac.compare_digest(candidate, expected):
            return True
    return False


def _session_factory():
    """Indirection so tests can point webhook handling at their own engine."""
    from database import SessionLocal

    return SessionLocal()


STATUS_MAP = {
    "email.sent": "accepted",
    "email.delivered": "delivered",
    "email.delivery_delayed": "delayed",
    "email.bounced": "bounced",
    "email.complained": "complained",
    "email.failed": "failed",
}

# Webhooks can arrive out of order. An older acceptance/delay must never
# overwrite delivery or terminal failure. Complaint can follow delivery.
_ALLOWED_TRANSITIONS = {
    "pending": {"accepted", "delayed", "delivered", "bounced", "failed", "complained"},
    "accepted": {"delayed", "delivered", "bounced", "failed", "complained"},
    "delayed": {"delivered", "bounced", "failed", "complained"},
    "delivered": {"complained"},
    "bounced": {"complained"},
    "failed": {"complained"},
    "complained": set(),
}


def apply_status(row, event_type: str) -> bool:
    new_status = STATUS_MAP[event_type]
    if new_status not in _ALLOWED_TRANSITIONS.get(row.status, set()):
        return False
    row.status = new_status
    if new_status in {"bounced", "failed", "complained"}:
        row.error = f"webhook:{event_type}"
    return True


def reconcile_delivery_events(db, row) -> bool:
    """Attach known receipts, including ones received before API acceptance."""
    from email_delivery import EmailDeliveryEvent

    changed = False
    if not row.provider_message_id:
        return changed
    events = db.query(EmailDeliveryEvent).filter(
        EmailDeliveryEvent.provider_message_id == row.provider_message_id
    ).order_by(EmailDeliveryEvent.received_at, EmailDeliveryEvent.event_id).all()
    for receipt in events:
        # Never relink a receipt associated with another delivery.
        if receipt.delivery_id and receipt.delivery_id != row.id:
            continue
        receipt.delivery_id = row.id
        changed = apply_status(row, receipt.event_type) or changed
    return changed


def handle_event(event: dict, event_id: str | None = None) -> str:
    """Persist a minimal verified receipt; ignore duplicate/stale transitions.

    Unknown provider IDs may be legitimate messages not sent by RIVA, or
    a webhook racing acceptance. Store only opaque IDs and event type; no
    recipient, subject, body, raw token, or provider payload is retained.
    """
    from sqlalchemy.exc import IntegrityError
    from email_delivery import EmailDelivery, EmailDeliveryEvent

    event_type = event.get("type")
    if not isinstance(event_type, str) or event_type not in TRACKED_EVENTS:
        return "ignored"
    data = event.get("data")
    if not isinstance(data, dict):
        return "ignored"
    message_id = data.get("email_id") or data.get("id")
    if not isinstance(message_id, str) or not 0 < len(message_id) <= 128:
        return "ignored"
    if not isinstance(event_id, str) or not 0 < len(event_id) <= 128:
        return "ignored"
    db = _session_factory()
    try:
        # The unique event ID makes signed replays and concurrent callbacks
        # safe. Row locking serializes status updates for a known message.
        if db.get(EmailDeliveryEvent, event_id) is not None:
            return "duplicate"
        row = db.query(EmailDelivery).filter(
            EmailDelivery.provider_message_id == message_id,
            EmailDelivery.provider == "resend",
        ).with_for_update().first()
        receipt = EmailDeliveryEvent(
            event_id=event_id, provider_message_id=message_id,
            event_type=event_type, delivery_id=row.id if row else None,
        )
        db.add(receipt)
        db.flush()
        changed = reconcile_delivery_events(db, row) if row else False
        db.commit()
        return ("updated" if changed else "unchanged") if row else "unknown_message"
    except IntegrityError:
        db.rollback()
        # Only treat a unique-event race as duplicate. Other storage errors
        # need a retry rather than an incorrect 200 acknowledgement.
        return "duplicate" if db.get(EmailDeliveryEvent, event_id) is not None else "error"
    except Exception:
        db.rollback()
        logger.warning("webhook event handling failed type=%s", event_type)
        return "error"
    finally:
        db.close()


def parse_event(payload: bytes) -> dict | None:
    try:
        event = json.loads(payload.decode("utf-8"))
        return event if isinstance(event, dict) else None
    except Exception:
        return None
