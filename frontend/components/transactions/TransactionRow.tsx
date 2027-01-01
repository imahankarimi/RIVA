import { ArrowDownLeft, ArrowUpRight, ChevronDown } from "lucide-react";
import { useI18n } from "@/lib/i18n";
import { formatCurrency } from "@/lib/currency";
import type { Transaction } from "@/lib/types";
import { translateCategory } from "@/lib/i18n/labels";
import { DeleteTransactionButton } from "./DeleteTransactionButton";
import "./ledger.css";
export function TransactionRow({
  tx,
  table,
}: {
  tx: Transaction;
  table?: boolean;
}) {
  const { t, locale } = useI18n(),
    fa = locale === "fa",
    income = tx.amount > 0,
    Icon = income ? ArrowDownLeft : ArrowUpRight;
  const date = new Date(
    tx.date.length === 10 ? tx.date + "T12:00:00" : tx.date,
  ).toLocaleDateString(locale, {
    month: "short",
    day: "numeric",
    year: "numeric",
  });
  return (
    <details className="book-row">
      <summary>
        <Icon size={18} />
        <span>
          <strong>{tx.description}</strong>
          <small>{translateCategory(tx.category, t)}</small>
        </span>
        <time>{date}</time>
        <span className="book-status" data-pending={tx.status === "pending"}>
          {t(
            tx.status === "posted"
              ? "transactions.posted"
              : "transactions.pending",
          )}
        </span>
        <bdi className={income ? "text-fin-revenue" : "text-fin-expense"}>
          {formatCurrency(tx.amount, tx.currency, locale, { signed: true })}
        </bdi>
        <ChevronDown size={16} />
      </summary>
      <div className="book-detail">
        <span>
          {t("common.description")} · {tx.description}
          <small>
            {fa ? "شناسه تراکنش" : "Transaction ID"} · <bdi>{tx.id}</bdi>
          </small>
        </span>
        {table && (
          <DeleteTransactionButton
            transactionId={tx.id}
            description={tx.description}
            amount={formatCurrency(tx.amount, tx.currency, locale, { signed: true })}
            date={date}
          />
        )}
      </div>
    </details>
  );
}
