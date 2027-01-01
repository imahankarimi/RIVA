"use client";
import { useState } from "react";
import { ArrowDownRight, ArrowUpRight, ChevronDown, ScanLine, Minus } from "lucide-react";
import { motion, useReducedMotion } from "framer-motion";
import { Card } from "@/components/ui/Card";
import { useI18n } from "@/lib/i18n";
import { formatCurrency, formatNumber, type BackendCurrency } from "@/lib/currency";
import { getCategoryLabel } from "@/lib/i18n/labels";
import { DURATION, EASE_OUT } from "@/lib/motion/tokens";
import type { InsightFact } from "@/lib/analytics";
export function AiInsights({ facts, demo = false }: {
    facts: InsightFact[];
    demo?: boolean;
}) {
    const { t, locale } = useI18n();
    const reduce = useReducedMotion();
    const [filter, setFilter] = useState("all");
    const [expanded, setExpanded] = useState<Record<string, boolean>>({});
    const visible = (demo ? [] : facts).filter(fact => filter === "all" || fact.impact === filter);
    const date = (value: string) => new Intl.DateTimeFormat(locale === "fa" ? "fa-IR" : "en-US", { year: "numeric", month: "short", day: "numeric", timeZone: "UTC" }).format(new Date(value.slice(0, 10) + "T00:00:00Z"));
    const month = (value: string) => new Intl.DateTimeFormat(locale === "fa" ? "fa-IR" : "en-US", { year: "numeric", month: "short", timeZone: "UTC", calendar: "gregory" }).format(new Date(value + "-01T00:00:00Z"));
    const number = (n: number) => new Intl.NumberFormat(locale === "fa" ? "fa-IR" : "en-US", { maximumFractionDigits: 1 }).format(n);
    return <Card data-visual="ai" className="min-w-0 gap-0 overflow-hidden p-0">
    <header className="border-b border-line-soft px-4 py-4 sm:px-5">
    <div className="flex items-center gap-2 text-advisor-insight">
    <ScanLine className="size-4 shrink-0" aria-hidden/>
    <p className="text-riva-label">{t("analytics.aiInsights")}
    </p>
    </div>
    <h3 className="mt-1 font-display text-riva-card-title text-ink">{t("analytics.discoveryTitle")}
    </h3>
    <p className="mt-2 text-xs leading-relaxed text-ink-soft">{t("analytics.discoverySource")}
    </p>
    </header>
    {demo ? <p className="px-4 py-8 text-sm leading-relaxed text-ink-soft sm:px-5">{t("analytics.discoveryDemoUnavailable")}
        </p> : !!facts.length ? <>
      <section className="border-b border-line-soft px-4 py-4 sm:px-5">
        <p className="text-xs text-ink-soft">{t("analytics.discoveryFocus")}
        </p>
        <div role="group" aria-label={t("analytics.discoveryFocus")} className="mt-3 flex flex-wrap gap-2">{["all", "attention", "positive", "observation"].map(value => {
                const n = value === "all" ? facts.length : facts.filter(fact => fact.impact === value).length;
                return <button type="button" key={value} aria-pressed={filter === value} onClick={() => setFilter(value)} className={filter === value ? "min-h-11 rounded-md border border-signal-500 bg-signal-50 px-3 text-xs font-medium text-signal-700 focus-visible:outline focus-visible:outline-2 focus-visible:outline-signal-500" : "min-h-11 rounded-md border border-line bg-surface px-3 text-xs text-ink-soft hover:bg-surfaceMuted focus-visible:outline focus-visible:outline-2 focus-visible:outline-signal-500"}>{t(`analytics.discovery_${value}`)} · {formatNumber(n, locale)}
                </button>;
            })}
        </div>
        </section>
      <div className="px-4 py-2 sm:px-5" role="status">
        <p className="text-xs text-ink-soft">{t("analytics.discoveryCount", { n: formatNumber(visible.length, locale) })}
        </p>
        </div>
      <div className="divide-y divide-line-soft">{visible.map(fact => {
                const money = (value: number) => formatCurrency(value, fact.currency as BackendCurrency, locale);
                const max = Math.max(fact.amount, fact.previous ?? 0);
                const comparison = fact.previous !== null && fact.period && fact.previousPeriod;
                const tone = fact.impact === "attention" ? "text-amber-700" : fact.impact === "positive" ? "text-moss-700" : "text-ink-soft";
                const Icon = fact.trend === "up" ? ArrowUpRight : fact.trend === "down" ? ArrowDownRight : Minus;
                return <motion.article key={fact.id} className="px-4 py-4 sm:px-5" initial={reduce ? false : { opacity: 0 }} animate={{ opacity: 1 }} transition={{ duration: reduce ? 0 : DURATION.base, ease: EASE_OUT }}>
        <div className="flex flex-wrap items-center justify-between gap-2">
                <span className={`flex items-center gap-1 text-xs font-medium ${tone}`}>
                <Icon className="size-4" aria-hidden/>{t(`analytics.discovery_${fact.impact}`)}
                </span>
                <span className="text-xs text-ink-soft">{fact.kind === "expense-trend" ? t("analytics.discoveryExpenseLabel") : fact.kind === "revenue-momentum" ? t("analytics.discoveryRevenueLabel") : getCategoryLabel(fact.category, t)}
                </span>
                </div>
        <h4 className="mt-2 break-words font-display text-riva-card-title text-ink">{t(`analytics.discovery_${fact.kind}`, { name: fact.transactions[0]?.description ?? "", n: formatNumber(fact.count, locale) })}
                </h4>
        <div className="mt-3 flex flex-wrap items-end justify-between gap-3">
                <div className="min-w-0">
                <p className="text-xs text-ink-soft">{comparison ? t("analytics.discoveryRecorded") : t("analytics.discoveryObserved")}
                </p>
                <p dir="ltr" className="mt-1 break-words font-mono font-figures text-riva-section text-ink">{money(fact.amount)}
                </p>
                </div>{fact.percentChange !== null && <div className={`font-mono font-figures text-lg font-medium ${tone}`} dir="ltr">{fact.trend === "up" ? "+" : fact.trend === "down" ? "−" : ""}{number(fact.percentChange)}%</div>}
                </div>
        {comparison ? <div className="mt-3 space-y-3 rounded-md bg-surfaceMuted/60 p-3">
                    <p className="text-xs font-medium text-ink-soft">{t("analytics.discoveryCompleteMonths")}
                    </p>{[{ label: month(fact.previousPeriod!), amount: fact.previous!, current: false }, { label: month(fact.period!), amount: fact.amount, current: true }].map(row => <div key={row.label}>
                        <div className="flex flex-wrap justify-between gap-2 text-xs">
                        <span className="text-ink-soft">{row.label}
                        </span>
                        <span dir="ltr" className="font-mono text-ink">{money(row.amount)}
                        </span>
                        </div>
                        <div className="mt-2 h-2 overflow-hidden rounded-full bg-surface">
                        <motion.div aria-hidden className={row.current ? "h-full rounded-full bg-signal-600" : "h-full rounded-full bg-line"} initial={reduce ? false : { width: 0 }} animate={{ width: `${max > 0 ? row.amount / max * 100 : 0}%` }} transition={{ duration: reduce ? 0 : DURATION.base, ease: EASE_OUT }}/>
                        </div>
                        </div>)}
                    </div> : <div className="mt-3 border-s-2 border-signal-500 ps-3 text-xs leading-relaxed text-ink-soft">{fact.kind === "largest-outflow" ? t("analytics.discoveryLargestNote", { date: date(fact.transactions[0]!.date) }) : t("analytics.discoveryRepeatNote", { n: formatNumber(fact.count, locale) })}
                    </div>}
        <details className="group mt-3" open={expanded[fact.id] ?? false} onToggle={event => { const open = event.currentTarget.open; setExpanded(prev => prev[fact.id] === open ? prev : {...prev,[fact.id]:open}); }}>
                <summary className="flex min-h-11 cursor-pointer list-none items-center justify-between gap-2 rounded-md border border-line px-3 py-2 text-xs font-medium text-ink focus-visible:outline focus-visible:outline-2 focus-visible:outline-signal-500 [&::-webkit-details-marker]:hidden">{t("analytics.discoveryEvidence")}
                <ChevronDown className="size-4 text-ink-soft transition-transform group-open:rotate-180 motion-reduce:transition-none" aria-hidden/>
                </summary>
                {expanded[fact.id] && <div className="mt-3 space-y-3 rounded-md bg-surfaceMuted/60 p-3">
                <p className="text-xs leading-relaxed text-ink-soft">{t("analytics.discoveryEvidenceNote")}
                </p>{[{ label: fact.period ? month(fact.period) : t("analytics.discoveryObserved"), rows: fact.transactions }, { label: fact.previousPeriod ? month(fact.previousPeriod) : "", rows: fact.previousTransactions }].filter(group => group.rows.length > 0).map(group => <div key={group.label}>
                    <p className="text-xs font-semibold text-ink">{group.label} · {formatNumber(group.rows.length, locale)}
                    </p>
                    <ul className="mt-2 divide-y divide-line-soft">{[...group.rows].sort((a, b) => b.date.localeCompare(a.date)).map(row => <li key={row.id} className="flex flex-wrap items-start justify-between gap-2 py-2 text-xs">
                        <div className="min-w-0">
                        <p className="break-words text-ink">{row.description}
                        </p>
                        <p className="text-ink-soft">{date(row.date)}
                        </p>
                        </div>
                        <span dir="ltr" className="font-mono text-ink">{money(Math.abs(row.amount))}
                        </span>
                        </li>)}
                    </ul>
                    </div>)}
                </div>}
                </details>
      </motion.article>;
            })}
        </div>
      {visible.length === 0 && <p className="px-4 py-5 text-sm text-ink-soft sm:px-5">{t("analytics.discoveryNoMatch")}
            </p>}
    </> : <p className="px-4 py-8 text-sm leading-relaxed text-ink-soft sm:px-5">{t("analytics.noInsights")}
        </p>}
    <footer className="border-t border-line-soft px-4 py-4 text-xs leading-relaxed text-ink-soft sm:px-5">{t("analytics.discoveryLimit")}
    </footer>
  </Card>;
}
