"use client";
import { useMemo, useState } from "react";
import { CalendarClock, ChevronDown, CircleDashed, CheckCircle2, Flag, Repeat } from "lucide-react";
import { motion, useReducedMotion } from "framer-motion";
import { Card } from "@/components/ui/Card";
import { useI18n } from "@/lib/i18n";
import { formatCurrency, formatNumber, type BackendCurrency } from "@/lib/currency";
import { getCategoryLabel } from "@/lib/i18n/labels";
import { DURATION, EASE_OUT } from "@/lib/motion/tokens";
import type { Recurring } from "@/lib/analytics";
type ChargeFlag = "neutral" | "keep" | "review";
type Sort = "next" | "amount" | "history";
const flagsOrder: ChargeFlag[] = ["neutral", "keep", "review"];
const currencyOrder = (rows: Recurring[], base: BackendCurrency) => Array.from(new Set([base, ...rows.map(row => row.item.currency)]));
export function RecurringDetector({ recurring, currency, demo = false }: {
    recurring: Recurring[];
    currency: BackendCurrency;
    demo?: boolean;
}) {
    const { t, locale } = useI18n();
    const reduce = useReducedMotion();
    const [flags, setFlags] = useState<Record<string, ChargeFlag>>({});
    const [expanded, setExpanded] = useState<Record<string, boolean>>({});
    const [selectedCurrency, setCurrency] = useState<BackendCurrency>(currency);
    const [cadence, setCadence] = useState("all");
    const [category, setCategory] = useState("all");
    const [sort, setSort] = useState<Sort>("next");
    const availableCurrencies = currencyOrder(recurring, currency);
    const activeCurrency = availableCurrencies.includes(selectedCurrency) ? selectedCurrency : currency;
    const rows = useMemo(() => demo ? [] : recurring.filter(row => row.item.currency === activeCurrency), [recurring, activeCurrency, demo]);
    const totals = useMemo(() => ({
        observed: rows.reduce((total, row) => total + row.observedTotal, 0),
        monthly: rows.reduce((total, row) => total + (row.monthlyEstimate ?? 0), 0),
        estimable: rows.filter(row => row.monthlyEstimate !== null).length,
    }), [rows]);
    const categories = useMemo(() => {
        const sums = new Map<string, number>();
        for (const row of rows)
            sums.set(row.item.category, (sums.get(row.item.category) ?? 0) + row.observedTotal);
        return [...sums].sort((a, b) => b[1] - a[1]);
    }, [rows]);
    const visible = useMemo(() => rows.filter(row => (cadence === "all" || row.cadence === cadence) && (category === "all" || row.item.category === category)).sort((a, b) => sort === "amount" ? Math.abs(b.item.amount) - Math.abs(a.item.amount) : sort === "history" ? b.occurrences - a.occurrences : (a.estimatedNext ?? "9999").localeCompare(b.estimatedNext ?? "9999")), [rows, cadence, category, sort]);
    const upcoming = useMemo(() => rows.filter(row => row.estimatedNext).sort((a, b) => a.estimatedNext!.localeCompare(b.estimatedNext!)), [rows]);
    const money = (amount: number) => formatCurrency(amount, activeCurrency, locale);
    const date = (value: string) => new Intl.DateTimeFormat(locale === "fa" ? "fa-IR" : "en-US", { year: "numeric", month: "short", day: "numeric", timeZone: "UTC" }).format(new Date(value.slice(0, 10) + "T00:00:00Z"));
    const flagFor = (row: Recurring) => flags[row.history[0]!.id] ?? "neutral";
    const flagCounts = rows.reduce((acc, row) => { const flag = flagFor(row); if (flag !== "neutral")
        acc[flag]++; return acc; }, { keep: 0, review: 0 });
    const filterStyle = "w-full min-h-11 rounded-md border border-line bg-surface px-3 text-xs text-ink focus-visible:outline focus-visible:outline-2 focus-visible:outline-signal-500";
    function cycle(row: Recurring) {
        const id = row.history[0]!.id;
        setFlags(prev => ({ ...prev, [id]: flagsOrder[(flagsOrder.indexOf(prev[id] ?? "neutral") + 1) % flagsOrder.length]! }));
    }
    return (<Card className="min-w-0 gap-0 overflow-hidden p-0" data-visual="recurring">
      <header className="flex items-start justify-between gap-3 border-b border-line-soft px-4 py-4 sm:px-5">
        <div className="min-w-0">
          <p className="flex items-center gap-2 text-riva-label text-signal-700">
    <Repeat className="size-4 shrink-0" aria-hidden/>{t("analytics.recurringCharges")}
    </p>
          <h3 className="mt-1 font-display text-riva-card-title text-ink">{t("analytics.repeatTitle")}
    </h3>
        </div>
        <span className="rounded-md border border-line bg-surfaceMuted px-3 py-2 font-mono font-figures text-sm text-ink">{formatNumber(rows.length, locale)}
    </span>
      </header>
      {demo ? <p className="px-4 py-8 text-sm leading-relaxed text-ink-soft sm:px-5">{t("analytics.discoveryDemoUnavailable")}
        </p> : recurring.length === 0 ? <div className="px-4 py-8 text-center sm:px-5">
        <Repeat aria-hidden className="mx-auto size-6 text-ink-faint"/>
        <p className="mt-3 font-medium text-ink">{t("analytics.emptyRecurringTitle")}
        </p>
        <p className="mt-2 text-xs text-ink-soft">{t("analytics.repeatEmptyHonest")}
        </p>
        </div> : <>
        <section className="bg-surfaceMuted/60 px-4 py-4 sm:px-5">
          {availableCurrencies.length > 1 && <label className="mb-3 block text-xs text-ink-soft">{t("analytics.discoveryCurrency")}
            <select className={filterStyle} value={activeCurrency} onChange={event => { setCurrency(event.target.value as BackendCurrency); setCategory("all"); }}>{availableCurrencies.map(value => <option key={value} value={value}>{value}
                </option>)}
            </select>
            </label>}
          <p className="text-xs font-medium text-ink-soft">{t("analytics.repeatObserved")}
        </p>
          <p className="mt-1 break-words font-mono font-figures text-riva-section text-ink" dir="ltr">{money(totals.observed)}
        </p>
          <p className="mt-1 text-xs text-ink-soft">{t("analytics.repeatObservedScope")}
        </p>
          <div className="mt-4 flex flex-wrap gap-4 border-t border-line pt-4">
            <div className="min-w-0 flex-1">
        <p className="text-xs text-ink-soft">{t("analytics.repeatMonthlyEstimate")}
        </p>
        <p dir="ltr" className="mt-1 break-words font-mono text-lg font-semibold text-ink">{totals.estimable ? money(totals.monthly) : "—"}
        </p>
        </div>
            <div className="min-w-0 flex-1">
        <p className="text-xs text-ink-soft">{t("analytics.repeatAnnualized")}
        </p>
        <p dir="ltr" className="mt-1 break-words font-mono text-lg font-semibold text-ink">{totals.estimable ? money(totals.monthly * 12) : "—"}
        </p>
        </div>
          </div>
          <p className="mt-3 text-xs leading-relaxed text-ink-soft">{t("analytics.repeatEstimateNote", { n: formatNumber(totals.estimable, locale), total: formatNumber(rows.length, locale) })}
        </p>
        </section>
        {categories.length > 0 && <section className="border-t border-line-soft px-4 py-4 sm:px-5">
            <h4 className="font-display text-sm font-semibold text-ink">{t("analytics.repeatComposition")}
            </h4>
          <div className="mt-3 space-y-3">{categories.map(([name, amount]) => {
                    const share = totals.observed > 0 ? amount / totals.observed * 100 : 0;
                    return <div key={name}>
                    <div className="flex flex-wrap items-baseline justify-between gap-2 text-xs">
                    <span className="break-words text-ink">{getCategoryLabel(name, t)}
                    </span>
                    <span className="font-mono font-figures text-ink-soft" dir="ltr">{money(amount)} · {new Intl.NumberFormat(locale === "fa" ? "fa-IR" : "en-US", { maximumFractionDigits: 1 }).format(share)}%</span>
                    </div>
                    <div className="mt-2 h-2 overflow-hidden rounded-full bg-surfaceMuted">
                    <motion.div aria-hidden className="h-full rounded-full bg-signal-600" initial={reduce ? false : { width: 0 }} animate={{ width: `${share}%` }} transition={{ duration: reduce ? 0 : DURATION.base, ease: EASE_OUT }}/>
                    </div>
                    </div>;
                })}
            </div>
        </section>}
        <section className="border-t border-line-soft px-4 py-4 sm:px-5">
        <div className="flex items-center gap-2">
        <CalendarClock className="size-4 text-signal-700" aria-hidden/>
        <h4 className="font-display text-sm font-semibold text-ink">{t("analytics.repeatUpcoming")}
        </h4>
        </div>
          {upcoming.length === 0 ? <p className="mt-3 text-xs text-ink-soft">{t("analytics.repeatNoSchedule")}
            </p> : <ol className="mt-3 space-y-3 border-s border-line ps-3">{upcoming.map(row => <li key={row.key} className="relative">
                <span aria-hidden className="absolute -start-4 top-1 size-2 rounded-full bg-signal-600 ring-2 ring-surface"/>
                <p className="text-xs font-medium text-signal-700">{date(row.estimatedNext!)}
                </p>
                <div className="mt-1 flex flex-wrap items-baseline justify-between gap-2">
                <span className="min-w-0 break-words text-sm text-ink">{row.item.description}
                </span>
                <span dir="ltr" className="font-mono font-figures text-sm text-ink">{money(Math.abs(row.item.amount))}
                </span>
                </div>
                <p className="text-xs text-ink-soft">{t(`analytics.cadence_${row.cadence}`)} · {t("analytics.repeatEstimate")}
                </p>
                </li>)}
            </ol>}
        </section>
        <section className="border-t border-line-soft px-4 py-4 sm:px-5">
        <h4 className="font-display text-sm font-semibold text-ink">{t("analytics.repeatHistory")}
        </h4>
          <div className="mt-3 flex flex-wrap gap-2">
            <label className="min-w-0 flex-1 basis-28 text-xs text-ink-soft">{t("analytics.repeatFrequency")}
        <select value={cadence} onChange={event => setCadence(event.target.value)} className={filterStyle}>
        <option value="all">{t("analytics.repeatAll")}
        </option>{["weekly", "monthly", "quarterly", "yearly", "irregular"].map(value => <option key={value} value={value}>{t(`analytics.cadence_${value}`)}
            </option>)}
        </select>
        </label>
            <label className="min-w-0 flex-1 basis-28 text-xs text-ink-soft">{t("analytics.repeatCategory")}
        <select value={category} onChange={event => setCategory(event.target.value)} className={filterStyle}>
        <option value="all">{t("analytics.repeatAll")}
        </option>{categories.map(([name]) => <option key={name} value={name}>{getCategoryLabel(name, t)}
            </option>)}
        </select>
        </label>
            <label className="min-w-0 flex-1 basis-28 text-xs text-ink-soft">{t("analytics.repeatSort")}
        <select value={sort} onChange={event => setSort(event.target.value as Sort)} className={filterStyle}>
        <option value="next">{t("analytics.repeatSortNext")}
        </option>
        <option value="amount">{t("analytics.repeatSortAmount")}
        </option>
        <option value="history">{t("analytics.repeatSortHistory")}
        </option>
        </select>
        </label>
          </div>
          <p className="mt-3 text-xs text-ink-soft" role="status">{t("analytics.repeatCount", { n: formatNumber(visible.length, locale) })}
        </p>
          <div className="mt-2 divide-y divide-line-soft">{visible.map(row => {
                const flag = flagFor(row);
                const change = row.lastChange ?? 0;
                return <div key={row.key} className="py-3">
                <div className="flex items-start gap-2">
                <details className="group min-w-0 flex-1" open={expanded[row.key] ?? false} onToggle={event => { const open = event.currentTarget.open; setExpanded(prev => prev[row.key] === open ? prev : {...prev,[row.key]:open}); }}>
                <summary className="flex min-h-11 cursor-pointer list-none items-start gap-2 rounded-md focus-visible:outline focus-visible:outline-2 focus-visible:outline-signal-500 [&::-webkit-details-marker]:hidden">
                <div className="min-w-0 flex-1">
                <p className="break-words font-medium text-ink">{row.item.description}
                </p>
                <p className="mt-1 text-xs text-ink-soft">{t(`analytics.cadence_${row.cadence}`)} · {t("analytics.repeatCount", { n: formatNumber(row.occurrences, locale) })}
                </p>
                <p className="mt-1 text-xs text-ink-soft">{t("analytics.repeatLastPaid")} {date(row.item.date)}
                </p>
                </div>
                <div className="min-w-0 text-end">
                <p dir="ltr" className="break-words font-mono font-figures text-sm text-ink">{money(Math.abs(row.item.amount))}
                </p>{change !== 0 && <p className="mt-1 text-xs text-ink-soft">{change > 0 ? "+" : "−"}{money(Math.abs(change))} {t("analytics.repeatSincePrevious")}
                    </p>}
                </div>
                <ChevronDown aria-hidden className="mt-1 size-4 shrink-0 text-ink-soft transition-transform group-open:rotate-180 motion-reduce:transition-none"/>
                </summary>
            {expanded[row.key] && <div className="mt-3 rounded-md bg-surfaceMuted/60 p-3">
                <p className="text-xs font-semibold text-ink">{t("analytics.repeatRecordedHistory")}
                </p>
                <ol className="mt-2 space-y-2">{[...row.history].reverse().map(tx => <li key={tx.id} className="flex flex-wrap justify-between gap-2 text-xs text-ink-soft">
                    <span>{date(tx.date)}
                    </span>
                    <span dir="ltr" className="font-mono text-ink">{money(Math.abs(tx.amount))}
                    </span>
                    </li>)}
                </ol>
                </div>}
          </details>
                <button type="button" className="flex min-h-11 min-w-11 items-center justify-center rounded-md border border-line text-ink-soft hover:bg-surfaceMuted focus-visible:outline focus-visible:outline-2 focus-visible:outline-signal-500" onClick={() => cycle(row)} aria-label={t("analytics.repeatFlagAction", { name: row.item.description, state: t(`analytics.repeatFlag_${flag}`) })} title={t(`analytics.repeatFlag_${flag}`)}>{flag === "keep" ? <CheckCircle2 className="size-4 text-moss-700" aria-hidden/> : flag === "review" ? <Flag className="size-4 text-amber-700" aria-hidden/> : <CircleDashed className="size-4" aria-hidden/>}
                </button>
                </div>{flag !== "neutral" && <p className="mt-1 text-end text-xs text-ink-soft">{t(`analytics.repeatFlag_${flag}`)}
                    </p>}
                </div>;
            })}
        </div>
          {visible.length === 0 && <p className="py-4 text-sm text-ink-soft">{t("analytics.repeatNoMatch")}
            </p>}
          <p className="mt-3 text-xs text-ink-soft">{t("analytics.repeatSessionFlags", { keep: formatNumber(flagCounts.keep, locale), review: formatNumber(flagCounts.review, locale) })}
        </p>
        </section>
      </>}
    </Card>);
}
