# API Reference

The RIVA backend is a FastAPI application. All routes are declared in
`backend/main.py`. The default local base URL is `http://localhost:8000`.

This is a summary of the HTTP surface. It is not a generated OpenAPI document —
FastAPI's interactive docs are available at `/docs` when the server is running.

## Conventions

- JSON request and response bodies.
- Authenticated routes expect `Authorization: Bearer <access_token>`.
- Business-scoped routes are prefixed with `/api/businesses/{business_id}` and
  enforce the caller's role via `permissions.py`.
- Errors use standard HTTP status codes. A `viewer` attempting a write receives
  `403`.
- Rate limits apply to auth and AI endpoints (`rate_limiter.py`); exceeding a
  limit returns `429` with `Retry-After`.

## Route groups

### Health

| Method | Path | Purpose |
|---|---|---|
| GET | `/` | Service root |
| GET | `/health` | Health check |

### Authentication — `/api/auth`

| Method | Path | Purpose |
|---|---|---|
| POST | `/api/auth/signup` | Create an account |
| POST | `/api/auth/login` | Log in, receive access + refresh tokens |
| POST | `/api/auth/refresh` | Exchange a refresh token for a new access token |
| POST | `/api/auth/logout` | End the session |
| GET | `/api/auth/me` | Current user and businesses |
| PATCH | `/api/auth/me/profile` | Update profile |
| POST | `/api/auth/switch-business` | Switch active business |
| POST | `/api/auth/resend-verification` | Resend email verification |
| POST | `/api/auth/verify-email` | Verify email with a token |
| POST | `/api/auth/request-password-reset` | Request a password reset |
| POST | `/api/auth/reset-password` | Reset password with a token |
| POST | `/api/auth/change-password` | Change password while signed in |

### Businesses — `/api/businesses`

| Method | Path | Purpose |
|---|---|---|
| GET | `/api/businesses` | List the caller's businesses |
| POST | `/api/businesses` | Create a business |
| PATCH | `/api/businesses/{business_id}` | Update a business |
| DELETE | `/api/businesses/{business_id}` | Delete a business |
| GET | `/api/businesses/{business_id}/context` | Read the business AI context |
| PUT | `/api/businesses/{business_id}/context` | Update the business AI context |
| GET | `/api/businesses/{business_id}/accounts` | Chart of accounts |
| GET | `/api/businesses/{business_id}/transactions` | Transactions (journal entries) |
| GET | `/api/businesses/{business_id}/overview` | Dashboard overview data |

### Conversations

| Method | Path | Purpose |
|---|---|---|
| GET | `/api/businesses/{business_id}/conversations` | List conversations |
| POST | `/api/businesses/{business_id}/conversations` | Create a conversation |
| GET | `/api/conversations/{conversation_id}/messages` | Read messages |
| DELETE | `/api/conversations/{conversation_id}` | Delete a conversation |

### Journal entries

| Method | Path | Purpose |
|---|---|---|
| POST | `/api/journal-entries` | Post a journal entry |
| DELETE | `/api/journal-entries/{entry_id}` | Delete a journal entry |

### AI assistant

| Method | Path | Purpose |
|---|---|---|
| POST | `/api/chat` | Ask a question or request an action |
| POST | `/api/chat/resolve` | Resolve a pending choice (e.g. pick an account) |
| POST | `/api/chat/confirm` | Confirm and post a proposed transaction |

### Reports

| Method | Path | Purpose |
|---|---|---|
| POST | `/api/businesses/{business_id}/reports/export` | Request a report export (CSV/XLSX/PDF) |
| GET | `/api/businesses/{business_id}/reports/export/{report_key}` | Download an export |

## Notes

- The `switch-business` route is defined twice in `main.py`; the later
  definition wins. This is harmless but worth knowing when reading the file.
- Email verification and password-reset tokens are generated, but outbound
  email delivery requires a configured mail provider (see `backend/.env.example`).
