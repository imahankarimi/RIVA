// SVG paint values resolve the active theme's CSS tokens in both applications.
const color = (token: string, alpha = 1) => `rgb(var(--c-${token}) / ${alpha})`;

export const CHART_COLORS = {
  primary: color("fin-cash-fill"),
  revenue: color("fin-revenue-fill"),
  expenses: color("fin-expense-fill"),
  revenueDepth: color("fin-revenue-depth"),
  expensesDepth: color("fin-expense-depth"),
  cashFlowPositive: color("fin-cash-fill"),
  cashFlowNegative: color("fin-negative-fill"),
  grid: color("brand-steel-blue", 0.23),
  axis: color("text-faint"),
  ink: color("text"),
  cursor: color("text", 0.05),
  category: ["vibrant-coral", "vibrant-orange", "electric-blue", "luminous-gold", "electric-teal", "bright-cyan", "warm-copper", "slate-blue"].map(
    (name) => color(`brand-${name}`)
  ),
};
export type ChartPalette = typeof CHART_COLORS;
export const CATEGORY_COLOR_CYCLE = CHART_COLORS.category;
export function useChartColors(): ChartPalette {
  return CHART_COLORS;
}
