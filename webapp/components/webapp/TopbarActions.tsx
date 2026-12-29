"use client";

import { usePathname } from "next/navigation";

import { motion } from "framer-motion";
import { Sun, Moon, User, Building2, Settings, LogOut } from "lucide-react";

import { useRouter } from "next/navigation";
import { useState, useRef, useEffect, useId } from "react";
import { useAuth } from "@/app/providers";
import { useBusiness } from "@/app/providers";
import { usePreview } from "@/components/preview/PreviewProvider";
import { useI18n } from "@/lib/i18n";
import { useTheme } from "@/lib/theme/ThemeProvider";
import { Glass, Menu } from "@/components/glisse";
import { CURRENCY_META } from "@/lib/currency";
import { cn } from "@/lib/utils";
import type { MenuEntry } from "@/components/glisse";

export function TopbarActions() {
  const router = useRouter();
  const { logout, switchBusiness } = useAuth();
  const { business, businesses } = useBusiness();
  const { isGuest, openAuthPrompt } = usePreview();
  const { t } = useI18n();
  const { resolved, toggle } = useTheme();
  const [businessMenuOpen, setBusinessMenuOpen] = useState(false);
  const businessButtonRef = useRef<HTMLButtonElement>(null);
  const businessMenuRef = useRef<HTMLDivElement>(null);

  const pathname = usePathname();
  const id = useId();
  const [pending, setPending] = useState(false);
  const [failed, setFailed] = useState(false);
  const profile = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const dismiss = () => {
      setBusinessMenuOpen(false);
      profile.current?.querySelector<HTMLButtonElement>('button[aria-expanded="true"]')?.click();
    };
    dismiss();
    const desktop = matchMedia("(min-width:768px)");
    desktop.addEventListener("change", dismiss);
    return () => desktop.removeEventListener("change", dismiss);
  }, [pathname]);

  useEffect(() => {
    if (!businessMenuOpen) return;
    const trigger = businessButtonRef.current!;
    const panel = businessMenuRef.current!;
    const outside = (e:Event) => {
      if (!e.composedPath().includes(trigger) && !e.composedPath().includes(panel)) setBusinessMenuOpen(false);
    };
    const key = (e:KeyboardEvent) => {
      if (e.key === "Escape") {
        e.preventDefault();
        setBusinessMenuOpen(false);
        trigger.focus();
      } else if (["ArrowDown","ArrowUp","Home","End"].includes(e.key)) {
        e.preventDefault();
        const choices = Array.from(panel.querySelectorAll("button"));
        const index = choices.indexOf(document.activeElement as HTMLButtonElement);
        choices[e.key === "Home" ? 0 : e.key === "End" ? choices.length-1 :
          (index + (e.key === "ArrowDown" ? 1 : -1) + choices.length) % choices.length]?.focus();
      }
    };
    panel.querySelector<HTMLElement>('[aria-current="true"]')?.focus({preventScroll:true});
    document.addEventListener("pointerdown", outside, true);
    document.addEventListener("focusin", outside);
    document.addEventListener("keydown", key);
    return () => {
      document.removeEventListener("pointerdown", outside, true);
      document.removeEventListener("focusin", outside);
      document.removeEventListener("keydown", key);
    };
  }, [businessMenuOpen]);

  // Build profile menu items with proper handlers
  const profileMenuItems: MenuEntry[] = [
    {
      label: "Edit Profile",
      icon: <Settings size={16} strokeWidth={2} />,
      onSelect: () => {
        router.push("/settings");
      },
    },
    "separator",
    {
      label: "Log Out",
      icon: <LogOut size={16} strokeWidth={2} />,
      onSelect: () => {
        logout();
        router.push("/home");
      },
      destructive: true,
    },
  ];

  // Guest chrome: theme + one clear way in. No business switcher or profile —
  // there is no account behind them yet.
  if (isGuest) {
    return (
      <div className="flex items-center gap-2">
        <Glass className="flex h-12 items-center gap-0.5 rounded-full px-0.5">
          <button
            onClick={toggle}
            aria-label={resolved === "dark" ? "Switch to light mode" : "Switch to dark mode"}
            className={cn(
              "flex h-10 w-10 shrink-0 items-center justify-center rounded-full",
              "text-deep-ink dark:text-warm-white",
              "hover:bg-white/40 active:bg-white/60",
              "dark:hover:bg-white/10 dark:active:bg-white/20",
              "transition-colors duration-150"
            )}
          >
            <span className="flex">
                {resolved === "dark" ? <Sun size={20} strokeWidth={2} /> : <Moon size={20} strokeWidth={2} />}
              </span>
          </button>
          <button
            type="button"
            onClick={() => openAuthPrompt({ reasonKey: "preview.signInToContinue" })}
            className="h-10 shrink-0 rounded-full bg-signal-500 px-3.5 text-[12.5px] font-semibold text-onSignal transition-colors hover:bg-signal-600 active:bg-signal-700"
          >
            {t("preview.signIn")}
          </button>
        </Glass>
      </div>
    );
  }

  return (
    <div className="flex items-center gap-2">
      {/* ONE shared oval Glisse surface containing Theme + Business */}
      <Glass className="flex h-12 items-center gap-0.5 rounded-full px-0.5">
        {/* Theme Switcher */}
        <button
          onClick={toggle}
          aria-label={resolved === "dark" ? "Switch to light mode" : "Switch to dark mode"}
          className={cn(
            "flex h-10 w-10 shrink-0 items-center justify-center rounded-full",
            "text-deep-ink dark:text-warm-white",
            "hover:bg-white/40 active:bg-white/60",
            "dark:hover:bg-white/10 dark:active:bg-white/20",
            "transition-colors duration-150"
          )}
        >
          <span className="flex">
              {resolved === "dark" ? <Sun size={20} strokeWidth={2} /> : <Moon size={20} strokeWidth={2} />}
            </span>
        </button>

        {/* Business Switcher - show if user has businesses */}
        {businesses && businesses.length > 0 && (
          <div className="relative">
            <button
              ref={businessButtonRef}
              aria-expanded={businessMenuOpen}
              aria-controls={businessMenuOpen ? id : undefined}
              aria-busy={pending}
              onClick={() => setBusinessMenuOpen(v => !v)}
              aria-label="Switch business"
              className={cn(
                "flex h-10 w-10 shrink-0 items-center justify-center rounded-full",
                "text-deep-ink dark:text-warm-white",
                "hover:bg-white/40 active:bg-white/60",
                "dark:hover:bg-white/10 dark:active:bg-white/20",
                "transition-colors duration-150"
              )}
            >
              <Building2 size={20} strokeWidth={2} />
            </button>

            {/* Business Menu Popup */}

              {businessMenuOpen && (
                <motion.div
                  ref={businessMenuRef} id={id}
                  initial={{ scale: 0.98 }}
                  animate={{ opacity: 1, scale: 1 }}
                  transition={{ type: "spring", stiffness: 400, damping: 30 }}
                  className={cn(
                    "absolute end-0 top-[calc(100%+8px)] z-50 min-w-[200px] origin-top-end",
                    "max-h-[65dvh] max-w-[75vw] overflow-y-auto overscroll-contain rounded-2xl",
                    "border border-white/[0.15] bg-white/[0.85] backdrop-blur-xl",
                    "dark:border-white/[0.08] dark:bg-[rgb(var(--c-surface))]/[0.85]",
                    "shadow-[0_8px_24px_-4px_rgba(16,28,44,0.12),0_2px_8px_-2px_rgba(16,28,44,0.08)]",
                    "dark:shadow-[0_8px_24px_-4px_rgba(0,0,0,0.4),0_2px_8px_-2px_rgba(0,0,0,0.2)]"
                  )}
                >
                  <div className="p-1.5">
                    {pending && <p role="status">{t("common.loading")}</p>}
                    {failed && <p role="alert">{t("common.pageError")} {t("common.retry")}</p>}
                    {businesses.map((b) => (
                      <button
                        key={b.id}
                        aria-current={b.id === business.id}
                        aria-disabled={pending}
                        onClick={async () => {
                          if (pending) return;
                          if (b.id === business.id) {
                            setBusinessMenuOpen(false);
                            businessButtonRef.current?.focus();
                            return;
                          }
                          setFailed(false);
                          setPending(true);
                          try {
                            await switchBusiness(b.id);
                            setBusinessMenuOpen(false);
                          } catch { setFailed(true); }
                          finally { setPending(false); }
                        }}
                        className={cn(
                          "flex w-full items-center justify-between gap-2.5 rounded-xl px-3 py-2.5 text-start",
                          "transition-colors duration-100",
                          b.id === business.id
                            ? "bg-black/[0.06] dark:bg-white/[0.08]"
                            : "hover:bg-black/[0.04] active:bg-black/[0.08] dark:hover:bg-white/[0.04] dark:active:bg-white/[0.08]"
                        )}
                      >
                        <div className="flex min-w-0 flex-1 items-center gap-2.5">
                          <span className="flex h-6 w-6 shrink-0 items-center justify-center rounded-md bg-signal-100 text-[11px] font-bold text-signal-700 dark:bg-signal-800/80 dark:text-signal-300">
                            {b.name.charAt(0)}
                          </span>
                          <span className="flex min-w-0 flex-1 flex-col">
                            <span className="truncate text-[13px] font-medium text-[rgb(var(--c-ink))] dark:text-[rgb(var(--c-warm-white))]">
                              {b.name}
                            </span>
                            <span className="text-[11px] text-[rgb(var(--c-ink-faint))]">
                              {CURRENCY_META[b.currency].flag} {b.currency}
                            </span>
                          </span>
                        </div>
                        {b.id === business.id && (
                          <span className="shrink-0 text-[14px] text-signal-600 dark:text-signal-400">✓</span>
                        )}
                      </button>
                    ))}
                  </div>
                </motion.div>
              )}

          </div>
        )}
      </Glass>

      {/* Profile Menu - ONE separate circular Glisse button */}
      <div ref={profile} className="flex h-12 w-12 shrink-0 items-center justify-center [&_button]:!h-12 [&_button]:!w-12 [&_button]:!min-h-[48px] [&_button]:!min-w-[48px] [&_button]:!rounded-full [&_[role='menuitem']]:whitespace-nowrap">
        <Menu
          items={profileMenuItems}
          aria-label="Profile menu"
          icon={<User size={20} strokeWidth={2} />}
          align="end"
          className="p-0"
        />
      </div>
    </div>
  );
}
