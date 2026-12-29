"use client";

import Link from "next/link";
import { useI18n } from "@/lib/i18n";
import { Wallet, TrendingUp, TrendingDown } from "lucide-react";
import { cn } from "@/lib/utils";

type CashView = "cash" | "income" | "expenses";

const VIEWS: Array<{ id: CashView; icon: typeof Wallet; href: string }> = [
  { id: "cash", icon: Wallet, href: "/transactions" },
  { id: "income", icon: TrendingUp, href: "/income" },
  { id: "expenses", icon: TrendingDown, href: "/expenses" },
];

export function CashSubnav({ active }: { active: CashView }) {
  const { t } = useI18n();
  return (
    <nav aria-label={t("transactions.title")} className="mb-5 flex gap-1 rounded-lg border border-line bg-surface p-1">
      {VIEWS.map((view) => {
        const Icon = view.icon;
        const isActive = active === view.id;
        return (
          <Link
            key={view.id}
            aria-current={isActive ? "page" : undefined}
            href={view.href}
            className={cn(
              "flex flex-1 items-center justify-center gap-1.5 rounded-md min-h-11 px-2 py-2 text-[12px] font-medium transition-colors sm:flex-none",
              isActive
                ? "bg-signal-500 text-onSignal shadow-sm"
                : "text-ink-soft hover:text-ink"
            )}
          >
            <Icon size={14} strokeWidth={isActive ? 2.2 : 2} />
            {t(view.id === "cash" ? "common.all" : view.id === "income" ? "nav.income" : "nav.expenses")}
          </Link>
        );
      })}
    </nav>
  );
}
