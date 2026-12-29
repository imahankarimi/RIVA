"use client";
import { FinancialLoading, RefreshLine } from "../../../design-system/FinancialLoading";
import { useMemo, useState } from "react";
import { useChartColors } from "../reports/chartColors";
import { Search, FileUp } from "lucide-react";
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
import { WebappHeader } from "../webapp/WebappHeader";
import { CashSubnav } from "../webapp/CashSubnav";
import { usePreview } from "../preview/PreviewProvider";
import { GuestTransactionsView } from "../preview/views/GuestTransactionsView";
import { useAddIncome } from "./AddIncomeContext";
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
  const { isGuest } = usePreview();
  const { openAddIncome } = useAddIncome();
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
  if (isGuest) return <GuestTransactionsView mode={all ? "all" : mode === "income" ? "income" : "expense"} />;
  const money = (n: number) => formatCurrency(n, business.currency, locale);
  const filtered = query || category || period !== "all";
  return (
    <div className="mx-auto w-full max-w-content px-4 pb-8 sm:px-6">
      <WebappHeader
        title={t(
          all
            ? "transactions.title"
            : mode === "income"
              ? "nav.income"
              : "nav.expenses",
        )}
        eyebrow={business.name}
        action={<button className="rounded-xl bg-signal-500 px-4 py-3 text-sm font-semibold text-onSignal" onClick={openAddIncome}>{t("addIncome.title")}</button>}
      />
      <CashSubnav active={all ? "cash" : mode} />
      <div className="ledger">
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
                      all ? incoming - out : mode === "income" ? incoming : out,
                    )}
                  </bdi>
                </h2>
              </div>
              {all ? (
                <>
                  <div>
                    <small>{t("nav.income")}</small>
                    <bdi className="text-fin-revenue">{money(incoming)}</bdi>
                  </div>
                  <div>
                    <small>{t("nav.expenses")}</small>
                    <bdi className="text-fin-expense">{money(out)}</bdi>
                  </div>
                  <button onClick={() => show(true)}>
                    <FileUp size={16} />
                    {t("importExport.title")}
                  </button>
                </>
              ) : (
                rows.length > 0 && (
                  <div>
                    <small>
                      {fa ? "میانگین هر تراکنش" : "Average per transaction"}
                    </small>
                    <bdi>{money((incoming + out) / rows.length)}</bdi>
                  </div>
                )
              )}
            </div>
            {!all && <button className="mt-4 flex min-h-11 items-center gap-2 rounded-xl border border-line px-4 text-sm" onClick={() => show(true)}><FileUp size={16} />{t("importExport.title")}</button>}
            {volume > 0 && (!all || incoming + out > 0) && (
              <div className="volume">
                {all ? (
                  <>
                    <div className="volume-scale">
                      <span>
                        {t("nav.income")} ·{" "}
                        {Math.round((100 * incoming) / (incoming + out || 1))}%
                      </span>
                      <span>
                        {t("nav.expenses")} ·{" "}
                        {Math.round((100 * out) / (incoming + out || 1))}%
                      </span>
                    </div>
                    <div className="volume-track">
                      <i
                        className="bg-fin-revenue-fill"
                        style={{
                          width: (100 * incoming) / (incoming + out || 1) + "%",
                        }}
                      />
                      <i
                        className="bg-fin-expense-fill"
                        style={{
                          width: (100 * out) / (incoming + out || 1) + "%",
                        }}
                      />
                    </div>
                  </>
                ) : (
                  <>
                    <small>
                      {fa
                        ? "سهم هر دسته"
                        : "Share by category · Select to filter"}
                    </small>
                    <div className="volume-track">
                      {groups.map(([name, value], i) => (
                        <i
                          key={name}
                          style={{
                            width: (100 * value) / volume + "%",
                            background:
                              palette.category[i % palette.category.length],
                            opacity: category && category !== name ? 0.3 : 1,
                          }}
                        />
                      ))}
                    </div>
                    <div className="volume-key">
                      {groups.map(([name, value], i) => (
                        <button
                          key={name}
                          aria-pressed={category === name}
                          onClick={() => choose(category === name ? "" : name)}
                        >
                          <i
                            style={{
                              background:
                                palette.category[i % palette.category.length],
                            }}
                          />
                          {translateCategory(name, t)}{" "}
                          <bdi>{((100 * value) / volume).toFixed(1)}%</bdi>
                        </button>
                      ))}
                    </div>
                  </>
                )}
              </div>
            )}
            <div className="ledger-tools">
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
              {t("transactions.resultCount", {
                shown: rows.length,
                total: source.length,
              })}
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
              <div className="book">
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
            {modal && (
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
