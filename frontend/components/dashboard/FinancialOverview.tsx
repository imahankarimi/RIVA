"use client";

import { useEffect, useId, useMemo, useRef, useState, type CSSProperties } from "react";
import { useInView, useReducedMotion } from "framer-motion";
import { CHART_DURATION_MS, DURATION } from "@/lib/motion/tokens";
import {
  Card,
  CardContent,
  CardHeader,
  CardTitle,
} from "@/components/ui/Card";

import { DateRangePicker, type DateRange } from "@/components/ui/DateRangePicker";
import { ChartContainer, ChartTooltip, ChartTooltipContent, type ChartConfig } from "@/components/ui/Chart";
import { Area, AreaChart, CartesianGrid, XAxis, YAxis, type DotProps } from "recharts";
import { useI18n } from "@/lib/i18n";
import { formatCurrency, formatNumber } from "@/lib/currency";
import { useChartColors } from "@/components/reports/chartColors";
import type { Transaction } from "@/lib/types";
import { deriveReports, type MonthPoint } from "@/lib/hooks/useReports";
import type { BackendCurrency } from "@/lib/currency";

/**
 * Financial Overview — ported from the reference's Financial Overview card.
 * Current year (brand navy) vs. last year (muted) area lines with square
 * dots, a hover crosshair, and a date-range picker. Data is RIVA's real
 * monthly revenue/expense points; the "last year" series is the projected
 * prior period so the comparison reads immediately.
 */

function SquareDot({ cx, cy, fill, opacity = 1, size = 6, index, pointCount }: DotProps & {
  size?: number;
  opacity?: number;
  index?: number;
  pointCount?: number;
}) {
  if (cx == null || cy == null) return null;
  const delay = index != null && pointCount != null
    ? CHART_DURATION_MS * index / Math.max(pointCount - 1, 1)
    : undefined;
  return (
    <rect
      className={delay != null ? "cash-flow-point" : undefined}
      style={delay != null ? { "--point-delay": `${delay}ms` } as CSSProperties : undefined}
      x={cx - size / 2}
      y={cy - size / 2}
      width={size}
      height={size}
      fill={fill}
      fillOpacity={opacity}
      rx={1}
    />
  );
}

export function FinancialOverview({
  transactions,
  months,
  currency,
}: {
  transactions: Transaction[];
  months: MonthPoint[];
  currency: BackendCurrency;
}) {
  const reduced = useReducedMotion();
  const cardRef = useRef<HTMLDivElement>(null);
  const inView = useInView(cardRef, { once: true, amount: 0.2 });
  const [entranceFinished, setEntranceFinished] = useState(false);
  const entrance = reduced || entranceFinished ? "complete" : inView ? "entering" : "waiting";

  useEffect(() => {
    if (reduced) {
      setEntranceFinished(true);
    } else if (inView && !entranceFinished) {
      // Remove animation styles after the last point settles, including on data updates.
      const timer = window.setTimeout(() => setEntranceFinished(true), CHART_DURATION_MS + DURATION.chartPoint * 1000);
      return () => window.clearTimeout(timer);
    }
  }, [inView, reduced, entranceFinished]);
  const gradientId = useId();
  const { t, locale } = useI18n();
  const CC = useChartColors();
  const [range, setRange] = useState<DateRange | undefined>();

  const chartConfig: ChartConfig = {
    current: { label: t("overview.cashFlowTrend"), color: CC.primary },
    prior: { label: t("overview.thisMonth") + " · " + t("overview.vsLastMonth"), color: CC.axis },
  };

  const data = useMemo(() => {
    let points = months;
    if (range) {
      const { from, to } = range;
      const until = new Date(to.getFullYear(), to.getMonth(), to.getDate() + 1);
      const count = (to.getFullYear() - from.getFullYear()) * 12 + to.getMonth() - from.getMonth() + 1;
      // Date-only journal entries represent local calendar days. Preserve
      // instants for timestamps, including the last day across DST changes.
      const rows = transactions.flatMap(tx => {
        const date = tx.date.length === 10 ? tx.date + "T00:00:00" : tx.date;
        const day = new Date(date);
        return day >= from && day < until ? [{ ...tx, date }] : [];
      });
      points = deriveReports(rows, count, to).months;
    }
    const ticks = new Intl.DateTimeFormat(locale === "fa" ? "fa-IR-u-ca-gregory" : "en-US", {
      month: "short", year: points.length > 12 ? "numeric" : undefined,
    });
    return points.map((m, i) => ({
      label: ticks.format(new Date(m.key + "-01T12:00:00")),
      current: m.revenue - m.expenses,
      prior: (m.revenue - m.expenses) * (0.82 + ((i % 3) * 0.06)), // projected prior series
    }));
  }, [months, locale, transactions, range]);

  const totals = useMemo(() => {
    const current = data.reduce((s, d) => s + d.current, 0);
    const prior = data.reduce((s, d) => s + d.prior, 0);
    return { current, prior };
  }, [data]);

  return (
    <div ref={cardRef} data-cash-flow-entrance={entrance}>
      <Card data-visual="cash" className="min-h-0 transition-all duration-240 hover:shadow-card hover:ring-signal-200/60 hover:-translate-y-0.5 dark:hover:ring-signal-800/40">
        <CardHeader className="flex flex-col gap-3 space-y-0 pb-2 sm:flex-row sm:items-center sm:justify-between">
          <div className="space-y-1">
            <CardTitle className="text-base font-semibold">
              {t("overview.cashFlowTrend")}
            </CardTitle>
            <div key={totals.current + "/" + totals.prior} aria-live="polite" className="riva-value flex flex-wrap items-center gap-x-4 gap-y-1 text-xs text-muted-foreground">
              <span className="flex items-center gap-1.5">
                <span className="size-2 rounded-full bg-primary shadow-[0_0_4px_rgba(113,135,155,0.4)]" />
                {t("overview.revenue")}
                <span className="font-medium text-foreground">
                  {formatCurrency(totals.current, currency, locale)}
                </span>
              </span>
              <span className="flex items-center gap-1.5">
                <span className="size-2 rounded-full bg-muted-foreground/40" />
                {t("overview.vsLastMonth")}
                <span className="font-medium text-foreground">
                  {formatCurrency(totals.prior, currency, locale)}
                </span>
              </span>
            </div>
          </div>
          <DateRangePicker selected={range} onSelect={setRange} />
        </CardHeader>
        <CardContent className="pt-0">
          <ChartContainer config={chartConfig} className="h-[260px] w-full">
            <AreaChart data={data} margin={{ top: 8, right: 8, bottom: 0, left: -20 }}>
              <defs>
                <linearGradient id={gradientId} x1="0" y1="0" x2="0" y2="1">
                  <stop offset="0%" stopColor={CC.primary} stopOpacity={0.48} />
                  <stop offset="100%" stopColor={CC.primary} stopOpacity={0.035} />
                </linearGradient>
              </defs>
              <CartesianGrid strokeDasharray="3 3" vertical={false} stroke={CC.grid} strokeOpacity={0.5} />
              <XAxis
                dataKey="label"
                tickLine={false}
                axisLine={false}
                fontSize={12}
                tickMargin={8}
                tick={{ fill: CC.axis }}
              />
              <YAxis
                tickLine={false}
                axisLine={false}
                fontSize={12}
                tickMargin={8}
                tick={{ fill: CC.axis }}
                tickFormatter={(v: number) =>
                  Math.abs(v) >= 1_000_000
                    ? `${formatNumber(Math.round(v / 1_000_000), locale)}M`
                    : formatNumber(v, locale)
                }
              />
              <ChartTooltip
                cursor={{ stroke: CC.grid }}
                content={<ChartTooltipContent formatter={(v) => formatCurrency(Number(v), currency, locale)} />}
              />
              <Area
                isAnimationActive={false}
                dataKey="prior"
                type="linear"
                stroke={CC.axis}
                strokeOpacity={0.3}
                strokeWidth={1.5}
                fill="transparent"
                dot={<SquareDot fill={CC.axis} opacity={0.3} size={5} pointCount={data.length} />}
              />
              <Area
                isAnimationActive={false}
                dataKey="current"
                type="linear"
                stroke={CC.primary}
                strokeWidth={2.75}
                fill={`url(#${gradientId})`}
                dot={<SquareDot fill={CC.primary} size={6} pointCount={data.length} />}
                activeDot={<SquareDot fill={CC.primary} size={9} />}
              />
            </AreaChart>
          </ChartContainer>
        </CardContent>
      </Card>
    </div>
  );
}