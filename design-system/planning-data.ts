/** UI-only navigation and chart coordinates derived exclusively from planning snapshots.
 * Accounting remains server-authoritative; exact decimal strings are retained for labels.
 */
const DAY_MS = 86400000;
export const dayFraction = (date: string, start: string, end: string) => {
  const elapsed = Date.parse(date) - Date.parse(start);
  const span = Date.parse(end) - Date.parse(start);
  if (!Number.isFinite(elapsed) || !Number.isFinite(span) || span <= 0) return 0;
  return Math.min(1, Math.max(0, elapsed / Math.max(DAY_MS, span)));
};

export const chartPercent = (amount: string, cap: string) => {
  const ratio = Number(amount) / Number(cap);
  return Number.isFinite(ratio) ? Math.min(100, Math.max(0, ratio * 100)) : 0;
};

function minor(value: string) {
  const negative = value.startsWith("-");
  const [whole = "0", fraction = ""] = value.replace(/^-/, "").split(".");
  const amount = BigInt(whole) * 100n + BigInt(fraction.padEnd(2, "0"));
  return negative ? -amount : amount;
}
function decimal(value: bigint) {
  const magnitude = value < 0n ? -value : value;
  return `${value < 0n ? "-" : ""}${magnitude / 100n}.${String(magnitude % 100n).padStart(2, "0")}`;
}

export type GoalHistoryPoint = {
  key: string;
  date: string;
  balance: string;
  change?: string;
  kind: "opening" | "activity" | "current";
};
/** The backend validates goals by daily net movement. Do not invent a within-day order. */
export function goalHistoryPoints(goal: {
  start_date: string;
  starting_amount: string;
  balance: string;
  events: ReadonlyArray<{ date: string; amount: string }>;
}, asOf: string): GoalHistoryPoint[] {
  const daily = new Map<string, bigint>();
  for (const event of goal.events) {
    daily.set(event.date, (daily.get(event.date) ?? 0n) + minor(event.amount));
  }
  let balance = minor(goal.starting_amount);
  const points: GoalHistoryPoint[] = [{key:"opening", date:goal.start_date, balance:goal.starting_amount, kind:"opening"}];
  for (const [date, change] of [...daily.entries()].sort(([a],[b]) => a.localeCompare(b))) {
    balance += change;
    points.push({key:date, date, balance:decimal(balance), change:decimal(change), kind:"activity"});
  }
  points.push({key:"current", date:asOf, balance:goal.balance, kind:"current"});
  return points;
}

export function debtPriority<T extends { complete:boolean; interest_rate:string; balance:string }>(items: readonly T[], strategy: string): T[] {
  const result = [...items];
  if (strategy !== "avalanche" && strategy !== "snowball") return result;
  return result.sort((a,b) => {
    if (a.complete !== b.complete) return a.complete ? 1 : -1;
    if (strategy === "avalanche") return Number(b.interest_rate) - Number(a.interest_rate);
    const diff = minor(a.balance) - minor(b.balance);
    return diff < 0n ? -1 : diff > 0n ? 1 : 0;
  });
}

/** Retaining data across refreshes is safe only for the exact same resource
 * path and never after an authentication, permission or not-found response. */
export function retainPlanningSnapshot<T>(previous: {path:string; data?:T}, nextPath: string, status?: number): T | undefined {
  if (previous.path !== nextPath || status === 401 || status === 403 || status === 404) return undefined;
  return previous.data;
}
