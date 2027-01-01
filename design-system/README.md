# RIVA executable design system

[Design constitution](../docs/DESIGN_SYSTEM.md) defines the visual contract. [AGENTS.md](../AGENTS.md) defines implementation and quality gates. The shared folder is the executable source for BOTH frontends; do not fork it.

| File | Role |
|---|---|
| `tokens.css` | Primitive and semantic color/surface/status/finance/Advisor, radius/elevation, spacing, typography, component sizing, stacking and CSS motion. |
| `foundation.ts` | Named typography aliases and unchanged canonical Tailwind breakpoint map. |
| `tailwind-preset.ts` | Converts CSS tokens into utility classes; both Tailwind configs consume it. |
| `motion.ts` | Shared JS durations, easing, spring and context-specific dialog recipes; CSS/JS parity is checked. |
| `chartColors.ts`, `glass.ts` | Shared finance paint and navigation glass materials. |
| `primitives.ts` | Shared appearance contracts for button intents, input entry, label, badge variants and separator; wrappers preserve public APIs in both apps. Glisse and feature-specific controls remain independent. |
| `dialog-focus.ts` | Dependency-free focus helpers for a custom modal; do not duplicate native dialog top-layer handling. |
| `validate.mjs`, `quality.mjs`, `quality.test.mjs`, `run-tests.mjs` | Token integrity, incremental heuristic quality gate and fixture tests. |
| `quality-baseline.json` | Exact counted fingerprints of pre-existing review candidates; not a list of approved design patterns. |
| `visual-check.mjs` | Optional local public/demo screenshot and structural smoke with explicit locale/theme profiles. |

## Install and verification

Use the existing lockfiles and package managers. No new runtime or test package is required for static validation. Both existing CI workflows run the following equivalents. `node design-system/run-tests.mjs` from repository root runs all shared and both-app design/feature contract tests together.

```sh
cd frontend
npm run design:check
npm run design:test
npm run typecheck
npm run lint
npm run build
# Run separately from webapp:
pnpm run design:check
pnpm run design:test
pnpm run typecheck
pnpm run lint
pnpm build
```

Run `npm run design:tokens` / `pnpm run design:tokens` to isolate legacy token integrity. `design:report` shows all current review candidates with file:line, rule and fix. Machine output: `node design-system/quality.mjs --json` from repository root. Runtime CI check proceeds quickly without a browser. The invariant checks verify active CSS imports, preset registration, shared primitive content scanning/imports and motion re-export in both apps. The validator uses conservative lexical checks: literal colors, nonapproved sizes, off-grid spacing, unresolved semantic references, motion literals/loops, and obvious missing semantics. It cannot certify full CSS semantics, ARIA, contrast of rendered overlays, animation performance, or product quality. Inspect actual rendered states and use the constitution’s manual gates.

**Existing debt vs regressions:** an issue has a fingerprint of path + rule + normalized match, plus occurrence count. Existing line moves do not fail; a new occurrence or file fails. `--prune-baseline` reduces counts only after new and invariant failures are cleared. `--write-baseline` is for the initial snapshot and refuses an existing file. Never delete or regenerate the baseline to pass a new check. The CI workflows set `RIVA_DESIGN_BASE_REF` to the PR base or previous pushed commit, reject increased fingerprint counts and require pruning of resolved findings. The initial committed baseline requires explicit review. To reproduce the comparison locally, set `RIVA_DESIGN_BASE_REF` to the full SHA of an available reviewed commit. Invariant failures cannot be excepted. Duplicate semantic values and same-name UI components are informational: equal values do not necessarily mean equal semantics. For truly intentional exceptions, add a precisely scoped file/rule/value with rationale and review date to `EXCEPTIONS` in `quality.mjs`; do not suppress directories. Changes to component contracts, tokens and automation must have tests and manual review appropriate to scope. The executable token-reference test compares every documented root and dark value with `tokens.css`; the documentation CI also runs it.

## Using the foundation

Prefer semantic utilities (`bg-background`, `bg-card`, `text-foreground`, `text-fin-positive`, `ring-ring`) and current locale-driven `font-sans`/`font-display`; figures add `font-mono font-figures`. New typography utilities include `text-riva-label`, `text-riva-ui`, `text-riva-body`, `text-riva-card-title`, `text-riva-page-title`, `text-riva-section`, `text-riva-figure`. For controls use named `h-riva-control-md` and `min-h-riva-control-touch` as appropriate; existing utility geometry remains supported. `p-riva-space-4`, `gap-riva-space-3`, `max-w-content`, `z-riva-dialog` express named roles. Do not migrate every existing class just to apply these aliases.

For motion import from `@/lib/motion/tokens` (each app re-exports shared module). Direct feedback uses `DURATION.fast/base`, changes use `moderate/slow`, chart reveals use chart-specific timings. `centeredDialogMotion` preserves desktop scale/lift, `nativeDialogMotion` preserves native webapp entry; both honor reduced motion. A meaningful feature-specific animation can choose a separate choreography using tokens. Never force generic entrance on a distinctive feature. `dialog-focus.ts` is for custom overlays; `showModal()` handles native focus. Both require keyboard and focus-return testing before production claims.

For a token change: check whether a semantic role already exists; add root plus dark if theme-dependent, expose it in the preset as required, document exact value and usage, validate references and color contrast, then verify both apps. Shared motion values must match across CSS and TS. Use actual current consumers and compare outcomes, not visual sameness for its own sake.

## Optional visual smoke

With either local app already running and an installed browser plus `playwright-core`:

```sh
RIVA_QA_BASE_URL=http://127.0.0.1:3000 \
RIVA_QA_DIR=/absolute/path/to/qa-output \
PLAYWRIGHT_CORE=/absolute/path/to/playwright-core \
RIVA_QA_ADVISOR_DEMO=yes \
node design-system/visual-check.mjs
```

`RIVA_QA_CHROMIUM` optionally sets a local executable. Run with `RIVA_QA_BASELINE_DIR` to compare screenshots to a reviewed capture; changes are flagged for visual review (fonts, rendering and animation affect pixels). The smoke checks public landing/login and optional explicit fictional desktop Advisor demo at 375, 768 and 1280px with normal/reduced motion, visible headings, page overflow and page errors. It waits for the global entry loader and desktop hero canvas or its static fallback. Use `RIVA_QA_BASE_URL=http://127.0.0.1:3001` for webapp and omit the desktop demo option. Set `RIVA_QA_GUEST=yes` to add signed-out home, cash, reports and locked Advisor routes, including the visible guest banner. Set `RIVA_QA_LOCALE=fa RIVA_QA_THEME=light` for the Persian/light profile; the default is English/dark. The report records the requested and verified document direction/theme, and non-default filenames include the profile. Each context blocks service workers and external-origin requests. It performs no login or financial operations. The existing `webapp/scripts/workspace-check.cjs` and related scripts require a dedicated disposable test backend and never a real business. Test full RTL translation, authenticated light/dark UI, keyboard, touch, data states and interactions through their true entry points when available. Public smoke covers only the selected public/demo surfaces.

## Incremental migration and rollback

Audit before moving any shared code. Exact duplicates can move to a shared contract with identical output; Glisse, native dialogs, core ledger, marketing, auth and Advisor contexts remain purpose-built where needed. Keep color palette and existing layouts stable unless their redesign is separately authorized. Record the original branch/files and baseline, scoped change set and reverse patch; no force-reset, blanket cleanup, or silent dependency upgrade. Run the gate and actual user-surface checks after each migration. Document blockers separately from passes.

### Account selection and comparison

The dashboard blade dial uses absolute shares of available balances in one business currency. The signed ledger amount stays in the readout. A mouse preview names another sector without changing selection. Arrow keys, touch, previous/next and the searchable list remain independent ways to select accounts. The taller portion of the type strip identifies the selected account's group. Selecting a type opens its filtered list.

All comparison tracks span the same width, with zero at the inline start and 100% at the end. The vertical tick marks the selected account's share even if a filter hides that row. Filters never rebase the denominator. The reference label, percentages, signed amounts and selection check remain available without animation. Missing balances have no track. An all-zero ledger has no distribution. The dashboard owns loading and request errors, and the card retains its empty, unavailable and locked paths.
