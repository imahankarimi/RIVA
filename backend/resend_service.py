"""Resend delivery client (server-side only).

Two jobs:
- send the published Welcome Template (template id + variables)
- send plain transactional HTML (verification / password reset)

The API key is read from the environment and is never logged or returned.
Failures are returned as a result object, never raised, so a mail problem can
never break a registration.
"""

from __future__ import annotations

import logging
import os
import time
import re
import uuid
from dataclasses import dataclass

import httpx

logger = logging.getLogger(__name__)

RESEND_API_URL = "https://api.resend.com/emails"
DEFAULT_FROM_EMAIL = "RIVA <noreply@theriva.ir>"
TIMEOUT_SECONDS = 10.0
MAX_ATTEMPTS = 3
RETRY_BACKOFF_SECONDS = (0.5, 1.5)
RETRYABLE_STATUS = {429, 500, 502, 503, 504}


@dataclass
class SendResult:
    ok: bool
    email_id: str | None = None
    error: str | None = None
    retryable: bool = False
    status_code: int | None = None


def is_valid_recipient(email: str) -> bool:
    """Validate a recipient address before calling the provider."""
    if not email or not isinstance(email, str):
        return False
    if any(ord(c) < 32 or ord(c) == 127 for c in email):
        return False
    try:
        from email_validator import validate_email
        validate_email(email.strip(), check_deliverability=False)
        return True
    except Exception:
        # email-validator is a required dependency. Never fall back to a lax
        # address heuristic if validation is unavailable.
        return False


class ResendService:
    """Thin Resend API client. One instance per call is fine (cheap)."""

    def __init__(
        self,
        api_key: str | None = None,
        from_email: str | None = None,
        welcome_template_id: str | None = None,
        reply_to: str | None = None,
    ):
        self.api_key = api_key if api_key is not None else os.getenv("RESEND_API_KEY", "")
        self.from_email = from_email or os.getenv("RESEND_FROM_EMAIL", DEFAULT_FROM_EMAIL)
        self.welcome_template_id = (
            welcome_template_id
            if welcome_template_id is not None
            else os.getenv("RESEND_WELCOME_TEMPLATE_ID", "")
        )
        # Only enable the separately verified support mailbox when explicitly
        # configured by the operator. No unverified/invented Reply-To address.
        configured_reply = reply_to if reply_to is not None else os.getenv("RESEND_REPLY_TO_EMAIL", "")
        self.reply_to = "support@theriva.ir" if configured_reply.strip().lower() == "support@theriva.ir" else None

    # -- configuration -----------------------------------------------------

    def is_configured(self) -> bool:
        return bool(self.api_key and self.from_email)

    def is_welcome_configured(self) -> bool:
        return self.is_configured() and bool(self.welcome_template_id)

    # -- send --------------------------------------------------------------

    def send_welcome(self, to: str, variables: dict, *, idempotency_key: str | None = None) -> SendResult:
        """Send the published Welcome Template to one recipient."""
        if not self.is_welcome_configured():
            return SendResult(ok=False, error="welcome_not_configured")
        if not is_valid_recipient(to):
            return SendResult(ok=False, error="invalid_recipient")

        payload = {
            "from": self.from_email,
            "to": [to.strip()],
            "template": {
                "id": self.welcome_template_id,
                "variables": variables,
            },
        }
        return self._post(payload, idempotency_key=idempotency_key)

    def send_html(self, to: str, subject: str, html: str, text: str | None = None, *, idempotency_key: str | None = None) -> SendResult:
        """Send a plain transactional email (verification / password reset)."""
        if not self.is_configured():
            return SendResult(ok=False, error="not_configured")
        if not is_valid_recipient(to):
            return SendResult(ok=False, error="invalid_recipient")

        payload = {
            "from": self.from_email,
            "to": [to.strip()],
            "subject": subject,
            "html": html,
        }
        if text:
            payload["text"] = text
        return self._post(payload, idempotency_key=idempotency_key)

    # -- transport ---------------------------------------------------------

    def _post(self, payload: dict, *, idempotency_key: str | None = None) -> SendResult:
        key = idempotency_key or f"riva-mail/{uuid.uuid4()}"
        if not re.fullmatch(r"[A-Za-z0-9_./-]{1,256}", key):
            return SendResult(ok=False, error="invalid_idempotency_key")
        if self.reply_to:
            payload["reply_to"] = self.reply_to
        headers = {
            "Authorization": f"Bearer {self.api_key}",
            "Content-Type": "application/json",
            # Keep this stable across timeout / 429 / 5xx retries.
            "Idempotency-Key": key,
        }

        last: SendResult = SendResult(ok=False, error="unknown")
        for attempt in range(MAX_ATTEMPTS):
            try:
                response = httpx.post(
                    RESEND_API_URL,
                    json=payload,
                    headers=headers,
                    timeout=TIMEOUT_SECONDS,
                )
            except httpx.TimeoutException:
                last = SendResult(ok=False, error="timeout", retryable=True)
            except httpx.HTTPError as exc:
                # Transport problem; never include headers/URL query in the log.
                last = SendResult(ok=False, error=f"transport:{type(exc).__name__}", retryable=True)
            else:
                if response.status_code in (200, 201, 202):
                    email_id = None
                    try:
                        email_id = response.json().get("id")
                    except Exception:
                        pass
                    if isinstance(email_id, str) and 0 < len(email_id) <= 128:
                        return SendResult(ok=True, email_id=email_id, status_code=response.status_code)
                    # Ambiguous acceptance: retry only under the same key.
                    last = SendResult(ok=False, error="invalid_provider_response", retryable=True, status_code=response.status_code)

                elif response.status_code in RETRYABLE_STATUS or (
                    response.status_code == 409 and _short_error(response) == "concurrent_idempotent_requests"
                ):
                    last = SendResult(
                        ok=False,
                        error=f"http_{response.status_code}",
                        retryable=True,
                        status_code=response.status_code,
                    )
                else:
                    # e.g. 401 bad key, 403 domain not verified, 422 bad payload.
                    # Body is a provider error code, safe to keep; no secrets.
                    detail = _short_error(response)
                    return SendResult(
                        ok=False,
                        error=f"http_{response.status_code}:{detail}",
                        retryable=False,
                        status_code=response.status_code,
                    )

            if attempt < MAX_ATTEMPTS - 1:
                time.sleep(RETRY_BACKOFF_SECONDS[min(attempt, len(RETRY_BACKOFF_SECONDS) - 1)])

        return last


def _short_error(response: httpx.Response) -> str:
    """Use only known provider codes; never persist response prose/PII."""
    known = {"validation_error", "invalid_api_key", "missing_api_key", "restricted_api_key", "rate_limit_exceeded", "invalid_idempotency_key", "invalid_access", "not_found", "internal_server_error", "daily_quota_exceeded", "monthly_quota_exceeded", "concurrent_idempotent_requests", "invalid_idempotent_request"}
    try:
        body = response.json()
        if isinstance(body, dict):
            for code in (body.get("name"), body.get("code")):
                if isinstance(code, str) and code in known:
                    return code
    except Exception:
        pass
    return "provider_error"


def get_resend_service() -> ResendService:
    return ResendService()
