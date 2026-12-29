"use client";

import { useId } from "react";

import { motion, useReducedMotion } from "framer-motion";
import { DURATION, BAR_CHART_DURATION_MS, EASE_OUT } from "@/lib/motion/tokens";

import { useMemo, useState } from "react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/Card";
import {
  ChartContainer,
  ChartTooltip,
  ChartTooltipContent,
  type ChartConfig,
} from "@/components/ui/Chart";
import { Bar, BarChart, CartesianGrid, XAxis, YAxis } from "recharts";
import { ArrowDownLeftIcon, ArrowUpRightIcon } from "lucide-react";
import { cn } from "@/lib/utils";
import { useI18n } from "@/lib/i18n";
import { formatCurrency, formatMonthShort } from "@/lib/currency";
import { useChartColors } from "@/components/reports/chartColors";
import type { Transaction } from "@/lib/types";
import { deriveReports } from "@/lib/hooks/useReports";
import type { BackendCurrency } from "@/lib/currency";

type Range = "3" | "6" | "12";

/**
 * Money Movement — ported from the reference's Money Movement card.
 * Money In / Money Out grouped bars, net-flow summary, and a period Select.
 * Built from RIVA's real monthly revenue/expense points.
 */
export function MoneyMovement({
  transactions,
  currency,
}: {
  transactions: Transaction[];
  currency: BackendCurrency;
}) {
  const reduced = useReducedMotion();
  const { t, locale } = useI18n();
  const CC = useChartColors();
  const gradientId = useId();
  const [range, setRange] = useState<Range>("6");

  const budget = useMemo(() => {
    const n = Number(range);
    return deriveReports(transactions, n).months;
  }, [transactions, range]);

  const chartConfig: ChartConfig = {
    moneyIn: { label: t("overview.revenue"), color: CC.revenue },
    moneyOut: { label: t("overview.expenses"), color: CC.expenses },
  };

  const data = budget.map((m) => ({
    label: formatMonthShort(m.key + "-01T12:00:00", locale),
    moneyIn: m.revenue,
    moneyOut: m.expenses,
  }));

  const totals = useMemo(() => {
    const inTotal = data.reduce((s, d) => s + d.moneyIn, 0);
    const outTotal = data.reduce((s, d) => s + d.moneyOut, 0);
    return { in: inTotal, out: outTotal, net: inTotal - outTotal };
  }, [data]);

  const OPTIONS: { value: Range; label: string }[] = [
    { value: "3", label: "3" },
    { value: "6", label: "6" },
    { value: "12", label: "12" },
  ];

  return (
    <Card data-visual="movement">
      <CardHeader className="flex flex-row flex-wrap gap-2 items-center justify-between space-y-0 pb-0">
        <CardTitle className="text-base font-semibold">
          {t("overview.moneyMovement")}
        </CardTitle>
        <div className="inline-flex h-10 items-center rounded-md bg-muted p-[3px] text-xs">
          {OPTIONS.map((o) => (
            <button
              key={o.value}
              aria-pressed={range === o.value}
              onClick={() => setRange(o.value)}
              className={cn(
                "glass-lens relative isolate h-full rounded-[5px] px-2.5 text-[11px] font-medium transition-all",
                range === o.value
                  ? "text-foreground"
                  : "text-muted-foreground hover:text-foreground",
              )}
            >
              {range === o.value && (
                <motion.span
                  layoutId="money-period"
                  aria-hidden
                  transition={{ duration: DURATION.base, ease: EASE_OUT }}
                  className="absolute inset-0 -z-10 rounded-[5px] bg-background shadow-sm"
                />
              )}
              {o.label}
              {locale === "fa" ? " ماه" : " mo"}
            </button>
          ))}
        </div>
      </CardHeader>
      <CardContent className="space-y-3">
        {/* Summary cards */}
        <div
          key={range}
          className="riva-value grid grid-cols-[repeat(auto-fit,minmax(min(100%,140px),1fr))] gap-3 [overflow-wrap:anywhere]"
        >
          <div className="flex items-center gap-2.5 rounded-xl bg-fin-revenue-surface px-3 py-2.5 rtl:flex-row-reverse">
            <div className="flex size-8 items-center justify-center rounded-lg bg-fin-revenue-fill/15">
              <ArrowDownLeftIcon className="size-4 text-fin-revenue" />
            </div>
            <div>
              <p className="text-[10px] font-medium text-fin-revenue">
                {t("overview.moneyIn")}
              </p>
              <p className="text-sm font-bold tabular-nums text-fin-revenue">
                {formatCurrency(totals.in, currency, locale)}
              </p>
            </div>
          </div>
          <div className="flex items-center gap-2.5 rounded-xl bg-fin-expense-surface px-3 py-2.5 rtl:flex-row-reverse">
            <div className="flex size-8 items-center justify-center rounded-lg bg-fin-expense-fill/15">
              <ArrowUpRightIcon className="size-4 text-fin-expense" />
            </div>
            <div>
              <p className="text-[10px] font-medium text-fin-expense">
                {t("overview.moneyOut")}
              </p>
              <p className="text-sm font-bold tabular-nums text-fin-expense">
                {formatCurrency(totals.out, currency, locale)}
              </p>
            </div>
          </div>
        </div>

        {/* Net flow */}
        <div className="flex items-center justify-between rounded-lg border border-line px-3 py-2">
          <span className="text-xs text-muted-foreground">
            {t("overview.netFlow")}
          </span>
          <span
            className={cn(
              "text-sm font-bold tabular-nums",
              totals.net >= 0 ? "text-fin-cash" : "text-fin-negative",
            )}
          >
            <span key={totals.net} className="riva-value">
              {formatCurrency(totals.net, currency, locale, { signed: true })}
            </span>
          </span>
        </div>

        {/* Chart */}
        <ChartContainer config={chartConfig} className="flow-plot h-[158px] w-full">
          <BarChart
            data={data}
            margin={{ top: 4, right: 4, bottom: 0, left: 0 }}
            barGap={2}
          >
            <defs>
              <linearGradient
                id={`${gradientId}-income`}
                x1="0"
                y1="0"
                x2="0"
                y2="1"
              >
                <stop offset="0%" stopColor={CC.revenue} />
                <stop offset="100%" stopColor={CC.revenue} stopOpacity={0.48} />
              </linearGradient>
              <linearGradient
                id={`${gradientId}-expense`}
                x1="0"
                y1="0"
                x2="0"
                y2="1"
              >
                <stop offset="0%" stopColor={CC.expenses} />
                <stop
                  offset="100%"
                  stopColor={CC.expenses}
                  stopOpacity={0.48}
                />
              </linearGradient>
            </defs>
            <CartesianGrid
              strokeDasharray="3 3"
              vertical={false}
              stroke={CC.grid}
              strokeOpacity={0.4}
            />
            <XAxis
              dataKey="label"
              tickLine={false}
              axisLine={false}
              fontSize={11}
              tickMargin={6}
              tick={{ fill: CC.axis }}
            />
            <YAxis
              tickLine={false}
              axisLine={false}
              fontSize={11}
              tickMargin={4}
              tick={{ fill: CC.axis }}
              tickFormatter={(v: number) =>
                new Intl.NumberFormat(locale, { notation: "compact" }).format(v)
              }
            />
            <ChartTooltip
              cursor={{ fill: CC.cursor }}
              content={
                <ChartTooltipContent
                  formatter={(v) => formatCurrency(Number(v), currency, locale)}
                />
              }
            />
            <Bar
              isAnimationActive={!reduced}
              animationDuration={BAR_CHART_DURATION_MS}
              dataKey="moneyIn"
              fill={`url(#${gradientId}-income)`}
              radius={[6, 6, 0, 0]}
              maxBarSize={24}
            />
            <Bar
              isAnimationActive={!reduced}
              animationDuration={BAR_CHART_DURATION_MS}
              dataKey="moneyOut"
              fill={`url(#${gradientId}-expense)`}
              radius={[6, 6, 0, 0]}
              maxBarSize={24}
            />
          </BarChart>
        </ChartContainer>
        <details className="flow-details">
          <summary>
            {locale === "fa" ? "مبالغ ماهانه" : "Monthly amounts"}
          </summary>
          <div className="monthly-list">
          {budget
            .slice()
            .reverse()
            .map((m) => (
              <div key={m.key}>
                <span>
                  {formatMonthShort(m.key + "-01T12:00:00", locale)}{" "}
                  {m.key.slice(0, 4)}
                </span>
                <bdi className="text-fin-revenue">
                  {formatCurrency(m.revenue, currency, locale)}
                </bdi>
                <bdi className="text-fin-expense">
                  {formatCurrency(-m.expenses, currency, locale)}
                </bdi>
              </div>
            ))}
          </div>
        </details>
      </CardContent>
    </Card>
  );
}
