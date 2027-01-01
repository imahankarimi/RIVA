/** Canonical breakpoint map. Values equal Tailwind's existing defaults; media
 * queries cannot use CSS var() in their conditions. Keep feature breakpoints
 * intentionally different (desktop shell lg, webapp shell md). */
export const BREAKPOINTS = { sm: "640px", md: "768px", lg: "1024px", xl: "1280px", "2xl": "1536px" } as const;

/** Named typography roles, resolved from the CSS foundation and locale-driven
 * families. Existing utility classes remain supported during migration. */
export const TYPOGRAPHY = {
  "riva-micro": ["var(--type-size-micro)", { lineHeight: "var(--type-leading-micro)", fontWeight: "var(--type-weight-semibold)" }],
  "riva-label": ["var(--type-size-label)", { lineHeight: "var(--type-leading-label)", fontWeight: "var(--type-weight-medium)" }],
  "riva-ui": ["var(--type-size-ui)", { lineHeight: "var(--type-leading-ui)" }],
  "riva-body": ["var(--type-size-body)", { lineHeight: "var(--type-leading-body)" }],
  "riva-card-title": ["var(--type-size-card-title)", { lineHeight: "var(--type-leading-title)", fontWeight: "var(--type-weight-semibold)" }],
  "riva-page-title": ["var(--type-size-page-title)", { lineHeight: "var(--type-leading-heading)", fontWeight: "var(--type-weight-bold)" }],
  "riva-section": ["var(--type-size-section)", { lineHeight: "var(--type-leading-section)", fontWeight: "var(--type-weight-bold)" }],
  "riva-figure": ["var(--type-size-figure)", { lineHeight: "var(--type-leading-figure)", letterSpacing: "var(--type-tracking-figures)" }],
} satisfies Record<string, [string, { lineHeight: string; fontWeight?: string; letterSpacing?: string }]>;
