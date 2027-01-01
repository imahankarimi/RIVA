# AGENTS.md — RIVA engineering constitution

**Authoritative for human and AI contributors.** Read this file before implementation. [docs/DESIGN_SYSTEM.md](docs/DESIGN_SYSTEM.md) is authoritative for design intent, visual language, financial UX, motion and component standards; `design-system/` is the executable source for exact tokens and primitives. `AGENT.md` and `CLAUDE.md` are compatibility entry points, not competing instruction sets. Narrowly scoped nested instructions can add local conventions but cannot silently weaken security, financial integrity, accessibility, or the user's explicit scope.

Version 2 — 2026-12-29, audited against the active working tree. Product status is evidence-based and may change; verify against current files, not a feature name or historical note. A demo, client-side heuristic, partial integration, and production capability are distinct.

## 0. Operating procedure (mandatory, every task)

Follow this sequence before writing any code. It is not advice — skipping steps is how this codebase has been broken before (blank screens, language overrides, CORS login failures).

1. **Understand the objective and bounds.** Restate deliverable, explicit non-goals, user priority, and irreversible or external effects. For a broad redesign, map directly affected routes, components, APIs, states and consumers; do not expand beyond that map without justification.
2. **Preserve the current work.** Inspect git status and relevant diffs before changing files. Treat pre-existing staged, unstaged and untracked work as the owner's. Never reset, stash, clean, switch branches, force checkout, or commit/push unrelated changes. Record a scoped pre-change baseline (paths and hashes/patch) and provide a reversible change set or rollback instructions. Do not overwrite another concurrent modification; report overlaps.
3. **Read the design constitution and code.** Read the relevant sections of `docs/DESIGN_SYSTEM.md`, the current tokens, both apps' equivalent implementations, related backend and tests, and existing feature-specific composition before choosing an approach. Use actual source and rendered inspection when available, not only documentation or names.
4. **Classify evidence.** Mark each dependency as live-connected, demo/sample, placeholder, implemented-but-unverified, or unavailable. Never invent account data, balances, AI responses, billing, estimates or unsupported actions. Identify feature and workspace boundaries before changes.
5. **Establish acceptance criteria and baseline.** Determine relevant tests, responsive/RTL/theme/keyboard states, API operations, accessibility and performance; record baseline failures separately. Capture screenshots where authorized and feasible. Do not log secrets or include private financial data in artifacts.
6. **Design the smallest coherent solution.** Reuse shared semantic tokens and suitable primitives. Preserve exceptional existing experiences and intentional contextual differences. Add a scoped pattern only for a clear unmet need. Do not default to generic modal/card or a visually empty mock.
7. **Implement and review in reversible increments.** Preserve data contracts, auth, accounting, validation, permissions, localization, and all owner work. Separate independent concerns; verify a phase before advancing. Never run real financial writes for design testing; use approved local test fixtures.
8. **Run the applicable gates.** Design validator, typecheck/lint/build for affected apps, backend tests if contracts change, actual runtime interactions, accessibility, responsive/theme/locale/motion checks. For documentation-only changes ensure no runtime source changed and verify references. Distinguish pass, fail, blocked, and not run; a successful build never proves design quality.
9. **Communicate meaningful progress and decisions.** Explain any product-level tradeoff or scope change before proceeding; report what changed, actual validations, known limitations, and how to undo only the delivered changes. An owner objection stops that direction; revert only our changes after checking for conflicts.
10. **Resolve ambiguity by inspecting evidence, not guessing.** If the intended behavior or authorization remains uncertain and consequential, ask. Record unsupported requests as gaps rather than turning a real product into a demonstration.

---

## 1. What RIVA is

**RIVA** is AI-powered accounting and financial intelligence for **businesses** (not personal budgeting). Proprietary software by Mahan Karimi; the public repo is for demonstration only — no open-source license.

Product vision (from `README.md`): don't just show numbers — answer the questions behind them:

> **What is happening? Why does it matter? What should I do next?**

Four layers, in order of maturity:

1. **Accounting foundation** — real double-entry bookkeeping (journal entries, chart of accounts, balances, periods).
2. **Transactions & money movement** — income/expenses recorded against real accounts.
3. **Financial intelligence** — reports, trends, analytics, export (CSV/XLSX/PDF).
4. **RIVA Advisor / AI** — natural-language interaction with the books; insights, alerts, recommendations; eventually forecasts.

### Target users and use cases

- **Primary:** small-to-medium business owners and their accountants, in Iran and internationally, who want to record transactions quickly and understand business health without being accountants.
- **Secondary:** bookkeepers managing multiple business workspaces (multi-business switching is built in).
- **Language audiences:** English and Persian (Farsi) speakers; Persian is a first-class RTL experience, not an afterthought.

### Core product principles

1. **Calm before clever.** Premium, modern, calm, intelligent, minimal, trustworthy — Apple-like where appropriate. Never noisy, never "crypto dashboard".
2. **Numbers must be trustworthy.** Financial data is never fabricated, rounded silently, or shown in a misleading color. The ledger must always balance.
3. **Intelligence is grounded.** The AI answers from the user's real financial context via deterministic tools — it never invents figures. Rule: *the LLM interprets; the code computes.*
4. **Record → Understand → Decide.** Recording must be fast; understanding must be visual; deciding must be supported by the Advisor.
5. **Bilingual by default.** Every user-facing string is localized (en/fa), layout is RTL-safe, and currency display follows the business's rules.
6. **The app, not a website.** RIVA is primarily a premium financial **PWA** experience — especially on mobile.

---

## 2. Repository architecture

```
ledger-ai/
├── AGENTS.md              ← you are here
├── AGENT.md               ← compatibility pointer
├── CLAUDE.md              ← compatibility entry point
├── README.md              ← public product README (marketing tone)
├── start-riva.sh          ← opens 3 Terminal windows: backend :8000, frontend :3000, webapp :3001
├── design-system/         ← SHARED design tokens (single source of truth)
│   ├── tokens.css         ← all color/space/radius/shadow/motion tokens, light + dark
│   ├── tailwind-preset.ts ← rivaPreset consumed by BOTH apps' tailwind.config.ts
│   ├── glass.ts           ← Liquid Glass material (navigation only)
│   ├── motion.ts          ← shared motion durations, easing and presets
│   ├── chartColors.ts     ← shared financial chart colors
│   ├── validate.mjs       ← existing token/rule validator
│   └── README.md
├── docs/                  ← documentation (see docs/README.md for the index)
│   ├── DESIGN_SYSTEM.md   ← the full design system spec (15 sections + appendices)
│   ├── architecture/      ← architecture notes
│   ├── api/               ← API reference
│   ├── development/       ← setup, testing, contributing
│   ├── audits/            ← engineering / production-readiness audits
│   └── archive/           ← historical fix reports (moved out of the root)
├── frontend/              ← "RIVA Desktop" — main web app, Next.js 14, port 3000
├── webapp/                ← "RIVA App" — mobile-first PWA, Next.js 15, port 3001
├── backend/               ← FastAPI + SQLAlchemy + PostgreSQL, port 8000
├── .github/               ← CI workflows, issue/PR templates, social-preview assets
├── scripts/               ← one-off maintenance scripts (historical, not part of the build)
├── CHANGELOG.md           ← notable changes (Keep a Changelog)
├── CONTRIBUTING.md        ← contribution process, branch/commit conventions
├── SECURITY.md            ← vulnerability reporting
├── frontend-backup/ frontend_old/ frontend-before-final/   ← legacy copies, NEVER edit
└── *.md                   ← historical fix/verification notes now live in docs/archive/
```

### The two frontends

| | `frontend/` (RIVA Desktop) | `webapp/` (RIVA App) |
|---|---|---|
| Port | 3000 | 3001 (`next dev -p 3001`) |
| Purpose | Full desktop app | Mobile-first premium PWA |
| Auth entry after login | `/overview` | `/home` |
| Route group | `app/(app)/` | `app/(shell)/` |
| Nav | Sidebar + floating `MobileNav` pill | Liquid Glass topbar + `MobileTabBar` (Home, Cash, Sparkle/Assistant, Reports, More) + `WebappSidebar` |
| Production | `https://theriva.ir` | `https://app.theriva.ir` |
| Code sharing | — | **Physical copy** of `lib/`, `components/ui/`, `components/motion/` and selected feature components from `frontend/`. No monorepo tooling. `webapp/node_modules` is a **real directory**, not a symlink to `frontend/node_modules` (corrected 2026-12-06). The two apps also use different package managers: `frontend/package-lock.json` (npm) vs `webapp/pnpm-lock.yaml` (pnpm). |

**Critical implication:** there is no shared package. When you change a shared primitive (`components/ui/*`, `lib/api/*`, `lib/i18n/*`, `lib/motion/*`), you must **apply the same change to both copies** and keep their public APIs in sync. The dictionaries intentionally diverge (webapp has `webapp.*` keys; frontend has `advisor.*` etc.) — only add keys to the app that needs them, but never break the shared `Dictionary` type.

### Backend (`backend/`)

- FastAPI monolith — API route contracts live in `main.py`; verify the current endpoints before changing them. SQLAlchemy 2.0 typed models (`models.py`), Alembic migrations (`alembic/`), PostgreSQL (psycopg v3; local `.env` points at `postgresql+psycopg://localhost/ledgerai`).
- Key modules: `accounting_service.py` (double-entry core), `account_service.py` (default chart of accounts), `analytics_service.py` / `report_service.py` (reports + export), `ai_provider.py` / `ai_service.py` / `ai_tools.py` (AI layer), `transaction_recorder.py` (intent → journal entry), `conversation_service.py` (chat persistence), `permissions.py` (business permission enforcement), `rate_limiter.py`, `timeout_middleware.py`.
- Run: `backend/run-backend.sh` (requires `backend/.venv`) → uvicorn on `0.0.0.0:8000`.
- Tests: `backend/test_*.py` (including query-performance, planning, and email integration regressions; count changes with the repository). Run with the venv's pytest. Install test deps with `pip install -r requirements-dev.txt`.

### How the pieces connect

```
frontend (3000) ─┐
                 ├─► FastAPI backend (8000) ─► PostgreSQL
webapp   (3001) ─┘        │
                          └─► OpenAI-compatible LLM API (OPENAI_BASE_URL / OPENAI_API_KEY)
```

Both frontends read `NEXT_PUBLIC_API_URL` from `.env.local` (dev: `http://localhost:8000`; prod: `https://api.theriva.ir`). **If this var is missing in Vercel, login silently breaks** (requests go to Vercel itself) — see `docs/archive/fix-reports/PRODUCTION_FIX.md`.

---

## 3. Product capabilities and evidence

Status below describes active source, not a live-account certification. Both frontend applications must be inspected individually. The desktop uses Next 14.2.5; mobile-first webapp currently uses Next 15.5.31. Do not assume framework or route parity.

| Surface | Evidence in the current tree | Guardrail |
|---|---|---|
| Authentication / onboarding | Both auth screens/providers; backend signup, verification, reset, login and refresh contracts | Verify real integration and prevent disclosure, do not infer delivery success. |
| Multi-business, accounts, ledger, reports | Business-scoped backend routes, account/overview/report/transaction hooks and ledger components | Preserve account invariants and permission enforcement; use exact currency/period. |
| RIVA AI core conversation | Both `AssistantChatView` and `useChat`; server `/api/chat`, resolve and confirm; persisted conversation service | Preview-confirm writes; never merge with Advisor conversation or context. |
| Advisor desktop | `frontend/app/(app)/advisor/page.tsx` exports sample-driven `components/advisor/Advisor.tsx`, data from `demo.ts`, localStorage sample key. `/advisor-demo` is a visual reference. | Not a proven live integration. Keep explicitly labeled sample state; do not expose it as real user evidence. |
| Advisor webapp | `webapp/app/(shell)/advisor/page.tsx` calls business-scoped GET/PUT `/api/businesses/{id}/advisor`; `advisor_service.py` handles user/business evidence/workspace | Protect isolation and revision conflicts; not every desktop demo capability is live. |
| Budgets / Goals / Debts | Both `components/planning/PlanningPage.tsx`, planning service/models/migration and scoped GET/POST/PUT/DELETE/event routes | Real source paths exist; runtime test permissions, revision, inputs and financial calculations. |
| RIVA membership | `MembershipView` and `GET /api/membership` return actual account facts; billing_configured false, plan/renewal/payment unavailable | Never fabricate subscription billing, prices, entitlements, history, or paid plan state; distinguish merchant recurring charges. |
| Reports recurring detector and insights | Both `components/analytics/RecurringDetector.tsx`, `AiInsights.tsx`, `lib/analytics.ts` | Rule-based analytical observations unless a genuine AI provider is verified; do not falsely present as LLM output. |
| Calendar | CalendarDemo component and demo alert visible in route | Sample only until real event integration exists. |
| Help / Settings | Both active help and settings pages, import/export, business context, preferences | Confirm supported actions and permissions; do not describe the old ComingSoon screen as current. |
| Email | Backend welcome/verification/reset hooks, `resend_service.py`, `email_delivery.py`, `resend_webhook.py`, tests and `docs/development/EMAIL_RESEND.md` | Source integration exists; delivery/provider configuration never assumed. No real send, credentials, or publish during UI tests. |

Navigation is owned by `frontend/components/layout/nav-items.ts`, `webapp/components/webapp/nav-items.ts`, and the Advisor's own workspace navigation. Do not restructure layout/routes without explicit user direction. Legacy backups are not authoritative. Do not erase historical documentation merely because it describes an earlier state; label it historical.

---

## 4. Domain concepts

- **User** — email + bcrypt password hash. May belong to many businesses.
- **Business** — the tenancy boundary. Has `name`, `language` (signup path passes `"en"`; the `models.py` column default is still `"fa"` — signup is what runs in practice), `base_currency` (default `"IRR"`, **immutable after creation**), `context_text` (free-text background the AI uses), `owner_id`. All financial data is scoped to a business.
- **BusinessMember** — user↔business with `role` ∈ `owner | accountant | viewer`; permission checks are wired into backend route contracts, including scoped planning read/write.
- **Account** — chart-of-accounts node with `account_type` and a `code`.
- **JournalEntry / JournalLine** — the heart of the ledger. **A "transaction" in the UI is a journal entry** (typically 2 lines: debit + credit). Every entry must satisfy Σdebits = Σcredits; each line has exactly one of debit/credit > 0; currency must equal the business `base_currency`.
- **AuditLog** — append-only who/what/when for sensitive writes.
- **ChatConversation / ChatMessageRow** — persisted assistant conversations (`role`, `msg_type`, `content`, `action_json`).

### Authentication model

- Access JWT (HS256, 15–30 min, `JWT_ACCESS_TOKEN_EXPIRES_MINUTES`) + separate refresh JWT (default 30 days, `JWT_REFRESH_SECRET_KEY`, JTI replay protection — in-memory; swap to Redis before scaling).
- Frontend stores tokens in `localStorage` (`ledgerai.access_token`); `lib/api/client.ts` attaches `Authorization: Bearer`, enforces a **60 s request timeout**, throws typed `ApiError`.
- `AuthGate` (`components/auth/`) gates both apps; `AuthProvider` in `app/providers.tsx` exposes login/signup/logout/switchBusiness/… and `needsProfileSetup`.
- Backend CORS is an **explicit origin allowlist** in `main.py` (localhost:3000–3002 + the two Vercel domains) with a custom exception handler that re-adds CORS headers to `HTTPException` responses. **Production origins must stay in this list or login breaks.**

---

## 5. Currency and localization rules

### Currency model (financial correctness — read twice)

- Supported: **IRR, TOMAN, USD, EUR, GBP** (`schemas.SUPPORTED_CURRENCIES`; DB `CheckConstraint`).
- A business has exactly one **base currency**; every journal entry must be in it (no FX translation exists).
- **Toman vs Rial:** they are the *same unit scaled 10:1*, not an FX rate. `ai_service.normalize_amount` converts spoken تومان ↔ ledger IRR with exact 10:1. Both current app formatters keep the business base currency exactly as recorded: IRR stays Rial, TOMAN stays Toman. The 10:1 scaling applies only to explicit spoken-unit normalization in backend AI parsing, never to display. See `lib/currency/index.ts` and `docs/DESIGN_SYSTEM.md §9.1`.
- Money is stored `Numeric(20,2)`; rendered with tabular figures (`.font-figures` / JetBrains Mono). Never use floats for money in new code.
- Negative values are meaningful (expenses, negative cash flow) and have dedicated semantic tokens (`--c-fin-negative` etc.). Follow `DESIGN_SYSTEM.md §9.2` for sign/color rules — red/green are **semantic only**, never decorative.

### Localization and RTL

- Two locales: `"en"` (LTR) and `"fa"` (RTL). Default is **English**; user choice persists in `localStorage["ledgerai.locale"]` and is **not** overridden by `business.language` after login.
- `I18nProvider` (`lib/i18n/index.tsx`) sets `document.documentElement.dir / lang / data-locale`. This drives:
  - **fonts** — `html[data-locale="fa"]` swaps `--font-ui`/`--font-ui-display` to **Vazirmatn**;
  - **direction** — all layout must use **logical CSS utilities** (`ms-*`, `me-*`, `ps-*`, `pe-*`, `start-*`, `end-*`, `text-start/end`, `border-s/e`), never physical `ml/mr/pl/pr/left/right` for layout.
- Translations: `lib/i18n/dictionaries/en.ts` + `fa.ts` (typed `Dictionary`), accessed via `t("dot.path", {vars})`. **Every new user-facing string must be added to both dictionaries of the app you're editing.** Missing keys render the raw path — that's a bug.
- Backend AI replies follow the **language of the user's current message** (`language_detect.detect_language`), not the business locale. Backend report rows carry `label_fa` fields.
- Persian typography: Vazirmatn; Persian digits handled by `lib/currency`. Do not force Latin fonts on Persian text.
- Both `useChat` hooks localize connection, confirmation and choice fallbacks through `t()`. Verify the language of backend-supplied errors separately.

---

## 6. Intelligence, workspace and financial integrity

- **Core RIVA AI** (“Just Ask. RIVA Understands.”): `/api/chat` and deterministic financial tools operate on the authenticated core business context. A proposed ledger write is previewed, resolved if ambiguous, and explicitly confirmed through server-side validation. Preserve conversation persistence, response types, localization and error handling. Do not call AI speculatively on mount or repeatedly.
- **RIVA Advisor / Ask RIVA** (“Stay Ahead. RIVA Advises.”): strategic health, evidence, opportunities, risk, goals and execution. Keep business-specific workspace identity, notes, decisions, context, memory, permissions and histories separate from core RIVA AI and other businesses. The current desktop demo must never be treated as production data. Webapp GET/PUT workspace path is business-scoped; revisions detect conflict. A private note change is not a ledger mutation.
- Distinguish recorded facts, calculations, forecasts and recommendations. Every displayed figure has source, currency/unit, period and meaningful denominator. Deterministic code computes, models interpret; no invented metrics or baseless confidence values. If an endpoint or data source is missing, display an honest unavailable state or explicitly labeled demo in its designated surface.
- Forecasts are scenarios, not guaranteed results. Review existing `advisor_service.py`, `ai_service.py`, `ai_tools.py`, `transaction_recorder.py`, auth and permission code before touching integration. Keep the existing provider and rate-limit contracts; no new model, data forwarding or secret disclosure without authorization.
- No production ledger writes during UI or QA; always use approved test workspaces and explicit confirmation for real writes. Never run external email delivery or billing calls merely to validate visual appearance.

---

## 7. Design system enforcement

Read [DESIGN_SYSTEM.md](docs/DESIGN_SYSTEM.md) for all visual values, rationale, contextual compositions, component anatomy, motion, internationalization and quality gates. The canonical token implementations are `design-system/tokens.css`, `tailwind-preset.ts`, `motion.ts`, `chartColors.ts`, and `glass.ts`. Both app globals and Tailwind configs must continue consuming the shared source. Use package/feature-local styling only for purpose-built composition; never fork semantic color or timing.

**Enforced engineering policy:**

- Use semantic color tokens; no arbitrary hex/RGB, random spacing, isolated type scale, gratuitous shadows/gradients or generic AI decoration. Brand and contrast rules live in the design constitution (the currently implemented Vibrant Intelligence system includes teal/blue; previous blanket bans on these current brand colors are stale). A literal needed for a brand asset, data series, metadata or truly scoped exception must have a reason and narrow scope. Do not use global overrides as a shortcut.
- **Workspace geometry:** no centered fixed-width page canvases or large unused strips next to navigation. Fill available width with one shared responsive gutter (16px on phones, 24px from 640px), retain local prose/dialog measures and test wide desktop, tablet, phone and RTL.
- Preserve established premium visual, rich interactions and motion; do not replace them with a generic card or fade. Shared semantics do not mean identical screens. Motion must communicate change, use shared duration/easing (actual 150/240/360/460ms direct durations; see spec), honor reduced motion, clean up observers/RAF, avoid unnecessary loops and layout work.
- Visualize actual domain data. Operational ledger, Advisor evidence, marketing and auth have intentionally distinct composition, and the mobile PWA may use Glisse/native-like chrome. Liquid Glass belongs in navigation/chrome, not anywhere behind financial numbers.
- New controls must support keyboard, visible focus, accessible name/role/state, localization, contrast, correct touch target, loading/disabled/error and responsive states. Never sacrifice clarity or security for visual effects.
- For shared changes search both apps. Keep equivalent public APIs and behaviors, but respect intentional app-specific implementations. Avoid needless abstraction and dependencies. Prefer existing accessible primitives with a documented feature-specific extension when needed.
- **Current enforcement is incremental, not a certification.** `design:check` runs the legacy token checker plus `design-system/quality.mjs` on active feature CSS/TSX. New findings and invariant failures block CI; historical review candidates are tracked with exact fingerprint counts. `design:test` verifies rules. Do not regenerate the baseline to hide violations. CI compares counted fingerprints against the PR base or previous pushed commit and requires resolved occurrences to be pruned before review. Use `node design-system/quality.mjs --prune-baseline` after verifying that findings were actually resolved. Only a narrow documented exception may justify a contextual heuristic finding; invariant failures are never exempt. The optional `design:visual` local smoke supports locale/theme profiles, and manual accessibility/runtime review remains a separate gate. Both app test suites and the documentation workflow verify the exact executable token registry against its source.
- At completion apply the gates in design constitution §13 and this file §13. Record exact outcomes and non-tested areas.

---

## 8. Coding conventions

### Frontend / webapp (TypeScript, React 18, Next App Router, Tailwind 3)

- **Stack constraints (deliberate):** prefer existing hand-rolled UI primitives in `components/ui/` (webapp also has existing Glisse wrappers); do not introduce a second library without a compelling approved need. Framer Motion 11, Recharts and Lucide are existing product dependencies; desktop marketing additionally uses GSAP/Lenis/Three. Inspect the package manifest before adding or migrating anything.
- **Files:** components PascalCase (`AssistantChatView.tsx`); hooks `useX.ts`; i18n dictionaries typed and exhaustive; one component per file, feature folders (`components/chat/`, `components/dashboard/`, …) over deep nesting.
- **Naming:** routes are lowercase single segments (`/overview`, `/transactions`); i18n keys are dot-namespaced (`sidebar.overview`, `webapp.nav.home`, `assistant.*`); CSS classes come from Tailwind tokens, not ad-hoc names (exceptions: `.font-figures`, `.receipt-tear`, `.flip-rtl` — defined in `globals.css`).
- **Data:** all network calls go through `lib/api/client.ts` (`apiRequest` — timeout, auth header, `ApiError`). Never `fetch` directly from components. Keep the 60 s default timeout unless there's a measured reason.
- **State:** server state via the existing hooks (`useAccounts`, `useReports`, `useChat`, …) — no new global state library.
- **i18n:** no hardcoded user-facing English/Persian strings in components; always `t(...)`.
- **Both copies:** shared-component edits are applied to `frontend/` **and** `webapp/` (except app-specific keys/components noted in §2).
- **Comments:** only for non-obvious *why*; no narrating comments or task references.

### Backend (Python, FastAPI, SQLAlchemy 2.0)

- Routes live in `main.py`; services do the work in dedicated modules. New business logic belongs in a service, not in route handlers.
- All money math via `Decimal`/`Numeric(20,2)`; enforce Σdebits = Σcredits in `create_journal_entry` — never bypass it with direct ORM writes.
- Every financial write path validates: business ownership, currency == base_currency, account existence, permission intent.
- Endpoints that do I/O stay **sync `def`** (FastAPI threadpool) — converting to `async def` blocks the event loop and was an explicitly avoided regression (see Production Readiness Report).
- New tables need Alembic migrations; keep `models.py` import-clean (see Known Issues).
- Tests: add/extend `backend/test_*.py`; the query-performance suite (`test_query_performance.py`) guards against N+1 regressions — any new analytics function should follow the `joinedload` pattern.
- Rate limits and timeouts apply to new endpoints — reuse `rate_limiter.py` / `timeout_middleware.py` conventions.

### Git / workflow

- Branch history: `main` plus feature branches (e.g. `shadcn-fintech-ui-merge`, `riva-production-scalability-audit`). Commit style: conventional prefixes (`fix:`, `feat:`, `chore:`, `docs:`), lowercase, imperative.
- Only commit or attribute a co-author when authorized and accurate; never invent agent authorship. Prefer a scoped patch for review if the working tree already contains owner changes.
- **Never commit** `.env`, `.env.local`, `node_modules/`, `.next/`, `.venv/`, or the legacy `frontend-backup/`/`frontend_old/`/`frontend-before-final/` trees.
- Session fix-notes now live in `docs/archive/fix-reports/`. Treat them as historical records, not instructions; don't create more of them — put durable knowledge in `docs/` or this file.
- The repo is public but **proprietary** — don't add licenses, don't publish secrets, don't assume open-source norms.

---

## 9. What must NOT be changed or broken

1. **The ledger invariants** — debits = credits, single base currency per business, no floats for money, per-business advisory lock on journal writes (`pg_advisory_xact_lock`). Data corruption is the one unrecoverable failure.
2. **Auth & tenancy** — JWT flow, bcrypt, business-scoped queries (`business_id` filters), CORS origin allowlist, rate limits. Never widen CORS to `*`, never log tokens/passwords, never store secrets client-side.
3. **The preview → confirm AI write flow** — AI must never write to the ledger without server-side re-validation and explicit user confirmation.
4. **Route-level `AnimatePresence` around routed children** — this caused a full blank-screen regression. Keep `AnimatePresence` strictly scoped to individual UI elements (sidebar, modals, messages). `PageTransition` exists but is intentionally **not mounted** in `(app)/layout.tsx`.
5. **The design-system wiring** — `@import tokens.css`, `presets: [rivaPreset]`, `design:check` passing. Don't re-inline tokens into app configs.
6. **Liquid Glass scope** — navigation only; content stays crisp.
7. **Both apps' ports/entry contracts** — 3000 (`/overview` after login) and 3001 (`/home` after login); don't swap routes between apps.
8. **Service worker stays network-only** for data.
9. **Base currency immutability** and exact base-currency display (IRR stays Rial; TOMAN stays Toman).
10. **The legacy directories** — never edit `frontend-backup/`, `frontend_old/`, `frontend-before-final/`; ideally never even open them (stale duplicates cause confusion).
11. **Existing supported features listed in §3** — explicit demo banners, localization, export, chat confirm, business switching, scoped planning and Advisor state.

---

## 10. Rules for modifying and adding features

### Modifying an existing feature

1. Find every copy: grep both `frontend/` and `webapp/` (and `backend/` if it touches API/data).
2. Read the relevant `docs/DESIGN_SYSTEM.md` section first (components, financial UX, Advisor, RTL).
3. Preserve behavior contracts: i18n keys in both languages, RTL-safe logical properties, token colors only, localized AI/error strings.
4. Don't "clean up" adjacent code — scoped diffs. The repo has a history of regressions from well-intentioned broad refactors (blank screen, language override, CORS).
5. Verify: `./node_modules/.bin/tsc --noEmit` + `next lint` per app (see §11), `npm run design:check`, and backend tests if API touched.
6. If the change alters user-visible behavior, update the relevant dictionary keys and any doc section that describes it.

### Adding a new feature

1. **Decide the layer first:** real data (backend model + migration + service + routes + tests) vs demo/placeholder (must be visibly labeled as demo).
2. Backend: service module → routes in `main.py` → Alembic migration → tests. Scope every query by `business_id`. Apply rate limiting for anything expensive.
3. Frontend: add the route in the correct app(s), add it to `nav-items.ts`, add `t()` keys to **both** dictionaries, build UI from `components/ui/` primitives with token classes, handle loading/empty/error states (`StateViews.tsx`), verify RTL, verify mobile at 375 px.
4. New *design* elements (new color need, new radius, new motion) require extending `design-system/` (tokens.css + preset together), not ad-hoc values.
5. Follow the existing IA (§3) — don't invent parallel navigation structures.
6. For AI features: deterministic tool + context injection + preview/confirm — never free-form model writes.

### Environment / configuration notes

- Frontends: `NEXT_PUBLIC_API_URL` (the single most common production break — see `docs/archive/fix-reports/PRODUCTION_FIX.md`).
- Backend: `DATABASE_URL`, `JWT_SECRET_KEY` (≥32 chars), `JWT_REFRESH_SECRET_KEY`, `JWT_ACCESS_TOKEN_EXPIRES_MINUTES` (clamped 15–30), `OPENAI_API_KEY` / `OPENAI_BASE_URL` / `OPENAI_MODEL`, `HOST`/`PORT`/`RELOAD`. Template: `backend/.env.example`.
- AI degrades gracefully when unconfigured (`ai_provider.is_configured()`), with a user-facing message — keep that path working.
- Production: frontends on Vercel, backend at `https://api.theriva.ir` (Render), DB Neon Postgres (pooler quirks — see `test_neon_pooler_fix.py`, `docs/archive/fix-reports/backend/DATABASE_FIX.md`).

---

## 11. Known issues and traps (as of 2026-10-07)

Verified against the working tree — treat as live landmines:

1. ~~**Backend working tree does not import.**~~ **RESOLVED — verified 2026-12-06.** Running `import models; import main` in `backend/.venv` prints `IMPORT OK`. Specifically: `models.py:13` imports `UniqueConstraint`; `BusinessMember` is defined **once** (line 151); `get_current_user` exists at `auth.py:225` and is imported at `main.py:34`. The backend is in a working state. Do not plan around a broken backend.
2. **Sandbox builds can be blocked by font or package network access.** Current fonts are IBM Plex Sans, JetBrains Mono and Vazirmatn. Separate observed dependency/network failures from code defects; use installed local package scripts. Never report a build passed merely because a typecheck passed.
3. **Authenticated visual QA needs the real backend + login** — in a sandbox the auth gate shows the login screen and the authenticated shell can't be reached. Full QA (light/dark/RTL/mobile) requires the owner to run all three processes and log in.
4. **Stale docs:** `frontend/DESIGN.md` was rewritten (2026-10-07) as a pointer to the design system — if you find an older copy describing "Signal teal #0E7C6B" or paper `#F7F7F4`, it's superseded; use the current semantic primary and paper values in `design-system/tokens.css`. `frontend/README.md` was rewritten (2026-12-16) against the real implementation. **`docs/DESIGN_SYSTEM.md` and `AGENTS.md` are canonical.**
5. **Localized chat fallback errors:** resolved in both `useChat` hooks. Backend error-message language and raw error exposure still require runtime verification.
6. **Duplicate i18n dictionaries** (frontend vs webapp) drift by design; when you fix a shared string, check both apps.
7. **`webapp/lib 2/` and `webapp/webapp/`** — stray duplicate directories; ignore/do not import from them.
8. **`switch-business` endpoint defined twice in `main.py`** — later definition wins; harmless but confusing.
9. Root `.md` fix-notes describe point-in-time states (CORS, production login, PWA icons) — always re-verify against code rather than trusting a fix-note.
10. **Webapp guest accessibility and hydration** — 2026-12-30 public/guest smoke passed on repeat, but intermittent React hydration error #418 was observed in earlier runs. The keyboard-opened guest sign-in sheet kept focus outside the dialog in two viewport/locale checks. Verify initial focus, focus containment, restoration and hydration in a scoped runtime task.

---

## 12. Quick reference — commands

```bash
# All three services (macOS, opens Terminal windows)
./start-riva.sh

# Backend
cd backend && ./run-backend.sh          # needs .venv; uvicorn :8000
cd backend && .venv/bin/python -m pytest test_*.py

# Frontend (desktop, :3000) — note local binaries, not npx
cd frontend && npm run dev
cd frontend && ./node_modules/.bin/tsc --noEmit
cd frontend && ./node_modules/.bin/next lint
cd frontend && npm run design:check     # design-system validator

# Webapp (mobile PWA, :3001)
cd webapp && npm run dev
cd webapp && ./node_modules/.bin/tsc --noEmit
cd webapp && npm run design:check
```

**Before finishing a UI change:** run actual package scripts for both affected apps (frontend npm, webapp pnpm) and report any blocker. Review light/dark, EN/FA (RTL), desktop/mobile, keyboard and interaction states; use safe test fixtures.

---

## 13. Verification, change control and permanent quality governance

### 13.1 Scope-based check matrix (minimum)

| Scope | Checks |
|---|---|
| Docs only | Confirm canonical paths, exact source values and cross-links; ensure only approved docs changed; run the executable token-reference contract when appropriate; no build claim. |
| Design tooling / CI | Run the checker and contract fixtures in both apps, verify that an intentionally disconnected import or expanded baseline fails, and verify CI configuration and documented commands. Run visual smoke when its harness changes. |
| Design tokens / shared UI / motion | Design checker in both apps, scoped unit tests for checker and primitives, typecheck, lint, build; actual rendered representative light/dark, EN/FA, touch and keyboard at 375/768/1280px; compare existing signatures and baseline accessibility/performance. |
| Feature UI | Same app gates, real data path with safe test fixture, loading/empty/error/denied/partial/saved states; actual workflow including opening, closing, focus return, responsive and reduced motion. |
| Financial/backend | Backend relevant unit/integration and query performance tests; explicit business scoping, decimal and currency, authorization, error handling, revision/concurrency and rollback. Never use live financial records for destructive tests. |
| AI / advisor / email / billing | Verify separate authorized workspace/context, correct provenance, permission, error/unsupported states and preview-confirm; mock/provider sandbox only for external side effects. Do not send live emails or call billing providers as a visual smoke test. |

For a shared or app-level change run `npm run design:check`, `npm run typecheck`, `npm run lint`, `npm run build` from frontend; equivalent commands using pnpm from webapp. Use actual scripts/current CI; report incompatible tooling rather than altering unrelated config. Backend use `backend/.venv/bin/python -m pytest` with an isolated test database, not production. Do not claim a visual or accessibility gate passed based on source alone. If a necessary environment is unavailable, state the gap and provide reproducible instructions.

### 13.2 Review rubric

Assess: visual hierarchy / contextual originality, information truth / functional integrity, interaction and motion purpose, responsive / accessibility, implementation maintainability and performance, no unrelated regressions. Use concrete findings rather than aesthetic scores with no basis. Source references and exact measured test outcomes belong in a concise change report. New infrastructure must be incremental, provide actionable diagnostics, maintain an explicit baseline for known debt, and prevent net-new drift. Do not replace every existing feature or hide violations by blanket exemptions.

### 13.3 Reversible delivery

- Work in a separate branch/copy when feasible and never assume the original checkout is clean. For each phase record baseline hashes and paths, changed files, actual checks, and a forward/reverse diff. Include newly added or removed files explicitly.
- Keep owner changes intact. Before any application to the original, verify it still matches the relevant baseline; show conflicts instead of overwriting. No git reset/clean/stash or force pushes. The owner’s explicit implementation request authorizes scoped edits in the current checkout. Deployments and live migrations require separate authorization.
- If the owner rejects a design, stop, revert only the phase's changed files if unchanged since our work, and preserve intervening owner modifications; otherwise present a conflict-aware reverse patch.
- Agent or contributor changes must not weaken these requirements. Keep this file as the single operating authority; the design constitution contains the visual rules, not duplicate conflicting agent instructions.

### 13.4 Completion report

For every phase include: goal and scope, source evidence, changed files, material design/engineering decisions, tests run and results, unverified states and known pre-existing failures, rollback path, and next dependency. Never count an incomplete phase as delivered. For design work attach screenshots only when safe and meaningful. Do not publish, merge, or deploy merely because local checks succeed.
