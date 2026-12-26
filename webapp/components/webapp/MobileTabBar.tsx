"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useState } from "react";
import { Home, Wallet, LayoutGrid, BarChart3, X } from "lucide-react";
import { RivaAiIcon } from "@/components/ui/RivaAiIcon";
import { useI18n } from "@/lib/i18n";
import { TabBar, Glass, Button } from "@/components/glisse";
import { triggerHaptic } from "@/lib/mobile-ux";
import { cn } from "@/lib/utils";
import {
  primaryNavItems,
  insightNavItems,
  planningNavItems,
  supportNavItems,
} from "./nav-items";

/**
 * The five primary destinations. `more` deliberately carries no `href`: it
 * opens the navigation sheet rather than routing, so it renders as a button
 * and never triggers a navigation that would race the sheet's own state.
 */
const TAB_ITEMS = [
  {
    value: "overview",
    label: "webapp.nav.overview",
    icon: Home,
    href: "/home",
  },
  {
    value: "transactions",
    label: "webapp.nav.transactions",
    icon: Wallet,
    href: "/cash",
  },
  {
    value: "assistant",
    label: "webapp.nav.assistant",
    icon: RivaAiIcon,
    href: "/assistant",
  },
  {
    value: "insights",
    label: "webapp.nav.insights",
    icon: BarChart3,
    href: "/reports",
  },
  {
    value: "more",
    label: "webapp.nav.more",
    icon: LayoutGrid,
    href: undefined,
  },
] as const;

/**
 * Premium mobile tab bar — Glisse `TabBar` on Liquid Glass, with the full
 * navigation set in a Glisse `Sheet`.
 *
 * Positioning contract (see `.riva-tabbar*` in `app/globals.css`):
 * - The bar is content-sized, never stretched, and its tab width is derived
 *   from the container's inline size, so it can never exceed the viewport.
 * - It sits above `env(safe-area-inset-bottom)` and is inset by the left and
 *   right safe areas, so it clears the home indicator and a landscape notch.
 * - `WebappShell` reserves `--riva-tabbar-reserve` at the bottom of the
 *   scrolling region, so page content never ends up underneath it.
 *
 * Direction: Glisse's selection lens is driven by LTR pixel maths, so the bar
 * itself is always `dir="ltr"`. For Persian the item order is reversed
 * instead, which puts the first destination on the right — the correct RTL
 * reading order — while keeping the lens on the tab it belongs to.
 */
export function MobileTabBar() {
  const pathname = usePathname();
  const { t, dir } = useI18n();
  const [moreOpen, setMoreOpen] = useState(false);

  function getCurrentValue(): string | null {
    if (pathname === "/home" || pathname === "/") return "overview";
    if (pathname === "/cash" || pathname.startsWith("/cash/")) return "transactions";
    if (pathname === "/assistant" || pathname.startsWith("/assistant/")) return "assistant";
    if (pathname === "/reports" || pathname.startsWith("/reports/")) return "insights";
    return null;
  }

  const sections = [
    { label: t("sidebar.workspace"), items: primaryNavItems },
    { label: t("sidebar.insights"), items: insightNavItems },
    { label: t("sidebar.planning"), items: planningNavItems },
    { label: t("sidebar.support"), items: supportNavItems },
  ];

  // Icons are passed unsized: Glisse sizes and colours them itself.
  const glisseItems = TAB_ITEMS.map((item) => {
    const IconComponent = item.icon;
    return {
      value: item.value,
      label: t(item.label),
      icon: <IconComponent />,
      href: item.href,
    };
  });

  // RTL reads right-to-left; the bar stays LTR internally so the lens maths
  // holds, so the order is what flips.
  const orderedItems = dir === "rtl" ? [...glisseItems].reverse() : glisseItems;

  const currentValue = getCurrentValue();

  return (
    <>
      {/* A soft wash behind the bar, marked as a backdrop so Glisse bends it in
          every browser rather than only in Chromium. Subtle enough that page
          content still reads through it. */}
      <div
        aria-hidden
        data-glisse-backdrop=""
        className="riva-tabbar-scrim pointer-events-none fixed inset-x-0 bottom-0 z-40 md:hidden"
      />

      <nav
        aria-label={t("common.mainNav")}
        className="riva-tabbar-shell pointer-events-none fixed inset-x-0 bottom-0 z-50 flex justify-center md:hidden"
        dir="ltr"
      >
        <div className="pointer-events-auto">
          <TabBar
            items={orderedItems}
            value={currentValue}
            onValueChange={(value) => {
              if (value === "more") {
                triggerHaptic("medium");
                setMoreOpen(true);
              } else {
                triggerHaptic("light");
              }
            }}
            className="riva-tabbar"
          />
        </div>
      </nav>

      {/* More — the full navigation set. Glisse 0.5.0 ships no `Sheet`, so the
          panel is built from `Glass` (the material) plus `Button`, and keeps
          the safe-area padding and scroll behaviour the shell needs. */}
      {moreOpen && (
        <div className="fixed inset-0 z-[60] md:hidden">
          <button
            aria-label={t("common.close")}
            onClick={() => {
              triggerHaptic("light");
              setMoreOpen(false);
            }}
            className="absolute inset-0 bg-ink/30 backdrop-blur-md dark:bg-black/50"
          />

          <Glass
            className="riva-more-sheet absolute inset-x-0 bottom-0 flex max-h-[88dvh] flex-col rounded-t-[28px]"
            dir={dir}
          >
            <div className="mx-auto mt-3 h-1.5 w-12 shrink-0 rounded-full bg-ink/20 dark:bg-warm-white/20" />

            <div className="flex shrink-0 items-center justify-between px-5 pb-3 pt-3">
              <h2 className="font-display text-[17px] font-bold text-ink dark:text-warm-white">
                {t("webapp.more.title")}
              </h2>

              <Button
                onClick={() => {
                  triggerHaptic("light");
                  setMoreOpen(false);
                }}
                aria-label={t("common.close")}
                className="flex h-9 w-9 min-h-[36px] min-w-[36px] items-center justify-center rounded-full p-0"
              >
                <X size={18} strokeWidth={2.5} />
              </Button>
            </div>

            <div className="min-h-0 flex-1 overflow-y-auto overscroll-contain px-4 pb-[max(env(safe-area-inset-bottom),16px)]">
              <div className="space-y-5 pb-2">
                {sections.map((section) => (
                  <div key={section.label}>
                    <p className="mb-2 px-1 text-[11px] font-semibold uppercase tracking-[0.08em] text-ink-faint">
                      {section.label}
                    </p>

                    <div className="overflow-hidden rounded-[18px] border border-line/70 bg-surface/70 dark:border-line/40 dark:bg-surface/50">
                      {section.items.map((item) => {
                        const Icon = item.icon;
                        const isRivaAi = item.href === "/assistant";
                        const active = pathname === item.href || pathname.startsWith(`${item.href}/`);

                        return (
                          <Link
                            key={item.href}
                            href={item.href}
                            onClick={() => {
                              triggerHaptic("selection");
                              setMoreOpen(false);
                            }}
                            aria-current={active ? "page" : undefined}
                            className={cn(
                              "flex min-h-[52px] items-center gap-3 border-b border-line/50 px-4 py-3 text-[14px] font-medium text-ink",
                              "transition-colors duration-150 last:border-b-0",
                              "hover:bg-surface-muted/60 active:bg-surface-muted/90",
                              "dark:border-line/30 dark:text-warm-white dark:hover:bg-surface-muted/40 dark:active:bg-surface-muted/60",
                              isRivaAi && "riva-ai-nav"
                            )}
                          >
                            <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-surface-muted/70 text-ink-faint dark:bg-surface-muted/50">
                              <Icon size={isRivaAi ? 20 : 17} strokeWidth={2.2} />
                            </span>

                            <span className="flex-1">{t(item.labelKey)}</span>
                          </Link>
                        );
                      })}
                    </div>
                  </div>
                ))}
              </div>
            </div>
          </Glass>
        </div>
      )}
    </>
  );
}
