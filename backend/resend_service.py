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
    try:
        from email_validator import EmailNotValidError, validate_email

        validate_email(email.strip(), check_deliverability=False)
        return True
    except EmailNotValidError:
        return False
    except Exception:  # validator missing or malformed input
        return "@" in email and "." in email.split("@")[-1]


class ResendService:
    """Thin Resend API client. One instance per call is fine (cheap)."""

    def __init__(
        self,
        api_key: str | None = None,
        from_email: str | None = None,
        welcome_template_id: str | None = None,
    ):
        self.api_key = api_key if api_key is not None else os.getenv("RESEND_API_KEY", "")
        self.from_email = from_email or os.getenv("RESEND_FROM_EMAIL", DEFAULT_FROM_EMAIL)
        self.welcome_template_id = (
            welcome_template_id
            if welcome_template_id is not None
            else os.getenv("RESEND_WELCOME_TEMPLATE_ID", "")
        )

    # -- configuration -----------------------------------------------------

    def is_configured(self) -> bool:
        return bool(self.api_key and self.from_email)

    def is_welcome_configured(self) -> bool:
        return self.is_configured() and bool(self.welcome_template_id)

    # -- send --------------------------------------------------------------

    def send_welcome(self, to: str, variables: dict) -> SendResult:
        """Send the published Welcome Template to one recipient."""
        if not self.is_welcome_configured():
            return SendResult(ok=False, error="welcome_not_configured")
        if not is_valid_recipient(to):
            return SendResult(ok=False, error="invalid_recipient")

        payload = {
            "from": self.from_email,
            "to": [to],
            "template": {
                "id": self.welcome_template_id,
                "variables": variables,
            },
        }
        return self._post(payload)

    def send_html(self, to: str, subject: str, html: str, text: str | None = None) -> SendResult:
        """Send a plain transactional email (verification / password reset)."""
        if not self.is_configured():
            return SendResult(ok=False, error="not_configured")
        if not is_valid_recipient(to):
            return SendResult(ok=False, error="invalid_recipient")

        payload = {
            "from": self.from_email,
            "to": [to],
            "subject": subject,
            "html": html,
        }
        if text:
            payload["text"] = text
        return self._post(payload)

    # -- transport ---------------------------------------------------------

    def _post(self, payload: dict) -> SendResult:
        headers = {
            "Authorization": f"Bearer {self.api_key}",
            "Content-Type": "application/json",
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
                    return SendResult(ok=True, email_id=email_id, status_code=response.status_code)

                if response.status_code in RETRYABLE_STATUS:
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
    """Pull a short provider error code out of a Resend error body."""
    try:
        body = response.json()
        if isinstance(body, dict):
            name = body.get("name") or body.get("code")
            message = body.get("message")
            if name:
                return str(name)[:80]
            if message:
                return str(message)[:80]
    except Exception:
        pass
    return "error"


def get_resend_service() -> ResendService:
    return ResendService()
