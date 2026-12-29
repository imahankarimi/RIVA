"use client";
import { Menu } from "lucide-react";
import { useI18n } from "@/lib/i18n";
import { useSidebar } from "./SidebarContext";
import { AccountControls } from "./AccountControls";
import "./topbar.css";

export function Topbar({
  title,
  subtitle,
}: {
  title: string;
  subtitle?: string;
}) {
  const { t } = useI18n();
  const { openMobile } = useSidebar();
  return (
    <header className="riva-topbar">
      <button
        onClick={openMobile}
        className="flex items-center justify-center lg:hidden"
        aria-label={t("common.openMenu")}
      >
        <Menu size={18} />
      </button>

      <div className="min-w-0 flex-1">
        <h1 className="truncate text-[13px] font-medium text-ink">{title}</h1>
        {subtitle && (
          <p className="hidden truncate text-xs text-ink-faint sm:block">
            {subtitle}
          </p>
        )}
      </div>

      <AccountControls />
    </header>
  );
}
