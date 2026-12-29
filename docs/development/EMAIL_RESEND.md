# Email — Resend integration

RIVA sends transactional email through [Resend](https://resend.com) from a
server-side client. No email credential ever reaches the frontend.

## Architecture

| File | Role |
|---|---|
| `backend/resend_service.py` | Resend HTTP client: template send, HTML send, retries on 429/5xx, timeouts, no secret logging |
| `backend/email_service.py` | The app-facing entry point: idempotent Welcome send + background wrapper |
| `backend/email_delivery.py` | `email_deliveries` table: one row per (user, email type) → send-once guarantee |
| `backend/resend_webhook.py` | Svix signature verification + delivery-status updates |
| `backend/email_provider.py` | Existing provider abstraction, now selects Resend when `RESEND_API_KEY` is set (covers verification + password-reset mail) |
| `backend/send_test_welcome.py` | Local-only CLI to send the published Welcome template to one address |

Trigger: `POST /api/auth/signup` queues `send_welcome_email_bg` as a FastAPI
`BackgroundTask` **after** the account is committed. A mail failure can never
roll back or delay registration.

Webhook: `POST /api/webhooks/resend`. Fails closed without
`RESEND_WEBHOOK_SECRET`.

## Environment variables

Set these in `backend/.env` locally and in the Render service environment for
production. Never commit them.

| Variable | Value | Required |
|---|---|---|
| `RESEND_API_KEY` | `re_...` from resend.com → API Keys | yes |
| `RESEND_FROM_EMAIL` | `RIVA <noreply@theriva.ir>` | yes (default matches) |
| `RESEND_WELCOME_TEMPLATE_ID` | the published template id, e.g. `tmpl_...` | yes for Welcome |
| `RESEND_WEBHOOK_SECRET` | `whsec_...` from resend.com → Webhooks | only for delivery tracking |
| `FRONTEND_BASE_URL` | `https://app.theriva.ir` in production | already used |

The sending domain `theriva.ir` must show **Verified** in resend.com → Domains
before the template will deliver.

## Welcome template variables

The published template receives exactly these:

| Variable | Example |
|---|---|
| `first_name` | `Mahan` (empty string when not collected) |
| `user_name` | `Mahan`, or `there` when empty |
| `business_name` | `Resend Test Co` |
| `email` | `mahan@example.com` |
| `app_url` | `https://app.theriva.ir` |
| `site_url` | `https://theriva.ir` |
| `year` | `2026` |

The template body is the HTML in `emails/riva-welcome.html` (replace
`first_name`/`business_name` greetings with `{{ first_name }}` etc. as needed).

## Remaining manual steps

1. **Resend API key** — resend.com → API Keys → create a sending key. Put it in
   `backend/.env` locally and in Render → Environment.
2. **Template id** — resend.com → Templates → open the published Welcome
   template → copy its id into `RESEND_WELCOME_TEMPLATE_ID` (local + Render).
3. **Webhook (optional)** — resend.com → Webhooks → add endpoint
   `https://api.theriva.ir/api/webhooks/resend`, subscribe to
   `email.sent`, `email.delivered`, `email.delivery_delayed`, `email.bounced`,
   `email.complained`, `email.failed`. Copy the signing secret into
   `RESEND_WEBHOOK_SECRET`.
4. **Apply the migration** in production:
   `cd backend && alembic upgrade head` (adds `email_deliveries`).
5. **Verify**:
   `cd backend && python send_test_welcome.py you@example.com`
   then confirm in Resend → Emails that the message reached **Delivered** and
   check the recipient inbox.

## Local test

```bash
cd backend
python send_test_welcome.py you@example.com
```

Accepted-by-Resend is not delivered. Confirm in the dashboard and the inbox.
