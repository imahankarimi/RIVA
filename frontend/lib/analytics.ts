import type { Transaction } from "@/lib/types";
import { computeDiscoveryFacts, detectRecurringEvidence, type RecurringEvidence, type DiscoveryFact } from "../../design-system/financial-discovery";

// ─── Categories with a real subcategory drill-down ────────────────────────
// RIVA stores every transaction against a single category, so a category's
// "subcategories" are its constituent transactions. Each row carries the
// merchant/description + date so the donut legend can explain where the
// money went, the way the reference's subcategory list does.

export interface AnalyticsCategory {
  name: string;
  /** Total spent on this category in the window (positive, absolute). */
  amount: number;
  transactions: Transaction[];
}

export interface DayActivity {
  /** Date in ISO format (YYYY-MM-DD). */
  date: string;
  /** Total activity (income + expense absolute values). */
  total: number;
  /** Income amount. */
  income: number;
  /** Expense amount (absolute). */
  expense: number;
  /** Count of all transactions on this day. */
  transactionCount: number;
}

export interface AnalyticsData {
  all: Transaction[];
  /** Spend (absolute) per day across the window, any amount (0 skipped). */
  spendByDay: Map<string, number>;
  /** Daily financial activity with income/expense breakdown and transaction counts. */
  dailyActivity: Map<string, DayActivity>;
  /** Date range of the window. */
  rangeStart: string;
  rangeEnd: string;
  /** Non-empty breakdown used by the donut + its drill-down. */
  categories: AnalyticsCategory[];
  /** Total expense (absolute) across the window — the donut center. */
  totalExpense: number;
  /** True when there are no expense transactions at all in the window. */
  zeroSpend: boolean;
  /** This period's expense per month (for month-comparison). */
  expenseByMonth: Map<string, number>;
  revenueByMonth: Map<string, number>;
  /** Computed insight facts derived from the window's real transactions. */
  insights: InsightFact[];
}

export type Recurring = RecurringEvidence<Transaction>;
export type InsightFact = DiscoveryFact<Transaction>;

function monthKeyOf(iso: string): string {
  const d = new Date(iso.length===10?iso+"T00:00:00":iso);
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}`;
}

function isoDay(d: Date): string {
  const s = new Date(d.getTime()-d.getTimezoneOffset()*60000).toISOString();
  const idx = s.indexOf("T");
  return s.slice(0, idx === -1 ? s.length : idx);
}

export function deriveAnalytics(transactions: Transaction[], windowStart: Date): AnalyticsData {
  const rangeStart = isoDay(new Date(windowStart));
  const rangeEnd = isoDay(new Date());
  const now = new Date();

  // Single pass over the window so every derived surface (daily spend,
  // category breakdown, month comparison, insights) reads the same slice.
  const inWindow = transactions.filter((tx) => {
    const d = new Date(tx.date.length===10?tx.date+"T00:00:00":tx.date);
    return d >= windowStart && d <= now;
  });

  const spendByDay = new Map<string, number>();
  const dailyActivity = new Map<string, DayActivity>();
  const expenseByMonth = new Map<string, number>();
  const revenueByMonth = new Map<string, number>();

  for (const tx of inWindow) {
    const day = isoDay(new Date(tx.date.length===10?tx.date+"T00:00:00":tx.date));
    const mk = monthKeyOf(tx.date);

    // Track daily activity with income/expense breakdown
    let activity = dailyActivity.get(day);
    if (!activity) {
      activity = { date: day, total: 0, income: 0, expense: 0, transactionCount: 0 };
      dailyActivity.set(day, activity);
    }

    activity.transactionCount += 1;

    if (tx.amount < 0) {
      const abs = Math.abs(tx.amount);
      spendByDay.set(day, (spendByDay.get(day) ?? 0) + abs);
      activity.expense += abs;
      activity.total += abs;
      expenseByMonth.set(mk, (expenseByMonth.get(mk) ?? 0) + abs);
    } else {
      activity.income += tx.amount;
      activity.total += tx.amount;
      revenueByMonth.set(mk, (revenueByMonth.get(mk) ?? 0) + tx.amount);
    }
  }

  // Categories: sum outflows, keep the constituent transactions for drill-down.
  const byCategory = new Map<string, Transaction[]>();
  let totalExpense = 0;
  for (const tx of inWindow) {
    if (tx.amount >= 0) continue;
    const abs = Math.abs(tx.amount);
    totalExpense += abs;
    const list = byCategory.get(tx.category);
    if (list) list.push(tx);
    else byCategory.set(tx.category, [tx]);
  }

  const categories: AnalyticsCategory[] = Array.from(byCategory.entries())
    .map(([name, txs]) => ({
      name,
      amount: txs.reduce((s, t) => s + Math.abs(t.amount), 0),
      transactions: txs.sort((a, b) => Math.abs(b.amount) - Math.abs(a.amount)),
    }))
    .sort((a, b) => b.amount - a.amount);

  const zeroSpend = totalExpense === 0;
  return {
    all: inWindow,
    spendByDay,
    dailyActivity,
    rangeStart,
    rangeEnd,
    categories,
    totalExpense,
    zeroSpend,
    expenseByMonth,
    revenueByMonth,
    insights: computeDiscoveryFacts(transactions, new Date(windowStart.getTime()-windowStart.getTimezoneOffset()*60000).toISOString().slice(0,10), now),
  };
}

/** Repeat evidence and cautious cadence estimates from posted transactions. */
export function detectRecurring(allTx: Transaction[]): Recurring[] {
  return detectRecurringEvidence(allTx);
}

export function monthLabelOf(monthKey: string, locale: "en" | "fa"): string {
  const [y, m] = monthKey.split("-").map(Number);
  const d = new Date(y!, m! - 1, 1);
  return new Intl.DateTimeFormat(locale === "fa" ? "fa-IR" : "en-US", { month: "short", year: locale === "fa" ? undefined : "numeric" }).format(d);
}