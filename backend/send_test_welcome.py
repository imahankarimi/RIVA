#!/usr/bin/env python
"""Send the published RIVA Welcome template to one address (local CLI only).

Usage:
    python send_test_welcome.py you@example.com
    python send_test_welcome.py you@example.com --first-name Mahan --business "Acme"

Reads RESEND_API_KEY, RESEND_FROM_EMAIL and RESEND_WELCOME_TEMPLATE_ID from
the environment / backend/.env. Never prints the key.

An accepted API response only means Resend queued the email. Confirm real
delivery in the Resend dashboard (Emails → search the recipient) and in the
recipient's inbox.
"""

import argparse
import os
import sys
from datetime import datetime, timezone

sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))

from dotenv import load_dotenv  # noqa: E402

load_dotenv()

from resend_service import get_resend_service, is_valid_recipient  # noqa: E402
from email_templates import APP_URL, trusted_origin  # noqa: E402


def main() -> int:
    parser = argparse.ArgumentParser(description="Send the RIVA Welcome test email")
    parser.add_argument("to", help="recipient email address")
    parser.add_argument("--first-name", default="", help="recipient first name")
    parser.add_argument("--business", default="", help="business name")
    args = parser.parse_args()

    if not is_valid_recipient(args.to):
        print("Invalid recipient address")
        return 2

    service = get_resend_service()
    if not service.is_configured():
        print("RESEND_API_KEY is not set. Add it to backend/.env and retry.")
        return 2
    if not service.welcome_template_id:
        print(
            "RESEND_WELCOME_TEMPLATE_ID is not set. Copy the published "
            "template id from resend.com -> Templates and retry."
        )
        return 2

    try:
        app_url = trusted_origin(os.getenv("FRONTEND_BASE_URL", APP_URL))
    except ValueError:
        print("Invalid FRONTEND_BASE_URL for email links")
        return 2

    variables = {
        "first_name": args.first_name,
        "user_name": args.first_name or "there",
        "business_name": args.business,
        "email": args.to,
        "app_url": app_url,
        "site_url": "https://theriva.ir",
        "year": datetime.now(timezone.utc).year,
    }

    print("Sending the existing published Welcome template to the chosen test recipient ...")
    result = service.send_welcome(args.to, variables)

    if result.ok:
        print(f"ACCEPTED by Resend. message id: {result.email_id}")
        print(
            "Next: open resend.com -> Emails and confirm this id shows "
            "'Delivered' (not just 'Sent'), then check the recipient inbox."
        )
        return 0

    print(f"NOT accepted. error: {result.error} (status {result.status_code})")
    return 1


if __name__ == "__main__":
    raise SystemExit(main())
