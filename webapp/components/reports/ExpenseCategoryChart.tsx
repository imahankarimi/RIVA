"use client";

import { useId } from "react";

import { useReducedMotion } from "framer-motion";
import { DONUT_CHART_DURATION_MS } from "@/lib/motion/tokens";

import { BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer, Cell } from "recharts";
import { useI18n } from "@/lib/i18n";
import { formatCurrency } from "@/lib/currency";
import { ChartTooltip } from "./ChartTooltip";
import { useChartColors } from "./chartColors";
import type { CategoryPoint } from "@/lib/hooks/useReports";
import type { BackendCurrency } from "@/lib/currency";
import { translateCategory } from "@/lib/i18n/labels";

export function ExpenseCategoryChart({
  categories,
  currency,
}: {
  categories: CategoryPoint[];
  currency: BackendCurrency;
}) {
  const { locale, t } = useI18n();
  const reduced = useReducedMotion();
  const CC = useChartColors();
  const gradientId = useId();

  const chartCategories = categories.map((entry) => ({
  ...entry,
  category: translateCategory(entry.category, t),
}));

  const height = Math.max(categories.length * 40, 120);

  return (
    <div style={{ height }} className="w-full" dir="ltr">
      <ResponsiveContainer width="100%" height="100%">
        <BarChart
          data={chartCategories}
          layout="vertical"
          margin={{ top: 4, right: 12, left: 0, bottom: 0 }}
        >
          <defs>{CC.category.map((color, i) => <linearGradient key={i} id={`${gradientId}-${i}`} x1="0" x2="1" y1="0" y2="0"><stop offset="0%" stopColor={color} stopOpacity={0.45} /><stop offset="100%" stopColor={color} /></linearGradient>)}</defs>
          <CartesianGrid strokeDasharray="3 3" stroke={CC.grid} horizontal={false} />
          <XAxis
            type="number"
            tick={{ fontSize: 11, fill: CC.axis }}
            axisLine={false}
            tickLine={false}
            tickFormatter={(v) => (Math.abs(v) >= 1_000_000 ? `${Math.round(v / 1_000_000)}M` : String(v))}
          />
          <YAxis
            type="category"
            dataKey="category"
            tick={{ fontSize: 12, fill: CC.ink }}
            axisLine={false}
            tickLine={false}
            width={100}
          />
          <Tooltip
            cursor={{ fill: CC.cursor }}
            content={<ChartTooltip formatValue={(v) => formatCurrency(v, currency, locale)} />}
          />
          <Bar
            dataKey="amount"
            name={""}
            radius={[0, 4, 4, 0]}
            isAnimationActive={!reduced}
            animationBegin={0}
            animationDuration={DONUT_CHART_DURATION_MS}
            animationEasing="ease-out"
          >
            {categories.map((entry, i) => (
              <Cell key={entry.category} fill={`url(#${gradientId}-${i % CC.category.length})`} />
            ))}
          </Bar>
        </BarChart>
      </ResponsiveContainer>
    </div>
  );
}
