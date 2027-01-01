"use client";

import { createContext, useContext, useState, type ReactNode, type CSSProperties } from "react";
import { ArrowDownRight, ArrowUpRight, ChevronLeft, ChevronRight, Minus, type LucideIcon } from "lucide-react";
import { AnimatedCard } from "@/components/motion/AnimatedCard";
import { AnimatedNumber } from "@/components/motion/AnimatedNumber";
import { useI18n } from "@/lib/i18n";
import type { MonthPoint } from "@/lib/hooks/useReports";
import Link from "next/link";
import "../../../design-system/dashboard-metrics.css";

const PeriodContext = createContext<readonly [string | undefined, (key?: string) => void]>([undefined, () => {}]);

export function MetricPeriod({ children }: { children: ReactNode }) {
  const selection = useState<string>();
  return <PeriodContext.Provider value={selection}>{children}</PeriodContext.Provider>;
}

type MetricProps = {
  label: string;
  value: number;
  format: (amount: number) => string;
  icon: LucideIcon;
} & (
  | { metric: "balance"; accountCount?: number }
  | {
      metric: "revenue" | "expenses" | "cashFlow";
      months: MonthPoint[];
      trendPct?: number;
      trendLabel: string;
      invertTrendColor?: boolean;
    }
);

export function DashboardMetric(props: MetricProps) {
  const { t, locale } = useI18n();
  const { label, value, icon: Icon, format, metric } = props;
  const [picked, pick] = useContext(PeriodContext);
  const months = props.metric === "balance" ? [] : props.months;
  const points = props.metric === "balance" ? [] : props.months.map(m => m[props.metric]);
  const peak = Math.max(0, ...points.map(Math.abs));
  const index = months.findIndex(m => m.key === picked);
  const active = index < 0 ? months.length - 1 : index;
  const current = points[active] ?? 0;
  const offset = peak ? current / peak : 0;
  const month = (m: MonthPoint, year = false) => new Intl.DateTimeFormat(locale, {
    calendar: "gregory", month: "short", year: year ? "numeric" : undefined,
  }).format(new Date(m.key + "-01T12:00:00"));
  const amount = format(value);
  const heading = <h3><Icon size={17} aria-hidden />{label}</h3>;
  const figure = (
    <bdi className="metric-value" data-negative={value < 0}
      data-length={amount.length > 17 ? "long" : amount.length > 12 ? "medium" : "short"}>
      <AnimatedNumber value={value} format={format} />
    </bdi>
  );

  if (props.metric === "balance") {
    return (
      <AnimatedCard interactive={false} data-metric={metric} className="dashboard-metric">
        <Link className="metric-face balance-note" href="/accounts">
          {heading}
          {figure}
          <span className="metric-formula">{t("accounts.assets")} − {t("accounts.liabilities")}</span>
          <svg viewBox="0 0 320 100" preserveAspectRatio="xMidYMid slice" aria-hidden>
            {Array.from({ length: 54 }, (_, i) => (
              <ellipse key={i} cx="160" cy="50" rx="180" ry={20 + i * .9}
                transform={`rotate(${(i - 27) * 1.25} 160 50)`} />
            ))}
          </svg>
          <span className="metric-count">
            {props.accountCount === undefined ? t("accountCard.view") :
              props.accountCount.toLocaleString(locale) + " · " + t("accounts.linkedCount")}
            <ArrowUpRight size={16} className="flip-rtl" aria-hidden />
          </span>
        </Link>
      </AnimatedCard>
    );
  }

  const trend = props.trendPct;
  const favorable = props.invertTrendColor ? (trend ?? 0) < 0 : (trend ?? 0) > 0;
  const TrendIcon = !trend ? Minus : trend > 0 ? ArrowUpRight : ArrowDownRight;
  const comparison = trend !== undefined && Number.isFinite(trend) && (
    <div className="metric-change">
      <span data-result={!trend ? "flat" : favorable ? "gain" : "loss"}>
        <TrendIcon size={14} aria-hidden />
        <bdi>{new Intl.NumberFormat(locale, {
          style: "percent", minimumFractionDigits: 1, maximumFractionDigits: 1, signDisplay: "exceptZero",
        }).format(trend / 100)}</bdi>
      </span>
      <span className="sr-only">{props.trendLabel}</span>
      <span aria-hidden>{t("overview.thisMonth")} {t("overview.vsLastMonth")}</span>
    </div>
  );
  const period = label + " · " + t("reports.last6Months");
  const scale = new Intl.NumberFormat(locale, { notation: "compact", signDisplay: "exceptZero" });
  const reading = months[active] && (
    <div className="metric-reading" data-past={active !== months.length - 1}>
      <span>{month(months[active], true)}</span>
      <bdi key={months[active].key} data-negative={current < 0}>{format(current)}</bdi>
    </div>
  );

  return (
    <AnimatedCard interactive={false} data-metric={metric} className="dashboard-metric">
      <div className="metric-face">
        {heading}
        {figure}
        {comparison}
        {months.length > 0 && metric === "revenue" && (
          <div className="revenue-history">
            <div className="revenue-columns" dir="ltr"
              style={{ "--columns": points.length, "--active": active } as CSSProperties}>
              {points.map((v, i) => (
                <span key={months[i]!.key} data-active={active === i} style={{ "--order": i } as CSSProperties}>
                  <i style={{ height: (peak ? 100 * v / peak : 0) + "%" }} />
                  <small>{month(months[i]!)}</small>
                </span>
              ))}
              <input type="range" min={0} max={months.length - 1} value={active} aria-label={period}
                aria-valuetext={month(months[active]!, true) + " · " + format(current)}
                onChange={event => pick(months[event.currentTarget.valueAsNumber]?.key)}
                onKeyDown={e => { if (e.key === "Escape") pick(); }} />
            </div>
          </div>
        )}
        {months.length > 0 && metric === "expenses" && (
          <div className="expense-calendar" role="group" aria-label={period}>
            {months.map((m, i) => (
              <button key={m.key} type="button" aria-pressed={active === i}
                aria-label={month(m, true) + " · " + format(m.expenses)}
                style={{ "--order": i, "--density": peak ? m.expenses / peak : 0 } as CSSProperties}
                onClick={() => pick(m.key)}>
                {month(m)}
              </button>
            ))}
          </div>
        )}
        {months.length > 0 && metric === "cashFlow" && (
          <div className="cash-instrument">
            <div className="cash-scale" data-negative={current < 0} dir="ltr" aria-hidden>
              {Array.from({ length: 41 }, (_, i) => {
                const position = (i - 20) / 20;
                const lit = position !== 0 && Math.sign(position) === Math.sign(offset) && Math.abs(position) <= Math.abs(offset);
                return <i key={i} data-lit={lit} style={{ "--distance": Math.abs(i - 20) } as CSSProperties} />;
              })}
              <span style={{ transform: `translateX(${offset * 50}%)` }} />
            </div>
            <div className="cash-poles" dir="ltr" aria-hidden>
              <span>{peak ? scale.format(-peak) : "−"}</span>
              <span>{(0).toLocaleString(locale)}</span>
              <span>{peak ? scale.format(peak) : "+"}</span>
            </div>
          </div>
        )}
        {metric === "cashFlow" && months[active] ? (
          <div className="cash-reading">
            <div className="cash-stepper">
              <button type="button" aria-label={t("calendar.previousMonth")} disabled={active === 0}
                onClick={() => pick(months[active - 1]?.key)}>
                <ChevronLeft size={16} className="flip-rtl" aria-hidden />
              </button>
              <select aria-label={period} value={months[active].key} onChange={e => pick(e.target.value)}>
                {months.map(m => <option key={m.key} value={m.key}>{month(m, true)}</option>)}
              </select>
              <button type="button" aria-label={t("calendar.nextMonth")} disabled={active === months.length - 1}
                onClick={() => pick(months[active + 1]?.key)}>
                <ChevronRight size={16} className="flip-rtl" aria-hidden />
              </button>
            </div>
            <bdi key={months[active].key} aria-live="polite" data-negative={current < 0}>{format(current)}</bdi>
          </div>
        ) : reading}
      </div>
    </AnimatedCard>
  );
}
