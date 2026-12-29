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
        return base64.b64decode(secret)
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
        _, _, candidate = part.partition(",")
        if candidate and hmac.compare_digest(candidate, expected):
            return True
    return False


def _session_factory():
    """Indirection so tests can point webhook handling at their own engine."""
    from database import SessionLocal

    return SessionLocal()


def handle_event(event: dict) -> str:
    """Apply one verified webhook event. Returns an action string.

    Only updates the delivery log when the provider message id matches a row
    we stored. Duplicate events are safe: the update is idempotent.
    """
    from email_delivery import EmailDelivery

    event_type = event.get("type") or ""
    if event_type not in TRACKED_EVENTS:
        return "ignored"

    data = event.get("data") or {}
    message_id = data.get("email_id") or data.get("id")
    if not message_id:
        return "ignored"

    status_map = {
        "email.sent": "accepted",
        "email.delivered": "delivered",
        "email.delivery_delayed": "delayed",
        "email.bounced": "bounced",
        "email.complained": "complained",
        "email.failed": "failed",
    }
    new_status = status_map[event_type]

    db = _session_factory()
    try:
        row = (
            db.query(EmailDelivery)
            .filter(EmailDelivery.provider_message_id == message_id)
            .first()
        )
        if not row:
            return "unknown_message"
        if row.status == new_status:
            return "duplicate"
        row.status = new_status
        if new_status == "bounced" or new_status == "failed":
            row.error = f"webhook:{event_type}"
        db.commit()
        return "updated"
    except Exception:
        db.rollback()
        logger.exception("webhook event handling failed type=%s", event_type)
        return "error"
    finally:
        db.close()


def parse_event(payload: bytes) -> dict | None:
    try:
        event = json.loads(payload.decode("utf-8"))
        return event if isinstance(event, dict) else None
    except Exception:
        return None
