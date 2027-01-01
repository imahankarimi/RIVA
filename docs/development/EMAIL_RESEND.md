# RIVA transactional email — Resend integration and review

**Status: local implementation and offline verification.** The current repository contains the server-side Resend integration and the Welcome HTML source. It does not provide authorized access to the Resend account, the exact production template identifier or the delivered MIME/phone rendering. The existing template ID and variables remain unchanged in code. The corrected HTML is ready for **review and replacement of that same published template** after its asset URLs and the actual template have been inspected. No email was sent, no real provider/DNS configuration changed, and no production migration was run.

## Architecture and verified product boundaries

| File | Role |
|---|---|
| `backend/resend_service.py` | Existing server-side Resend client; template/HTML sends, stable idempotency header across retries, timeouts, redacted error codes; optional verified Reply-To. |
| `backend/email_service.py` | Welcome once per account after signup; tracked Resend verification/reset delivery once per committed token record; safe post-response reset provider I/O. |
| `backend/email_templates.py` | Pure table-based, responsive HTML + plain text + subject/preheader renderers, EN/FA selectable, trusted-origin links, HTML-escaped values. No delivery side effects. |
| `emails/riva-welcome.html` | Complete replacement HTML for the **existing** Welcome template, preserving its original light composition and copy; not automatically published. |
| `frontend/public/brand/riva-email-logo-{light,dark}.png` | Exact official PNG artwork composited on its intended white/navy backing; no redraw, recoloring, stretch, crop, or substitution. |
| `backend/email_provider.py` | Existing Resend/legacy provider abstraction. Resend uses tracked edge when supplied a committed auth event; console is explicitly a development simulation without token logging. |
| `backend/email_delivery.py`, `backend/alembic/versions/f0a1e2d3c4b5_email_event_tracking.py` | Existing delivery rows extended with an event key; separate minimal signed receipt history. Old Welcome rows retain the `account` key. |
| `backend/resend_webhook.py`, `POST /api/webhooks/resend` | Svix v1 signature over raw bytes, timestamp window, bounded raw body, duplicate-ID protection, event persistence and monotonic status changes; storage failure returns 503 for retry. |
| `emails/preview_local.py` | Optional offline CSS/PDF simulation with fixture-only data and a local-only logo fetcher; not an email-client emulator. |

- **Welcome:** `POST /api/auth/signup` still queues `send_welcome_email_bg` after the account commit. It uses `RESEND_WELCOME_TEMPLATE_ID`; no duplicate template is created. Mail failure cannot undo registration.
- **Verification:** authenticated `POST /api/auth/resend-verification` creates an expiring single-use hashed token using the existing flow, then sends a branded HTML/plain-text email. Provider acceptance is not delivery; a failed authenticated send retains the existing HTTP failure response.
- **Password reset:** existing unauthenticated request endpoint keeps the same generic response for registered and unknown addresses. Provider I/O is queued after that response, eliminating the old obvious synchronous network-delay distinction. Existing token validity, hashing, atomic consumption and session revocation remain unchanged. This is not a claim of mathematically constant-time database processing.
- **Payment confirmation, payment failure, subscription renewal, security alert:** renderer functions are ready and require explicit event details. They are **not dispatched**. The actual `GET /api/membership` route explicitly returns `billing_configured: false` and unavailable plan/subscription/invoices; no billing backend or verified payment event was found. There is no fabricated plan, charge, bill or security event. Future integration must provide authorized business-scoped facts and a durable event ID; do not wire demos, login, planning, or recurring heuristics to billing sends. Security alert dispatch also awaits an approved event policy.
- EN/FA and RTL variants are available in the local renderers. Current auth call sites retain the existing English email behavior: the backend lacks a verified user-level email-language preference, and a business's selected language must not be mistaken for it. The published Welcome English text is unchanged.

## Why Gmail mobile Dark Mode required a different strategy

### Source findings (not an observation of the user's phone)

The repository's old Welcome HTML declared `light dark`, relied on a single `prefers-color-scheme`/Outlook overlay, and had no consistent matching backgrounds on many nested tables, rows and cells. For example, the dark header's outer cell could change while its inner table stayed navy; many inner cells were transparent. A broad Gmail-targeted `u + #body a { color: inherit !important }` rule could override the carefully paired CTA link foreground. The footer depended on swapping two transparent logos; if the media rules were discarded, the dark-ink logo could sit on a recolored dark background. Small footer text had low source contrast. The fixed 600px inner table also relied on mobile media rules to fit narrow widths. These are concrete hazards found in local source, not a reconstruction of the actual delivered HTML or Gmail pixel values.

Google's [Gmail CSS support reference, Dark theme](https://developers.google.com/workspace/gmail/design/css#dark-theme), updated 24 November 2026, documents that Gmail strips CSS dark-scheme media queries and can recolor both light backgrounds and dark text on Android/iOS; Gmail web treats the message differently. It now documents an explicit HTML metadata opt-out, `content="light only"`, for Google accounts in the mobile apps. It also distinguishes non-Google/IMAP accounts, where only inline styles can survive. Therefore repeating an Outlook selector or adding another dark media query cannot reliably fix Gmail. Actual recipient-client versions, account type and delivered MIME still require testing.

### Exact local changes

1. Both lowercase `color-scheme` and `supported-color-schemes` meta declarations use **`light only`**, Google's documented mobile inversion opt-out for Google accounts. Preserving the approved Warm White / Deep Navy email inside the dark Gmail chrome is deliberate. This is a documented mitigation, not a guarantee of exact color in every version/account type.
2. Essential HTML uses fluid presentation tables, matching `bgcolor` and inline background at every layout table/row/cell, explicit text colors, and paired CTA table/cell/anchor colors with an outline. No one-sided gradient lock or broad anchor inheritance hack. Removed dual footer-logo dependency. Under an arbitrary transformation, aim to keep content readable, not force every pixel to a single shade.
3. Separated ordinary layout styles from optional dark media and Outlook attribute-selector blocks. Clients that honor the author dark overlay receive paired dark surfaces and light text with dark-on-light action buttons. Outlook `[data-ogsc]`/`[data-ogsb]` are Outlook-specific compatibility enhancements, not a Gmail fix. Older or inline-only clients retain usable light layout and opaque logo backing; actual Outlook desktop/Apple Mail behavior must be verified.
4. Reused the official files `RIVA-Brand-Assets/01-Primary-Logo/{Dark,Light}/riva-logo-{dark,light}.png` exactly. The new 1200×300 RGB PNGs composite the original RGBA artwork onto #101C2C / #FFFFFF, retaining 4:1 dimensions; QA pixel comparison confirmed exact compositing. Header logos use the dark-surface artwork with meaningful RIVA alt text. The light footer artwork has its own white backing, and author-dark styling gives that lockup explicit clear space. This remains identifiable even if neighboring surfaces recolor. Remote image blocking still exposes the alt text. HTTPS URLs use the repository's verified production frontend origin convention, `https://theriva.ir/brand/riva-email-logo-*.png`; their actual public availability is not yet verified and is a launch gate.
5. Retained the original Welcome wording, Georgia editorial title, three evidence-oriented points, statement band, action hierarchy and footer. Only compatibility and accessibility details changed: more legible small labels/footer, responsive fluid inner width and the CTA outline. Shared auth and dormant event renderers use the same palette, spacing, hierarchy, official header artwork and plain-text alternatives.

## Environment variables and security

Values belong only to the backend secret store (local `backend/.env`, deployed service environment). No real secrets are present in this worktree. No credentials in the frontends or template HTML.

| Variable | Requirement |
|---|---|
| `RESEND_API_KEY` | Required for Resend sends. Set only in backend environment. |
| `RESEND_FROM_EMAIL` | Default `RIVA <noreply@theriva.ir>`; sending domain must actually be verified in the existing account. |
| `RESEND_WELCOME_TEMPLATE_ID` | Required for Welcome; **preserve the existing published identifier**, do not generate or replace it. |
| `RESEND_REPLY_TO_EMAIL` | Optional, unset by default. Set to `support@theriva.ir` only after that mailbox is configured and confirmed operational; other values are omitted. |
| `RESEND_WEBHOOK_SECRET` | Existing Svix signing secret for the webhook; missing/malformed configuration fails closed. |
| `FRONTEND_BASE_URL` | Production `https://app.theriva.ir` or `https://theriva.ir`. Only these HTTPS origins are allowed; explicit `DEVELOPMENT=true` permits loopback HTTP ports 3000–3002. No arbitrary host, path, query, credentials or fragments. Unset production auth default is `https://app.theriva.ir`. |
| `DEVELOPMENT` | Explicit flag for existing console simulation/loopback URLs only. The console logs no recipient, message body or reset token. Do not enable in production. |

`Idempotency-Key` is stable for the same delivery row/retry; different token events receive different keys. Resend's [idempotency-key documentation](https://resend.com/changelog/idempotency-keys) supports the 256-character header convention. Retries reuse identical payload/key, without logging response prose or secrets. API acceptance is stored as `accepted`, never `delivered`. A failed/pending Welcome claim is not blindly resent on a repeated signup; any manual retry requires review of provider state and idempotency lifetime. No durable external job queue was introduced; FastAPI background tasks retain the existing process-lifetime limitation. Configure provider click tracking off for authentication emails if available, verify actual MIME/link target, and avoid logging query tokens in application/proxy analytics. The Resend provider receives the auth link solely to deliver it to the intended recipient.

Webhook receipts store opaque provider message/event IDs, event type, timestamp and optional associated delivery ID, not JSON bodies or recipient addresses. The first accepted row records only existing recipient-domain metadata. Old acceptance or delay can't replace delivered/terminal state; a complaint can follow delivery. Unknown signed receipts can reconcile if they arrive before acceptance. A very late concurrently committed unmatched event can be reconciled on the next known event; production operations should periodically review unmatched receipts and establish retention. The webhook returns non-2xx on transient storage failure for provider retry per [Resend webhook retry behavior](https://resend.com/docs/webhooks/retries-and-replays). Never infer delivery from an API response alone.

## Welcome template contract (unchanged)

The backend continues to send exactly the existing fields; do not rename, alter required variables or fabricate a new ID. The local Welcome HTML source is currently static branded copy; it does not invent a new Resend placeholder dialect or declare additional variables. Compare the current published HTML and variable declarations before replacing it.

| Variable | Meaning |
|---|---|
| `first_name` | Stored first name or empty string |
| `user_name` | Stored first name or `there` |
| `business_name` | Existing business name or empty string |
| `email` | Actual recipient |
| `app_url` | Validated app origin |
| `site_url` | `https://theriva.ir` |
| `year` | Current year |

Local suggested Welcome subject is “Welcome to RIVA”; existing published subject and variable defaults are not inspectable here, so preserve them until the operator explicitly reviews them. The corrected source includes the existing preheader copy.

## Validation performed and remaining gates

Offline in the isolated worktree with pinned backend requirements, SQLite fixture databases and mocked provider:

```bash
cd backend
DATABASE_URL=sqlite:// DEVELOPMENT=true python -m pytest \
  test_email_templates.py test_email_migration.py test_resend_integration.py test_phase_2b.py -q
```

The original targeted baseline passed 45 tests. The expanded suite passed **60 tests**: original auth/token/Resend behavior, recipient/header safety, stable retries, reply-to, safe provider errors, per-token tracking, same generic reset responses, strict URL validation, bilingual renderer output and fixture escaping, template metadata/HTML/contrast assertions, opaque logo dimensions, migration preservation and guarded rollback, signed replay/wrong version, transient failure, and early/out-of-order receipts. No provider request was performed outside a mock. The incremental migration graph was checked programmatically (single head `f0a1e2d3c4b5`); the cloud snapshot omits the standard `backend/alembic.ini`, so the normal CLI migration command is reserved for the complete original project. Specific source color pairs meet WCAG 4.5:1; this is not a Gmail-transformation measurement.

For **offline** visual QA, use the optional local preview utility in a separate environment with `weasyprint==70.0` and its system font/Pango dependencies:

```bash
python emails/preview_local.py --out /your/local/email-preview
```

Generic renderer successfully produced 54 one-page PDF previews: eight template/locale cases plus original Welcome baseline, each at 375px/640px in light, explicitly applied author-dark and stripped-style inline-only simulation. Compared the old/new Welcome light composition, dark simulation and inline fallback visually; inspected EN verification/reset and FA verification RTL. Preview assets were mapped from the exact local PNGs with all remote fetches blocked. Inline-only mode remains usable, with longer wrapping and the source font-size/padding fallback. The PDF engine is not an email client.

| Client / environment | Evidence |
|---|---|
| Generic offline HTML/PDF light/dark/inline | Rendered, compared; selected screenshots inspected. |
| Gmail web | Not actually tested; documented behavior only. |
| Gmail Android | Not physically tested, opt-out pending real inbox verification. |
| Gmail iOS | Not physically tested, opt-out pending real inbox verification. |
| Gmail with non-Google account | Not actually tested; inline fallback simulation only. |
| Outlook desktop/web/mobile | Not actually tested; compatible tables/conditional markup + dark overlays intended. |
| Apple Mail iOS/macOS | Not actually tested; intended supported scheme handling and inline fallback. |
| Published Resend template/verified domain/HTTPS assets | Unverified and **not updated/published**. No live send. |
| Full frontend builds | Not established by email work; source-only cloud snapshot has unrelated missing `design-system/exports` inputs. No frontend code modified, only static logo assets. |

### Manual release procedure (requires owner authorization)

1. **Do not create a new template.** Before edits, inspect and export/back up the exact existing published Welcome template, ID, subject, variables and template HTML from the existing account. Verify the raw delivered source matches expectations; compare any differences with `emails/riva-welcome.html` rather than assuming this repo copy is the live MIME.
2. Deploy the reviewed static email PNG assets as part of the production frontend, then confirm **both exact HTTPS URLs return the intended PNG with image/png MIME**, without auth, redirects or a placeholder. Do not publish a template referencing unavailable assets. Confirm `theriva.ir` is verified in Resend, sender authorized, and support mailbox actually operational before enabling Reply-To.
3. Apply the migration only after backup, change review and owner approval: `cd backend && alembic upgrade head`. The new migration preserves existing Welcome delivery rows; after production has repeated auth events, its downgrade deliberately refuses conflicting duplicate `(user_id,email_type)` groups rather than deleting history. Establish a reviewed archive/migration rollback plan before downgrading. Locally no production migration was run.
4. Replace the HTML in **the existing template**, preserving ID/variable declarations and approved subject, publish that same template only after approval. Keep the prior export as rollback. Configure `RESEND_WELCOME_TEMPLATE_ID` to the unchanged ID. Existing webhook endpoint: `https://api.theriva.ir/api/webhooks/resend` with the six tracked events (sent, delivered, delayed, bounced, complained, failed), verify signing secret. Avoid enabling unconfigured billing flows.
5. With permission to send exactly to a designated controlled recipient, use the existing `python send_test_welcome.py <approved-test-address>` CLI **after** confirming the corrected template was published. Do not use any earlier delivery to validate the update. Send verification/reset only to a disposable authorized test account, and verify statuses are not marked delivered until the actual webhook arrives.
6. Compare the received *same version* in Gmail Android **and** iOS (Google account and, if relevant, non-Google account), both light/dark setting; assess logo including image blocking, body/secondary text, CTA and tap, container seams/dividers, footer and narrow widths. Compare Gmail web; Outlook desktop/web/mobile and Apple Mail actual devices or approved client-render service. Record OS/client/account type, screenshots with addresses/tokens redacted, actual acceptance/delivery, and any deviations. If supported light-only metadata is ignored, investigate delivered HTML and recolored pairs before any further targeted fix. Preserve legible premium Light Mode, even in dark chrome. **Do not mark Gmail Dark Mode resolved until actual phone testing succeeds.**

No new runtime dependencies, no production deployment/provider operations, no unrelated changes. All external work above is pending; the known mobile issue is mitigated in source and remains unverified in production.
