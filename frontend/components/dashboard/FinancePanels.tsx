import { useState } from "react";
import Link from "next/link";
import { useI18n } from "@/lib/i18n";
import { translateCategory } from "@/lib/i18n/labels";
import { useChartColors } from "../reports/chartColors";
import type { Transaction } from "@/lib/types";
import { formatCurrency, type BackendCurrency } from "@/lib/currency";
import { TransactionList } from "../transactions/TransactionList";
import "./finance.css";
import "../../../design-system/dashboard-finance.css";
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
  const colors = useChartColors().category;
  const total = groups.reduce((s, x) => s + x.amount, 0);
  const money = (n: number) => formatCurrency(n, currency, locale);
  const [expanded, setExpanded] = useState<Set<string>>(() => new Set());
  const [highlight, setHighlight] = useState<string | null>(null);
  const selected = Math.max(0, groups.findIndex(g => g.name === highlight));
  const color = (i: number) => colors[i % colors.length]!;
  const percent = new Intl.NumberFormat(locale, { style: "percent", minimumFractionDigits: 1, maximumFractionDigits: 1 });
  const share = (amount: number) => total ? percent.format(amount / total) : "—";
  let offset = 0;
  return (
    <section className="finance-panel spending-panel">
      <div className="insight-heading">
        <h3>{t("overview.expenseBreakdown")}</h3>
        <Link href="/expenses">{t("common.seeAll")} ↗</Link>
      </div>
      <div className="insight-hero spending-hero" data-long={money(total).length > 12}>
        <div className="insight-number">
          <span>{period}</span>
          <bdi>{money(total)}</bdi>
          {total > 0 && groups[selected] && (
            <span className="spending-focus">
              <i style={{ background: color(selected) }} />
              <bdi>{translateCategory(groups[selected]!.name, t)}</bdi>
            </span>
          )}
        </div>
        {total > 0 && (
          <div className="spending-wheel" aria-hidden>
            <svg viewBox="-60 -60 120 120" fill="none">
              {groups.map((g, i) => {
                const start = offset;
                const length = 100 * g.amount / total;
                offset += length;
                return (
                  <circle key={g.name} r="46" pathLength="100" stroke={color(i)}
                    strokeDasharray={`${length} ${100 - length}`} strokeDashoffset={-start}
                    data-active={selected === i} />
                );
              })}
              <circle r="46" pathLength="120" strokeWidth="25" strokeDasharray=".18 .82" className="spending-grooves" />
            </svg>
            <bdi>{share(groups[selected]!.amount)}</bdi>
          </div>
        )}
      </div>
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
            <summary onPointerEnter={() => setHighlight(g.name)} onFocus={() => setHighlight(g.name)}
              onClick={() => setHighlight(g.name)}>
              <i className="spending-swatch" style={{ background: color(i) }} aria-hidden />
              <span>
                {translateCategory(g.name, t)}{" "}
                <small>
                  {share(g.amount)} ·{" "}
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
                    width: total ? (100 * g.amount) / total + "%" : "0%",
                    backgroundColor: color(i),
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
