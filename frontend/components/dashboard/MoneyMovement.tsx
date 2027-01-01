"use client";

import { useId, useMemo, useState } from "react";
import { ArrowDownLeft, ArrowUpRight, ChevronDown, ListFilter } from "lucide-react";
import { Card } from "@/components/ui/Card";
import { useI18n } from "@/lib/i18n";
import { formatCurrency, formatMonthShort, type BackendCurrency } from "@/lib/currency";
import { useChartColors } from "@/components/reports/chartColors";
import type { Transaction } from "@/lib/types";
import { deriveReports } from "@/lib/hooks/useReports";
import "../../../design-system/dashboard-finance.css";

export function MoneyMovement({ transactions, currency }: {
  transactions: Transaction[];
  currency: BackendCurrency;
}) {
  const { t, locale } = useI18n();
  const colors = useChartColors();
  const id = useId();
  const [range, setRange] = useState(6);
  const [cursor, setCursor] = useState<number | null>(null);
  const months = useMemo(() => deriveReports(transactions, range).months, [transactions, range]);
  const totals = useMemo(() => {
    const income = months.reduce((sum, m) => sum + m.revenue, 0);
    const expenses = months.reduce((sum, m) => sum + m.expenses, 0);
    return { revenue: income, expenses, net: income - expenses };
  }, [months]);
  const money = (value: number) => formatCurrency(value, currency, locale);
  const label = (key: string) => formatMonthShort(key + "-01T12:00:00", locale);
  const monthly = locale === "fa" ? "مبالغ ماهانه" : "Monthly amounts";
  const series = [
    { key: "revenue", label: t("overview.moneyIn"), color: colors.revenue, depth: colors.revenueDepth, Icon: ArrowDownLeft },
    { key: "expenses", label: t("overview.moneyOut"), color: colors.expenses, depth: colors.expensesDepth, Icon: ArrowUpRight },
  ] as const;
  const index = cursor ?? months.length - 1;
  const active = months[index]!;
  const peak = Math.max(...months.map(m => Math.max(m.revenue, m.expenses)));
  const axis = new Intl.NumberFormat(locale, { notation: "compact", maximumFractionDigits: 1 });
  const x = (i: number) => 360 * i / (months.length - 1);
  const y = (value: number) => 160 - (peak ? 148 * value / peak : 0);

  return (
    <Card data-visual="movement" className="movement-panel">
      <div className="insight-heading">
        <h3>{t("overview.moneyMovement")}</h3>
        <div className="movement-range">
          {[3, 6, 12].map(n => (
            <button type="button" key={n} aria-pressed={range === n}
              onClick={() => { setRange(n); setCursor(null); }}>
              {n.toLocaleString(locale)}{locale === "fa" ? " ماه" : " mo"}
            </button>
          ))}
        </div>
      </div>
      <div className="insight-hero movement-hero">
        <div className="insight-number">
          <span>{t("overview.netFlow")}</span>
          <bdi key={range} data-sign={Math.sign(totals.net)}>{formatCurrency(totals.net, currency, locale, { signed: true })}</bdi>
        </div>
        <div className="movement-chart" dir="ltr">
          {peak > 0 && <span className="movement-scale">{axis.format(peak)}</span>}
          <svg key={range} viewBox="0 0 360 170" preserveAspectRatio="none" aria-hidden>
            {[12, 86, 160].map(row => <path key={row} d={`M0 ${row}H360`} stroke={colors.grid} strokeDasharray="3 5" />)}
            {series.map(({ key, color, depth }) => {
              // Horizontal tangents keep every interval within its two recorded endpoints.
              const path = months.map((m, i) => {
                if (!i) return `M0 ${y(m[key])}`;
                const mid = (x(i - 1) + x(i)) / 2;
                return `C${mid} ${y(months[i - 1]![key])} ${mid} ${y(m[key])} ${x(i)} ${y(m[key])}`;
              }).join(" ");
              return (
                <g key={key} stroke={color} fill="none" className="movement-trace">
                  {Array.from({ length: 16 }, (_, i) => (
                    <path key={i} d={path} transform={`translate(0 ${160 * i / 16}) scale(1 ${1 - i / 16})`}
                      stroke={depth} opacity={0.36 * (1 - i / 16)} vectorEffect="non-scaling-stroke" />
                  ))}
                  <path d={path} strokeWidth="2" vectorEffect="non-scaling-stroke" />
                </g>
              );
            })}
          </svg>
          <i className="movement-guide" style={{ insetInlineStart: x(index) / 3.6 + "%" }} />
          {series.map(({ key, color }) => months.map((m, i) => (
            <i key={key + m.key} className="movement-point" data-active={index === i} style={{
              insetInlineStart: x(i) / 3.6 + "%", insetBlockStart: y(m[key]) / 1.7 + "%", color,
            }} />
          )))}
          <input type="range" min={0} max={months.length - 1} value={index} aria-label={monthly}
            aria-valuetext={`${label(active.key)} ${active.key.slice(0, 4)}, ${series.map(s => s.label + " " + money(active[s.key])).join(", ")}`}
            onChange={e => setCursor(e.currentTarget.valueAsNumber)}
            onPointerMove={e => {
              if (e.pointerType !== "mouse") return;
              const box = e.currentTarget.getBoundingClientRect();
              setCursor(Math.max(0, Math.min(range - 1, Math.round((e.clientX - box.left) / box.width * (range - 1)))));
            }} />
        </div>
        <div className="movement-axis" dir="ltr">
          {months.map((m, i) => (
            <span key={m.key} data-active={index === i}>{range < 12 || i % 2 === index % 2 ? label(m.key) : ""}</span>
          ))}
        </div>
      </div>
      <div className="movement-totals" data-long={series.some(s => money(totals[s.key]).length > 13)}>
        {series.map(({ key, label: title, Icon }) => (
          <div key={key}>
            <span><Icon size={16} aria-hidden />{title}</span>
            <bdi>{money(totals[key])}</bdi>
          </div>
        ))}
      </div>
      <div className="movement-month" aria-hidden>
        <span>{label(active.key)} {active.key.slice(0, 4)}</span>
        <bdi>{money(active.revenue)}</bdi>
        <bdi>{money(-active.expenses)}</bdi>
      </div>
      <details className="movement-details">
        <summary><ListFilter size={16} aria-hidden />{monthly}<ChevronDown size={16} aria-hidden /></summary>
        <div className="movement-history">
          {months.slice().reverse().map(m => (
            <div key={m.key} className="movement-month">
              <span>{label(m.key)} {m.key.slice(0, 4)}</span>
              <bdi>{money(m.revenue)}</bdi>
              <bdi>{money(-m.expenses)}</bdi>
            </div>
          ))}
        </div>
      </details>
    </Card>
  );
}
