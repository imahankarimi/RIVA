"use client";
import {
  FinancialLoading,
  RefreshLine,
} from "../../../design-system/FinancialLoading";
import { useMemo, useState } from "react";
import { useChartColors } from "../reports/chartColors";
import { LedgerFlow } from "./LedgerFlow";
import {
  Search,
  FileUp,
  CalendarDays,
  Layers,
  ArrowDownWideNarrow,
} from "lucide-react";
import { useI18n } from "@/lib/i18n";
import { translateCategory } from "@/lib/i18n/labels";
import { useBusiness } from "@/app/providers";
import { useTransactions } from "@/lib/hooks/useTransactions";
import {
  DATE_RANGES,
  DATE_RANGE_LABEL_KEY,
  withinDateRange,
  type DateRange,
} from "@/lib/dateRange";
import { formatCurrency } from "@/lib/currency";
import { Topbar } from "../layout/Topbar";
import { ErrorState, EmptyState } from "../ui/StateViews";
import { Alert } from "../ui/Alert";
import { ImportExportModal } from "../settings/ImportExportModal";
import { TransactionList } from "./TransactionList";

export function Ledger({
  mode,
}: {
  mode: "income" | "expenses" | "transactions";
}) {
  const { t, locale } = useI18n(),
    fa = locale === "fa",
    all = mode === "transactions";
  const { business } = useBusiness();
  const palette = useChartColors();
  const { refreshing, status, error, transactions, usingDemoData, refetch } =
    useTransactions(business?.id ?? null);
  const [query, search] = useState(""),
    [category, choose] = useState(""),
    [period, range] = useState<DateRange>("all"),
    [order, sort] = useState("new"),
    [modal, show] = useState(false);
  const { source, categories, rows, groups, volume, incoming, out } = useMemo(() => {
    const source = transactions.filter(
      (x) => all || (mode === "income" ? x.amount > 0 : x.amount < 0),
    );
    const categories = Array.from(new Set(source.map((x) => x.category)));
    const terms = query.toLowerCase().trim().split(/\s+/);
    const matches = source.filter(
      (x) =>
        withinDateRange(x.date, period) &&
        terms.every((term) =>
          [
            x.description,
            x.id,
            translateCategory(x.category, t),
            x.category,
            x.amount,
          ]
            .join(" ")
            .toLowerCase()
            .includes(term),
        ),
    );
    const breakdown = new Map<string, number>();
    for (const tx of matches) {
      breakdown.set(
        tx.category,
        (breakdown.get(tx.category) ?? 0) + Math.abs(tx.amount),
      );
    }
    const groups = Array.from(breakdown).sort((a, b) => b[1] - a[1]);
    const volume = groups.reduce((sum, g) => sum + g[1], 0);
    const rows = matches
      .filter((x) => !category || category === x.category)
      .sort((a, b) =>
        order === "amount"
          ? Math.abs(b.amount) - Math.abs(a.amount)
          : (order === "new" ? -1 : 1) * a.date.localeCompare(b.date),
      );
    const incoming = rows.reduce((s, x) => s + Math.max(0, x.amount), 0),
      out = rows.reduce((s, x) => s - Math.min(0, x.amount), 0);
    return { source, categories, rows, groups, volume, incoming, out };
  }, [transactions, all, mode, query, period, category, order, t]);
  const money = (n: number) => formatCurrency(n, business.currency, locale);
  const filtered = query || category || period !== "all";
  const accent = mode === "expenses" ? palette.expenses : palette.revenue;
  const segments = all
    ? [
        { name: t("nav.income"), value: incoming, color: palette.revenue },
        { name: t("nav.expenses"), value: out, color: palette.expenses },
      ]
    : groups.map(([name, value], i) => ({
        name,
        value,
        color:
          i === 0
            ? accent
            : (palette.category[
                1 + ((i - 1) % (palette.category.length - 1))
              ] ?? accent),
      }));
  const total = all ? incoming + out : volume;
  const percent = new Intl.NumberFormat(locale, {
    style: "percent",
    maximumFractionDigits: 1,
  });
  return (
    <div className="flex min-h-screen flex-col">
      <Topbar
        title={t(
          all
            ? "transactions.title"
            : mode === "income"
              ? "nav.income"
              : "nav.expenses",
        )}
        subtitle={business.name}
      />
      <div className="ledger px-4 py-6 sm:px-6">
        {refreshing && <RefreshLine label={t("common.loading")} />}
        {usingDemoData && status !== "loading" && (
          <Alert variant="warning">{t("common.demoDataNotice")}</Alert>
        )}
        {status === "loading" ? (
          <FinancialLoading view="ledger" t={t} />
        ) : status === "error" ? (
          <ErrorState
            title={t("transactions.loadErrorTitle")}
            body={error ?? t("transactions.loadErrorBody")}
            onRetry={refetch}
            retryLabel={t("common.retry")}
          />
        ) : (
          <>
            <section className="ledger-summary" data-mode={mode}>
              <div className="ledger-top">
                <div>
                  <small>
                    {filtered
                      ? fa
                        ? "نتایج فیلتر شده"
                        : "Filtered results"
                      : t(DATE_RANGE_LABEL_KEY[period])}{" "}
                    ·{" "}
                    {all
                      ? fa
                        ? "خالص تراکنش‌ها"
                        : "Net transactions"
                      : mode === "income"
                        ? fa
                          ? "کل درآمد"
                          : "Total income"
                        : fa
                          ? "کل هزینه"
                          : "Total expenses"}
                  </small>
                  <h2 key={incoming - out}>
                    <bdi>
                      {money(
                        all
                          ? incoming - out
                          : mode === "income"
                            ? incoming
                            : out,
                      )}
                    </bdi>
                  </h2>
                </div>
                {all ? (
                  <button onClick={() => show(true)}>
                    <FileUp size={16} />
                    {t("importExport.title")}
                  </button>
                ) : (
                  rows.length > 0 && (
                    <div className="ledger-average">
                      <small>
                        {fa ? "میانگین هر تراکنش" : "Average per transaction"}
                      </small>
                      <bdi>{money((incoming + out) / rows.length)}</bdi>
                    </div>
                  )
                )}
              </div>
              {total > 0 && (
                <>
                  <LedgerFlow
                    key={period + ":" + category + ":" + (rows.length === 0)}
                    rows={rows}
                    locale={locale}
                    money={money}
                    expenses={mode === "expenses"}
                  />
                  <div className="ledger-shares">
                    <aside className="share-meter" aria-hidden="true">
                      {segments.map((segment) => (
                        <i
                          key={segment.name}
                          style={{
                            width: (100 * segment.value) / total + "%",
                            background: segment.color,
                            opacity:
                              !all && category && segment.name !== category
                                ? 0.25
                                : 1,
                          }}
                        />
                      ))}
                    </aside>
                    {!all && (
                      <small>
                        {fa
                          ? "سهم هر دسته · انتخاب برای فیلتر"
                          : "Share by category · Select to filter"}
                      </small>
                    )}
                    {segments.map(({ name, value, color }, i) => {
                      const content = (
                        <>
                          <i style={{ background: color }} />
                          <span>{all ? name : translateCategory(name, t)}</span>
                          <bdi>{percent.format(value / total)}</bdi>
                          <strong>
                            <bdi>{money(value)}</bdi>
                          </strong>
                        </>
                      );
                      return all ? (
                        <div
                          key={name}
                          className={
                            i ? "text-fin-expense" : "text-fin-revenue"
                          }
                        >
                          {content}
                        </div>
                      ) : (
                        <button
                          key={name}
                          aria-pressed={category === name}
                          onClick={() => choose(category === name ? "" : name)}
                        >
                          {content}
                        </button>
                      );
                    })}
                  </div>
                </>
              )}
            </section>
            <div className="transaction-tools">
              <div>
                <small>{fa ? "جست‌وجو" : "Search"}</small>
                <label className="riva-field">
                  <Search size={16} />
                  <input
                    type="search"
                    aria-label={t("transactions.searchPlaceholder")}
                    placeholder={
                      fa ? "شرح، مبلغ یا شناسه" : "Description, amount or ID"
                    }
                    value={query}
                    onChange={(e) => search(e.target.value)}
                  />
                </label>
              </div>
              <label>
                <small>{t("common.category")}</small>
                <Layers size={16} aria-hidden="true" />
                <select
                  value={category}
                  onChange={(e) => choose(e.target.value)}
                >
                  <option value="">{t("transactions.allCategories")}</option>
                  {categories.map((c) => (
                    <option key={c} value={c}>
                      {translateCategory(c, t)}
                    </option>
                  ))}
                </select>
              </label>
              <label>
                <small>{fa ? "بازه زمانی" : "Period"}</small>
                <CalendarDays size={16} aria-hidden="true" />
                <select
                  value={period}
                  onChange={(e) => range(e.target.value as DateRange)}
                >
                  {DATE_RANGES.map((r) => (
                    <option key={r} value={r}>
                      {t(DATE_RANGE_LABEL_KEY[r])}
                    </option>
                  ))}
                </select>
              </label>
              <label>
                <small>{fa ? "مرتب‌سازی" : "Sort by"}</small>
                <ArrowDownWideNarrow size={16} aria-hidden="true" />
                <select value={order} onChange={(e) => sort(e.target.value)}>
                  <option value="new">
                    {fa ? "جدیدترین" : "Newest first"}
                  </option>
                  <option value="old">
                    {fa ? "قدیمی‌ترین" : "Oldest first"}
                  </option>
                  <option value="amount">
                    {fa ? "بیشترین مبلغ" : "Largest amount"}
                  </option>
                </select>
              </label>
            </div>
            <div className="ledger-count" role="status">
              <strong>{fa ? "تراکنش‌ها" : "Transactions"}</strong>
              <span>
                {t("transactions.resultCount", {
                  shown: rows.length,
                  total: source.length,
                })}
              </span>
              {filtered && (
                <button
                  onClick={() => {
                    search("");
                    choose("");
                    range("all");
                  }}
                >
                  {t("transactions.clearFilters")}
                </button>
              )}
            </div>
            {rows.length ? (
              <div className="book ledger-results">
                <div className="book-columns">
                  <span>{t("common.description")}</span>
                  <span>{t("common.category")}</span>
                  <span>{fa ? "تاریخ" : "Date"}</span>
                  <span>{fa ? "وضعیت" : "Status"}</span>
                  <span>{fa ? "مبلغ" : "Amount"}</span>
                </div>
                <TransactionList rows={rows} table={!usingDemoData} />
              </div>
            ) : (
              <EmptyState
                title={
                  filtered
                    ? t("transactions.empty")
                    : t(
                        all
                          ? "transactions.emptyAllTitle"
                          : mode === "income"
                            ? "income.empty"
                            : "expenses.empty",
                      )
                }
              />
            )}
            {all && (
              <ImportExportModal
                open={modal}
                onClose={() => show(false)}
                transactions={rows}
                currency={business.currency}
              />
            )}
          </>
        )}
      </div>
    </div>
  );
}
