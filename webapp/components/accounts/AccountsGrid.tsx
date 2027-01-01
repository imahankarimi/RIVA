"use client";

import { DURATION, EASE_REVEAL } from "@/lib/motion/tokens";

import { useMemo, useState } from "react";
import { motion } from "framer-motion";
import {
  Wallet,
  Landmark,
  CreditCard,
  PiggyBank,
  TrendingUp,
  TrendingDown,
  ArrowLeftRight,
} from "lucide-react";
import { Card, CardContent } from "@/components/ui/Card";
import { cn } from "@/lib/utils";
import { useI18n } from "@/lib/i18n";
import { formatCurrency } from "@/lib/currency";
import type { Account } from "@/lib/types";
import type { BackendCurrency } from "@/lib/currency";

const TYPE_META: Record<Account["type"], { labelKey: string; icon: React.ComponentType<{ className?: string }>; accent: string; tile: string }> = {
  asset: { labelKey: "accounts.assets", icon: Landmark, accent: "bg-signal-500", tile: "bg-signal-100 text-signal-700" },
  liability: { labelKey: "accounts.liabilities", icon: CreditCard, accent: "bg-rose-500", tile: "bg-rose-100 text-rose-700" },
  equity: { labelKey: "accounts.equity", icon: PiggyBank, accent: "bg-moss-500", tile: "bg-moss-100 text-moss-700" },
  revenue: { labelKey: "accounts.revenue", icon: TrendingUp, accent: "bg-fin-revenue-fill", tile: "bg-fin-revenue-surface text-fin-revenue" },
  expense: { labelKey: "accounts.expenses", icon: TrendingDown, accent: "bg-fin-expense-fill", tile: "bg-fin-expense-surface text-fin-expense" },
};

function summaryStats(accounts: Account[]) {
  const sum = (type: Account["type"]) => accounts.reduce((value, a) => a.type === type ? value + a.balance : value, 0);
  const assets = sum("asset");
  return { assets, total: assets - sum("liability") };
}

const FILTERS: Array<{ value: Account["type"] | "all"; labelKey: string }> = [
  { value: "all", labelKey: "accounts.allTypes" },
  { value: "asset", labelKey: "accounts.assets" },
  { value: "liability", labelKey: "accounts.liabilities" },
  { value: "equity", labelKey: "accounts.equity" },
  { value: "revenue", labelKey: "accounts.revenue" },
  { value: "expense", labelKey: "accounts.expenses" },
];

export function AccountsGrid({
  internal = false,
  accounts,
  currency,
}: {
  internal?: boolean;
  accounts: Account[];
  currency: BackendCurrency;
}) {
  const { t, locale } = useI18n();
  const [filter, setFilter] = useState<Account["type"] | "all">("all");
  const filtered = useMemo(
    () => (filter === "all" ? accounts : accounts.filter((a) => a.type === filter)),
    [accounts, filter]
  );

  const stats = useMemo(() => summaryStats(accounts), [accounts]);

  const isPositive = stats.total >= 0;

  return (
    <div className="flex flex-col gap-5">
      {/* Summary row */}
      <div className="grid grid-cols-1 gap-3 lg:grid-cols-3">
        <StatTile
          icon={<Wallet className="size-4" />}
          color="text-primary"
          bg="bg-primary/10"
          label={t("accounts.assets")}
          value={formatCurrency(stats.assets, currency, locale)}
        />
        <StatTile
          icon={isPositive ? <TrendingUp className="size-4" /> : <TrendingDown className="size-4" />}
          color={isPositive ? "text-fin-positive" : "text-fin-negative"}
          bg={isPositive ? "bg-fin-positive-fill/10" : "bg-fin-negative-fill/10"}
          label={t("accounts.netPosition")}
          value={formatCurrency(stats.total, currency, locale)}
        />
        <StatTile
          icon={<ArrowLeftRight className="size-4" />}
          color="text-muted-foreground"
          bg="bg-muted"
          label={t("accounts.title")}
          value={String(accounts.length)}
        />
      </div>

      {/* Filter tabs */}
      <div className="flex flex-wrap gap-1.5">
        {FILTERS.map((tab) => (
          <button
            key={tab.value}
            aria-pressed={internal ? filter === tab.value : undefined}
            onClick={() => setFilter(tab.value)}
            className={cn(
              "rounded-lg px-3 py-1.5 text-sm font-medium transition-colors",
              filter === tab.value
                ? "bg-primary text-primary-foreground"
                : "bg-muted text-muted-foreground hover:bg-muted/80 hover:text-foreground"
            )}
          >
            {t(tab.labelKey)}
          </button>
        ))}
      </div>

      {/* Grid */}
      {filtered.length === 0 ? (
        <Card>
          <CardContent className="py-10">
            <div className="flex flex-col items-center justify-center gap-3 text-center">
              <span className="flex size-11 items-center justify-center rounded-2xl bg-surfaceMuted text-ink-faint">
                <Wallet size={20} strokeWidth={1.8} />
              </span>
              <div>
                <p className="text-[13.5px] font-medium text-ink">{t("accounts.noMatch")}</p>
                <p className="mt-1 max-w-xs text-[12.5px] text-ink-faint">{t("accounts.noMatchBody")}</p>
              </div>
            </div>
          </CardContent>
        </Card>
      ) : (
        <div className="grid grid-cols-1 gap-4 lg:grid-cols-2 xl:grid-cols-3">
          {filtered.map((account, i) => {
            const meta = TYPE_META[account.type];
            const Icon = meta.icon;
            return (
              <motion.div
                key={account.id}
                layout={internal ? "position" : false}
                whileHover={internal ? { y: -2 } : undefined}
                initial={false}
                animate={{ opacity: 1, y: 0 }}

                className="group relative overflow-hidden rounded-xl bg-card p-4 ring-1 ring-line transition-shadow hover:shadow-card"
              >
                <div className={cn("absolute inset-y-0 start-0 w-1", meta.accent)} />

                <div className="ps-4">
                  <div className="flex items-center gap-2">
                    <span className={cn("flex size-8 items-center justify-center rounded-full", meta.tile)}>
                      <Icon className="size-4" />
                    </span>
                    <span className="truncate text-xs text-muted-foreground">{t(meta.labelKey)}</span>
                  </div>

                  <p className="mt-3 truncate text-sm font-semibold text-foreground">{account.name}</p>

                  <p className="mt-3 text-xl font-bold tabular-nums tracking-tight text-foreground">
                    {internal ? <span className="riva-value">{formatCurrency(account.balance, currency, locale)}</span> : formatCurrency(account.balance, currency, locale)}
                  </p>

                  <small className="mt-2 block break-all text-ink-faint">{t("common.id")} · <bdi>{account.id}</bdi></small>
                </div>
              </motion.div>
            );
          })}

        </div>
      )}
    </div>
  );
}

function StatTile({
  icon,
  color,
  bg,
  label,
  value,
}: {
  icon: React.ReactNode;
  color: string;
  bg: string;
  label: string;
  value: string;
}) {
  return (
    <div className="flex items-center gap-3 rounded-xl bg-card p-3 ring-1 ring-line">
      <span className={cn("flex size-9 shrink-0 items-center justify-center rounded-full", bg)}>{icon}</span>
      <div className="min-w-0">
        <p className="text-xs text-muted-foreground">{label}</p>
        <p className="truncate text-base font-semibold tabular-nums tracking-tight text-foreground">{value}</p>
      </div>
    </div>
  );
}
