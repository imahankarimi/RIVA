import { useI18n } from "@/lib/i18n";
import { Badge } from "@/components/ui/Card";
import { formatCurrency, formatDate } from "@/lib/currency";
import { iconFor } from "@/lib/categoryIcons";
import type { Transaction } from "@/lib/types";
import { cn } from "@/lib/utils";
import { translateCategory } from "@/lib/i18n/labels";
import { DeleteTransactionButton } from "./DeleteTransactionButton";

export function TransactionRow({ tx, table = false }: { tx: Transaction; table?: boolean }) {
  const { t, locale } = useI18n();
  const Icon = iconFor(tx.icon);
  const positive = tx.amount > 0;

  return (
    <>
      {/* Desktop / tablet row */}
      <div className={cn("hidden items-center gap-4 px-5 py-3.5 transition-colors duration-150 hover:bg-surfaceMuted/60", table
        ? "[@container(min-width:780px)]:grid grid-cols-[minmax(0,2fr)_minmax(0,1fr)_7rem_minmax(9rem,1.3fr)_5rem_4rem]"
        : "sm:grid sm:grid-cols-[2fr_1fr_1fr_1fr_auto_auto]")}>
        <div className="flex min-w-0 items-center gap-3">
          <span className={cn(
            "flex h-9 w-9 shrink-0 items-center justify-center rounded-lg",
            positive ? "bg-fin-revenue-surface text-fin-revenue" : "bg-fin-expense-surface text-fin-expense"
          )}>
            <Icon size={15} strokeWidth={2} />
          </span>
          <p className="min-w-0 truncate text-[13.5px] font-medium text-ink leading-snug">{tx.description}</p>
        </div>
        <span className="truncate text-[11.5px] text-ink-faint">{translateCategory(tx.category, t)}</span>
        <span className="text-[13px] text-ink-soft">{formatDate(tx.date, locale)}</span>
        <span
          className={cn(
            "[overflow-wrap:anywhere] font-mono tracking-[-0.01em] text-[14px] font-semibold tabular-nums",
            positive ? "text-fin-revenue" : "text-fin-expense"
          )}
        >
          {formatCurrency(tx.amount, tx.currency, locale, { signed: true })}
        </span>
        <Badge tone={tx.status === "posted" ? "success" : "warning"}>
          {tx.status === "posted" ? t("transactions.posted") : t("transactions.pending")}
        </Badge>
        <DeleteTransactionButton transactionId={tx.id} description={tx.description} />
      </div>

      {/* Mobile card */}
      <div className={cn("flex items-center gap-3 px-4 py-3.5 transition-colors duration-150 hover:bg-surfaceMuted/60",
        table ? "[@container(min-width:780px)]:hidden" : "sm:hidden")}>
        <span className={cn(
          "flex h-10 w-10 shrink-0 items-center justify-center rounded-lg",
          positive ? "bg-fin-revenue-surface text-fin-revenue" : "bg-fin-expense-surface text-fin-expense"
        )}>
          <Icon size={16} strokeWidth={2} />
        </span>
        <div className="min-w-0 flex-1">
          <p className="truncate text-[13.5px] font-medium text-ink leading-snug">{tx.description}</p>
          <p className="mt-0.5 text-[12px] text-ink-faint">
            {translateCategory(tx.category, t)} · {formatDate(tx.date, locale)}
          </p>
        </div>
        <div className="flex max-w-[55%] items-center gap-2">
          <div className="min-w-0 text-end">
            <p className={cn(
              "[overflow-wrap:anywhere] font-mono tracking-[-0.01em] text-[14px] font-semibold tabular-nums",
              positive ? "text-fin-revenue" : "text-fin-expense"
            )}>
              {formatCurrency(tx.amount, tx.currency, locale, { signed: true })}
            </p>
            <Badge tone={tx.status === "posted" ? "success" : "warning"} className="mt-1">
              {tx.status === "posted" ? t("transactions.posted") : t("transactions.pending")}
            </Badge>
          </div>
          <DeleteTransactionButton transactionId={tx.id} description={tx.description} />
        </div>
      </div>
    </>
  );
}
