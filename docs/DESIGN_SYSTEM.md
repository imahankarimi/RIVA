# RIVA Design System

**Status:** authoritative design constitution. `design-system/` is the executable token and primitive source; this document defines intent, usage and acceptance. `../AGENTS.md` governs engineering process, not visual values. A mismatch is evidence to investigate, not permission to redesign an adjacent feature.

**Version:** v2.1 — audited 29 December 2026 against the active working tree. Existing source and design quality are the starting point; implementation and visual QA limitations are recorded in §12. Phase 01 is documentation-only; Phase 02 adds incremental foundation and enforcement (see §15).

> **How to read this.** Sections 1–5 are *law*: they explain why the system looks
> the way it does and what you may not break. Sections 6–11 are *reference*: the
> measurements you need while building. If you are about to write a component,
> read the law sections, then look up the component.

---

## Contents

1. [Brand](#1-brand)
2. [Colour](#2-colour)
3. [Typography](#3-typography)
4. [Layout](#4-layout)
5. [Motion](#5-motion)
6. [Components](#6-components)
7. [Liquid Glass](#7-liquid-glass)
8. [RIVA Advisor](#8-riva-advisor)
9. [Financial UX](#9-financial-ux)
10. [Localisation and RTL](#10-localisation-and-rtl)
11. [Accessibility, performance, PWA](#11-accessibility-performance-pwa)
12. [Product-specific visual intelligence and audit](#12-product-specific-visual-intelligence-and-audit)
13. [Design governance and quality gates](#13-design-governance-and-quality-gates)
14. [Executable token reference](#14-executable-token-reference)
15. [Executable quality workflow](#15-executable-quality-workflow)

---

## 1. Brand

### 1.1 What RIVA is

RIVA is **financial intelligence for businesses**. It is not an expense tracker
and not a chatbot with a ledger attached. Its job is to turn accounting data
into meaning: what is happening, why it matters, what to do next.

> **Records. Intelligence. Visibility. Automation.**

The product is calm, precise, trustworthy and quiet. It should feel closer to a
well-made instrument than to a dashboard.

### 1.2 Product personality

| We are | We are not |
|---|---|
| Calm | Loud |
| Precise | Approximate |
| Trustworthy | Flashy |
| Minimal | Empty |
| Intelligent | Pretend-AI |
| Warm | Cute |
| Confident | Opinionated about the user's money |

The failure mode to avoid is the "generic AI SaaS" look: purple/cyan gradients,
glowing orbs, sparkle-everywhere, confetti micro-animations. RIVA's intelligence
is expressed through **restraint and correctness**, not decoration.

### 1.3 Brand palette

The fixed RIVA foundation is shared by both themes. The original desktop Advisor action and financial marks define the core application’s semantic palette. The CSS foundation uses RGB triplets to support opacity and SVG paint.

| Foundation token suffix | Name | Value |
|---|---|---|
| `midnight-navy` | Midnight Navy | `#071526` |
| `deep-navy` | Deep Navy | `#101C2C` |
| `electric-teal` | Electric Teal | `#2E9E9A` |
| `bright-cyan` | Bright Cyan | `#36C6D9` |
| `electric-blue` | Electric Blue | `#3F7BFF` |
| `vibrant-orange` | Vibrant Orange | `#F0783E` |
| `warm-copper` | Warm Copper | `#D4845A` |
| `vibrant-emerald` | Vibrant Emerald | `#27C281` |
| `vibrant-coral` | Vibrant Coral Red | `#F05B64` |
| `luminous-gold` | Luminous Gold | `#E5C07B` |
| `warm-ivory` | Warm Ivory | `#F7F7F3` |
| `soft-white` | Soft White | `#FFFFFF` |
| `steel-blue` | Steel Blue | `#71879B` |
| `slate-blue` | Slate Blue | `#607D94` |
| `deep-ink` | Deep Ink | `#10131A` |

Use the `--c-brand-*` foundation for fixed colors and semantic tokens for UI roles. Derived text and surface tones improve contrast using the same palette.

### 1.4 Logo

Assets live in each app at `public/brand/`:

| File | Use |
|---|---|
| `riva-logo.svg` | Full lockup — sidebar, desktop top bar, light mode |
| `riva-logo-dark.svg` | Full lockup for dark surfaces |
| `riva-mark.svg` | Mark only — collapsed rail, compact bars, PWA-adjacent chrome |
| `riva-mark-dark.svg` | Mark only, dark mode |
| `public/favicon.svg` | Browser tab |
| `public/icons/icon-{192,512}.png` | PWA install icons |
| `public/icons/icon-512-maskable.png` | PWA maskable icon |

**Logo rules**

- Rendered at **36px** (mark) or **108×36px** (lockup). Never scaled between
  those two sizes.
- Always give clear space of at least half the mark's height on all sides.
- Never place the logo on a busy image, never add a gradient to it, never outline
  it, never rotate it, and never re-colour it outside the light/dark pairs above.
- On the floating glass bar the logo sits on the glass material itself, which is
  a fixed brand surface — see §7.
- The lockup collapses to the mark, and the mark crossfades to the lockup, when
  the sidebar collapses (`Sidebar.tsx`). Keep that `AnimatePresence` swap.

**The wordmark is set in the RIVA sans, not in the SVG's own type.** If you need
a differently-tracked wordmark, use the provided asset rather than retyping it.

### 1.5 Iconography

- **Library:** `lucide-react`. It is the only icon set. Do not add a second.
- **Sizes:** 13 / 16 / 18 / 20 / 24px. Inside a 44px button, 16–18px.
- **Default stroke:** `2`. Use `2.2–2.5` only on the hero elements (mobile tab
  bar centre, AI Assistant avatar) and `1.75` never.
- **Colour:** icons inherit the text colour of the text they accompany. They are
  almost never coloured independently — a coloured icon without a coloured label
  reads as an unexplained signal.
- **RTL:** any glyph whose meaning depends on direction (arrows, chevrons,
  trend arrows) gets the `flip-rtl` class, which `globals.css` mirrors under
  `[dir="rtl"]`.
- **Domain icons:** transaction categories use `lib/categoryIcons.ts`
  (`iconFor`), which falls back to `Receipt`. Never pick a category icon inline.
- **Do not** hand-roll SVG icons, use emoji as interface iconography, or mix
  outline and filled styles in one view.

### 1.6 The receipt tear — the signature motif

The single place RIVA takes a visible creative risk.

`.receipt-tear` in `globals.css` draws a perforated edge via a repeating radial
gradient, and appears **only** on the AI Assistant's transaction confirmation
card, between the amount and the accounting-details disclosure. It is a quiet nod
to a paper receipt without illustrating one.

**Rules**

- Exactly one component may use it: `components/chat/TransactionCard.tsx`.
- Its punch colour tracks the page background (`--c-receipt-punch`), so it works
  in both themes without a second variant.
- Never use it on a card border, a divider, or a page edge.
- Everything around it stays deliberately quiet — that is what makes it land.

---

## 2. Colour

### 2.1 How colour works in RIVA

Every colour is an **RGB triplet** custom property, which lets Tailwind apply
alpha to it:

```css
--c-signal-500: 16 28 44;                 /* triplet, not #101C2C */
signal: { 500: "rgb(var(--c-signal-500) / <alpha-value>)" }
```

This indirection is what allows `bg-signal-500` to theme correctly in light and
dark **with no per-component `dark:` variant**. It is the single most important
mechanical rule in the system:

> **If a colour comes from a token, you never write `dark:` for it.**
> A `dark:` override on a token-backed colour means the token is wrong — fix the
> token, not the component.

### 2.2 Layer 1 — Foundation

The fixed palette is declared in `design-system/tokens.css`. The foundation
aliases `paper`, `surface`, `ink`, `line` and `signal` remain available in
Tailwind. They resolve through theme-aware CSS variables.

- Light surfaces use Warm Ivory and Soft White, with Deep Ink text.
- Dark surfaces use Midnight Navy and Deep Navy, with Soft White text.
- Steel Blue underlies secondary text and subtle borders. Text variants are
  adjusted for contrast in each theme.
- Primary actions use the original Advisor blue (#2868E8), with its #1451CC hover and press color and white foreground. Selection text uses Advisor’s #2260CF in light mode and #80AFFF in dark mode on the existing blue information surfaces. Electric Teal retains its cash and health meaning.
- Legacy status ramps resolve to emerald, gold and coral with text-safe variants.
- SVG charts consume the shared `design-system/chartColors.ts` paint values. Income and success fills use Advisor’s #008366 (light) and #4ADABA (dark). Expense and danger fills use #C85032 (light) and #FF947A (dark). Warning text uses Advisor’s #965309 (light) and #FFBC62 (dark), with the existing gold fill. Cash and health retain Electric Teal, savings retain Luminous Gold, and AI insights retain Bright Cyan. Light-mode status text on tinted surfaces keeps the existing contrast-safe semantic variants.
- `vibrant.css` provides selective financial and AI surfaces with semantic gradients, shared by both applications. Chart gradients preserve exact semantic stops and use unique instance IDs.

### 2.3 Layer 2 — Semantic tokens

Use these for all new UI. They name a *meaning*, so re-theming never requires
touching a component. Each maps to a Tailwind name in `tailwind-preset.ts`.

**Surfaces** — an ordered elevation ramp:
`sunken (0) < paper (1) < surface (2) < inset (3) < raised (4) < overlay (5)`

| Tailwind | CSS token | Use |
|---|---|---|
| `bg-paper` / `bg-background` | `--c-bg` | The page |
| `bg-surface` / `bg-card` | `--c-surface-1` | Cards and bars |
| `bg-surfaceInset` / `bg-muted` | `--c-surface-2` | Wells, table headers, code blocks |
| `bg-surfaceRaised` / `bg-popover` | `--c-surface-3` | Menus, popovers, dialogs |
| `bg-surfaceSunken` | `--c-surface-sunken` | Recessed areas behind a control |
| `bg-scrim` | `--c-overlay-scrim` | Modal / sheet backdrop |

**Text**

| Tailwind | Token | Use |
|---|---|---|
| `text-ink` / `text-foreground` | `--c-text` | Primary text, amounts, headings |
| `text-ink-soft` / `text-ink-soft` | `--c-text-soft` | Body copy, descriptions |
| `text-ink-faint` / `text-muted-foreground` | `--c-text-faint` | Labels, captions, axis text, metadata |
| `text-text-inverse` | `--c-text-inverse` | Text on an inverted surface |

Current opaque semantic text tokens were recalculated from the actual light/dark CSS values (sRGB relative luminance). Normal text must meet 4.5:1 regardless of a 12px label; 3:1 applies only to qualifying large text or non-text UI indicators. These measurements do not certify every rendered surface; test overlays, opacity and states separately.

| Foreground | Background | Light | Dark |
|---|---|---:|---:|
| `--c-text` | `--c-bg` | 17.30:1 | 18.35:1 |
| `--c-text-soft` | `--c-bg` | 6.29:1 | 8.48:1 |
| `--c-text-faint` | `--c-bg` | 5.66:1 | 6.92:1 |
| `--c-text-faint` | `--c-surface-1` | 6.08:1 | 6.47:1 |
| `--c-primary-fg` | `--c-primary` | 4.96:1 | 4.96:1 |
| `--c-fin-positive` | `--c-fin-positive-surface` | 5.56:1 | 7.03:1 |
| `--c-fin-negative` | `--c-fin-negative-surface` | 6.27:1 | 6.22:1 |
| `--c-ring` | `--c-bg` | 3.56:1 | 4.80:1 |

**Borders** — `border-line` (default), `border-line-soft` (inner dividers),
`border-line` + `signal-300` (active/selected), and `border-transparent`
(removing a border without changing layout).

**Primary action**

| Tailwind | Token |
|---|---|
| `bg-primary` | `--c-primary` |
| `hover:bg-primary/90` | alpha, or `--c-primary-hover` |
| `text-primary-foreground` | `--c-primary-fg` |
| `bg-primary-soft` | `--c-primary-soft` (selected nav, active tab) |
| `ring-ring` | `--c-ring` (focus outline) |

**Accent** — `bg-accent` / `text-accent-foreground`. Accent surfaces use the existing blue information surfaces and Advisor interaction colors for selected controls.

**Status** — each has a text-safe value, a `-fill` for solid backgrounds and
chart series, a `-surface` for pill backgrounds, and a `-fg` for text on a fill.

| Tailwind | Meaning | Typical trigger |
|---|---|---|
| `success-*` (`moss`) | Good news | Transaction recorded, budget met, positive margin |
| `warning-*` (`amber`) | Needs attention | Low runway, 80% of budget used, overdue soon |
| `danger-*` (`rose`) | Action required / failure | Unbalanced entry, failed request, destructive confirm |
| `info-*` (`slate`) | Neutral system messaging | Explanations, tips, informational banners |

**Financial semantics** — see §9 for the full treatment.

| Tailwind | Meaning |
|---|---|
| `text-fin-positive` | The business gained |
| `text-fin-negative` | The business lost |
| `text-fin-caution` | Pressure building |
| `text-fin-neutral` | Simply a number, no change |
| `text-fin-revenue` | Revenue series / line |
| `text-fin-expense` | Expense series / line |
| `text-fin-cash` | Cash and equivalents (teal) |
| `text-fin-debt` | Debt (caution, not danger, until late) |

**Advisor semantics** — see §8.

| Tailwind | Meaning |
|---|---|
| `advisor-insight` | RIVA stating something, informational |
| `advisor-recommendation` | RIVA asking you to do something, positive |
| `advisor-forecast` | Projected / uncertain — the coolest of the five |
| `advisor-risk` | Needs attention |
| `advisor-critical` | Act now |

### 2.4 Dark mode

The `.dark` class switches surfaces, text and borders while maintaining the
same semantic meanings. Both applications use their existing ThemeProvider and bootstrap script. The primary action uses Advisor blue with white text in both themes. Advisor’s existing workspace-specific shared-control values are retained in the central token stylesheet so the reference experience keeps its established appearance.

### 2.5 Rules

1. Use the shared tokens for colors, borders, fills, shadows and actions.
2. Use text-safe tokens for copy and exact brand fill tokens for visual marks.
3. Preserve semantic mapping across themes.
4. Supplement status colors with labels, signs, icons and chart patterns.
5. Verify contrast and interaction states in both themes.

---

## 3. Typography

### 3.1 Families

RIVA uses three current type families. Which one applies is decided **once**, by locale, in
`app/globals.css` — never per component.

| Locale | UI (`font-sans`) | Display (`font-display`) | Money (`font-mono`) |
|---|---|---|---|
| **fa** — Persian | **Vazirmatn** | Vazirmatn | JetBrains Mono → Vazirmatn |
| **en** — English | **IBM Plex Sans** | **IBM Plex Sans** | JetBrains Mono |

> **CORRECTION (verified 2026-12-06).** This table previously named Inter (UI)
> and Manrope (display). Neither is the active UI/display face in the current frontend layouts.
> Both apps import IBM Plex Sans:
> `webapp/app/layout.tsx:2` and `frontend/app/layout.tsx:2` both do
> `import { IBM_Plex_Sans, JetBrains_Mono } from "next/font/google"`, and
> `webapp/app/globals.css:77-86` wires `--font-ui` / `--font-ui-display` to
> `var(--font-ibm-plex-sans)`. English therefore has **one** family for both UI
> and display, not two. The note further down this section claiming IBM Plex is
> "legacy" describes a change that is not in the tree — IBM Plex is current.
> The iOS client follows the code, not the old table.

The mechanism:

```
html[data-locale="fa"] { --font-ui: 'Vazirmatn', system-ui, sans-serif; }
html[data-locale="en"] { --font-ui: var(--font-ibm-plex-sans), system-ui, sans-serif; }

tailwind:  sans: ["var(--font-ui)", …]   display: ["var(--font-ui-display)", …]
```

**This is the single seam that keeps bilingual typography correct.** Components
write `font-sans` and `font-display` and stay right in both languages.

> **Never hardcode a type family in a component.** Doing so
> fights English typography and leaves numeric contexts without a Persian
> fallback. If a font seems "wrong", fix `tokens.css`/`layout.tsx`, not the
> component.

**Why these faces**

- **Vazirmatn** — a genuine RTL-native Persian typeface with proper Persian
  glyph forms and diacritic positioning. Not a Latin font with Arabic fallback
  glyphs, which is what happens if you let an English face render Persian.
- **IBM Plex Sans** — current English UI and display family, a technical yet human tone with legible dense financial hierarchy. Use weight and scale rather than introducing a second display face.
- **JetBrains Mono** — money. Tabular by construction.

*(Note: this paragraph previously claimed IBM Plex Sans was legacy and had been
replaced. That change is not in the working tree — verified 2026-12-06. Both apps
load IBM Plex Sans today. See the correction note above.)*

### 3.2 Weights

| Weight | Use |
|---|---|
| 400 (Regular) | Body copy, table cells, helper text. The default. |
| 500 (Medium) | Labels, nav items, buttons, table headers |
| 600 (SemiBold) | Card titles, emphasis in dense data, mobile tab labels |
| 700 (Bold) | Page titles, display headings, amounts in KPI cards |

Do not use 800+. RIVA has no need for it.

### 3.3 Scale

RIVA's real type floor is **11px**, and most UI sits in a tight 11–17px band
because financial tables are dense. Display sizes are deliberately modest —
huge typography is one of the ways a finance product starts to look like a
startup landing page.

| Token / class | Size | Line height | Weight | Use |
|---|---|---|---|---|
| `text-[10px]` | 10 | 1.3 | 600 | Eyebrows, `uppercase tracking-wider` micro-labels only |
| `text-[11px]` | 11 | 1.4 | 600 | Stat card labels, timestamps, tab bar labels (9.5px) |
| `text-[11.5px]` | 11.5 | 1.5 | 500 | Secondary metadata, transaction subtitles |
| `text-[12.5px]` | 12.5 | 1.55 | 400–600 | Helper text, descriptions, badge text |
| `text-[13px]` | 13 | 1.5 | 500 | **Default UI text**, nav items, table cells |
| `text-[14px]` | 14 | 1.55 | 400–600 | Chat message body, emphasised cells |
| `text-[15px]` | 15 | 1.45 | 600 | Card titles, modal titles |
| `text-[17px]` | 17 | 1.3 | 700 | Page title in the top bar |
| `text-[21px]` | 21 | 1.25 | 700 | Section heading (mobile) |
| `text-[24px]` | 24 | 1.2 | 700 | Section heading (desktop) |
| `text-[26px]` | 26 | 1 | 600 | The amount on a transaction receipt card |
| `text-[28px]` | 28 | 1.25 | 700 | Auth screen welcome |

**Rules**

- Page titles are 17px/700 in the sticky top bar — not 32px. The top bar is a
  persistent fixture; it must not shout on every scroll.
- Section headings in the operational shell generally use 21–24px. A larger purpose-built headline is appropriate for a priority finding, Advisor decision surface, authentication, or editorial/marketing hero; do not copy this into dense ledger tables.
- Line height is at least `1.4` for anything below 14px, and `1.5` for body copy.
- Letter-spacing: `tracking-tight` on headings ≥15px, `tracking-wider` only on
  uppercase micro-labels ≤11px. Nothing in between.

### 3.4 Numeric and financial typography

This is the part that makes RIVA feel like a ledger rather than a website.

```css
.font-figures {          /* in globals.css */
  font-variant-numeric: tabular-nums;
  letter-spacing: -0.01em;
}
```

- **Every rendered amount uses tabular figures.** Apply `.font-figures` and
  almost always `font-mono` as well. In a column of amounts, digits must align
  vertically or the column is unreadable.
- **Never** use proportional figures for money.
- **Negative amounts** keep the minus sign inside the formatted number
  (`formatCurrency` emits U+2212 `−`, not a hyphen) so the alignment is exact.
- **Signed values** (`formatCurrency(x, cur, locale, { signed: true })`) prefix
  `+` or `−`. Do not build this by hand in a component.
- **Compact axis values** (`۸۴.۵M`) belong on charts only — never in a table cell
  or a KPI card where the exact figure matters.
- **Account IDs** are monospace and truncated (`account.id.slice(0, 9)`).

### 3.5 Persian typography

- **Vazirmatn, never a fallback.** See §3.1.
- **Persian digits** (`۰۱۲۳۴۵۶۷۸۹`) are produced by `lib/currency/index.ts`
  (`toPersianDigits`) and only in the `fa` locale. **Never** hand-write Persian
  digits in a component or a string.
- Persian numerals are *not* decimal-separated the same way: `toLocaleString` is
  always called with `"en-US"` and the digits are converted afterwards, so
  grouping stays `1,234,567` in both locales.
- **ZWNJ (half-space)** is correct in compounds like `هزینه‌ها`, `لوازم و
  ملزومات`, `می‌شود`. Do not replace it with a regular space.
- Persian copy is **not** a transliteration of English copy. It must read as
  natural Persian written by a Persian speaker. Ask rather than machine-translate
  financial terminology.
- Line height needs roughly 10% more room than English: use `leading-relaxed`
  for Persian body copy inside cards.

### 3.6 Rules

1. `font-sans` for UI, `font-display` for headings, `font-mono` + `font-figures`
   for money.
2. Never name a font family in a component.
3. In dense operational UI keep titles compact; larger editorial and intelligence headings must serve hierarchy and be tested for wrapping and responsive layout.
4. Never mix two type sizes closer than 1px apart in the same block.
5. Uppercase + `tracking-wider` is for 11px-and-under micro-labels only. Persian
   has no uppercase — those labels must be `normal-case` in `fa`.

---

## 4. Layout

### 4.1 Page structure

This is the default core financial-workspace skeleton. Advisor, auth, marketing, and the mobile PWA intentionally have different shells. They share token semantics, accessibility and navigation behavior, not identical geometry.

```
┌──────────────────────────────────────────────────────────────┐
│ Topbar  h-16, sticky, border-b, bg-paper/90, backdrop-blur   │  desktop & mobile
├───────────┬──────────────────────────────────────────────────┤
│           │  Page content                                    │
│  Sidebar  │  full available width, px-4 sm:px-6            │
│  248px    │  Page header: eyebrow + title + optional action   │
│  (76px    │  Content sections separated by --section-gap     │
│  rail)    │                                                  │
│           │  pb-[safe-area + 80px] on mobile                  │
├───────────┴──────────────────────────────────────────────────┤
│        Floating Liquid Glass tab bar (mobile only)            │
└──────────────────────────────────────────────────────────────┘
```

- **Sidebar** — desktop only (`lg:flex`), inset as a rounded card
  (`m-2 rounded-xl bg-sidebar`), animates 248 ↔ 76px on hover with a spring.
- **Topbar** — each page renders its own `Topbar`; it is not mounted at shell
  level. 64px, sticky, translucent paper with a backdrop blur.
- **Content column** — fills the available width after the navigation rail, using `max-w-content` (100%) and one 16px / 24px responsive gutter. No centered fixed-width islands or empty side strips.

### 4.2 Containers

| Token | Value | Use |
|---|---|---|
| `max-w-content` | 100% | Available internal workspace width, after navigation |
| `max-w-4xl` | 896px | Auth screen split layout |
| `max-w-2xl` | 672px | Dialogs, settings modal |
| `max-w-sm` | 384px | Modals, add-transaction sheet |
| `max-w-[360px]` | 360px | Chat bubbles, transaction receipt card |

Outer workspaces always follow the navigation rail, including on ultrawide displays. Use 16px below 640px and 24px from 640px onward, with only one gutter owner. Keep localized text measures, dialogs and individual message bubbles purpose-sized; do not constrain the entire page to their measure. Public marketing/auth compositions retain intentional reading widths.

### 4.3 Grid

| Pattern | Classes | Use |
|---|---|---|
| KPI row | `grid gap-3 sm:grid-cols-2 lg:grid-cols-4` | 4 stat cards |
| Card grid | `grid gap-4 sm:grid-cols-2 lg:grid-cols-3` | Advisor, accounts |
| Feature grid | `grid gap-3 sm:grid-cols-2 lg:grid-cols-3` | Insights |
| Transaction table | `grid-cols-[1fr_140px_110px_120px_32px] min-w-[600px]` | Desktop table |
| Money row | `flex items-center justify-between` | Every amount row |
| Tab bar | `grid w-fit grid-cols-5 items-end` | Mobile navigation |

**Gap vocabulary:** `gap-2` inside a component, `gap-3` between related cards,
`gap-4` between card groups, `space-y-6` between page sections.

### 4.4 Spacing scale

A 4px base grid. Tailwind's full scale remains available; these are the values
RIVA actually uses.

| Token | px | Use |
|---|---|---|
| `1` | 4 | Icon-to-label inside a tight control |
| `2` | 8 | Between a label and its value, chip padding |
| `3` | 12 | Card internal padding (mobile), grid gaps |
| `4` | 16 | Card padding (desktop), `--gutter`, page `px-4` |
| `5` | 20 | Large card padding |
| `6` | 24 | `--section-gap`, page `sm:px-6` |
| `8` | 32 | Between major blocks |
| `10` | 40 | Empty-state vertical rhythm |
| `12` | 48 | Empty-state padding (`py-12 sm:py-16`) |
| `16` | 64 | Rare |

**Rules**

- Page horizontal padding is always `px-4 sm:px-6`.
- Card padding is `p-3.5 sm:p-4` for stat cards, `p-4` / `p-5` for content cards,
  `p-6` for dialogs.
- Between page sections: `space-y-6`.
- Never use a spacing value that is not a multiple of 4 (or 2 for icon nudges).

### 4.5 Breakpoints

RIVA uses Tailwind defaults and nothing custom:

| Prefix | Width | RIVA's behaviour |
|---|---|---|
| *(base)* | < 640 | Single column. Floating glass tab bar. Sheets instead of side panels. |
| `sm:` | ≥ 640 | Two-column grids. `sm:px-6` gutters. |
| `md:` | ≥ 768 | **RIVA Web only** — desktop sidebar and desktop bar replace the mobile ones. |
| `lg:` | ≥ 1024 | **RIVA Main only** — desktop sidebar replaces the drawer + bottom bar. |
| `xl:` | ≥ 1280 | Rarely used. |

> **Note the divergence.** RIVA Main switches at `lg`, RIVA Web at `md`. This is
> deliberate and pre-existing — do not "fix" it casually, but do keep a feature's
> breakpoint consistent *within* an app.

### 4.6 Responsive rules

- **Mobile is the primary target.** RIVA is a PWA; the phone layout is not a
  degraded desktop layout.
- New touch targets must be **≥ 44px** (`--touch-min`); dense desktop-only exceptions require equivalent keyboard access and must not apply on touch. Inputs must be ≥ 16px on mobile to prevent zoom on focus.
- Tables become cards below `md`/`lg`. `TransactionRow` ships both a grid row and
  a stacked card variant rather than hiding data.
- Charts that cannot compress gracefully must switch to a simpler form
  (a `MiniBarChart` instead of a line chart), not shrink illegibly.
- `overflow-x-auto` on a table is a last resort, not a layout strategy.
- Never rely on hover for anything essential — it does not exist on touch.
  Hover states are enhancements only.

### 4.7 PWA layout

- `viewportFit: "cover"` plus `env(safe-area-inset-*)` padding on every fixed
  element. This is why the glass bar can float flush to the bottom edge.
- The mobile nav is `pointer-events-none` with pointer events restored on the
  pill, so the transparent gutter never blocks content scrolling.
- Content bottom padding clears the floating bar:
  `pb-[calc(env(safe-area-inset-bottom)+80px)]`.
- The chat composer uses a similar offset so it never sits under the bar or the
  keyboard. See `MOBILE_ASSISTANT_IMPROVEMENTS.md` for the reasoning.
- The service worker (`public/sw.js`) deliberately caches **nothing**. Financial
  data must always come from the network. Do not add a cache without an explicit
  product decision about staleness.

---

## 5. Motion

Motion in RIVA is **short, physical and purposeful**. The governing rule:

> If an animation does not communicate something, delete it.

Use quick feedback for direct manipulation and longer, controlled reveals for
content and financial charts. Animate visible data without delaying input.

### 5.1 Tokens

Canonical values live in `design-system/motion.ts` (re-exported by each app’s
`lib/motion/tokens.ts`) and mirror the CSS custom properties in `tokens.css`.

| Token | Value | Use |
|---|---|---|
| `DURATION.fast` | 150ms | Press, focus and small state changes |
| `DURATION.base` | 240ms | Dropdowns, tooltips, tabs |
| `DURATION.moderate` | 360ms | Rows, disclosure and content changes |
| `DURATION.slow` | 460ms | Dialogs and large panels |
| `DURATION.entrance` | 420ms | Page and card entrances |
| `DURATION.reveal` | 700ms | Viewport-triggered sections |
| `DURATION.chart` | 800ms | Line and area traces |
| `DURATION.barChart` | 600ms | Bar growth |
| `DURATION.donutChart` | 680ms | Donut and sector reveals |
| `DURATION.chartPoint` | 200ms | Individual data point appearances |
| `STAGGER_SECONDS` | 50ms | Bounded list entrance offsets |
| `EASE_OUT` | `cubic-bezier(0.16, 1, 0.3, 1)` | Entrances — fast out, gentle settle |
| `EASE_REVEAL` | `cubic-bezier(0.22, 0.61, 0.36, 1)` | Content and chart reveals |
| `EASE_STANDARD` | `cubic-bezier(0.4, 0, 0.2, 1)` | Two-way transitions |
| `SPRING_SNAPPY` | stiffness 500, damping 32 | Buttons, tap feedback |
| `SPRING_SOFT` | stiffness 300, damping 26 | Panels, sidebar width, sheets |

**Always import from `lib/motion/tokens.ts`.** Do not inline a duration or an
easing curve. (Several components have historically re-declared `EASE_OUT`
locally; that is drift, not a pattern.)

### 5.2 Motion vocabulary

| Interaction | Treatment |
|---|---|
| Page/section entrance | `fadeUp` — fade + 6–10px rise, 420ms, `EASE_REVEAL` |
| List entrance | `staggerContainer(0.05)` + `staggerItem` |
| Card hover | `hoverLift` — scale 1.015, y −2px |
| Button press | `whileTap={{ scale: 0.97 }}`, `SPRING_SNAPPY` |
| Dropdown / popover | opacity + `y: -6px` + `scale: 0.98` → rest, 240ms |
| Sheet / bottom sheet | Spring `y`, or `stiffness 300, damping 30` |
| Sidebar collapse | `SPRING_SOFT` on width |
| Active nav pill | Shared `layoutId` — a sliding pill, not a colour swap |
| Thinking indicator | 3 dots, `animate-pulse-dot`, 0/150/300ms offsets |
| Number change | `AnimatedNumber` — counts to the new value |
| Theme toggle icon | Rotate ±90° + scale 0.6, 360ms |

### 5.3 Rules

1. **Everything respects `prefers-reduced-motion`.** `globals.css` neutralises
   all animation globally. Do not opt out with `!important`.
2. **Financial work surfaces must not scroll-jack or run gratuitous loops.** Editorial landing storytelling (`components/landing/` uses GSAP/Lenis) may use scroll-linked motion when it communicates an idea, remains skippable, and has static reduced-motion and low-power fallbacks. Brand/auth illustrations are bounded atmospheric exceptions, not reusable dashboard decoration.
3. **No motion on numbers that the user is reading.** `AnimatedNumber` is for
   KPI cards only, and it must be short.
4. **Directional transitions must be direction-agnostic.** A hover that lifts
   works in both LTR and RTL; a slide that assumes "from the left" does not.
5. **Entrances happen once.** Nothing re-animates on every re-render.
6. **Sheets slide; modals scale.** A bottom sheet uses vertical spring travel; a
   centred dialog scales from 0.98.

---

## 6. Components

Rules below are binding. Sizes are the ones actually used in the codebase.

### 6.1 Buttons — `components/ui/Button.tsx`

Use the shared business controls in `design-system/primitives.ts` and `controls.css` through each app’s `ui/Button` and `ui/Input`. The PWA keeps Glisse event handling and native chrome. Explicit native glass and filled controls retain their treatment.

| Intent | Face and label |
|---|---|
| Primary and default | Primary fill with primary foreground, pressed edge settles on activation |
| Secondary | Primary soft surface and its paired foreground |
| Ghost and outline | Transparent or solid surface with an ink label, muted hover |
| Danger | Danger fill and danger foreground for the final confirmation |
| Destructive | Danger surface and danger text for a reversible step such as opening a confirmation |
| Link | Interaction color and hover underline |

- Maintain the small, medium, large and icon density variants with a minimum 44px target and 48px large action. Keep labels readable when wrapping.
- Hover identifies the target without zoom. Press compresses to .985 with a one-pixel displacement over the fast duration. Release uses base timing and the RIVA curve. Reduced motion keeps the immediate face change.
- Disabled actions retain their space. Keyboard focus uses an external interaction outline and fields gain a soft halo. Invalid fields keep their danger border during focus.
- The incremental quality gate checks both app imports and opaque normal, hover, pressed, soft and destructive text pairs at 4.5:1 in both themes. Check rendered disabled states, outlines and overlapping layers separately.
- **One primary button per view.** If you need two, one of them is secondary.
- Destructive actions require a confirmation step (`AlertDialog` pattern), not
  just a `danger` button.

### 6.2 Inputs — `components/ui/Input.tsx`, `Textarea.tsx`, `Label.tsx`

- Shared Input uses the surface and strong border tokens, small radius and minimum touch height. Keep a minimum 16px input on mobile and coarse pointers.
- Placeholder is `text-ink-faint`. Label sits above at `text-[12.5px] font-medium`.
- **Text inputs must be ≥ 16px on mobile** or iOS zooms on focus. This is not
  optional.
- Error state: `border-danger` + a `danger` message below at `text-[11.5px]`.
  Never colour the border alone — colour alone fails accessibility.
- Money inputs use `AnimatedAmountInput` + `NumericKeypad`, not a plain `Input`.

### 6.3 Selects — `components/ui/Select.tsx`

Custom listbox (button + `motion.ul role="listbox"`), **not** a native `<select>`,
so it can be styled and translated.

- Trigger matches input styling. Chevron at `end`, 16px, `text-ink-faint`.
- Options: `py-2 px-3`, `text-[13px]`, hover `bg-surface-muted`,
  selected `bg-signal-50 text-signal-700`.
- Closes on outside `mousedown` and on `Escape`.
- Always include a `placeholder` in the app's language, never an empty state.

### 6.4 Dropdowns & popovers — `DropdownMenu.tsx`, `Popover.tsx`

- Surface `bg-surface-raised`, `border border-line`, `rounded-md`,
  `shadow-raised`, `py-1`.
- Item: `px-3 py-2 text-[13px]`, icon 14px at `gap-2`.
- Enter/exit: opacity + `y: -6px` + `scale: 0.98`, 180ms, `EASE_OUT`.
- Close on outside pointerdown and on `Escape`. **Every** dropdown.
- Positioned with logical properties (`start-0` / `end-0`), never `left`/`right`.
- `Popover` centres itself on its trigger and mirrors under RTL.

### 6.5 Modals & dialogs — `Modal.tsx`, `Dialog.tsx`

- Centred, `max-h-[85vh]`, `rounded-lg` (16px) — `Dialog` uses `rounded-2xl`,
  `Modal` uses `rounded-xl`; prefer `Modal` for new work.
- Backdrop `bg-ink/25` light, `bg-black/40` dark.
- Enter: `pop-in` (`scale 0.98 → 1`). Exit: same, 200ms.
- `Escape` closes; body scroll is locked while open.
- Title at `text-[15px] font-semibold`; actions bottom-right, `gap-2`.
- **Never more than one modal open.**

### 6.6 Sheets & bottom sheets — `Sheet.tsx`, `WebappSettingsModal`, More sheet

- Edge-anchored panels: `w-[340px]`, `border-s`, `shadow-raised`.
- Bottom sheets: `max-h-[85vh]`, `rounded-t-3xl`, spring `y` travel,
  `pb-[max(env(safe-area-inset-bottom),12px)]`, with a grabber
  (`h-1 w-10 rounded-full`).
- Full-screen on mobile (`h-[90vh]`), centred card from `sm:` up.
- Sheets are the mobile replacement for a side panel. Prefer them over
  squeezed desktop layouts.

### 6.7 Cards — `components/ui/Card.tsx`

Slots: `Card`, `CardHeader`, `CardTitle`, `CardDescription`, `CardAction`,
`CardContent`, `CardFooter`.

- `bg-card text-card-foreground rounded-2xl shadow-subtle ring-1 ring-line`.
- Padding `p-4`, header `pb-2`. Radius 16px — RIVA's default card radius.
- Internal gap `gap-3`; a title plus value plus trend is the standard KPI card.
- **Card count discipline.** A page should have 2–4 cards, not a wall of them.
  Prefer a list, a table, or plain text on a surface. This is the single most
  common way RIVA pages go wrong.
- The signal ramp is used deliberately so severity is readable *before* the text
  is. A risk card is `amber`, a critical card is `rose` — never both.
- Cards that are not interactive get no hover state and no shadow change.

### 6.8 Tables — `Table.tsx`, `TransactionRow`

- Header row: `bg-muted/50`, `text-[11.5px] font-semibold uppercase tracking-wider text-ink-faint`.
- Row height ≥ 44px for touch. Rows: `border-b`, hover `bg-muted/50`,
  selected `bg-primary-soft`.
- **Right-align amounts.** Always. Amounts are the only right-aligned content.
- Amount cells: `font-mono font-figures text-[14px] font-semibold`.
- Dates and categories are `text-ink-faint`; the description carries the weight.
- Mobile: the row becomes a stacked card (`TransactionRow` ships both variants).
  Never hide a column without moving its value somewhere visible.
- Row click opens a detail surface — a row that looks clickable must be.

### 6.9 Tabs & segmented controls — `Tabs.tsx`, `TransactionTypeTabs`

- Segmented pill: active `bg-surface text-ink shadow-subtle`,
  inactive `text-ink-soft hover:text-ink`.
- Sliding indicator via a shared `layoutId` — a moving pill, not a colour swap.
- Height `h-8`, label `text-[12.5px] font-medium`, radius `rounded-md`.
- `role="tablist"` / `role="tab"` with `aria-selected`.
- Never more than 5 tabs. If there are more, use the More sheet.

### 6.10 Navigation

**Sidebar (desktop).** Inset rounded card, 248px → 76px rail on hover
(`SPRING_SOFT`). Sections in order: Operate → Financials → Intelligence →
Plan → System. Active item gets the sliding `layoutId` pill plus
`font-semibold`. Bottom of the rail holds Quick Actions, then the business
switcher, then the profile menu. Below `lg` it is replaced entirely by the
drawer + floating bar.

**Floating mobile navigation.** `MobileNav.tsx` (RIVA Main) /
`MobileTabBar.tsx` (RIVA Web). Exactly five items, the Assistant centred and
rendered as the raised inverted hero tab (`scale-[1.07]`), labels 9.5px/600,
`pb-[max(env(safe-area-inset-bottom),12px)]`, `pointer-events-none` wrapper.
Full navigation lives in the More sheet / drawer.

**Topbar.** `h-16`, sticky, `border-b border-line bg-paper/90 backdrop-blur`,
`px-4 sm:px-6`. Left: mobile menu button. Centre: title + subtitle
(`text-[17px] font-bold`, subtitle hidden below `sm`). Right: theme toggle,
language switcher, profile avatar (`h-9 w-9 rounded-full bg-primary`).

### 6.11 Business switcher & profile menu

- Trigger: `rounded-md`, `hover:bg-sidebar-accent`, avatar tile `h-8 w-8
  rounded-md`, name `text-[13px] font-medium`, currency `text-[11.5px]
  text-ink-faint`, `ChevronsUpDown` at `end`.
- **It must be a real list**, not a cycle-on-click. Cycling silently mutates
  state the user cannot see coming. (Both apps currently cycle in the sidebar —
  see `AGENT.md` Known Issues.)
- Profile menu: `w-56 rounded-md border border-line bg-surface shadow-raised`,
  header block with name + email, then Edit profile, then Log out in
  `text-danger`.
- Log out always routes to an existing sign-in route.

### 6.12 Toasts — `Toast.tsx`

- Bottom-anchored (or top-right on desktop), `rounded-lg`, `shadow-raised`,
  `max-w-sm`, `gap-2.5`.
- `auto-dismiss` at ~4s; success auto-dismisses, error **persists** until
  dismissed — an error the user missed is an error that happened twice.
- Types: `success` (moss), `error` (rose), `info` (slate), `warning` (amber).
- Never toast for something the user must act on — use an inline message.
- One toast at a time per type; new messages replace, they do not queue up.

### 6.13 Alerts / banners — `Alert.tsx`, `WebappNotice.tsx`

- Variants: `default`, `success`, `warning`, `destructive`.
- Left icon 16px, `rounded-md`, tinted background (`*-surface`) with a
  `*-700` icon and text, `border-line` or no border.
- Used for persistent, page-level context (demo-data notice, currency locked,
  connectivity problem). Not for transient feedback — that is a toast.
- `WebappNotice` renders **only** for `variant="demo"`. Any other variant is a
  silent no-op; that is a trap, prefer `Alert` unless the notice is the demo
  banner.

### 6.14 Empty, loading & error states — `StateViews.tsx`, `Skeleton.tsx`

Every data surface needs all three. This is not optional.

- **Loading** — `SkeletonCard` with `animate-pulse bg-muted`. Skeletons must
  approximate the real layout's shape, otherwise the page jumps on load. Never a
  spinner where a list will appear.
- **Empty** — `EmptyState`: icon 32–48px in `bg-primary-soft`, title
  `text-[15px] font-semibold`, body `text-[13px] text-ink-soft`, and **one**
  primary action. Explain *why* it is empty and what to do next.
- **Error** — `ErrorState`: `danger` icon, what failed, and a retry action.
  Never a raw error message.
- **Demo** — a visible `WebappNotice variant="demo"`. RIVA never shows fake data
  without saying so.

### 6.15 Tooltips — `Tooltip.tsx`

- Delay 400ms, `rounded-md bg-primary text-primary-foreground px-2.5 py-1.5
  text-[12px] font-medium shadow-raised`.
- Supplementary only. Never put information *only* in a tooltip — it is
  unreachable on touch.
- No tooltip on a touch-primary control.

### 6.16 Skeleton, avatar, badge, progress, separator

- `Skeleton` — `animate-pulse rounded-md bg-muted`.
- `Avatar` — initials only, `rounded-full`, sizes `sm/md/lg`. Fall back to the
  initial when an account logo fails to load.
- `Badge` — `rounded-full px-2 py-0.5 text-[10px] font-semibold`, tinted
  background with a `-700` text. For status words only, never for long labels.
- `Progress` — 4px track, `rounded-full`, `bg-primary` fill, no label inside.
- `Separator` — `bg-line`, 1px, `border-s` or `border-b` depending on axis.

### 6.17 Charts — `Chart.tsx`, `components/reports/*`, `components/analytics/*`

- **Palette comes from one place.** Recharts writes raw SVG attributes and
  cannot resolve CSS variables, so the chart palette is mirrored as explicit
  light/dark hex values in `components/reports/chartColors.ts`. Never pass a
  raw hex to a chart component — use `useChartColors()` (or `CHART_COLORS` as a
  non-component fallback). The five series are `chart-1…5` (navy, moss, steel,
  amber, rose), kept in sync with `tokens.css`.
- **Semantics drive hue, not brand.** Revenue / positive flows are moss;
  expenses / negative flows are rose; brand navy is reserved for neutral,
  non-polarised elements. Never colour a series green just because it is "a
  line on a chart".
- **Container.** Wrap every chart in `ChartContainer` with a `config` mapping
  series keys → labels; it handles theme, unique ids and `ResponsiveContainer`
  sizing. Charts sit on `bg-card ring-1 ring-line rounded-2xl p-4` like any
  other card — no glass, no gradient backgrounds.
- **Axes and grid.** Grid: `rgba(113,135,155,.18)` light / `.25` dark — one
  hairline weight, no axis borders. Axis labels: `ink-faint`, `text-[11px]`.
  Compact values (`۸۴.۵M`) are allowed on axes only, never in table cells.
- **Tooltip.** Use `ChartTooltip` from `components/reports/ChartTooltip`:
  `bg-surface border border-line shadow-raised rounded-md px-3 py-2`,
  `font-mono font-figures` for values, no arrow gimmicks.
- **RTL exception.** Charts render `dir="ltr"` deliberately — time flows
  left-to-right in both locales (§10.3). Do not mirror them.
- **Accessibility.** Every chart needs a text equivalent (a table, a summary
  sentence, or `aria-label` with the same figures) — a chart alone is not an
  accessible representation (§11.1).
- **Degradation.** Below the mobile breakpoint, compress rather than shrink:
  fewer ticks, a simpler chart form (`MiniBarChart` instead of a line chart),
  or horizontal scroll with a visible affordance — never an illegible squint.
- **Aggregations are backend truth.** Charts plot numbers returned by the
  backend/reports API (or the page's existing derived data). Do not recompute
  totals client-side (§9.3 profit rule applies to all series).

### 6.18 Financial metric displays — `StatCard`, KPI rows, money cells

- **`StatCard` anatomy:** label (`text-[12.5px] text-ink-faint`) + tone icon
  chip (`h-8 w-8 rounded-lg`, `*-100` bg / `*-700` fg) on the top row; value in
  `font-mono font-figures text-[23–25px] font-semibold`; optional trend chip
  beneath; a 1px tonal gradient accent along the card's top edge. Tones:
  `default` (signal), `positive` (moss), `negative` (rose) — tone follows
  **meaning**, not raw sign (`invertTrendColor: true` for e.g. expenses, where
  an increase is unfavourable).
- **Trend chip** carries arrow + percentage + comparison label ("vs last
  month"). Colour follows favourability; the arrow always shows the raw
  direction so colour is never the only signal.
- **Values animate** via `AnimatedNumber` (count-up on mount/change). Under
  `prefers-reduced-motion` the animation is killed globally — the value must
  still render correctly as its final number.
- **Money anywhere:** `font-mono font-figures`, tabular figures, localized via
  `lib/currency` (Persian digits under `fa`), IRR shown as Toman per §9.1.
  Negative amounts use `fin-negative` and a leading minus (never parentheses
  unless the Reports export already uses them).
- **KPI rows / metric strips:** max 4 metrics per row on desktop, 2-up on
  mobile; each cell is a Card, never a glass panel; never place more than one
  animated number in the same visual focal point.
- **Percentages:** one decimal place (`12.4%`), always paired with direction
  and period. Percent change of a near-zero base is omitted, not shown as
  ±9999%.

---

## 7. Liquid Glass

Liquid Glass is RIVA's one indulgence. It is what makes the phone experience
feel like a native app rather than a desktop layout squeezed onto a small
screen.

### 7.1 The rules

1. **Navigation only.** The floating tab bar, the mobile top bar, the desktop
   top bar, the More sheet. Cards, tables, forms and money surfaces stay
   **opaque and crisp** — blurring a table makes numbers harder to read, and a
   financial product that blurs its numbers has failed.
2. **One material.** Top bar and tab bar share the same recipe so the app reads
   as a single physical system.
3. **It does not invert.** Under `.dark` only the *tint* changes. Blur,
   translucency and border strength are properties of the material, not of the
   theme.
4. **It carries its own text.** Because the fill is a fixed brand material,
   content on it uses the fixed `deep-ink` / `warm-white` constants, not the
   theme-dependent `ink` / `onSignal` tokens.
5. **Floating, not welded.** Inset from the edges with a visible gap, rounded,
   with a shadow that separates it from content. Never a full-bleed strip.

### 7.2 The material

Defined once in `design-system/glass.ts`:

| Token | Light | Dark |
|---|---|---|
| Background | `white/65` | `surface/52` |
| Border | `white/50` | `white/10` |
| Blur | `20px` (18px top bar) | same |
| Shadow | `0 16px 40px -12px rgba(16,28,44,.22)` | `0 12px 32px -10px rgba(0,0,0,.45)` |
| Specular | white @ 45% | warm white @ 15% |

The **specular glow** is a soft radial highlight along the top edge standing in
for light catching a curved glass edge. It is the detail that separates "blurred
rectangle" from "glass". Keep it subtle — anything stronger reads as plastic.

Radius is `rounded-3xl` (28px) for the floating bar, which is the one place RIVA
is genuinely generous with rounding.

Usage:

```tsx
import { GLASS } from "@/components/webapp/glass";   // webapp
import { GLASS } from "@/components/layout/glass";   // frontend

<div className={cn("relative rounded-3xl", GLASS.base, GLASS.glow)} />
```

> **These are literal class strings, not dynamic ones.** Tailwind's JIT scans
> source text, so the class names must remain statically present in `glass.ts`.
> Never build them at runtime.

---

## 8. RIVA Advisor

### 8.1 What Advisor is

RIVA Advisor is the **intelligence layer**. Its purpose is to transform
financial data into meaning:

- business health · trends · risks · cash pressure · declines
- opportunities · recommendations · forecasts · actionable insights

It must **not** feel like a generic chatbot. The distinction is concrete:

| A chatbot | RIVA Advisor |
|---|---|
| Answers the question you asked | Tells you what you did not know to ask |
| Text in a bubble | Severity-ranked, structured findings |
| Says "revenue is up 12%" | Says "revenue is up 12% — but costs rose 31%, so margin fell" |
| Generic purple/cyan | Brand navy and the status ramp |

Advisor's authority must come from **being grounded in the real ledger**. The production-facing data contract must use authenticated business evidence; the core RIVA AI chat has its own conversation and transaction confirmation contract. The desktop Advisor currently imports explicit sample data and local storage (`frontend/components/advisor/demo.ts`, `Advisor.tsx`); do not infer live integration from its polish. The webapp Advisor uses the business-scoped `/api/businesses/{id}/advisor` GET/PUT, with local derivation of findings and revision-aware saving. This is not proof every demo capability is live. Keep sample data visibly labeled and never silently substitute it for real evidence.

### 8.2 Severity model

Five levels, and the visual treatment must escalate monotonically — a
higher-severity finding must never look calmer than a lower one.

| Level | Token | Colour | Meaning | Example |
|---|---|---|---|---|
| `insight` | `--c-advisor-insight` | Bright Cyan | Informational | "Sales are concentrated in 2 clients" |
| `recommendation` | `--c-advisor-recommendation` | Electric Teal | Do this | "Renegotiate the supplier contract" |
| `forecast` | `--c-advisor-forecast` | Slate Blue | Projected | "Cash covers 6 weeks at the current burn" |
| `risk` | `--c-advisor-risk` | Luminous Gold | Needs attention | "Expenses up 31% while revenue is flat" |
| `critical` | `--c-advisor-critical` | Vibrant Coral Red | Act now | "Runway under 3 weeks" |

Forecast is deliberately the **coolest** of the five, and forecast series are
additionally drawn with a **dashed stroke** in charts. A projection must never
look as certain as a fact.

### 8.3 Anatomy of an insight

```
┌──────────────────────────────────────────────┐
│ ◆ Risk        Expenses +31% vs revenue +4%   │  ← severity chip + headline
│                                              │
│ Costs grew far faster than revenue this      │  ← the "why", 2–3 lines max
│ quarter, compressing margin by 9 points.     │
│                                              │
│ Last 30 days · 41 transactions              │  ← grounding: metric + period
│                                              │
│ [ Review expenses ]            Disregard    │  ← optional action
└──────────────────────────────────────────────┘
```

Rules:

- **Lead with the finding, not with the framing.** "Expenses up 31%" beats
  "I've noticed a trend in your expenses".
- **Always cite the metric and the period.** "Revenue is down" is useless;
  "Revenue is down 12% over the last 30 days" is actionable.
- **Severity is visual first.** The chip colour must be readable before the text.
- **One recommendation per card.** A card that lists five actions has none.
- **Never state a number without its basis.** If Advisor cannot ground it, it
  must say the data is unavailable rather than estimate.

### 8.4 Component language

| Surface | Treatment |
|---|---|
| Insight card | `rounded-2xl bg-card ring-1 ring-line p-4`, severity chip top-start, optional action bottom |
| Severity chip | `rounded-full px-2 py-0.5 text-[10px] font-semibold`, `*-surface` background, `*-700` text |
| Health score | Semicircular SVG gauge + per-factor ring breakdown. Score is a number `0–100`, never a bare colour. |
| Recommendation | `advisor-recommendation` chip + a single primary action button |
| Forecast band | Steel fill at low opacity with a **dashed** boundary line; label carries the confidence |
| AI message | `rounded-bl-sm border border-line bg-surface`, `text-[14px]`, max width 360px |
| Thinking state | Three pulsing dots, `animate-pulse-dot`, staggered 0/150/300ms. **No typing animation, no fake progress bar.** |

### 8.5 Prohibited

- Generic purple AI gradients. Use restrained Bright Cyan and Electric Teal lighting against Midnight Navy.
- Random sparkle decoration or a generic AI avatar. Existing RIVA AI/Advisor marks (`RivaAiIcon`, `AdvisorBrand`) are approved brand glyphs; do not replace them with a new generic icon.
- Avatar-with-a-robot-face.
- Typing character-by-character animations.
- Confidence expressed as a percentage with no basis.
- A recommendation with no concrete next step or unexplained unsupported action. An externally executed business step may remain a clearly labeled recommendation; do not fake an in-app action.

---

## 9. Financial UX

Financial data is where RIVA earns trust. These rules are the highest-priority
part of the system.

### 9.1 Currency model

This is business logic, not styling — but it dictates how amounts must render.

**Supported currencies:** `IRR`, `TOMAN`, `USD`, `EUR`, `GBP`
(`SUPPORTED_CURRENCIES` in `backend/schemas.py`, mirrored in
`lib/currency/index.ts`).

**The rules**

1. **A business has exactly one base currency, chosen at signup and permanent.**
   It is locked in three places: the schema (`BusinessCreate.base_currency` is
   required with no default; `BusinessUpdate` sets `extra="forbid"` so sending a
   new currency is a 422, not a silent ignore), the endpoint (every write
   overwrites the caller's currency with the business's), and the engine
   (`create_journal_entry` re-checks it so no future caller can bypass it).
2. **There is no currency conversion anywhere in the app.** No FX rates, no
   conversion table. Every amount is displayed in the base currency, as-is.
3. **Toman and Rial are distinct ledger units, not two names for one.** They are
   the same real-world currency at a fixed, exact 10:1 ratio, but RIVA treats
   `10,000 تومان` and `10,000 ریال` as genuinely different amounts rather than
   silently converting. The 10:1 scaling exists **only** in the AI's
   natural-language parser (`ai_service.normalize_amount`), so that a user who
   says "۵۰ هزار تومان" into a Rial business is understood correctly. It is
   **unit scaling, not an exchange rate**, and it is deliberately not applied to
   USD/EUR/GBP.
4. **Non-integral conversions are rejected**, not rounded. A Rial→Toman divide
   that yields a fractional Toman amount must fail loudly rather than quietly
   lose money.
5. The AI is explicitly forbidden from converting currencies
   (`ai_service` system-prompt rules).

**Formatting — `formatCurrency(amount, currency, locale, opts)` in
`lib/currency/index.ts`. This is the only sanctioned way to render an amount.**

| Currency | `en` | `fa` |
|---|---|---|
| `IRR` | `2,000,000 IRR` | `۲,۰۰۰,۰۰۰ ریال` |
| `TOMAN` | `2,000,000 TOMAN` | `۲,۰۰۰,۰۰۰ تومان` |
| `USD` | `$2,000.00` | ‎$۲٬۰۰۰٫۰۰ |
| `EUR` / `GBP` | `€2,000.00` / `£2,000.00` | symbol form |

Rules:

- **Never format an amount by hand** in a component. No `toLocaleString` on a
  money value, no manual thousand separators, no manual currency symbol.
- IRR and TOMAN are always rounded to a whole unit — they have no meaningful
  minor unit. USD/EUR/GBP always show exactly two decimals.
- Persian shows the natural Persian name (`تومان` / `ریال`); English shows the
  ISO code. Do not show `IRR` to a Persian user.
- Negative amounts retain the U+2212 `−` sign in both apps. `signed: true` also prefixes `+` for positive deltas. Prefer exact decimal strings from the ledger rather than coercing large values.
- The business currency is the default currency for new businesses per locale:
  `fa → TOMAN`, `en → USD` (`defaultCurrencyFor`). Persian users think in Toman.

### 9.2 Sign, colour and meaning

> **Sign alone must never decide colour.**

A rising expense is bad news. A falling debt is good news. That is why
`StatCard` exposes `invertTrendColor`.

Income marks use `#39B98A` and gradient depth `#19785C`. Expense marks use `#D96170` and gradient depth `#873849` in both themes and both Advisor implementations. Use the semantic text variants for readable amounts and labels, and preserve category and severity colors for their distinct meanings.

| Value | Colour | Token |
|---|---|---|
| Profit, surplus, positive cash flow | moss | `text-fin-positive` |
| Loss, deficit, negative cash flow | rose | `text-fin-negative` |
| 80%+ budget used, low runway, overdue soon | amber | `text-fin-caution` |
| A number with no directional meaning | slate | `text-fin-neutral` |
| Cash and cash equivalents | brand-neutral | `text-fin-cash` |
| Debt | amber until late, then rose | `text-fin-debt` / `text-fin-negative` |

**Negative values**

- Keep the minus sign inside the formatted number so the column aligns.
- Never render a negative as `(1,234)` in a user-facing surface; accounting
  parentheses belong in exported reports only.
- Never colour a negative red merely because it is negative. Colour follows
  meaning, and meaning follows direction *of the business*, not of the number.

**Percentages**

- One decimal place, always (`12.4%`). Never round a change to a whole percent
  when the change is small — `0.4%` is information, `0%` is a lie.
- `calc_change` returns `None` when both periods are zero and `"100.0"` when the
  previous period was zero and the current is not. Do not divide by zero to
  produce `Infinity` or `NaN` in the UI.
- Always state the period a percentage refers to.

### 9.3 Display rules per entity

**Revenue / Expenses**

- Always paired — a revenue figure without its expense counterpart is
  meaningless. Show both, and the resulting margin.
- Expenses are shown as positive magnitudes in expense contexts and as negative
  in net/cash contexts. Be consistent within a view.
- The trend chip (`StatCard`) carries the arrow, the percentage, and the
  comparison label ("vs last month").

**Cash**

- Cash is brand-neutral (`fin-cash`), never green. Cash is not a performance
  metric; colour-coding it green implies the business is doing well.
- Always show cash *and* a runway indicator ("≈ 6 weeks at the current burn").
  A cash number without runway is a number nobody can act on.

**Profit**

- Always show the margin next to the absolute figure. £4,000 profit means
  something completely different on £40,000 revenue than on £4M.
- Profit is `revenue − expenses` (i.e. `net_income`), computed by the backend.
  Never recompute it in the frontend.

**Transactions**

- `description` carries the visual weight; `category` and `date` are
  `text-ink-faint` metadata beneath it.
- Amount: `font-mono font-figures`, right-aligned, semantic colour.
- Income and expense rows use the **same component** with an inverted amount, so
  the two are visually comparable. Do not build a separate "expense row".
- Status is a badge, never colour alone.

**Accounts**

- Grouped by account type (`asset`, `liability`, `equity`, `revenue`, `expense`),
  ordered by account code.
- Show the account `code` (`1000`, `5100`) — it is how an accountant thinks.
- Balances are `font-mono font-figures`.
- Show `0.00` rather than hiding zero balances. An account that exists and is
  empty is information.

### 9.4 Trust signals

- **Every derived figure is inspectable.** A user must be able to see which
  transactions produced a number.
- **Never show an estimate as if it were a fact.** Forecasts are labelled,
  coloured `advisor-forecast`, and drawn dashed.
- **Never show fabricated comparison data.** If a prior period is unavailable,
  omit the comparison rather than synthesising one.
- **Timestamps and periods are always visible** on anything that can change.
- An empty result says "no data", never renders as zero without explanation.

---

## 10. Localisation and RTL

### 10.1 The model

Two locales, both fully supported: `en` (LTR) and `fa` (RTL).

| Concern | Implementation |
|---|---|
| Dictionaries | `lib/i18n/dictionaries/{en,fa}.ts`, both statically imported |
| Lookup | `t("nav.overview")` via `I18nProvider` |
| Direction | `html[dir]` written by the provider |
| Persistence | `localStorage["ledgerai.locale"]` |
| Digits | `toPersianDigits` in `lib/currency` |
| Fonts | `html[data-locale]` swaps `--font-ui` / `--font-ui-display` |

`fa.ts` is typed as `Dictionary`, so a key missing from Persian **fails
`tsc`**. This is the enforcement mechanism — do not loosen it.

### 10.2 Rules

1. **Never hardcode user-facing copy.** No string literals in JSX. If it needs
   translating, it belongs in a dictionary.
2. **Never hardcode a font family.** See §3.1.
3. **Never hardcode Persian digits.** Use `formatCurrency` / `formatNumber`.
4. **The locale is not the currency.** Persian users may run a USD business and
   vice versa. Language and money are independent.
5. **Adding a locale** means one dictionary file plus one `localeMeta` entry.
   No other file changes.

### 10.3 RTL

Persian is RTL and the whole layout must mirror. The rules:

**Always use logical properties.** Tailwind's directional utilities mirror
automatically under `[dir=rtl]`:

| Instead of | Use |
|---|---|
| `ml-2` / `mr-2` | `ms-2` / `me-2` |
| `pl-3` / `pr-3` | `ps-3` / `pe-3` |
| `left-0` / `right-0` | `start-0` / `end-0` |
| `text-left` / `text-right` | `text-start` / `text-end` |
| `border-l` / `border-r` | `border-s` / `border-e` |

**Never** use physical `left`/`right` for layout, alignment or positioning.
They will not mirror.

**Direction-dependent artwork** needs explicit handling:

- Arrows, chevrons, trend arrows → `flip-rtl` class (mirrored by `globals.css`).
- The transaction-card flow arrow is chosen from `dir` explicitly
  (`dir === "rtl" ? ArrowLeft : ArrowRight`).
- Sliders/switches mirror their thumb travel.
- Off-canvas panels choose their offscreen offset from `dir`
  (`rtl ? -340 : 340`).
- **Charts are the exception:** they render `dir="ltr"` deliberately. Time flows
  left-to-right in both locales, and a mirrored revenue chart reads as
  declining-when-growing.

**Corner radii** must use logical corner utilities where the shape is
directional: `rounded-ss-sm`, `rounded-se-*`, not `rounded-tl-*`/`rounded-tr-*`.

**Numerals** stay LTR inside RTL text. Amounts, dates and percentages must not
be reordered by bidi. Where a number could be confused with surrounding text,
isolate it.

### 10.4 Known gaps

Both `useChat` hooks now use localized connection, confirmation and choice fallbacks. Backend-supplied errors still need language and presentation verification. The webapp public landing still contains English-only editorial copy in `components/landing/LandingPage.tsx`; the document direction and font preference can switch to Persian independently of that copy.

---

## 11. Accessibility, performance, PWA

### 11.1 Accessibility

RIVA's density makes accessibility a discipline, not an afterthought.

- **Contrast** — normal text ≥ 4.5:1; qualifying large text and essential UI boundaries ≥ 3:1. Test actual adjacent colors including opacity, focus and disabled context; §2.3 lists current opaque semantic pairs. Do not equate small type with large-text thresholds.
- **Never encode meaning in colour alone.** Status always carries an icon, a
  label, or both. This is especially true for financial direction.
- **Focus is always visible.** `:focus-visible` gives a 2px `--c-ring` outline
  with 2px offset globally. Never `outline: none` without a replacement.
- **Touch targets ≥ 44px** (`--touch-min`); no exceptions for icon buttons.
- **Inputs ≥ 16px on mobile** or iOS zooms on focus.
- **Semantic HTML first.** `<nav>`, `<main>`, `<header>`, `<button>`. A
  `<div onClick>` is a defect.
- **ARIA where it carries meaning:** `aria-current="page"` on the active nav
  item, `aria-expanded` on disclosures, `aria-live="polite"` on toasts and the
  thinking indicator, `role="tablist"`/`aria-selected` on tabs,
  `aria-label` on every icon-only button.
- **Charts are not accessible alone.** Every chart needs a text equivalent — a
  summary, a table, or a labelled insight.
- **Reduced motion** is respected globally and must not be overridden.
- Persian copy must use correct ZWNJ in compounds and natural phrasing, not
  machine translation.

### 11.2 Performance

- **The finance hot path is the budget.** The backend already caps analytics
  hot-path queries at one per function (`test_query_performance.py` asserts
  this). Do not reintroduce N+1 patterns in report generation.
- **AI calls are rate-limited and expensive.** Never call `/api/chat` in a loop,
  on mount, or speculatively. The rate limiter is per-user and per-IP.
- **Bundle discipline.** No historical first-load size is a current benchmark. Capture build output before and after each material change. Charts, `xlsx`, `jspdf`, `jszip`, Three and GSAP are substantial; load only at the feature boundary where needed, do not move expensive marketing dependencies into the core shell.
- **`AnimatedNumber` is for KPI cards only**, never for long lists.
- **List rendering** — transactions can grow large. Paginate or virtualise
  before adding a hundred rows to the DOM.
- **Images** — RIVA has very few. Icons are `lucide-react` (tree-shaken) or the
  SVG brand assets via `next/image`.
- **No layout thrashing.** Animate `transform` and `opacity`, never
  `width`/`height`/`top`.
- **Respect `prefers-reduced-motion`** for anything non-essential.

### 11.3 PWA

RIVA is a **premium financial PWA**, not a marketing website. That means:

- **Installable** — `app/manifest.ts` (`display: "standalone"`, brand theme
  colour `#F7F7F3`, 192/512/maskable icons) plus a service worker. Both apps
  ship this; keep them in sync apart from `start_url` (`/overview` vs `/home`).
- **The service worker caches nothing.** `public/sw.js` registers and does not
  intercept requests. **Financial data must always come from the network.**
  Adding a cache is a product decision about staleness, not a performance tweak.
- **`viewportFit: "cover"`** with `env(safe-area-inset-*)` on every fixed
  element. This is what lets the glass bar float flush to the bottom edge.
- **Floating navigation** — the tab bar floats with a visible gap; it is not a
  strip welded to the bottom of the content.
- **Standalone mode has no browser chrome**, so the app owns its own safe areas
  and its own back navigation expectations.
- **Keyboard resilience** — the chat composer must sit above the virtual
  keyboard without layout jumps. 16px input text is what prevents the iOS zoom
  that causes most of those jumps.

---


## 12. Product-specific visual intelligence and audit

The table below records the original evidence baseline. The subsequent integrated redesign review, executed fixture QA, and release limitations are documented in [RIVA-INTEGRATED-REVIEW.md](audits/RIVA-INTEGRATED-REVIEW.md).

### 12.1 Evidence ledger and precedence

Evaluate the whole product by purpose, not by recency or uniformity. This is the order of decisions: (1) truthful data, secure behavior and accessible use; (2) current approved RIVA brand and the strongest relevant working examples; (3) semantic tokens and existing suitable primitives; (4) purpose-specific composition and motion. If an established example violates accessibility, accounting accuracy or authorization, preserve its design intent while correcting that defect in an authorized implementation task. Do not copy ornamental effects simply because they are impressive. Record any new pattern, its rationale, states, accessibility and reusable boundary in this document; implement it in Phase 02 or the appropriate feature task, not in Phase 01.

**Audit status (2026-12-29):** inspected active frontend/webapp route and source maps, the shared design system, representative feature and interaction source, backend route contracts, package manifests, CI and existing instructions. Rendered and visually inspected the desktop localhost landing hero, login and Advisor demo overview / evidence overlay. The authenticated main dashboard and mobile PWA were not rendered in this pass because the local session was signed out and only desktop :3000 and backend :8000 were running. Source observations below are implementation evidence, not proof of runtime accessibility or live financial correctness. Never describe these unrendered experiences as tested. Revisit them with an authorized account/test workspace; retain no real financial screenshots in public artifacts.

| Context | Actual implementation anchor | Preserve / extract | Audit gap or risk |
|---|---|---|---|
| Core Dashboard | `frontend/app/(app)/overview/page.tsx`, `webapp/app/(shell)/home/page.tsx`, `components/dashboard/AccountCards.tsx`, `FinancePanels.tsx`, shared `balance-dial.ts` | Readable balance first, account-selection dial and share semantics, explicit previous/next and search; separate account access from marketing imagery. | Account visuals recently changed; verify zero/negative accounts, exact decimals, focus, touch, RTL and no-data/error. |
| Accounts / Income / Expenses / Transactions | `components/accounts/AccountsGrid.tsx`, desktop `AccountLedger.tsx`, both `components/transactions/Ledger.tsx` | Searchable ledger, tabular figures, distinct direction and period, real account totals, mobile adaptation. | Verify real create vs demo connection, transaction paging, permissions, and copy divergence. |
| Reports / Recurring Charges / AI Insights | `components/analytics/SpendingReport.tsx`, `RecurringDetector.tsx`, `AiInsights.tsx`, `FinancialActivityHeatmap.tsx` | Selectable allocation and month comparison with exact readout; use period and source evidence, reduce chart complexity rather than hiding values. | Recurring and insights are analytical heuristics until backend proves otherwise; never call flags LLM findings. Validate incomplete periods and empty series. |
| Core RIVA AI | `components/chat/AssistantChatView.tsx`, `TransactionCard.tsx`, `lib/hooks/useChat.ts` | Financial receipt and explicit confirmation; natural composer, conversation history; reduced-motion-aware scroll. | Verify streaming only if supported, long conversations, keyboard and error translation. |
| Advisor | desktop `components/advisor/Advisor.tsx`, `MarginComparison.tsx`, `FindingEvidence.tsx`, `Review.tsx`; webapp `app/(shell)/advisor/page.tsx` | **Rendered demo:** priority finding headline, comparison instrument with month selection, evidence + limitation alongside chart, next step and deep-linked detail; centered overlay with distinct focus. This is a visual reference, not a live-data reference. | Desktop demo state sits in local storage; webapp backend workspace differs. Preserve workspace boundaries. Review focus restore, foreground contrast and responsive overlay scrolling. |
| Budgets / Goals / Debts | both `components/planning/{PlanningPage,BudgetsView,GoalsView,DebtsView,PlanForms}.tsx`, `design-system/planning.css`; backend planning routes | Consumption vs allocation; goal journey and target; repayment / balance history. Separate visualizations per question, shared forms and feedback only as appropriate. | Test revision conflicts, input validation, currency, empty sets, permissions, no fabricated progress. |
| RIVA membership / Subscriptions | `components/planning/MembershipView.tsx`, `GET /api/membership` | Honest membership status, account lifecycle. | Billing provider/plan/renewal data explicitly unavailable; do not confuse merchant recurring charges with RIVA membership. |
| Calendar | both `components/calendar/CalendarDemo.tsx` | Temporal organization and legible date grouping. | Sample/demo; do not invent events or silently make demo operational. |
| Help / Settings | `app/(app)/help/page.tsx`, `app/(app)/settings/page.tsx`, webapp corresponding shell pages | Useful instructions and direct actions; settings grouped by task, not analytics dashboards. | Verify labels, validation, account/currency locks, destructive-action confirmation, and integration states. |
| Auth / onboarding | `components/auth/AuthScreen.tsx`, `AuthInstrument.tsx`, shared `AuthVisual.tsx`, `auth-experience.css` | **Rendered:** high-contrast dark split layout, brand mark, focused form with visible fields, bespoke product illustration, controlled entrance; after settle the login form becomes fully readable. | Inputs must not remain hidden if JS/motion fails; verify reduced motion, narrow width, errors, keyboard, verification and reset. |
| Navigation / shell / guest preview | desktop `SidebarFrame.tsx`, `Topbar.tsx`; webapp `WebappShell.tsx`, `MobileTabBar.tsx`, `SessionNavigation.tsx`, `components/glisse/`, `components/preview/` | Shared recognizable brand, clear active route, deliberate glass in chrome, touch-safe native-like actions, guest states visibly differentiated. | Next 14 desktop vs Next 15 webapp and different breakpoints; preserve context-specific navigation and inspect parity instead of mechanically copying. |
| Marketing / landing | desktop `components/landing/{LandingPage,HeroArt,Reach,Advisor,MeetRivaAI}.tsx`, shared `landing.css` | **Rendered:** expressive navy/teal world, distinct brand geometry, editorial hierarchy. Interactive cash-vs-profit examples and explicit fictional/preview labels model meaningful storytelling. | Maintain skippable controls, no decorative loops in app, reduced-motion alternative, mobile fallback and performance budget. |
| Shared controls / secondary surfaces | `components/ui/{Button,Input,Modal,Dialog,Sheet,StateViews,Toast}.tsx`, webapp `components/glisse/`, Advisor `Motion.tsx` | Shared semantic anatomy, keyboard/focus states, consistent feedback; distinct composition for evidence, planning and detail. | Modal implementations diverge; compare semantics and behavior, not CSS likeness. Never use a generic modal as the only solution for every workflow. |

**Revalidation (2026-12-30):** the original audit remains the reference for authenticated feature composition. A subsequent infrastructure-only pass inspected the current route implementations, shared primitives, locale/theme providers, token reference, motion recipes and quality workflows. Both local builds passed. Public and demo Chromium smoke completed 18/18 desktop English/dark and 12/12 desktop Persian/light checks. Both webapp English/dark and Persian/light public/guest suites completed 36/36 checks each on repeat, using signed-out home, cash, reports and locked Advisor with the explicit guest banner. Earlier webapp smoke runs recorded intermittent React hydration error #418; retain this as an open reliability finding until reproduced and diagnosed under controlled conditions. The guest sign-in sheet opened with Enter and dismissed with Escape at 375px English/dark and 1280px Persian/light; initial focus did not enter the dialog in either case. Its custom overlay needs a scoped accessibility review. Actual authenticated finance, planning, settings, calendar, core AI and Advisor data workflows were outside this read-only revalidation. No product runtime source or financial records were edited for this pass.

### 12.2 Design language by context

- **Operational ledger:** dense aligned rows, honest signs, neutral surfaces and discreet separators, fast single-purpose controls. Each chart must answer a named question. No ambient animation or unnecessary decorative gradient.
- **Financial intelligence:** lead with the amount/period and the change; use one strong linked visual and a drilldown or evidence route. Positive/negative is a financial semantic, not generic green/red decoration.
- **Advisor / Ask RIVA:** prioritize what matters, link observation → evidence / uncertainty → decision or action. Existing brand blue and teal are allowed in this context as seen in the demo; use approved semantic tokens, not arbitrary purple. Do not claim that a recommendation or forecast is a recorded fact.
- **RIVA AI:** conversational rhythm with answers, figures, explanations and confirmation receipts; not a dashboard in every answer. User and assistant roles, streaming/loading/error and action boundaries remain clear.
- **Planning:** budgets communicate consumption/remaining, goals distance and milestones, debt balance/reduction and payment history, membership factual account/billing status. One shared form/feedback system; each visual has a distinct domain meaning. Budget allocation uses a proportional segmented rail weighted by recorded limits, with a taller selected segment, an exact amount and share readout, and synchronized category cards. Category cards and previous/next controls provide full-size keyboard and touch alternatives for small segments. The rail reveals in reading direction, selected segments change height, and reduced motion presents the final state. Allocation and consumption have separate meters.
- **Settings/help:** task-based hierarchy, clear inputs, save feedback, actionable errors, no forced charts or excessive animation.
- **Auth and marketing:** broader editorial scale, deliberate contrast, purposeful brand imagery and headline. Preserve visually rich compositions without carrying their full effects and heavy dependencies into financial screens.

### 12.3 Interaction composition

When a secondary experience opens, choose a surface based on the action: quick edit = small anchored form, multi-step creation = guided flow, evidence detail = wide record/chart + evidence panel, history = timeline or list with filters, mobile = scrollable sheet or full screen, critical confirmation = explicit action/consequence. The default dialog or drawer provides focus, Escape, close/return and scroll containment; the feature defines content hierarchy and relevant visual. On open, focus the heading or first meaningful control; tab stays inside a modal; close restores the trigger. Escape closes without saving; unsaved drafts prompt only where necessary. Save only after successful validation and server confirmation; disable duplicate submission, report recoverable errors and preserve entered values. Avoid animation that delays the ability to type or read.

### 12.4 State and data-visualization contracts

All async surfaces support initial loading, refresh (retain valid prior data only if it is the same business and clearly marked), empty, partial/unavailable, forbidden, validation, network error and success. Never fill gaps with fabricated figures. If totals are zero, distinguish no activity from zero net flow; preserve negatives and exact currency; do not form percentage shares across incompatible currencies or signed denominators without a clear stated definition. Chart data has named metric, units, period, accessible labels or text/table equivalent, keyboard/touch selection, explicit tooltip value, accessible series distinction, and off/empty states. Use animation to reveal relationships; the final frame is accurate and readable, and the reduced-motion version is equally usable.

## 13. Design governance and quality gates

### 13.1 Scope and precedence

This document is the design authority; `design-system/tokens.css`, `tailwind-preset.ts`, `motion.ts` are implementation authorities for current exact values. If a mismatch is discovered, record the source and user intent, decide explicitly which is the intended contract, then update both in a scoped design-system task. `AGENTS.md` governs implementation, verification and protection of user changes. Existing local component CSS is evidence, not automatic license to repeat drift. Preserve approved feature-specific exceptions until their owning task authorizes a change.

### 13.2 Acceptance gates

| Change | Required evidence before saying done |
|---|---|
| Documentation only | Cross-link validation, verify current source references and exact values, no runtime files modified, list what was not rendered or tested. |
| Token or primitive | Both app imports/theme parity; validate declared and consumed tokens; both typechecks/lints/builds; render the primitive in light/dark, RTL/LTR, keyboard, focus, disabled/invalid/loading. Compare representative consuming surfaces and snapshot before/after. |
| Financial feature | Existing API contract and permission retained, exact business-scoped currency/amounts, missing/zero/negative and failure states, no mock fallback; test live behavior through supported entry points with safe test data. |
| Visual redesign | Before/after screenshots for 375px, 768px and 1280px (also 320px and large desktop when applicable); screenshot key interaction states; use contextual hierarchy and readable typography; no overflow or hidden control. Compare actual rendered result, not compilation alone. |
| Motion | Verify all paths with and without reduced motion; animation does not block input, retain focus or lose content. Prefer composited transform/opacity, batch chart writes, cancel RAF/observers on unmount, pause offscreen/inactive. Inspect a performance trace when introducing complex animation; report whether smoothness was measured. |
| Accessibility | Keyboard paths and visible focus, correct semantic structure and accessible name/state, contrast 4.5:1/3:1 as applicable, 44px touch targets, responsive reflow and textual chart equivalents. Automated accessibility findings are not full WCAG certification. |
| New dependency or shared abstraction | Explain existing alternatives and smallest boundary; report bundle/build impact and preserve public APIs. No new dependency solely for decorative motion. |

The shareable acceptance report records the exact check, scope, command, status (pass/fail/blocked/not run), failure origin where known, screenshots where permitted, and residual risk. Never mark blocked test as pass. Baseline pre-existing failures are kept separate from introduced ones.

### 13.3 Evolution and exceptions

Before proposing a new token, use an existing role. Add only a named semantic need with exact light/dark values, contrast pair, preset alias where applicable, one example and safe migration plan. Before proposing a shared component, compare both apps and existing primitives; abstract when at least two genuine consumers need the same semantics, not just the same shape. Maintain a small intentional exception list (brand asset colors, PWA metadata, SVG series with explicit data semantics, feature-specific illustrated marketing, native-platform chrome) with reason, path and review. Never broaden exceptions to suppress a violation. Preserve signatures (balance dial, receipt tear, Advisor evidence narrative) unless a feature owner explicitly asks for a redesign. Deprecate only after consumers migrate, not by deleting working code. Visual regression tooling in Phase 02 should start with a baseline, report debt separately and fail newly introduced violations; do not bulk-reformat or mutate every screen to satisfy a checker.

## 14. Executable token reference

Current reference of all root declarations in `design-system/tokens.css`, including every theme override. Values are literal CSS strings or named aliases; a dash under dark means the root declaration remains in effect. For RGB triplets consumers use `rgb(var(--token) / alpha)`; never concatenate arbitrary values. Roles below derive from token names and sections; §2–§11 define specific usage/contrast and the source remains authoritative when tokens evolve. This registry is an auditable baseline. Its root and dark values are compared with the executable tokens by a contract test in both app pipelines and documentation CI.

| Token | Light / root | Dark override | Role |
|---|---|---|---|
| `--riva-interaction` | `#2260cf` | `#80afff` | Scoped semantic role; use the matching property or component |
| `--c-brand-midnight-navy` | `7 21 38` | — | Fixed brand / illustration; semantic alias preferred |
| `--c-brand-deep-navy` | `16 28 44` | — | Fixed brand / illustration; semantic alias preferred |
| `--c-brand-electric-teal` | `46 158 154` | — | Fixed brand / illustration; semantic alias preferred |
| `--c-brand-bright-cyan` | `54 198 217` | — | Fixed brand / illustration; semantic alias preferred |
| `--c-brand-electric-blue` | `63 123 255` | — | Fixed brand / illustration; semantic alias preferred |
| `--c-brand-vibrant-orange` | `240 120 62` | — | Fixed brand / illustration; semantic alias preferred |
| `--c-brand-warm-copper` | `212 132 90` | — | Fixed brand / illustration; semantic alias preferred |
| `--c-brand-vibrant-emerald` | `39 194 129` | — | Fixed brand / illustration; semantic alias preferred |
| `--c-brand-vibrant-coral` | `240 91 100` | — | Fixed brand / illustration; semantic alias preferred |
| `--c-brand-luminous-gold` | `229 192 123` | — | Fixed brand / illustration; semantic alias preferred |
| `--c-brand-warm-ivory` | `247 247 243` | — | Fixed brand / illustration; semantic alias preferred |
| `--c-brand-soft-white` | `255 255 255` | — | Fixed brand / illustration; semantic alias preferred |
| `--c-brand-steel-blue` | `113 135 155` | — | Fixed brand / illustration; semantic alias preferred |
| `--c-brand-slate-blue` | `96 125 148` | — | Fixed brand / illustration; semantic alias preferred |
| `--c-brand-deep-ink` | `16 19 26` | — | Fixed brand / illustration; semantic alias preferred |
| `--c-warm-white` | `var(--c-brand-warm-ivory)` | `var(--c-brand-warm-ivory)` | Scoped semantic role; use the matching property or component |
| `--c-secondary-action-fg` | `var(--c-brand-midnight-navy)` | `var(--c-brand-midnight-navy)` | Action/selection role |
| `--c-secondary-action` | `var(--c-brand-electric-blue)` | `var(--c-brand-electric-blue)` | Action/selection role |
| `--c-advisor-critical-fill` | `var(--c-brand-vibrant-coral)` | `var(--c-brand-vibrant-coral)` | Advisor evidence/status |
| `--c-advisor-risk-fill` | `var(--c-brand-luminous-gold)` | `var(--c-brand-luminous-gold)` | Advisor evidence/status |
| `--c-advisor-forecast-fill` | `var(--c-brand-slate-blue)` | `var(--c-brand-slate-blue)` | Advisor evidence/status |
| `--c-advisor-recommendation-fill` | `var(--c-brand-electric-teal)` | `var(--c-brand-electric-teal)` | Advisor evidence/status |
| `--c-advisor-insight-fill` | `var(--c-brand-bright-cyan)` | `var(--c-brand-bright-cyan)` | Advisor evidence/status |
| `--c-fin-health-surface` | `222 246 243` | `14 53 62` | Finance meaning; text/fill/surface as named |
| `--c-fin-health-fill` | `var(--c-brand-electric-teal)` | `var(--c-brand-electric-teal)` | Finance meaning; text/fill/surface as named |
| `--c-fin-health` | `32 95 96` | `130 197 194` | Finance meaning; text/fill/surface as named |
| `--c-fin-savings-surface` | `251 246 237` | `46 51 55` | Finance meaning; text/fill/surface as named |
| `--c-fin-savings-fill` | `var(--c-brand-luminous-gold)` | `var(--c-brand-luminous-gold)` | Finance meaning; text/fill/surface as named |
| `--c-fin-savings` | `var(--c-warning)` | `var(--c-warning)` | Finance meaning; text/fill/surface as named |
| `--c-fin-cash-surface` | `222 246 243` | `14 53 62` | Finance meaning; text/fill/surface as named |
| `--c-fin-cash-fill` | `var(--c-brand-electric-teal)` | `var(--c-brand-electric-teal)` | Finance meaning; text/fill/surface as named |
| `--c-fin-expense-surface` | `255 235 235` | `66 39 52` | Finance meaning; text/fill/surface as named |
| `--c-fin-expense-fill` | `217 97 112` | `217 97 112` | Finance meaning; text/fill/surface as named |
| `--c-fin-expense-depth` | `135 56 73` | `135 56 73` | Finance meaning; text/fill/surface as named |
| `--c-fin-revenue-surface` | `224 250 237` | `15 60 49` | Finance meaning; text/fill/surface as named |
| `--c-fin-revenue-fill` | `57 185 138` | `57 185 138` | Finance meaning; text/fill/surface as named |
| `--c-fin-revenue-depth` | `25 120 92` | `25 120 92` | Finance meaning; text/fill/surface as named |
| `--c-loader-navy` | `var(--c-brand-midnight-navy)` | `var(--c-brand-midnight-navy)` | Scoped semantic role; use the matching property or component |
| `--c-loader-white` | `var(--c-brand-soft-white)` | `var(--c-brand-soft-white)` | Scoped semantic role; use the matching property or component |
| `--c-loader-steel` | `var(--c-brand-steel-blue)` | `var(--c-brand-steel-blue)` | Scoped semantic role; use the matching property or component |
| `--c-paper` | `var(--c-brand-warm-ivory)` | `var(--c-brand-midnight-navy)` | Surface/elevation |
| `--c-surface` | `var(--c-brand-soft-white)` | `var(--c-brand-deep-navy)` | Surface/elevation |
| `--c-surface-muted` | `244 245 247` | `24 37 53` | Surface/elevation |
| `--c-surface-raised` | `var(--c-brand-soft-white)` | `30 43 60` | Surface/elevation |
| `--c-ink` | `var(--c-brand-deep-ink)` | `var(--c-brand-soft-white)` | Readable text hierarchy |
| `--c-ink-soft` | `78 93 109` | `164 178 191` | Readable text hierarchy |
| `--c-ink-faint` | `84 100 116` | `144 161 177` | Readable text hierarchy |
| `--c-line` | `222 227 232` | `38 53 70` | Boundary/focus treatment |
| `--c-line-soft` | `237 239 242` | `29 42 58` | Boundary/focus treatment |
| `--c-signal-50` | `var(--c-info-surface)` | `var(--c-info-surface)` | Action/selection role |
| `--c-signal-100` | `var(--c-info-surface)` | `var(--c-info-surface)` | Action/selection role |
| `--c-signal-300` | `var(--c-brand-electric-blue)` | `128 175 255` | Action/selection role |
| `--c-signal-400` | `var(--c-brand-steel-blue)` | `var(--c-brand-steel-blue)` | Action/selection role |
| `--c-signal-500` | `var(--c-primary)` | `128 175 255` | Action/selection role |
| `--c-signal-600` | `var(--c-primary-hover)` | `var(--c-signal-500)` | Action/selection role |
| `--c-signal-700` | `var(--c-primary-hover)` | `var(--c-signal-500)` | Action/selection role |
| `--c-signal-900` | `var(--c-brand-midnight-navy)` | `var(--c-brand-midnight-navy)` | Action/selection role |
| `--c-on-signal` | `var(--c-primary-fg)` | `var(--c-brand-midnight-navy)` | Scoped semantic role; use the matching property or component |
| `--c-amber-100` | `251 245 234` | `50 54 57` | Status ramp; label required |
| `--c-amber-500` | `var(--c-brand-luminous-gold)` | `var(--c-brand-luminous-gold)` | Status ramp; label required |
| `--c-amber-700` | `var(--c-warning)` | `var(--c-warning)` | Status ramp; label required |
| `--c-rose-100` | `255 235 235` | `66 39 52` | Status ramp; label required |
| `--c-rose-500` | `var(--c-danger-fill)` | `var(--c-danger-fill)` | Status ramp; label required |
| `--c-rose-700` | `166 35 58` | `var(--c-danger)` | Status ramp; label required |
| `--c-moss-100` | `224 250 237` | `15 60 49` | Status ramp; label required |
| `--c-moss-500` | `var(--c-success-fill)` | `var(--c-success-fill)` | Status ramp; label required |
| `--c-moss-700` | `12 112 74` | `var(--c-success)` | Status ramp; label required |
| `--c-chart-1` | `var(--c-fin-revenue-fill)` | `var(--c-fin-revenue-fill)` | Chart series; never color alone |
| `--c-chart-2` | `var(--c-brand-electric-teal)` | `var(--c-brand-electric-teal)` | Chart series; never color alone |
| `--c-chart-3` | `var(--c-brand-slate-blue)` | `var(--c-brand-slate-blue)` | Chart series; never color alone |
| `--c-chart-4` | `var(--c-brand-luminous-gold)` | `var(--c-brand-luminous-gold)` | Chart series; never color alone |
| `--c-chart-5` | `var(--c-fin-expense-fill)` | `var(--c-fin-expense-fill)` | Chart series; never color alone |
| `--c-scrollbar` | `201 209 214` | `54 70 89` | Scoped semantic role; use the matching property or component |
| `--c-receipt-punch` | `var(--c-brand-warm-ivory)` | `var(--c-brand-midnight-navy)` | Scoped semantic role; use the matching property or component |
| `--c-bg` | `var(--c-brand-warm-ivory)` | `var(--c-brand-midnight-navy)` | Surface/elevation |
| `--c-surface-1` | `var(--c-brand-soft-white)` | `var(--c-brand-deep-navy)` | Surface/elevation |
| `--c-surface-2` | `244 245 247` | `24 37 53` | Surface/elevation |
| `--c-surface-3` | `var(--c-brand-soft-white)` | `30 43 60` | Surface/elevation |
| `--c-surface-sunken` | `239 240 238` | `13 28 45` | Surface/elevation |
| `--c-overlay-scrim` | `var(--c-brand-midnight-navy)` | `var(--c-brand-midnight-navy)` | Surface/elevation |
| `--c-text` | `var(--c-brand-deep-ink)` | `var(--c-brand-soft-white)` | Readable text hierarchy |
| `--c-text-soft` | `78 93 109` | `164 178 191` | Readable text hierarchy |
| `--c-text-faint` | `84 100 116` | `144 161 177` | Readable text hierarchy |
| `--c-text-inverse` | `var(--c-brand-soft-white)` | `var(--c-brand-deep-ink)` | Readable text hierarchy |
| `--c-border` | `222 227 232` | `38 53 70` | Boundary/focus treatment |
| `--c-border-subtle` | `237 239 242` | `29 42 58` | Boundary/focus treatment |
| `--c-border-strong` | `158 173 187` | `82 101 119` | Boundary/focus treatment |
| `--c-primary` | `40 104 232` | `40 104 232` | Action/selection role |
| `--c-primary-hover` | `20 81 204` | `20 81 204` | Action/selection role |
| `--c-primary-active` | `var(--c-primary-hover)` | `var(--c-primary-hover)` | Action/selection role |
| `--c-primary-fg` | `var(--c-brand-soft-white)` | `var(--c-brand-soft-white)` | Action/selection role |
| `--c-primary-soft` | `var(--c-info-surface)` | `var(--c-info-surface)` | Action/selection role |
| `--c-primary-soft-fg` | `34 96 207` | `128 175 255` | Action/selection role |
| `--c-ring` | `var(--c-brand-electric-blue)` | `var(--c-brand-electric-blue)` | Boundary/focus treatment |
| `--c-accent` | `var(--c-primary-soft)` | `var(--c-primary-soft)` | Action/selection role |
| `--c-accent-fg` | `var(--c-primary-soft-fg)` | `var(--c-primary-soft-fg)` | Action/selection role |
| `--c-sidebar` | `var(--c-brand-soft-white)` | `var(--c-brand-deep-navy)` | Scoped semantic role; use the matching property or component |
| `--c-sidebar-foreground` | `var(--c-brand-deep-ink)` | `var(--c-brand-soft-white)` | Scoped semantic role; use the matching property or component |
| `--c-sidebar-accent` | `var(--c-primary-soft)` | `var(--c-primary-soft)` | Scoped semantic role; use the matching property or component |
| `--c-sidebar-accent-foreground` | `var(--c-primary-soft-fg)` | `var(--c-primary-soft-fg)` | Scoped semantic role; use the matching property or component |
| `--c-sidebar-border` | `222 227 232` | `38 53 70` | Scoped semantic role; use the matching property or component |
| `--c-success` | `12 112 74` | `74 218 186` | Scoped semantic role; use the matching property or component |
| `--c-success-fill` | `0 131 102` | `var(--c-success)` | Status ramp; label required |
| `--c-success-surface` | `224 250 237` | `15 60 49` | Status ramp; label required |
| `--c-success-fg` | `var(--c-brand-soft-white)` | `var(--c-brand-midnight-navy)` | Status ramp; label required |
| `--c-warning` | `150 83 9` | `255 188 98` | Scoped semantic role; use the matching property or component |
| `--c-warning-fill` | `var(--c-brand-luminous-gold)` | `var(--c-brand-luminous-gold)` | Status ramp; label required |
| `--c-warning-surface` | `251 245 234` | `50 54 57` | Status ramp; label required |
| `--c-warning-fg` | `var(--c-brand-midnight-navy)` | `var(--c-brand-midnight-navy)` | Status ramp; label required |
| `--c-danger` | `166 35 58` | `255 148 122` | Scoped semantic role; use the matching property or component |
| `--c-danger-fill` | `200 80 50` | `var(--c-danger)` | Status ramp; label required |
| `--c-danger-surface` | `255 235 235` | `66 39 52` | Status ramp; label required |
| `--c-danger-fg` | `var(--c-brand-soft-white)` | `var(--c-brand-midnight-navy)` | Status ramp; label required |
| `--c-info` | `39 82 176` | `153 188 255` | Scoped semantic role; use the matching property or component |
| `--c-info-fill` | `var(--c-brand-electric-blue)` | `var(--c-brand-electric-blue)` | Status ramp; label required |
| `--c-info-surface` | `231 239 255` | `28 50 86` | Status ramp; label required |
| `--c-info-fg` | `var(--c-brand-midnight-navy)` | `var(--c-brand-midnight-navy)` | Status ramp; label required |
| `--c-fin-positive` | `var(--c-fin-revenue-depth)` | `var(--c-fin-revenue-fill)` | Finance meaning; text/fill/surface as named |
| `--c-fin-positive-fill` | `var(--c-fin-revenue-fill)` | `var(--c-fin-revenue-fill)` | Finance meaning; text/fill/surface as named |
| `--c-fin-positive-surface` | `224 250 237` | `15 60 49` | Finance meaning; text/fill/surface as named |
| `--c-fin-negative` | `var(--c-fin-expense-depth)` | `255 138 146` | Finance meaning; text/fill/surface as named |
| `--c-fin-negative-fill` | `var(--c-fin-expense-fill)` | `var(--c-fin-expense-fill)` | Finance meaning; text/fill/surface as named |
| `--c-fin-negative-surface` | `255 235 235` | `66 39 52` | Finance meaning; text/fill/surface as named |
| `--c-fin-caution` | `var(--c-warning)` | `var(--c-warning)` | Finance meaning; text/fill/surface as named |
| `--c-fin-caution-fill` | `var(--c-brand-luminous-gold)` | `var(--c-brand-luminous-gold)` | Finance meaning; text/fill/surface as named |
| `--c-fin-caution-surface` | `251 246 237` | `46 51 55` | Finance meaning; text/fill/surface as named |
| `--c-fin-neutral` | `78 93 109` | `164 178 191` | Finance meaning; text/fill/surface as named |
| `--c-fin-revenue` | `var(--c-fin-revenue-depth)` | `var(--c-fin-revenue-fill)` | Finance meaning; text/fill/surface as named |
| `--c-fin-expense` | `var(--c-fin-expense-depth)` | `var(--c-fin-negative)` | Finance meaning; text/fill/surface as named |
| `--c-fin-cash` | `32 95 96` | `130 197 194` | Finance meaning; text/fill/surface as named |
| `--c-fin-debt` | `var(--c-warning)` | `var(--c-warning)` | Finance meaning; text/fill/surface as named |
| `--c-advisor-insight` | `34 105 118` | `126 219 231` | Advisor evidence/status |
| `--c-advisor-insight-surface` | `224 248 251` | `15 51 71` | Advisor evidence/status |
| `--c-advisor-insight-fg` | `var(--c-brand-midnight-navy)` | `var(--c-brand-midnight-navy)` | Advisor evidence/status |
| `--c-advisor-recommendation` | `30 86 87` | `121 193 190` | Advisor evidence/status |
| `--c-advisor-recommendation-surface` | `228 242 242` | `20 45 58` | Advisor evidence/status |
| `--c-advisor-forecast` | `54 70 85` | `153 172 187` | Advisor evidence/status |
| `--c-advisor-forecast-surface` | `234 238 241` | `26 41 58` | Advisor evidence/status |
| `--c-advisor-risk` | `118 102 73` | `238 215 171` | Advisor evidence/status |
| `--c-advisor-risk-surface` | `252 247 238` | `44 49 54` | Advisor evidence/status |
| `--c-advisor-critical` | `166 35 58` | `255 138 146` | Advisor evidence/status |
| `--c-advisor-critical-surface` | `255 235 235` | `66 39 52` | Advisor evidence/status |
| `--shadow-subtle` | `0 1px 2px rgba(16, 28, 44, 0.04), 0 1px 1px rgba(16, 28, 44, 0.03)` | `0 1px 2px rgba(0, 0, 0, 0.32), 0 1px 1px rgba(0, 0, 0, 0.24)` | Elevation shadow |
| `--shadow-card` | `0 1px 2px rgba(16, 28, 44, 0.05), 0 8px 24px -12px rgba(16, 28, 44, 0.1)` | `0 1px 2px rgba(0, 0, 0, 0.36), 0 8px 24px -12px rgba(0, 0, 0, 0.56)` | Elevation shadow |
| `--shadow-raised` | `0 12px 32px -16px rgba(16, 28, 44, 0.2)` | `0 12px 32px -16px rgba(0, 0, 0, 0.68)` | Elevation shadow |
| `--shadow-nav` | `0 16px 40px -12px rgba(16, 28, 44, 0.22)` | `0 12px 32px -10px rgba(0, 0, 0, 0.62)` | Elevation shadow |
| `--shadow-float` | `0 12px 28px -8px rgba(16, 28, 44, 0.24)` | `0 12px 28px -8px rgba(0, 0, 0, 0.7)` | Elevation shadow |
| `--glass-bg-light` | `255 255 255` | — | Chrome / glass material |
| `--glass-bg-light-alpha` | `0.65` | — | Chrome / glass material |
| `--glass-bg-dark` | `16 28 44` | — | Chrome / glass material |
| `--glass-bg-dark-alpha` | `0.52` | — | Chrome / glass material |
| `--glass-border-light-alpha` | `0.5` | — | Chrome / glass material |
| `--glass-border-dark-alpha` | `0.1` | — | Chrome / glass material |
| `--glass-blur` | `20px` | — | Chrome / glass material |
| `--glass-blur-topbar` | `18px` | — | Chrome / glass material |
| `--glass-specular-light-alpha` | `0.45` | — | Chrome / glass material |
| `--glass-specular-dark-alpha` | `0.15` | — | Chrome / glass material |
| `--lens-gradient-light` | `radial-gradient( 180px circle at var(--lens-x, 50%) var(--lens-y, 50%), rgba(255, 255, 255, 0.65) 0%, rgba(255, 255, 255, 0.28) 18%, rgba(255, 255, 255, 0.08) 38%, transparent 58% )` | `radial-gradient( 140px circle at var(--lens-x, 50%) var(--lens-y, 50%), rgba(255, 255, 255, 0.42) 0%, rgba(255, 255, 255, 0.14) 28%, rgba(255, 255, 255, 0.04) 48%, transparent 68% )` | Chrome / glass material |
| `--lens-gradient-dark` | `radial-gradient( 180px circle at var(--lens-x, 50%) var(--lens-y, 50%), rgba(247, 247, 243, 0.45) 0%, rgba(247, 247, 243, 0.2) 18%, rgba(247, 247, 243, 0.06) 38%, transparent 58% )` | `radial-gradient( 140px circle at var(--lens-x, 50%) var(--lens-y, 50%), rgba(247, 247, 243, 0.28) 0%, rgba(247, 247, 243, 0.1) 28%, rgba(247, 247, 243, 0.02) 48%, transparent 68% )` | Chrome / glass material |
| `--lens-base-gradient-light` | `linear-gradient( 135deg, rgba(255, 255, 255, 0.18) 0%, rgba(255, 255, 255, 0.06) 42%, rgba(255, 255, 255, 0.02) 100% )` | `linear-gradient( 145deg, rgba(255, 255, 255, 0.12) 0%, rgba(255, 255, 255, 0.03) 46%, rgba(255, 255, 255, 0.01) 100% )` | Chrome / glass material |
| `--lens-base-gradient-dark` | `linear-gradient( 135deg, rgba(247, 247, 243, 0.14) 0%, rgba(247, 247, 243, 0.05) 42%, rgba(247, 247, 243, 0.02) 100% )` | `linear-gradient( 145deg, rgba(247, 247, 243, 0.08) 0%, rgba(247, 247, 243, 0.02) 46%, rgba(247, 247, 243, 0.01) 100% )` | Chrome / glass material |
| `--lens-inner-light` | `inset 0 1px 0 rgba(255, 255, 255, 0.32), inset 0 -12px 24px rgba(255, 255, 255, 0.04)` | `inset 0 1px 0 rgba(255, 255, 255, 0.24), inset 0 -10px 20px rgba(255, 255, 255, 0.03)` | Chrome / glass material |
| `--lens-inner-dark` | `inset 0 1px 0 rgba(247, 247, 243, 0.22), inset 0 -12px 24px rgba(247, 247, 243, 0.03)` | `inset 0 1px 0 rgba(247, 247, 243, 0.16), inset 0 -10px 20px rgba(247, 247, 243, 0.02)` | Chrome / glass material |
| `--liquid-bg-dark-1` | `var(--c-brand-midnight-navy)` | `var(--c-brand-midnight-navy)` | Chrome / glass material |
| `--liquid-bg-dark-2` | `var(--c-brand-deep-navy)` | `var(--c-brand-deep-navy)` | Chrome / glass material |
| `--liquid-bg-dark-3` | `var(--c-brand-midnight-navy)` | `var(--c-brand-midnight-navy)` | Chrome / glass material |
| `--r-xs` | `6px` | — | Surface radius |
| `--r-sm` | `8px` | — | Surface radius |
| `--r-md` | `12px` | — | Surface radius |
| `--r-lg` | `16px` | — | Surface radius |
| `--r-xl` | `20px` | — | Surface radius |
| `--r-2xl` | `28px` | — | Surface radius |
| `--r-pill` | `9999px` | — | Surface radius |
| `--space-1` | `4px` | — | Spatial/layout |
| `--space-2` | `8px` | — | Spatial/layout |
| `--space-3` | `12px` | — | Spatial/layout |
| `--space-4` | `16px` | — | Spatial/layout |
| `--space-5` | `20px` | — | Spatial/layout |
| `--space-6` | `24px` | — | Spatial/layout |
| `--space-8` | `32px` | — | Spatial/layout |
| `--space-10` | `40px` | — | Spatial/layout |
| `--space-12` | `48px` | — | Spatial/layout |
| `--space-16` | `64px` | — | Spatial/layout |
| `--gutter` | `16px` | — | Spatial/layout |
| `--section-gap` | `24px` | — | Spatial/layout |
| `--touch-min` | `44px` | — | Spatial/layout |
| `--dur-fast` | `150ms` | — | Motion timing |
| `--dur-base` | `240ms` | — | Motion timing |
| `--dur-moderate` | `360ms` | — | Motion timing |
| `--dur-slow` | `460ms` | — | Motion timing |
| `--dur-entrance` | `420ms` | — | Motion timing |
| `--dur-reveal` | `700ms` | — | Motion timing |
| `--dur-chart` | `800ms` | — | Motion timing |
| `--dur-bar-chart` | `600ms` | — | Motion timing |
| `--dur-donut-chart` | `680ms` | — | Motion timing |
| `--dur-chart-point` | `200ms` | — | Motion timing |
| `--dur-stagger` | `50ms` | — | Motion timing |
| `--dur-logo-trace` | `780ms` | — | Motion timing |
| `--dur-logo-sweep` | `2800ms` | — | Motion timing |
| `--ease-riva` | `cubic-bezier(0.16, 1, 0.3, 1)` | — | Motion timing |
| `--ease-reveal` | `cubic-bezier(0.22, 0.61, 0.36, 1)` | — | Motion timing |
| `--ease-standard` | `cubic-bezier(0.4, 0, 0.2, 1)` | — | Motion timing |
| `--content-max` | `100%` | — | Spatial/layout |
| `--topbar-h` | `64px` | — | Spatial/layout |
| `--sidebar-w` | `248px` | — | Spatial/layout |
| `--sidebar-w-collapsed` | `76px` | — | Spatial/layout |
| `--mobile-nav-h` | `72px` | — | Spatial/layout |
| `--type-size-micro` | `10px` | — | Typography role and scale |
| `--type-size-label` | `12.5px` | — | Typography role and scale |
| `--type-size-ui` | `13px` | — | Typography role and scale |
| `--type-size-body` | `14px` | — | Typography role and scale |
| `--type-size-card-title` | `15px` | — | Typography role and scale |
| `--type-size-page-title` | `17px` | — | Typography role and scale |
| `--type-size-section` | `24px` | — | Typography role and scale |
| `--type-size-figure` | `26px` | — | Typography role and scale |
| `--type-leading-micro` | `1.3` | — | Typography role and scale |
| `--type-leading-label` | `1.55` | — | Typography role and scale |
| `--type-leading-ui` | `1.5` | — | Typography role and scale |
| `--type-leading-body` | `1.55` | — | Typography role and scale |
| `--type-leading-title` | `1.45` | — | Typography role and scale |
| `--type-leading-heading` | `1.3` | — | Typography role and scale |
| `--type-leading-section` | `1.2` | — | Typography role and scale |
| `--type-leading-figure` | `1` | — | Typography role and scale |
| `--type-tracking-figures` | `-0.01em` | — | Typography role and scale |
| `--type-weight-regular` | `400` | — | Typography role and scale |
| `--type-weight-medium` | `500` | — | Typography role and scale |
| `--type-weight-semibold` | `600` | — | Typography role and scale |
| `--type-weight-bold` | `700` | — | Typography role and scale |
| `--control-h-sm` | `32px` | — | Control geometry |
| `--control-h-md` | `40px` | — | Control geometry |
| `--control-h-lg` | `48px` | — | Control geometry |
| `--control-h-touch` | `var(--touch-min)` | — | Control geometry |
| `--layer-content` | `0` | — | Layering and z-index |
| `--layer-sticky` | `20` | — | Layering and z-index |
| `--layer-navigation` | `40` | — | Layering and z-index |
| `--layer-dialog` | `50` | — | Layering and z-index |

---

## 15. Executable quality workflow

The existing shared color and motion system remains canonical. Phase 02 adds semantic typography (`text-riva-*`), explicit control sizing (`h-riva-control-*`), optional named spacing (`p-riva-space-*`, `gap-riva-space-*`), and layer roles (`z-riva-dialog`, `z-riva-navigation`) in `tokens.css` / `tailwind-preset.ts`; `foundation.ts` maps typography and unchanged Tailwind breakpoints. Locale-dependent families still originate in the app globals. These aliases are opt-in, not blanket restyling. Migrate a component only when its existing geometry and computed appearance can be preserved or the owner authorizes a redesign.

Shared primitive class contracts (`primitives.ts`) eliminate duplicate label, badge variant and separator strings without changing DOM structure, class values, or props. Both Tailwind configs scan that source. Desktop custom controls and webapp Glisse wrappers stay separate; the native dialog and desktop custom overlay use separate motion recipes from `motion.ts`. Desktop custom overlay now receives explicit focus/tab/return behavior through `dialog-focus.ts`; webapp retains native modal behavior. Do not copy one dialog design over every contextual interaction. Existing account dial, Advisor evidence overlays, and planning visualizations remain feature-specific.

**Commands** (frontend npm, webapp pnpm): `design:tokens` runs the legacy integrity checker; `design:check` also runs the incremental quality gate; `design:test` runs shared and app-specific deterministic design/feature contracts; `design:report` prints the full auditable finding inventory. `node design-system/quality.mjs --json` from repo root is machine-readable. Newly introduced findings fail the gate; invariant failures (token alias cycles/missing refs, duplicate declarations in a theme, mismatched motion constants, lost shared primitive contract or disconnected foundation wiring) always fail. Existing findings are baseline review candidates, not a claim that every one is a defect: exact path/rule/value fingerprints and occurrence counts allow gradual reduction. `--prune-baseline` only removes resolved findings when there are no new failures. The initial `--write-baseline` refuses an existing baseline. A narrow, documented intentional exception can be added with exact path, rule, value, reason and review date; never use folder-wide bypasses. Invariant failures cannot be exempted. Active CSS imports, preset registration, primitive content scanning, shared primitive imports and the motion re-export are checked in both apps. The check is intentionally heuristic, not a CSS/TypeScript parser or accessibility certification. Same-name component and duplicate-token-value inventories are informational; semantic roles may intentionally resolve to identical values.

The existing GitHub frontend/webapp workflows run design check and deterministic design/feature tests before typecheck/lint/build. CI supplies the PR base or previous pushed commit as `RIVA_DESIGN_BASE_REF`; a reviewed baseline may only shrink and resolved occurrences must be pruned. The first tracked baseline requires explicit code review. No new dependency or paid service was added. `design:visual` is an optional read-only local public/demo Playwright smoke with 375/768/1280px and reduced-motion states, output screenshots, and a JSON report. Provide `RIVA_QA_BASE_URL` (loopback only), `RIVA_QA_DIR`, optional `PLAYWRIGHT_CORE` and browser path; set `RIVA_QA_ADVISOR_DEMO=yes` for the explicitly fictional demo. Use `RIVA_QA_LOCALE=fa` and `RIVA_QA_THEME=light` to check Persian/light document direction and theme; default English/dark remains supported. The smoke waits for the global entry loader and desktop hero canvas or fallback and blocks external-origin requests. The webapp uses the same script with its local URL and without the desktop demo option. `RIVA_QA_GUEST=yes` adds signed-out home, cash, reports and locked Advisor checks with an explicit preview banner; this exercises the real shell without credentials. The report flags screenshot differences for human visual review. The project already has authenticated webapp workspace QA scripts requiring **disposable** backend fixtures; do not run them against a real business. Actual authenticated, theme/RTL and keyboard workflow review remains mandatory for feature redesigns.

See `design-system/README.md` for developer commands and practical migration procedure. See `AGENTS.md` for engineering acceptance and rollback procedure.

---

## Appendix A — Quick reference

**Most-used classes**

```
bg-paper        text-ink          border-line
bg-surface      text-ink-soft     border-line-soft
bg-surface-muted text-ink-faint   ring-ring
bg-primary      text-primary-foreground  text-onSignal
text-fin-positive / -negative / -caution / -neutral
bg-advisor-insight-surface / -risk-surface / -recommendation-surface
rounded-sm (8)  rounded-md (12)  rounded-lg (16)  rounded-2xl (16 card)  rounded-3xl (28 nav)
shadow-subtle  shadow-card  shadow-raised  shadow-nav
font-sans  font-display  font-mono  font-figures
text-[13px] (UI)  text-[15px] (card title)  text-[17px] (page title)  text-[21-24px] (section)
max-w-content (100%)  px-4 sm:px-6  space-y-6
```

**Before you commit**

```
npm run typecheck        # tsc --noEmit
npm run design:check     # design-system integrity
npm run build            # both apps
```

## Appendix B — Design system change log

| Date | Change |
|---|---|
| 2026-10 | Established `design-system/` as the single source of truth. Extracted the token layer out of two duplicated `globals.css` files and two duplicated `tailwind.config.ts` files into `design-system/tokens.css` + `design-system/tailwind-preset.ts`. Added the semantic layer (surfaces, text, borders, primary, accent, status, financial, advisor), non-colour tokens (elevation, radius, spacing, motion, layout), and dark-mode shadows. Unified the Liquid Glass material into `design-system/glass.ts`. Added `design-system/validate.mjs` to enforce token/theme parity and prevent the system from forking again. |
| 2026-10 | RIVA Main: aligned the font stack with RIVA Web (historical; current IBM Plex Sans / JetBrains Mono / Vazirmatn as recorded in §3), added the PWA manifest + service worker registration + viewport, and replaced the static bottom nav with the floating Liquid Glass bar. |
| 2026-10 | Fixed the missing `labels.*` i18n namespace, which caused raw dotted key paths (`labels.categories.rent`) to render in transaction rows, the overview table and expense charts. |
| 2026-10-07 | Added §6.17 Charts and §6.18 Financial metric displays (StatCard/KPI/money-cell rules, `chartColors.ts` contract, RTL chart exception, trend-favourability semantics). Added root `AGENT.md` as the companion working document (product, architecture, rules); this document remains the visual/behavioral source of truth. |

| 2026-12-29 | Phase 01 constitution: reconciled actual type/color/motion and desktop/webapp boundaries; added source-grounded visual audit, quality gates, contextual design and token reference. No feature or runtime code changed by Phase 01. |
