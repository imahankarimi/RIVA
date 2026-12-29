import { useState } from "react";
import Link from "next/link";
import { useI18n } from "@/lib/i18n";
import { translateCategory } from "@/lib/i18n/labels";
import { useChartColors } from "../reports/chartColors";
import type { Transaction } from "@/lib/types";
import { formatCurrency, type BackendCurrency } from "@/lib/currency";
import { TransactionList } from "../transactions/TransactionList";
import "./finance.css";
export { AccountCards as AccountsPanel } from "./AccountCards";
export function Spending({
  groups,
  currency,
  period,
}: {
  groups: { name: string; amount: number; transactions: Transaction[] }[];
  currency: BackendCurrency;
  period: string;
}) {
  const { t, locale } = useI18n(),
    fa = locale === "fa";
  const [expanded, setExpanded] = useState<Set<string>>(new Set());
  const colors = useChartColors().category;
  const total = groups.reduce((s, x) => s + x.amount, 0);
  const money = (n: number) => formatCurrency(n, currency, locale);
  return (
    <section className="finance-panel spending-panel">
      <div className="finance-heading">
        <h3>{t("overview.expenseBreakdown")}</h3>
        <Link href="/expenses">{t("common.seeAll")} ↗</Link>
      </div>
      <small>{period}</small>
      <h2>{money(total)}</h2>
      {!total && (
        <p>
          {fa ? "هزینه‌ای ثبت نشده" : "No expenses recorded in this period."}
        </p>
      )}
      <div className="finance-rows">
        {groups.map((g, i) => (
          <details key={g.name} onToggle={event => {
            const open = event.currentTarget.open;
            setExpanded(previous => {
              const next = new Set(previous);
              if (open) next.add(g.name);
              else next.delete(g.name);
              return next;
            });
          }}>
            <summary>
              <span>
                {translateCategory(g.name, t)}{" "}
                <small>
                  {((100 * g.amount) / total).toFixed(1)}% ·{" "}
                  {g.transactions.length}{" "}
                  {fa
                    ? "تراکنش"
                    : g.transactions.length === 1
                      ? "transaction"
                      : "transactions"}
                </small>
              </span>
              <bdi>{money(g.amount)}</bdi>
              <span aria-hidden className="expense-ribbon">
                <i
                  style={{
                    width: (100 * g.amount) / total + "%",
                    backgroundColor: colors[i % colors.length],
                  }}
                />
              </span>
            </summary>
            {expanded.has(g.name) && <TransactionList rows={g.transactions} />}
          </details>
        ))}
      </div>
    </section>
  );
}
export function Latest({ rows }: { rows: Transaction[] }) {
  const { t, locale } = useI18n();
  return (
    <section className="finance-panel">
      <div className="finance-heading">
        <h3>{locale === "fa" ? "تراکنش‌های اخیر" : "Recent transactions"}</h3>
        <Link href="/transactions">{t("common.seeAll")} →</Link>
      </div>
      {rows.length ? (
        <TransactionList rows={rows} />
      ) : (
        <p>{t("transactions.emptyAllTitle")}</p>
      )}
    </section>
  );
}
