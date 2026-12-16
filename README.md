<p align="center">
  <img src="RIVA-Brand-Assets/01-Primary-Logo/Light/riva-logo-light.svg#gh-light-mode-only" alt="RIVA" width="220">
  <img src="RIVA-Brand-Assets/01-Primary-Logo/Dark/riva-logo-dark.svg#gh-dark-mode-only" alt="RIVA" width="220">
</p>

<h3 align="center">AI-powered accounting and financial intelligence for businesses</h3>

<p align="center"><em>Records. Intelligence. Visibility. Automation.</em></p>

<p align="center">
  <a href="docs/README.md">Documentation</a> ·
  <a href="AGENT.md">Contributor Guide</a> ·
  <a href="docs/DESIGN_SYSTEM.md">Design System</a> ·
  <a href="CHANGELOG.md">Changelog</a>
</p>

<p align="center">
  <a href="https://github.com/imahankarimi/RIVA/actions/workflows/backend.yml"><img src="https://github.com/imahankarimi/RIVA/actions/workflows/backend.yml/badge.svg" alt="Backend CI"></a>
  <a href="https://github.com/imahankarimi/RIVA/actions/workflows/frontend.yml"><img src="https://github.com/imahankarimi/RIVA/actions/workflows/frontend.yml/badge.svg" alt="Frontend CI"></a>
  <a href="https://github.com/imahankarimi/RIVA/actions/workflows/webapp.yml"><img src="https://github.com/imahankarimi/RIVA/actions/workflows/webapp.yml/badge.svg" alt="Webapp CI"></a>
  <a href="https://github.com/imahankarimi/RIVA/actions/workflows/docs.yml"><img src="https://github.com/imahankarimi/RIVA/actions/workflows/docs.yml/badge.svg" alt="Documentation CI"></a>
</p>

<p align="center">
  <img src="https://img.shields.io/badge/status-active%20development-101C2C" alt="Status: active development">
  <img src="https://img.shields.io/badge/backend-FastAPI-101C2C" alt="Backend: FastAPI">
  <img src="https://img.shields.io/badge/frontend-Next.js%2014-101C2C" alt="Frontend: Next.js 14">
  <img src="https://img.shields.io/badge/license-proprietary-101C2C" alt="License: proprietary">
</p>

## The RIVA film

<p align="center"><em>Accounting tells you what happened. RIVA helps you decide what happens next.</em></p>

https://github.com/user-attachments/assets/06faa13f-3e6b-47e6-acd0-c8aa69e915f7

<p align="center"><sub>Brand film · 1:16</sub></p>

---

RIVA is a financial platform for businesses that goes beyond recording
transactions. It pairs a real double-entry accounting engine with a
grounded AI assistant, so the books stay correct while the questions behind
the numbers get answered:

> **What is happening? Why does it matter? What should I do next?**

The product is under active development. Features are labelled below by their
actual implementation status.

## At a glance

| | |
|---|---|
| **Product** | RIVA — accounting and financial intelligence for businesses |
| **Surfaces** | Desktop web app, mobile PWA, REST API |
| **Languages** | English, Persian (RTL) |
| **Currencies** | IRR, TOMAN, USD, EUR, GBP (one base currency per business) |
| **Backend** | FastAPI · SQLAlchemy 2.0 · PostgreSQL |
| **Frontend** | Next.js 14 · React 18 · TypeScript · Tailwind CSS |
| **CI** | GitHub Actions — backend tests, typecheck, lint, design check, build |

## Core capabilities

| Capability | Status | Notes |
|---|---|---|
| Double-entry accounting | Implemented | Journal entries, chart of accounts, balances, periods |
| Multi-business workspaces | Implemented | Per-business tenancy; base currency locked at creation |
| Authentication | Implemented | JWT access + refresh tokens, email verification and password reset flows |
| Role-based access | Implemented | `owner`, `accountant`, `viewer` roles enforced on business routes |
| Transactions | Implemented | Search, filters, income and expense views |
| Reports | Implemented | Period views, category breakdown, recurring detection, CSV/XLSX/PDF export |
| AI assistant | Implemented | Natural-language chat grounded in business data via deterministic tools |
| Bilingual interface | Implemented | English and Persian (RTL), with locale-aware currency formatting |
| Installable PWA | Implemented | Both web apps ship a manifest, service worker and icons |
| RIVA Advisor dashboard | Placeholder | Foundation screen; the intelligence layer is not built yet |
| Budgets, goals, debts, subscriptions | Demo only | UI exists with sample data; no backend model |
| Forecasting | Planned | Not implemented |
| Native iOS client | In development | A SwiftUI foundation exists but is not yet part of this repository |

The AI assistant is grounded by design: the model interprets, the code
computes. Thirteen deterministic tools read the ledger and return figures; any
write goes through a preview and confirm step where the server re-validates and
posts the journal entry. The assistant never invents numbers.

## Technology stack

| Layer | Technologies |
|---|---|
| Backend | FastAPI, SQLAlchemy 2.0, Alembic, PostgreSQL, Pydantic, PyJWT, bcrypt |
| Desktop app | Next.js 14 (App Router), React 18, TypeScript, Tailwind CSS, Framer Motion, Recharts |
| Mobile PWA | Next.js 14 (App Router), React 18, TypeScript, Tailwind CSS, Glisse |
| Design system | CSS custom properties, Tailwind preset, shared token validator |
| AI | OpenAI-compatible LLM provider, deterministic tool layer |
| iOS | SwiftUI (iOS 17+), no third-party runtime dependencies — in development, not yet in this repository |

## Architecture

```
frontend  (Next.js, :3000) ─┐
                            ├─► FastAPI backend (:8000) ─► PostgreSQL
webapp    (Next.js, :3001) ─┘            │
                                         └─► OpenAI-compatible LLM API
```

- **`backend/`** — a FastAPI monolith holding the accounting engine, reporting,
  AI tooling, authentication and permissions.
- **`frontend/`** — the desktop-oriented web application.
- **`webapp/`** — the mobile-first installable PWA.
- **`design-system/`** — the shared token source of truth consumed by both
  frontends.

Both frontends are separate applications that share code by physical copy, not
by a shared package. See [`docs/architecture/overview.md`](docs/architecture/overview.md)
for the full architecture and [`docs/architecture/data-model.md`](docs/architecture/data-model.md)
for the ledger model.

## Repository structure

```
RIVA/
├── backend/            FastAPI API, accounting engine, AI tooling, tests
├── frontend/           Desktop web application (Next.js, port 3000)
├── webapp/             Mobile-first PWA (Next.js, port 3001)
├── design-system/      Shared design tokens, Tailwind preset, validator
├── docs/               Documentation — see docs/README.md
├── scripts/            One-off maintenance scripts (historical, not part of the build)
├── RIVA-Brand-Assets/  Logos, symbols, wordmarks
├── .github/            CI workflows, issue/PR templates, social preview asset
├── AGENT.md            Contributor and agent operating guide
├── CONTRIBUTING.md     Contribution process and conventions
├── SECURITY.md         Vulnerability reporting
├── CHANGELOG.md        Notable changes (Keep a Changelog)
└── README.md
```

## Development setup

**Prerequisites:** Node.js 22, Python 3.14, PostgreSQL, npm (for `frontend/`)
and pnpm (for `webapp/`).

```bash
# Backend — http://localhost:8000
cd backend
python3 -m venv .venv
.venv/bin/python -m pip install -r requirements.txt
cp .env.example .env        # set DATABASE_URL and JWT_SECRET_KEY
./run-backend.sh

# Desktop app — http://localhost:3000
cd frontend
npm install
cp .env.example .env.local  # set NEXT_PUBLIC_API_URL=http://127.0.0.1:8000
npm run dev

# Mobile PWA — http://localhost:3001
cd webapp
pnpm install
cp .env.example .env.local  # set NEXT_PUBLIC_API_URL=http://localhost:8000
pnpm dev
```

Full setup instructions, environment variables and verification commands are in
[`docs/development/setup.md`](docs/development/setup.md).

## Environments

| Surface | URL |
|---|---|
| Desktop app | https://theriva.ir |
| Mobile PWA | https://app.theriva.ir |
| Backend API | https://api.theriva.ir |

## Testing and CI

- Backend: pytest suite in `backend/test_*.py` — **141 tests**, verified against
  a dedicated PostgreSQL test database. The suite is fail-closed about which
  database it touches. Test dependencies live in `backend/requirements-dev.txt`.
- Frontends: typecheck, lint, design-system check and production build for both
  apps.
- GitHub Actions workflows in `.github/workflows/` run these checks on every
  relevant push and pull request, plus a documentation link check
  (`scripts/check-docs-links.py`).

See [`docs/development/testing.md`](docs/development/testing.md) and
[`docs/development/ci.md`](docs/development/ci.md).

## Documentation

| Document | Contents |
|---|---|
| [`docs/README.md`](docs/README.md) | Documentation index |
| [`AGENT.md`](AGENT.md) | Operating guide: architecture, feature status, conventions |
| [`docs/DESIGN_SYSTEM.md`](docs/DESIGN_SYSTEM.md) | Design system specification |
| [`docs/architecture/overview.md`](docs/architecture/overview.md) | System architecture |
| [`docs/api/README.md`](docs/api/README.md) | Backend HTTP surface |
| [`docs/development/setup.md`](docs/development/setup.md) | Local setup |
| [`docs/development/testing.md`](docs/development/testing.md) | Testing |
| [`docs/development/ci.md`](docs/development/ci.md) | CI workflows |
| [`docs/development/releases.md`](docs/development/releases.md) | Release process |
| [`CHANGELOG.md`](CHANGELOG.md) | Notable changes |
| [`docs/audits/`](docs/audits/) | Engineering and production-readiness audits |
| [`docs/archive/`](docs/archive/) | Historical fix reports |

## Security and proprietary software

RIVA is **proprietary software** developed by Mahan Karimi. This repository is
publicly visible for product demonstration, development history, and portfolio
purposes. The source code is **not open source**, and no open-source license is
granted by making this repository public. The code may not be redistributed,
modified, resold, or used commercially without explicit permission from the
author.

For security issues, see [`SECURITY.md`](SECURITY.md). Do not open public issues
for vulnerabilities.

## Author

**Mahan Karimi**

RIVA is an independent product developed by Mahan Karimi.

---

<p align="center"><strong>RIVA</strong> — Records. Intelligence. Visibility. Automation.</p>
