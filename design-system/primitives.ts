/** Shared, dependency-free appearance contracts for identical primitives.
 * Wrappers keep local React/util imports and public props. No feature layouts,
 * Glisse interactions, or Advisor-specific experiences belong here. */
export const LABEL_CLASS = "text-[13px] font-medium text-ink-soft peer-disabled:cursor-not-allowed peer-disabled:opacity-50";
export const BADGE_CLASS = "inline-flex h-5 w-fit shrink-0 items-center justify-center gap-1 overflow-hidden rounded-full border border-transparent px-2 py-0.5 text-xs font-medium whitespace-nowrap transition-all [&>svg]:size-3 [&>svg]:pointer-events-none";
export const BADGE_VARIANTS = {
  default: "bg-primary text-primary-foreground",
  secondary: "bg-secondary text-secondary-foreground border border-line",
  destructive: "bg-destructive/10 text-destructive",
  outline: "border border-line text-foreground",
  ghost: "hover:bg-muted hover:text-foreground",
  success: "bg-moss-100 text-moss-700",
  warning: "bg-amber-100 text-amber-700",
  neutral: "bg-surfaceMuted text-ink-soft",
} as const;
export type BadgeVariant = keyof typeof BADGE_VARIANTS;
export const SEPARATOR_CLASS = "shrink-0 bg-line";
export const SEPARATOR_ORIENTATION = { horizontal: "h-px w-full", vertical: "w-px h-full" } as const;

export const ACTION_INTENT = {
  primary: "primary", default: "primary", secondary: "secondary", outline: "outline",
  ghost: "ghost", link: "link", danger: "danger", destructive: "destructive",
} as const;
export type ActionVariant = keyof typeof ACTION_INTENT;
export const ENTRY_CLASS = "riva-entry";
