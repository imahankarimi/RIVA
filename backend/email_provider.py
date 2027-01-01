"""Email delivery for verification and password reset.

Phase 2B requirements:
- Production-ready provider abstraction
- Environment-based configuration
- Safe fallback when unconfigured
- Never falsely claim delivery succeeded
- Never mark accounts verified due to delivery failure
"""

import os
from abc import ABC, abstractmethod
from dataclasses import dataclass


@dataclass
class EmailMessage:
    """Email message to send."""
    to: str
    subject: str
    text_body: str
    html_body: str | None = None


class EmailProvider(ABC):
    """Abstract email provider."""

    @abstractmethod
    def send(self, message: EmailMessage) -> bool:
        """Send an email message.

        Returns:
            True if sent successfully, False otherwise.

        Never raises - provider errors are caught and returned as False.
        """
        pass

    @abstractmethod
    def is_configured(self) -> bool:
        """Check if provider is properly configured."""
        pass


class ConsoleEmailProvider(EmailProvider):
    """Development provider that prints emails to console.

    ONLY for development/testing. Never use in production.
    """

    def send(self, message: EmailMessage) -> bool:
        # Development stub: do not log recipient data, raw action tokens, or HTML.
        # Tests obtain tokens explicitly from test fixtures; this never sends mail.
        print("EMAIL (console-only simulation, not sent)")
        return True

    def is_configured(self) -> bool:
        return True


class SendGridEmailProvider(EmailProvider):
    """SendGrid email provider (production-ready)."""

    def __init__(self):
        self.api_key = os.getenv("SENDGRID_API_KEY")
        self.from_email = os.getenv("SENDGRID_FROM_EMAIL", "noreply@riva.ai")

    def send(self, message: EmailMessage) -> bool:
        if not self.is_configured():
            return False

        try:
            # Import sendgrid only when actually configured
            from sendgrid import SendGridAPIClient
            from sendgrid.helpers.mail import Mail

            mail = Mail(
                from_email=self.from_email,
                to_emails=message.to,
                subject=message.subject,
                plain_text_content=message.text_body,
                html_content=message.html_body,
            )

            sg = SendGridAPIClient(self.api_key)
            response = sg.send(mail)
            return response.status_code in (200, 201, 202)
        except Exception as e:
            # Log but don't crash - email failure is not a server error
            print(f"SendGrid delivery failed: {type(e).__name__}")
            return False

    def is_configured(self) -> bool:
        return bool(self.api_key and self.from_email)


class SMTPEmailProvider(EmailProvider):
    """SMTP email provider (generic, works with any SMTP server)."""

    def __init__(self):
        self.host = os.getenv("SMTP_HOST")
        self.port = int(os.getenv("SMTP_PORT", "587"))
        self.username = os.getenv("SMTP_USERNAME")
        self.password = os.getenv("SMTP_PASSWORD")
        self.from_email = os.getenv("SMTP_FROM_EMAIL", "noreply@riva.ai")
        self.use_tls = os.getenv("SMTP_USE_TLS", "true").lower() == "true"

    def send(self, message: EmailMessage) -> bool:
        if not self.is_configured():
            return False

        try:
            import smtplib
            from email.mime.multipart import MIMEMultipart
            from email.mime.text import MIMEText

            msg = MIMEMultipart('alternative')
            msg['Subject'] = message.subject
            msg['From'] = self.from_email
            msg['To'] = message.to

            msg.attach(MIMEText(message.text_body, 'plain'))
            if message.html_body:
                msg.attach(MIMEText(message.html_body, 'html'))

            with smtplib.SMTP(self.host, self.port, timeout=10) as server:
                if self.use_tls:
                    server.starttls()
                if self.username and self.password:
                    server.login(self.username, self.password)
                server.send_message(msg)
                return True
        except Exception as e:
            print(f"SMTP delivery failed: {type(e).__name__}")
            return False

    def is_configured(self) -> bool:
        return bool(self.host and self.port and self.from_email)


class ResendEmailProvider(EmailProvider):
    """Resend email provider (production). Uses the shared ResendService."""

    def __init__(self):
        self.from_email = os.getenv("RESEND_FROM_EMAIL", "RIVA <noreply@theriva.ir>")

    def send(self, message: EmailMessage) -> bool:
        if not self.is_configured():
            return False
        try:
            from resend_service import get_resend_service

            result = get_resend_service().send_html(
                to=message.to,
                subject=message.subject,
                html=message.html_body or message.text_body,
                text=message.text_body,
            )
            return result.ok
        except Exception as e:  # never raise out of a send
            print(f"Resend delivery failed: {type(e).__name__}")
            return False

    def is_configured(self) -> bool:
        return bool(os.getenv("RESEND_API_KEY") and self.from_email)


class NullEmailProvider(EmailProvider):
    """Provider that does nothing - for when email is not configured.

    Always returns False so callers know delivery did not happen.
    """

    def send(self, message: EmailMessage) -> bool:
        return False

    def is_configured(self) -> bool:
        return False


def get_email_provider() -> EmailProvider:
    """Get the configured email provider.

    Provider selection (first match wins):
    1. RESEND_API_KEY set → Resend
    2. SENDGRID_API_KEY set → SendGrid
    3. SMTP_HOST set → SMTP
    4. DEVELOPMENT=true → Console (dev only)
    5. Otherwise → Null (logs warning, returns False on send)

    Returns:
        Configured provider or NullEmailProvider
    """
    if os.getenv("RESEND_API_KEY"):
        return ResendEmailProvider()

    if os.getenv("SENDGRID_API_KEY"):
        return SendGridEmailProvider()

    if os.getenv("SMTP_HOST"):
        return SMTPEmailProvider()

    # Console provider ONLY in explicit development mode
    if os.getenv("DEVELOPMENT", "false").lower() == "true":
        print("⚠️  Using ConsoleEmailProvider (development mode)")
        return ConsoleEmailProvider()

    # Production with no provider configured
    print("⚠️  No email provider configured - verification/reset emails will not be sent")
    return NullEmailProvider()


# Module-level singleton
_provider: EmailProvider | None = None


def get_provider() -> EmailProvider:
    """Get the active email provider (cached)."""
    global _provider
    if _provider is None:
        _provider = get_email_provider()
    return _provider


def _send_rendered(email: str, rendered, *, delivery_db=None, user_id=None, event_id=None, email_type=None) -> bool:
    """Use the configured legacy provider, or the tracked Resend event path."""
    provider = get_provider()
    if isinstance(provider, ResendEmailProvider) and delivery_db is not None and user_id and event_id and email_type:
        from email_service import send_tracked_html
        return send_tracked_html(delivery_db, user_id, email_type, event_id, email, rendered).ok
    return provider.send(EmailMessage(email, rendered.subject, rendered.text, rendered.html))


def send_verification_email(email: str, token: str, base_url: str, *, delivery_db=None, user_id=None, event_id=None, language="en") -> bool:
    """Render and send a single-use verification link; reject invalid origins."""
    from email_templates import verification_email
    try:
        rendered = verification_email(base_url, token, language)
    except (ValueError, TypeError):
        return False
    return _send_rendered(email, rendered, delivery_db=delivery_db, user_id=user_id, event_id=event_id, email_type="verification")


def send_password_reset_email(email: str, token: str, base_url: str, *, delivery_db=None, user_id=None, event_id=None, language="en") -> bool:
    """Render and send a single-use reset link; reject invalid origins."""
    from email_templates import password_reset_email
    try:
        rendered = password_reset_email(base_url, token, language)
    except (ValueError, TypeError):
        return False
    return _send_rendered(email, rendered, delivery_db=delivery_db, user_id=user_id, event_id=event_id, email_type="password_reset")


def is_email_configured() -> bool:
    """Check if email delivery is configured.

    Use this to determine whether to show email-dependent features in UI.
    """
    return get_provider().is_configured()
