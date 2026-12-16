# RIVA Desktop — `frontend/`

The desktop-oriented web application for RIVA: a full accounting workspace with
a dashboard, transaction management, chart of accounts, reports, and the AI
assistant. It is a Next.js 14 App Router application on port 3000.

The public landing page is served at `/`; the authenticated application lives
under the `(app)` route group and opens at `/overview`.

## Stack

Next.js 14 (App Router) · React 18 · TypeScript · Tailwind CSS · Framer Motion ·
Recharts · lucide-react

## Getting started

```bash
npm install
cp .env.example .env.local   # set NEXT_PUBLIC_API_URL
npm run dev
```

Open http://localhost:3000.

| Variable | Purpose |
|---|---|
| `NEXT_PUBLIC_API_URL` | Base URL of the FastAPI backend (e.g. `http://127.0.0.1:8000`) |
| `NEXT_PUBLIC_SITE_URL` | Optional canonical origin for metadata |
| `NEXT_PUBLIC_RIVA_WEBAPP_URL` | Public URL of the RIVA Web app for the cross-site link |

If `NEXT_PUBLIC_API_URL` is missing, requests go to the app's own origin and
login silently fails. See `docs/development/setup.md` for full setup.

## Commands

| Command | What it does |
|---|---|
| `npm run dev` | Start the dev server on port 3000 |
| `npm run build` | Production build |
| `npm run start` | Serve the production build |
| `npm run lint` | ESLint via `next lint` |
| `npm run typecheck` | `tsc --noEmit` |
| `npm run design:check` | Validate the shared design system tokens |

Use the local binaries (`./node_modules/.bin/tsc`, `./node_modules/.bin/next`)
when `npx` would try to fetch from the network.

## Routes

| Route | Contents |
|---|---|
| `/` | Public landing page |
| `/login`, `/verify-email`, `/reset-password` | Authentication screens |
| `/overview` | Dashboard: stat cards, charts, accounts, recent transactions |
| `/assistant` | AI assistant chat |
| `/transactions` | Transaction history with search and filters |
| `/accounts` | Chart of accounts |
| `/reports` | Reports and charts |
| `/income`, `/expenses` | Filtered transaction lists |
| `/advisor` | RIVA Advisor — placeholder foundation screen |
| `/budgets`, `/goals`, `/debts`, `/subscriptions`, `/calendar` | Demo-only screens with sample data |
| `/help` | Placeholder |
| `/settings` | Profile, business, appearance, language |

`/budgets`, `/goals`, `/debts`, `/subscriptions` and `/calendar` have no
backend model — they render sample data and are marked as "soon" in the
navigation. `/advisor` is a foundation screen with empty cards.

## Structure

```
app/
  page.tsx              public landing page
  (app)/                authenticated shell (sidebar + mobile nav)
    overview/           dashboard
    assistant/          AI assistant
    transactions/       transaction history
    accounts/           chart of accounts
    reports/            reports
    income/ expenses/   filtered lists
    advisor/            placeholder
    settings/           settings
  login/ verify-email/ reset-password/
  layout.tsx            fonts, html dir/lang plumbing
  providers.tsx         auth, business, i18n, theme providers
  manifest.ts           PWA manifest

components/
  landing/              public landing page sections
  layout/               Sidebar, MobileNav, Topbar, nav-items
  chat/                 message bubble, transaction card, input
  dashboard/            stat cards, recent transactions
  transactions/         filters and rows
  accounts/             account groups
  reports/              charts (Recharts)
  settings/             settings primitives
  auth/                 AuthGate, AuthScreen
  ui/                   Button, Card, Badge, Dialog, Select, Table, …
  motion/               shared motion primitives

lib/
  api/                  typed client (auth, businesses, chat, transactions, conversations)
  hooks/                useChat, useOverview, useReports, useTransactions, useAccounts
  i18n/                 locale context + en/fa dictionaries
  currency/             formatCurrency (IRR shown as Toman)
  analytics.ts          client-side report heuristics
  importExport/         CSV/XLSX/PDF/ZIP export helpers
  theme/                theme provider and cross-app theme sync
  preferences/          user preference provider
  mock/                 demo data for the demo-only screens
  types.ts              shared domain types
```

## Relationship with `webapp/`

`frontend/` and `webapp/` are **two separate Next.js applications** that share
code by physical copy — there is no shared package and no monorepo tooling.

| | `frontend/` (this app) | `webapp/` |
|---|---|---|
| Purpose | Desktop workspace | Mobile-first PWA |
| Port | 3000 | 3001 |
| Entry route | `/overview` | `/home` |
| Route group | `app/(app)/` | `app/(shell)/` |
| Package manager | npm | pnpm |
| Production | `https://theriva.ir` | `https://app.theriva.ir` |

Shared primitives (`lib/`, `components/ui/`, `components/motion/`, selected
feature components) exist in both trees. When you change one, apply the same
change to both copies and keep their public APIs in sync. The i18n dictionaries
intentionally diverge — only add keys to the app that needs them.

## Design system

Both apps consume the shared tokens in `../design-system/`:

- `design-system/tokens.css` — all colour, radius, shadow, spacing and motion
  values (light and dark), imported by `app/globals.css`.
- `design-system/tailwind-preset.ts` — the Tailwind theme, consumed by
  `tailwind.config.ts` via `presets: [rivaPreset]`.

Do not hardcode colours or add a second palette. Run `npm run design:check`
after any token or style change. The full specification is in
`../docs/DESIGN_SYSTEM.md`; `DESIGN.md` in this folder is a historical pointer.

## Fonts, i18n and RTL

- Fonts: IBM Plex Sans (UI and display) and JetBrains Mono (money/tabular
  figures) load through `next/font/google` in `app/layout.tsx`; Vazirmatn
  (Persian) loads from the app's own font files.
- `I18nProvider` sets `dir`, `lang` and `data-locale` on `<html>`. Layout uses
  logical utilities (`ms-`, `me-`, `ps-`, `pe-`, `start-`, `end-`) so it mirrors
  for Persian.
- Locale is `en` or `fa`, persisted in `localStorage["ledgerai.locale"]`.

## Currency

`formatCurrency(amount, currency, locale)` in `lib/currency` is the single
formatting seam. IRR amounts are displayed as Toman (rials ÷ 10); USD, EUR and
GBP use their symbols. Persian digits render in `fa`, Latin digits in `en`.

## PWA

The app ships a manifest (`app/manifest.ts`, `start_url: /overview`) and a
service worker (`public/sw.js`) registered by
`app/ServiceWorkerRegistration.tsx`. The service worker deliberately does not
cache application data.
