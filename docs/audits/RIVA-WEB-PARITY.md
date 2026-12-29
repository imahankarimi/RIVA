# RIVA Web parity and release checklist

**Status — incomplete.** Baseline f78924a plus the workspace references preserved at riva-parity-start-1798477339. Sources include DESIGN_SYSTEM.md §8, WEBAPP-FEATURE-PARITY-DISCOVERY.md, WEBAPP-FEATURE-PARITY-GAP-ANALYSIS.md, WEBAPP-OVERVIEW-PARITY-REPORT.md, frontend/app/(app), frontend/components/advisor, design-system, webapp and backend. The old 45/53 count overstates account operations and understates Advisor. The newer desktop Advisor uses sample businesses and browser state. Its sections inform navigation and workflows. Sample results, visual studies and provider integrations in demos do not establish production support. No independent approval register was available. Review open scope against any decisions outside this workspace.

## Priority and dependencies

1. Protect balances, membership checks and audit writes first. Remove simulated account success, avoid tenant-crossing state, bound request lifetimes and retain recoverable sessions.
2. Remove repeated journal relationship reads and Python aggregation on PostgreSQL. Measure isolated queries separately from browser latency. Keep SQLite decimal behavior.
3. Build real Advisor evidence and revision-controlled persistence before exposing controls. Keep the two locked navigation surfaces unchanged.
4. Align content with desktop references and responsive browser layouts. Defer charts and cap rendered ledger rows. Preserve explicit preview boundaries.
5. Gate release on repeatable financial, API, accessibility, browser and performance checks. Resolve the open items below before claiming parity.

## Application inventory

Checked means the listed adaptation was exercised within the stated test scope. Open rows may already be partly functional. Browser smoke covers route rendering and horizontal overflow, not every control.

|Check|Area and prior web state|Web adaptation and remaining work|Evidence|
|---|---|---|---|
|[ ]|Shell and locked navigation, existing fixed bars|Scoped content spacing and palette shortcuts. Confirm residual antialias differences and touch targets on devices|Guest pixel comparison below|
|[x]|Home lacked desktop overview composition|Overview alias, date controls, account summaries, health, dynamic trend and movement charts, category and recent posting detail|Home smoke, charts and entry dialog|
|[x]|Income and expenses, split lists|Shared ledger, filters, search, details, posting and refresh|Smoke and income submission|
|[ ]|Transactions lacked dedicated full list|Transactions route plus Cash, 40 rows per page. Add server pagination with consistent totals and export semantics|Search, next page, detail and dialog cancellation|
|[ ]|Accounts simulated connection and summed both sides|Owner-only zero balance ledger creation, assets less liabilities. Bank linking and account edit/delete parity unresolved|API suite and mobile creation|
|[ ]|Reports and spending, incomplete dashboard integration|Report charts, category breakdown, activity heatmap and Advisor access. Verify all date boundaries and currencies visually|Browser smoke and chart count|
|[ ]|Data transfer, vulnerable spreadsheet dependency|CSV, ZIP, XLSX and ODS export changes. Import preview still requires a validated posting workflow|Financial tests and independent spreadsheet readback|
|[ ]|AI Assistant, existing chat|Cancel obsolete responses, report failed history, remove silently ignored attachment path. Provider, file processing and conversation continuity require validation|Route smoke only|
|[ ]|Settings and tenancy|Section links, retry for failed bootstrap, refresh membership after login. Recheck password, email, logout and profile journeys|API suite, auth retry, RTL smoke|
|[x]|Help placeholder|Searchable bilingual help|Route smoke|
|[ ]|Calendar preview|Preserve demo warning, link to Advisor deadlines. No live calendar sync|Smoke|
|[ ]|Budget preview|Link to real Advisor targets. Category limits and enforcement remain previews|Smoke|
|[ ]|Savings goals preview|Separate business targets from savings. No savings transfer engine|Smoke|
|[ ]|Debt preview|No live amortization or repayment service verified|Smoke|
|[ ]|Subscriptions and recurring charges preview|No recurring execution or provider connection verified|Smoke|
|[ ]|Shared states and interactions|Financial skeletons, refresh line, retry, native dialogs, localized responsive layouts. Full keyboard, motion, screen reader and visual review pending|Reduced-motion Chrome, dialog Escape, failed reads|

## Advisor checklist

All rows were missing as dedicated web experiences at baseline. The desktop reference is frontend/components/advisor/Advisor.tsx and its demo data. The live implementation uses webapp/app/(shell)/advisor and backend/advisor_service.py. Proposed extensions below require validated data sources and scope confirmation.

|Check|Desktop intent|Current Web behavior and open work|Validation|
|---|---|---|---|
|[x]|Workspace selection|Per-user, per-business data, explicit switching, guest gate, optimistic revision conflict handling|Two-business Chrome test, API isolation and stale writes|
|[x]|Overview|UTC month selector, posted revenue, expenses and profit, empty months excluded|45 entries yielding 423.15 profit, ten simultaneous reads|
|[ ]|Intelligence|Loss, rising expenses and revenue changes with evidence, classification, dismissal and action links. Broader opportunity detection pending|Logic review, no exhaustive rule tests|
|[ ]|Health|Ledger profit margin. Broader operational health factors need source coverage|Route smoke only|
|[ ]|Forecasts|Three adjacent closed months required, revenue and cost assumptions, named comparisons. Payment timing and pipeline inputs missing|Financial checks, scenario UI pending|
|[ ]|Ask RIVA|Separate on-demand Assistant. No inline contextual conversation or verified provider run|Route smoke|
|[ ]|Goals and strategy|Persisted monthly revenue, expense and profit targets, dates and status. Strategic hierarchy incomplete|Create, reload, switch and restore in Chrome|
|[ ]|Action plans|Linked tasks and progress. No automatic execution or external delivery tracking|Schema checks, full edit lifecycle pending|
|[ ]|Business profile|Current business context and existing settings. Extended operating model pending|Smoke only|
|[ ]|Business memory|Private explicit notes. No inferred memory or full decision history|Persistence tested at workspace level|
|[ ]|Sources|Ledger and refresh. No verified bank, CRM, inventory or pipeline adapters|API read tests|
|[ ]|Trust and governance|Calculation explanation and private plans. Approval flow and decision audit history pending|Backend authorization tests|
|[ ]|Hub|Current findings and overdue items in app. Scheduled delivery and external notifications pending|Manual code review|
|[ ]|Preferences|Alert visibility and restoring dismissed findings. Digest frequency and delivery settings pending|Workspace persistence only|

## Engineering and release gates

- Apply Alembic revision c9dd413fa726 before enabling Advisor. Tested empty database upgrade, one-step downgrade and re-upgrade on disposable PostgreSQL. Downgrade drops the new workspace table. Back up any saved plans before rollback. No production migration was run.
- Journal list eager loading reduced the measured relationship query count from 200 to 2. Account balances use one grouped query. PostgreSQL overview and balances medians across seven local runs with 1,000 two-line entries improved from 18.60 to 2.19 ms and 8.38 to 0.785 ms respectively. Recheck plans on representative tenant sizes. Preserve exact decimal and date tests.
- Local Next build first-load JS in kB changed from 325 to 234 on Home and 319 to 225 on Reports. Accounts grew from 197 to 218 and Income from 214 to 226. Deferred chart chunks still count toward session transfers. Target no regression on these smaller routes.
- Backend pytest 146 passed with 1,647 warnings. Resolve the warnings separately. TypeScript, Next lint, design validation, production build and three financial tests passed. Next lint has a deprecation warning. Web production dependency audit reported zero advisories after the upgrade. Python dependency review remains open.
- Reproduce with webapp/scripts/financial-check.mjs under Node with --experimental-strip-types --test and webapp/scripts/workspace-check.cjs with disposable API on 8413 and built app on 3002. Set RIVA_DISPOSABLE_DB=yes, RIVA_QA_DIR to a private screenshot directory and PLAYWRIGHT_CORE to the installed package path. Never point the fixture at a shared database.
- Signed-in Chrome run before the final loading boundary passed 16 routes at 375 px English dark, 768 px Persian light RTL and 1280 px English dark, each with a separate user. All had zero main horizontal overflow. Tested retry after failed auth and ledger reads, mobile account creation, income posting, search and pagination, Advisor goal persistence and switching. Across three batches of ten simultaneous reads per endpoint, local ranges in ms were accounts 12–19, transactions 9–32, overview 16–33 and Advisor 14–20. These are small fixture measurements, not production percentiles.
- Guest Home on Chrome, reduced motion, two themes at 375/768/1280/1440, one sample per combination. The first candidate regressed from 120 to 424 ms median LCP. Isolating page content in Suspense let navigation render independently. Matched rerun medians were 128 to 112 ms LCP, 76.8 to 82.4 ms load event, JS heap 10.03 to 9.82 MB and CLS zero. The navigation surface was the largest paint candidate. Recheck on target hardware and collect field INP, signed-in LCP, long sessions and resource use under load. Target baseline or better under matched conditions.
- Locked surfaces compared with main content hidden to control the backdrop. Dark phone identical, other dark comparisons four pixels off by one channel unit. Light comparisons 583–776 pixels off by at most two channel units. Source styling preserved. Strict pixel equality remains open.
- After isolating page loading, all 48 signed-in checks passed again. Run node webapp/scripts/compare-shell.cjs with PLAYWRIGHT_CORE set, baseline on port 3412 and candidate on 3413. The strict comparison intentionally fails on any changed pixel. Review the counts and maximum channel differences above before release.
