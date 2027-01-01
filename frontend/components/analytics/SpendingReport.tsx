"use client";
import { useId, useState, useRef } from "react";
import { motion, useReducedMotion } from "framer-motion";
import {
  ArrowLeft,
  ChevronRight,
  ChartNoAxesCombined,
  ChartPie,
} from "lucide-react";
import {
  Area,
  AreaChart,
  ResponsiveContainer,
  XAxis,
  YAxis,
  CartesianGrid,
  ReferenceLine,
  Tooltip,
} from "recharts";
import { useI18n } from "@/lib/i18n";
import { translateCategory } from "@/lib/i18n/labels";
import { formatCurrency, type BackendCurrency } from "@/lib/currency";
import type { AnalyticsData } from "@/lib/analytics";
import { useChartColors } from "../reports/chartColors";
import { EASE_OUT } from "@/lib/motion/tokens";
import "./spending.css";

type Props = { data: AnalyticsData; currency: BackendCurrency };
export function SpendingReport(props: Props) {
  return (
    <div className="spend-report grid gap-4 lg:grid-cols-2">
      <Allocation {...props} />
      <Comparison {...props} />
    </div>
  );
}

function Allocation({ data, currency }: Props) {
  const { t, locale } = useI18n(),
    fa = locale === "fa";
  const money = (n: number) => formatCurrency(n, currency, locale);
  const colors = useChartColors().category;
  const [selected, select] = useState<number | null>(null);
  const [active, highlight] = useState<number | null>(null);
  const group = selected === null ? undefined : data.categories[selected];
  const total = group?.amount ?? data.totalExpense;
  const id = useId(),
    reduced = useReducedMotion();
  const back = useRef<HTMLButtonElement>(null),
    list = useRef<HTMLDivElement>(null);
  const rows = group
    ? group.transactions.map((tx) => ({
        name: tx.description,
        amount: Math.abs(tx.amount),
        note: tx.date.slice(0, 10),
      }))
    : data.categories.map((g) => ({
        name: translateCategory(g.name, t),
        amount: g.amount,
        note:
          g.transactions.length +
          (fa
            ? " تراکنش"
            : g.transactions.length === 1
              ? " entry"
              : " entries"),
      }));
  const focused = rows[active ?? 0] ?? rows[0];
  const share = (n: number) => ((n / total) * 100).toFixed(1) + "%";
  const shown = active === null ? total : (focused?.amount ?? total);
  function change(i: number | null) {
    highlight(null);
    select(i);
    requestAnimationFrame(() => {
      if (list.current) list.current.scrollTop = 0;
      if (i !== null) back.current?.focus({ preventScroll: true });
      else list.current?.querySelectorAll("button")[selected ?? 0]?.focus();
    });
  }
  let offset = 0;
  return (
    <section className="spend-panel allocation">
      <header>
        <ChartPie />
        <h3>
          {group
            ? translateCategory(group.name, t)
            : t("analytics.spendingByCategory")}
        </h3>
        {group && (
          <button ref={back} onClick={() => change(null)}>
            <ArrowLeft size={15} />
            {t("analytics.backToAll")}
          </button>
        )}
      </header>
      <small>
        {data.rangeStart} – {data.rangeEnd}
      </small>
      {!focused ? (
        <p>
          {fa ? "هزینه‌ای ثبت نشده" : "No expenses recorded in this period."}
        </p>
      ) : (
        <>
          <div className="orbit-layout">
            <div className="orbit" dir="ltr">
              <svg
                viewBox="0 0 230 230"
                aria-hidden="true"
                key={selected ?? "all"}
                onMouseLeave={() => highlight(null)}
              >
                <defs>
                  {colors.map((color, i) => (
                    <linearGradient key={i} id={id + i} x2="1" y2="1">
                      <stop stopColor={color} />
                      <stop offset="1" stopColor={color} stopOpacity=".68" />
                    </linearGradient>
                  ))}
                </defs>
                {Array.from({ length: 80 }, (_, i) => (
                  <path
                    key={i}
                    transform={`rotate(${i * 4.5} 115 115)`}
                    d={i % 10 ? "M115 5v4" : "M115 2v8"}
                    stroke="currentColor"
                    opacity={i % 10 ? 0.22 : 0.65}
                  />
                ))}
                <circle
                  cx="115"
                  cy="115"
                  r="77"
                  fill="none"
                  stroke="currentColor"
                  opacity=".14"
                />
                {rows.map((r, i) => {
                  const part = r.amount / total,
                    gap = rows.length === 1 ? 0 : Math.min(0.006, part * 0.08);
                  const angle = offset * 360 - 90 + gap * 180;
                  offset += part;
                  return (
                    <g key={i} transform={`rotate(${angle} 115 115)`}>
                      <motion.circle
                        cx={115}
                        cy={115}
                        r={90}
                        fill="none"
                        stroke={`url(#${id + (i % colors.length)})`}
                        initial={{ pathLength: reduced ? part - gap : 0 }}
                        whileInView={{ pathLength: part - gap }}
                        viewport={{ once: true }}
                        animate={{
                          strokeWidth: active === i ? 21 : 15,
                          opacity: active === null || active === i ? 1 : 0.34,
                        }}
                        transition={{
                          duration: reduced ? 0 : 0.18,
                          pathLength: {
                            duration: reduced ? 0 : 0.55,
                            ease: EASE_OUT,
                          },
                        }}
                        onMouseEnter={() => highlight(i)}
                        onClick={() => (group ? highlight(i) : change(i))}
                      />
                    </g>
                  );
                })}
              </svg>
              <div>
                <bdi
                  style={{
                    fontSize: `min(10cqw,${113 / money(shown).length}cqw)`,
                  }}
                >
                  {money(shown)}
                </bdi>
                <small>
                  {active === null
                    ? group
                      ? t("analytics.categoryTotal")
                      : t("analytics.totalSpent")
                    : share(shown)}
                </small>
              </div>
            </div>
            <div className="dominant" aria-live="polite">
              <div className="share-strip" aria-hidden>
                {rows.map((r, i) => (
                  <i
                    key={i}
                    style={{
                      width: (100 * r.amount) / total + "%",
                      backgroundColor: colors[i % colors.length],
                      opacity: active === null || active === i ? 1 : 0.3,
                    }}
                  />
                ))}
              </div>
              <small>
                {active === null
                  ? group
                    ? fa
                      ? "بیشترین پرداخت"
                      : "Largest entry"
                    : fa
                      ? "بیشترین سهم"
                      : "Largest share"
                  : fa
                    ? "سهم از کل"
                    : "Share of total"}
              </small>
              <strong key={focused.name + focused.amount}>
                {share(focused.amount)}
              </strong>
              <b>{focused.name}</b>
              <small>
                {money(focused.amount)} · {focused.note}
              </small>
            </div>
          </div>
          <div
            className="spend-list"
            ref={list}
            onMouseLeave={() => highlight(null)}
          >
            {rows.map((r, i) => (
              <button
                key={(selected ?? "all") + "-" + i}
                className="slice-key"
                onMouseEnter={() => highlight(i)}
                onFocus={() => highlight(i)}
                onBlur={() => highlight(null)}
                onClick={() => (group ? highlight(i) : change(i))}
                data-active={active === i}
              >
                <i style={{ background: colors[i % colors.length] }} />
                <span>
                  {r.name}
                  {group && <small>{r.note}</small>}
                </span>
                <small>{share(r.amount)}</small>
                <bdi>{money(r.amount)}</bdi>
                {!group && <ChevronRight size={15} />}
              </button>
            ))}
          </div>
        </>
      )}
    </section>
  );
}

function Comparison({ data, currency }: Props) {
  const { locale, t } = useI18n(),
    fa = locale === "fa",
    palette = useChartColors();
  const money = (n: number) => formatCurrency(Math.abs(n), currency, locale);
  const delta = (n: number) =>
    n === 0
      ? fa
        ? "بدون تغییر"
        : "No change"
      : money(n) + (n > 0 ? (fa ? " بیشتر" : " more") : fa ? " کمتر" : " less");
  const end = new Date(data.rangeEnd + "T12:00:00"),
    id = useId(),
    reduced = useReducedMotion();
  const [cutoff, setCutoff] = useState(end.getDate());
  const months = [0, 1].map((i) => {
    const m = new Date(end.getFullYear(), end.getMonth() - i, 1);
    const prefix =
      m.getFullYear() + "-" + String(m.getMonth() + 1).padStart(2, "0");
    const length = new Date(m.getFullYear(), m.getMonth() + 1, 0).getDate();
    return {
      prefix,
      length,
      label: m.toLocaleString(fa ? "fa-IR-u-ca-gregory" : "en", {
        month: "short",
      }),
    };
  });
  const totals = [0, 0];
  const curves = Array.from({ length: end.getDate() }, (_, i) => {
    const [current, previous] = months.map((m, j) => {
      if (i >= m.length) return null;
      const key = m.prefix + "-" + String(i + 1).padStart(2, "0");
      totals[j] = totals[j]! + (data.dailyActivity.get(key)?.expense ?? 0);
      return totals[j];
    });
    return { day: i + 1, current, previous };
  });
  const now = curves[cutoff - 1]!.current ?? 0,
    last = curves[Math.min(months[1]!.length, cutoff) - 1]!.previous ?? 0;
  const diff = now - last;
  const changes = data.categories
    .map((g) => {
      const [a = 0, b = 0] = months.map((m) =>
        g.transactions.reduce((sum, tx) => {
          const d = new Date(
            tx.date.length === 10 ? tx.date + "T12:00:00" : tx.date,
          );
          return d.getDate() <= cutoff &&
            m.prefix ===
              d.getFullYear() + "-" + String(d.getMonth() + 1).padStart(2, "0")
            ? sum + Math.abs(tx.amount)
            : sum;
        }, 0),
      );
      return { name: g.name, a, b };
    })
    .filter((g) => g.a || g.b)
    .sort((a, b) => Math.abs(b.a - b.b) - Math.abs(a.a - a.b));
  return (
    <section className="spend-panel pace">
      <header>
        <ChartNoAxesCombined />
        <h3>{fa ? "مقایسه هزینه‌ها" : "Month-to-date spending"}</h3>
      </header>
      <small>
        {fa ? "در مقایسه با ماه قبل" : "Compared with the previous month"}
      </small>
      <div className="difference" aria-live="polite">
        <strong>{delta(diff)}</strong>
        {last > 0 && diff !== 0 && (
          <bdi>
            {diff > 0 ? "↑" : "↓"} {((100 * Math.abs(diff)) / last).toFixed(1)}%
          </bdi>
        )}
      </div>
      <div className="pace-pair">
        {months.map((m, i) => (
          <div key={i}>
            <small>
              {m.label} 1–{Math.min(m.length, cutoff)}
            </small>
            <bdi>{money(i ? last : now)}</bdi>
            <div>
              <i
                style={{
                  width:
                    (100 * (i ? last : now)) / Math.max(now, last, 0.01) + "%",
                }}
              />
            </div>
          </div>
        ))}
      </div>
      <div className="curve-key">
        <small>
          {fa ? "هزینه انباشته روزانه" : "Cumulative spending by day"}
        </small>
        <small>{months[0]!.label}</small>
        <small>{months[1]!.label}</small>
      </div>
      <div className="pace-chart" dir="ltr">
        <ResponsiveContainer>
          <AreaChart data={curves} margin={{ top: 12, right: 14, left: 0 }}>
            <defs>
              <linearGradient id={id} x2="0" y2="1">
                <stop stopColor={palette.expenses} stopOpacity=".32" />
                <stop
                  offset="1"
                  stopColor={palette.expensesDepth}
                  stopOpacity=".01"
                />
              </linearGradient>
            </defs>
            <CartesianGrid
              vertical={false}
              stroke={palette.grid}
              strokeDasharray="3 5"
            />
            <XAxis
              dataKey="day"
              tickLine={false}
              axisLine={false}
              minTickGap={24}
              fontSize={11}
              stroke={palette.axis}
            />
            <YAxis
              width={42}
              tickLine={false}
              axisLine={false}
              fontSize={11}
              stroke={palette.axis}
              tickFormatter={(v) =>
                new Intl.NumberFormat(locale, { notation: "compact" }).format(v)
              }
            />
            <Tooltip
              isAnimationActive={false}
              wrapperStyle={{maxWidth:"min(15rem, 64vw)",pointerEvents:"none"}}
              labelFormatter={(v) => (fa ? "روز " : "Day ") + v}
              formatter={(v: number) => money(v)}
              contentStyle={{
                background: "rgb(var(--c-surface))",
                border: "1px solid rgb(var(--c-line))",
                borderRadius: "var(--r-md)",
                boxShadow:"var(--shadow-raised)", whiteSpace:"normal", overflowWrap:"anywhere",
              }}
            />
            {["previous", "current"].map((k, i) => (
              <Area
                key={k}
                dataKey={k}
                name={months[1 - i]!.label}
                type="stepAfter"
                stroke={i ? palette.expenses : palette.expensesDepth}
                strokeDasharray={i ? undefined : "5 4"}
                strokeWidth={2.5}
                fill={i ? `url(#${id})` : "none"}
                isAnimationActive={!reduced}
                animationDuration={480}
                dot={curves.length === 1}
              />
            ))}
            <ReferenceLine
              x={cutoff}
              stroke={palette.expenses}
              strokeOpacity={0.65}
            />
          </AreaChart>
        </ResponsiveContainer>
      </div>
      <label className="day-slider">
        {fa ? "جمع تا روز" : "Totals through day"} {cutoff}
        <input
          dir="ltr"
          type="range"
          style={{
            backgroundSize:
              ((cutoff - 1) / Math.max(1, curves.length - 1)) * 100 +
              "% 4px,100% 4px",
          }}
          min="1"
          max={end.getDate()}
          disabled={curves.length === 1}
          value={cutoff}
          onChange={(e) => setCutoff(+e.target.value)}
        />
      </label>
      <div className="spend-list">
        {changes.length === 0 && (
          <small>
            {fa
              ? "هزینه‌ای ثبت نشده"
              : "No spending recorded in either period."}
          </small>
        )}
        {changes.map((g) => (
          <details key={g.name}>
            <summary>
              <span>{translateCategory(g.name, t)}</span>
              <bdi>{delta(g.a - g.b)}</bdi>
            </summary>
            <small>
              {months[0]!.label} {money(g.a)} · {months[1]!.label} {money(g.b)}
            </small>
          </details>
        ))}
      </div>
    </section>
  );
}
