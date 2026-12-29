export type Metric = "revenue" | "expenses" | "profit";
export type Month = Record<Metric, string> & { period: string; entries: number };
export type Item = {
  id: string;
  title: string;
  kind: "goal" | "action" | "memory";
  status: "open" | "active" | "done";
  goal?: string | null;
  metric?: Metric | null;
  target?: string | null;
  due?: string | null;
  evidence?: string | null;
};
export type Scenario = { name: string; sales: number; cost: number };
export type Workspace = { scenarios: Scenario[]; revision: number; items: Item[]; alerts: boolean; dismissed: string[] };
export type Snapshot = { as_of: string; months: Month[]; workspace: Workspace };

export function shift(period: string, offset: number) {
  const d = new Date(period + "-01T00:00:00Z");
  d.setUTCMonth(d.getUTCMonth() + offset);
  return d.toISOString().slice(0, 7);
}

// Only project from three adjacent closed months. A missing month is unknown.
export function forecast(data: Snapshot) {
  const current = data.as_of.slice(0, 7);
  const closed = data.months.filter(m => m.period < current).slice(-3);
  if (closed.length !== 3 || closed[0]?.period !== shift(current, -3)) return null;
  const mean = (key: Metric) => closed.reduce((sum, m) => sum + Number(m[key]), 0) / 3;
  return { revenue: mean("revenue"), expenses: mean("expenses"), start: closed[0].period, end: closed[2]!.period };
}

export function findings(month: Month, previous?: Month) {
  const signals: { id: string; level: "risk" | "insight" | "recommendation"; key: "loss" | "cost" | "growth" }[] = [];
  if (Number(month.profit) < 0) signals.push({ id: month.period + "-loss", level: "risk", key: "loss" });
  if (previous && Number(month.expenses) > Number(previous.expenses)) {
    signals.push({ id: month.period + "-cost", level: "recommendation", key: "cost" });
  }
  if (previous && Number(month.revenue) > Number(previous.revenue)) {
    signals.push({ id: month.period + "-growth", level: "insight", key: "growth" });
  }
  return signals;
}
