"use client";

import { advisorPath, useAdvisorEntry, useCrossing } from "../advisor/Navigation";
import "./advisor-entry.css";
import { ArrowUpRight } from "lucide-react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { motion } from "framer-motion";
import {
  primaryNavItems,
  insightNavItems,
  planningNavItems,
  supportNavItems,
  advisorNavItems,
} from "./nav-items";
import { useI18n } from "@/lib/i18n";
import { cn } from "@/lib/utils";
import {
  DURATION,
  EASE_OUT,
  SPRING_SNAPPY,
} from "@/lib/motion/tokens";

type NavItem =
  | (typeof primaryNavItems)[number]
  | (typeof insightNavItems)[number]
  | (typeof planningNavItems)[number]
  | (typeof supportNavItems)[number]
  | (typeof advisorNavItems)[number];

function NavLink({
  item,
  collapsed,
  onNavigate,
}: {
  item: NavItem;
  collapsed: boolean;
  onNavigate?: () => void;
}) {
  const pathname = usePathname();
  const { t } = useI18n();

  const isAdvisor = item.href === advisorPath;
  const entry = useAdvisorEntry(isAdvisor);
  const cross = useCrossing();
  const active =
    pathname === item.href || pathname?.startsWith(`${item.href}/`);

  const Icon = item.icon;
  const isRivaAi = item.href === "/assistant";
  const showSoon = "soon" in item && item.soon;

  return (
    <Link
      href={isAdvisor ? entry : item.href}
      onClick={(event) => {
        if (isAdvisor) cross(event, "enter");
        onNavigate?.();
      }}
      aria-current={active ? "page" : undefined}
      aria-label={collapsed ? t(item.labelKey) : undefined}
      title={collapsed ? t(item.labelKey) : undefined}
      className={cn(
        "group relative flex h-9 items-center gap-2.5 rounded-md px-3 text-[13px] font-medium",
        !isAdvisor && !isRivaAi && "transition-all duration-180",
        collapsed && "justify-center px-0",
        !collapsed && showSoon && "justify-between",
        isAdvisor ? "advisor-entry" : isRivaAi ? "riva-ai-nav" : "glass-lens",
        !isAdvisor && !isRivaAi && (active
          ? "border border-sidebar-border bg-sidebar-accent text-sidebar-accent-foreground shadow-subtle"
          : "border border-transparent text-ink-soft hover:border-line/50 hover:text-ink")
      )}
    >
      <span className="relative z-10 flex items-center gap-2.5">
        <Icon
          size={isAdvisor ? 22 : isRivaAi ? 20 : 16}
          strokeWidth={2}
          className={cn(
            "shrink-0 transition-colors duration-180",
            isRivaAi && "riva-ai-nav-icon",
            active
              ? "text-sidebar-accent-foreground"
              : "text-ink-faint group-hover:text-ink"
          )}
        />

        <motion.span
          initial={{
            display: collapsed ? "none" : "inline-block",
            opacity: collapsed ? 0 : 1,
          }}
          animate={{
            display: collapsed ? "none" : "inline-block",
            opacity: collapsed ? 0 : 1,
          }}
          transition={{ duration: DURATION.base, ease: EASE_OUT }}
          className="whitespace-pre !p-0 !m-0 text-[13px] font-medium"
        >
          {t(item.labelKey)}
        </motion.span>
      </span>

      {isAdvisor && !collapsed && <ArrowUpRight aria-hidden size={15} className="ms-auto" />}
      {!collapsed && showSoon && (
        <motion.span
          initial={{ opacity: 0, scale: 0.9 }}
          animate={{ opacity: 1, scale: 1 }}
          transition={{ duration: DURATION.base, ease: EASE_OUT }}
          className="relative z-10 inline-flex items-center rounded-full border border-line/40 bg-surface px-2 py-0.5 text-[10px] font-medium leading-none text-ink-faint"
        >
          {t("common.soon")}
        </motion.span>
      )}
    </Link>
  );
}

function NavSection({
  label,
  items,
  collapsed,
  onNavigate,
}: {
  label: string;
  items: readonly NavItem[];
  collapsed: boolean;
  onNavigate?: () => void;
}) {
  return (
    <section className="mb-4">
      <div className="mb-1 flex h-[18px] overflow-hidden px-3 pt-1">
        <motion.span
          initial={{
            display: collapsed ? "none" : "inline-block",
            opacity: collapsed ? 0 : 1,
          }}
          animate={{
            display: collapsed ? "none" : "inline-block",
            opacity: collapsed ? 0 : 1,
          }}
          transition={{ duration: DURATION.base, ease: EASE_OUT }}
          className="whitespace-pre !p-0 !m-0 text-[10.5px] font-semibold uppercase tracking-[0.08em] text-ink-faint"
        >
          {label}
        </motion.span>
      </div>

      <div className="space-y-0.5">
        {items.map((item) => (
          <NavLink
            key={item.href}
            item={item}
            collapsed={collapsed}
            onNavigate={onNavigate}
          />
        ))}
      </div>
    </section>
  );
}

export function SidebarNavLinks({
  collapsed = false,
  onNavigate,
}: {
  collapsed?: boolean;
  onNavigate?: () => void;
}) {
  const { t } = useI18n();

  return (
    <nav className="flex min-h-0 flex-1 flex-col overflow-y-auto overflow-x-hidden px-3 py-3">
      <NavSection
        label={t("sidebar.workspace")}
        items={primaryNavItems}
        collapsed={collapsed}
        onNavigate={onNavigate}
      />

      <NavSection
        label={t("sidebar.insights")}
        items={insightNavItems}
        collapsed={collapsed}
        onNavigate={onNavigate}
      />

      <NavSection
        label={t("sidebar.intelligence")}
        items={advisorNavItems}
        collapsed={collapsed}
        onNavigate={onNavigate}
      />

      <NavSection
        label={t("sidebar.planning")}
        items={planningNavItems}
        collapsed={collapsed}
        onNavigate={onNavigate}
      />

      <NavSection
        label={t("sidebar.support")}
        items={supportNavItems}
        collapsed={collapsed}
        onNavigate={onNavigate}
      />
    </nav>
  );
}