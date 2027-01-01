"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect } from "react";
import { DesktopLayer } from "@/components/ui/DesktopLayer";
import { LogOut, Settings as SettingsIcon, ScanLine, X } from "lucide-react";
import { SidebarNavLinks } from "./SidebarNavLinks";
import { QuickActions } from "./QuickActions";
import { useSidebar } from "./SidebarContext";
import { useI18n } from "@/lib/i18n";
import { useAuth, useBusiness } from "@/app/providers";

export function MobileNavDrawer() {
  const { mobileOpen, closeMobile } = useSidebar();
  const { t } = useI18n();
  const { user, logout } = useAuth();
  const { business } = useBusiness();
  const router = useRouter();
  useEffect(() => {
    if (!mobileOpen) return;
    const desktop = matchMedia("(min-width:1024px)");
    const check = () => {
      if (desktop.matches) closeMobile();
    };
    check();
    desktop.addEventListener("change", check);
    return () => desktop.removeEventListener("change", check);
  }, [mobileOpen, closeMobile]);

  async function handleLogout() {
    closeMobile();
    await logout();
    router.replace("/login");
  }

  const displayName = user
    ? [user.firstName, user.lastName].filter(Boolean).join(" ")
    : "";

  return (
    <DesktopLayer
      open={mobileOpen}
      drawer
      title={t("common.productName")}
      onClose={closeMobile}
      className="dm-navigation"
    >
      <div className="flex h-16 shrink-0 items-center justify-between px-4">
        <div className="flex items-center gap-2">
          <div className="flex h-8 w-8 items-center justify-center rounded-md bg-signal-500 text-onSignal">
            <ScanLine size={16} strokeWidth={2.5} />
          </div>
          <span className="font-display text-[15px] font-bold tracking-tight text-ink">
            {t("common.productName")}
          </span>
        </div>
        <button
          onClick={closeMobile}
          className="glass-lens flex h-8 w-8 items-center justify-center rounded-md text-ink-faint hover:bg-surfaceMuted hover:text-ink"
          aria-label={t("common.close")}
        >
          <X size={16} />
        </button>
      </div>

      <SidebarNavLinks onNavigate={closeMobile} />

      <div className="border-t border-line-soft pt-2">
        <QuickActions onNavigate={closeMobile} />
      </div>

      <div className="border-t border-line p-3">
        <div className="mb-1 flex items-center gap-2.5 rounded-md px-2.5 py-2">
          <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-md bg-surfaceMuted text-xs font-semibold text-ink-soft">
            {business.name.charAt(0)}
          </div>
          <div className="min-w-0 flex-1">
            <p className="truncate text-[13px] font-medium text-ink">
              {business.name}
            </p>
            <p className="text-[11.5px] text-ink-faint">{business.currency}</p>
          </div>
        </div>

        {user && (
          <div className="mb-1 flex items-center gap-2.5 rounded-md px-2.5 py-2">
            <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-signal-100 text-xs font-semibold text-signal-700">
              {(displayName || user.email).charAt(0).toUpperCase()}
            </div>
            <div className="min-w-0 flex-1">
              <p className="truncate text-[13px] font-medium text-ink">
                {displayName || user.email}
              </p>
              <p className="truncate text-[11px] text-ink-faint">
                {user.email}
              </p>
            </div>
          </div>
        )}

        <Link
          href="/settings"
          onClick={closeMobile}
          className="flex items-center gap-2 rounded-md px-2.5 py-2 text-[13px] text-ink-soft transition-colors duration-150 hover:bg-surfaceMuted hover:text-ink"
        >
          <SettingsIcon size={14} />
          {t("nav.settings")}
        </Link>
        <button
          onClick={handleLogout}
          className="glass-lens flex w-full items-center gap-2 rounded-md px-2.5 py-2 text-start text-[13px] text-rose-700 transition-colors duration-150 hover:bg-rose-100/50"
        >
          <LogOut size={14} />
          {t("settings.logout")}
        </button>
      </div>
    </DesktopLayer>
  );
}
