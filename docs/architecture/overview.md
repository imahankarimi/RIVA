# Architecture Overview

RIVA is a three-service application: a FastAPI backend, a desktop-oriented web
application, and a mobile-first PWA. Both frontends talk to the same backend and
share a design system.

```
frontend  (Next.js, :3000) ─┐
                            ├─► FastAPI backend (:8000) ─► PostgreSQL
webapp    (Next.js, :3001) ─┘            │
                                         └─► OpenAI-compatible LLM API
```

## Components

| Component | Path | Stack | Role |
|---|---|---|---|
| Backend | `backend/` | FastAPI, SQLAlchemy 2.0, Alembic, PostgreSQL | HTTP API, accounting engine, AI tooling |
| Desktop app | `frontend/` | Next.js 14 (App Router), React 18, TypeScript, Tailwind | Full desktop experience |
| Mobile PWA | `webapp/` | Next.js 14 (App Router), React 18, TypeScript, Tailwind | Mobile-first installable app |
| Design system | `design-system/` | CSS custom properties, Tailwind preset | Shared tokens consumed by both frontends |
| iOS client | `ios/` | SwiftUI | Phase 1 foundation only (no product screens yet) |

## The two frontends

`frontend/` and `webapp/` are separate Next.js applications that share code by
**physical copy**, not by a shared package or monorepo tooling. Shared
primitives (`lib/`, `components/ui/`, `components/motion/`, selected feature
components) exist in both trees and must be kept in sync when changed.

| | `frontend/` | `webapp/` |
|---|---|---|
| Dev port | 3000 | 3001 |
| Entry route after login | `/overview` | `/home` |
| Route group | `app/(app)/` | `app/(shell)/` |
| Package manager | npm (`package-lock.json`) | pnpm (`pnpm-lock.yaml`) |
| Production | `https://theriva.ir` | `https://app.theriva.ir` |

The i18n dictionaries intentionally diverge between the two apps: only add keys
to the app that needs them, and keep the shared `Dictionary` type intact.

## Backend

A FastAPI monolith. All routes are declared in `main.py` (no routers).

| Module | Responsibility |
|---|---|
| `accounting_service.py` | Double-entry core: journal entries, balances |
| `account_service.py` | Default chart of accounts |
| `analytics_service.py` | Analytics and recommendations |
| `report_service.py` | Reports and CSV/XLSX/PDF export |
| `ai_provider.py`, `ai_service.py`, `ai_tools.py` | AI layer and deterministic tools |
| `transaction_recorder.py` | Intent → journal entry |
| `conversation_service.py` | Chat persistence |
| `permissions.py` | Role-based access control (owner / accountant / viewer) |
| `rate_limiter.py` | Per-user and per-IP rate limits |
| `timeout_middleware.py` | Per-endpoint request timeouts |
| `models.py` | SQLAlchemy 2.0 typed models |
| `alembic/` | Database migrations |

### AI layer

The AI layer is grounded in the business's real financial data. The model
interprets; the code computes. Deterministic tools in `ai_tools.py` read the
ledger and return figures; the model never writes to the books directly. Any
write goes through a preview → confirm flow where the server re-validates and
posts the journal entry.

AI degrades gracefully when no provider is configured (`ai_provider.is_configured()`),
returning a user-facing message rather than failing.

## Data flow

1. The browser authenticates against `/api/auth/login` and receives an access
   JWT plus a refresh token.
2. Requests carry `Authorization: Bearer <token>`; the API client enforces a
   60-second timeout and throws typed `ApiError`.
3. Every business-scoped request resolves the business and checks the caller's
   permission through `_owned_business(permission=...)`.
4. Financial writes become journal entries that must satisfy Σdebits = Σcredits.
5. The AI assistant calls `/api/chat`, optionally `/api/chat/resolve` (user
   picks an account), then `/api/chat/confirm` to post.

## Design system

`design-system/tokens.css` holds every colour, radius, shadow, spacing and
motion value (light and dark). `tailwind-preset.ts` exposes them as Tailwind
utilities. Both apps import the tokens and consume the preset. `validate.mjs`
(`npm run design:check`) fails if the wiring breaks or a token loses its
dark-mode counterpart.

See [`../DESIGN_SYSTEM.md`](../DESIGN_SYSTEM.md) for the full specification.
