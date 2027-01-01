/** Deterministic evidence for both RIVA reports surfaces; no AI inference or network calls. */
export interface LedgerRecord {
    id: string;
    description: string;
    category: string;
    amount: number;
    currency: string;
    date: string;
    status: "posted" | "pending";
}
export type Cadence = "weekly" | "monthly" | "quarterly" | "yearly" | "irregular";
export interface RecurringEvidence<T extends LedgerRecord> {
    key: string;
    item: T;
    occurrences: number;
    months: string[];
    history: T[];
    cadence: Cadence;
    observedTotal: number;
    estimatedNext: string | null;
    monthlyEstimate: number | null;
    lastChange: number | null;
}
export interface DiscoveryFact<T extends LedgerRecord> {
    id: string;
    kind: "expense-trend" | "revenue-momentum" | "largest-outflow" | "repeat-income";
    trend: "up" | "down" | "neutral";
    percentChange: number | null;
    impact: "attention" | "positive" | "observation";
    category: string;
    currency: string;
    amount: number;
    previous: number | null;
    period: string | null;
    previousPeriod: string | null;
    transactions: T[];
    previousTransactions: T[];
    count: number;
}
const DAY = 86400000;
function calendarDay(value: string): string | null {
    const match = /^(\d{4}-\d{2}-\d{2})/.exec(value)?.[1];
    if (!match)
        return null;
    const d = new Date(match + "T00:00:00Z");
    return Number.isFinite(d.getTime()) && d.toISOString().slice(0, 10) === match ? match : null;
}
function dayNumber(value: string): number { return Date.parse(value + "T00:00:00Z") / DAY; }
function dayString(value: number): string { return new Date(value * DAY).toISOString().slice(0, 10); }
function addMonths(day: string, count: number): string {
    const d = new Date(day + "T00:00:00Z");
    const num = d.getUTCDate();
    d.setUTCDate(1);
    d.setUTCMonth(d.getUTCMonth() + count);
    const last = new Date(Date.UTC(d.getUTCFullYear(), d.getUTCMonth() + 1, 0)).getUTCDate();
    d.setUTCDate(Math.min(num, last));
    return d.toISOString().slice(0, 10);
}
function todayKey(date: Date): string { return `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, "0")}-${String(date.getDate()).padStart(2, "0")}`; }
function posted<T extends LedgerRecord>(rows: T[], now: Date): T[] {
    const seen = new Set<string>();
    const today = todayKey(now);
    return rows.filter(row => {
        const day = calendarDay(row.date);
        if (!day || day > today || row.status !== "posted" || !Number.isFinite(row.amount) || row.amount === 0 || seen.has(row.id))
            return false;
        seen.add(row.id);
        return true;
    });
}
function groupKey(row: LedgerRecord): string { return JSON.stringify([row.description.trim().toLowerCase(), row.category, row.currency]); }
function sum(rows: LedgerRecord[]): number { return rows.reduce((total, row) => total + Math.abs(row.amount), 0); }
function cadenceOf(days: string[]): Cadence {
    if (days.length < 3 || new Set(days).size !== days.length)
        return "irregular";
    const weekly = days.slice(1).every((day, i) => { const gap = dayNumber(day) - dayNumber(days[i]!); return gap >= 6 && gap <= 8; });
    if (weekly)
        return "weekly";
    for (const [cadence, months] of [["monthly", 1], ["quarterly", 3], ["yearly", 12]] as const) {
        if (days.slice(1).every((day, i) => Math.abs(dayNumber(day) - dayNumber(addMonths(days[i]!, months))) <= 3))
            return cadence;
    }
    return "irregular";
}
export function detectRecurringEvidence<T extends LedgerRecord>(rows: T[], now = new Date()): RecurringEvidence<T>[] {
    const groups = new Map<string, T[]>();
    for (const row of posted(rows, now)) {
        if (row.amount >= 0 || !row.description.trim())
            continue;
        const key = groupKey(row);
        const history = groups.get(key) ?? [];
        history.push(row);
        groups.set(key, history);
    }
    const output: RecurringEvidence<T>[] = [];
    for (const [key, history] of groups) {
        history.sort((a, b) => a.date.localeCompare(b.date) || a.id.localeCompare(b.id));
        const days = history.map(row => calendarDay(row.date)!);
        if (new Set(days).size < 2)
            continue;
        const months = Array.from(new Set(days.map(day => day.slice(0, 7))));
        const cadence = cadenceOf(days);
        const item = history[history.length - 1]!;
        const previous = history[history.length - 2]!;
        const last = days[days.length - 1]!;
        const estimated = cadence === "weekly" ? dayString(dayNumber(last) + 7) : cadence === "irregular" ? null : addMonths(last, { monthly: 1, quarterly: 3, yearly: 12 }[cadence]);
        // A missed inferred due date is not a confirmed future commitment. Never roll it forward automatically.
        const next = estimated && estimated >= todayKey(now) ? estimated : null;
        const amount = Math.abs(item.amount);
        const monthlyEstimate = next ? (cadence === "weekly" ? amount * 52 / 12 : cadence === "monthly" ? amount : cadence === "quarterly" ? amount / 3 : amount / 12) : null;
        output.push({ key, item, months, occurrences: history.length, history, cadence, observedTotal: sum(history), estimatedNext: next, monthlyEstimate, lastChange: Math.abs(item.amount) - Math.abs(previous.amount) });
    }
    return output.sort((a, b) => b.occurrences - a.occurrences || b.observedTotal - a.observedTotal || a.key.localeCompare(b.key));
}
export function computeDiscoveryFacts<T extends LedgerRecord>(rows: T[], rangeStart: string, now = new Date()): DiscoveryFact<T>[] {
    const facts: DiscoveryFact<T>[] = [];
    const eligible = posted(rows, now).filter(row => calendarDay(row.date)! >= rangeStart);
    const latest = addMonths(todayKey(now).slice(0, 7) + "-01", -1).slice(0, 7);
    const prior = addMonths(latest + "-01", -1).slice(0, 7);
    for (const currency of Array.from(new Set(eligible.map(row => row.currency))).sort()) {
        const all = eligible.filter(row => row.currency === currency);
        for (const [kind, positive, category] of [["expense-trend", false, "Expenses"], ["revenue-momentum", true, "Revenue"]] as const) {
            if (rangeStart > prior + "-01")
                continue;
            const current = all.filter(row => calendarDay(row.date)!.startsWith(latest) && (row.amount > 0) === positive);
            const old = all.filter(row => calendarDay(row.date)!.startsWith(prior) && (row.amount > 0) === positive);
            // Do not assume missing recorded data means zero; both complete months must contain observed records.
            if (!current.length || !old.length)
                continue;
            const amount = sum(current), previous = sum(old), delta = amount - previous;
            if (previous <= 0 || !Number.isFinite((delta / previous) * 100))
                continue;
            const trend = delta > 0 ? "up" : delta < 0 ? "down" : "neutral";
            facts.push({ id: `${kind}:${currency}`, kind, trend, percentChange: Math.abs(delta / previous * 100), impact: delta === 0 ? "observation" : ((delta > 0) === positive ? "positive" : "attention"), category, currency, amount, previous, period: latest, previousPeriod: prior, transactions: current, previousTransactions: old, count: current.length });
        }
        const largest = [...all].filter(row => row.amount < 0).sort((a, b) => a.amount - b.amount || a.id.localeCompare(b.id))[0];
        if (largest)
            facts.push({ id: `largest-outflow:${currency}`, kind: "largest-outflow", trend: "neutral", percentChange: null, impact: "observation", category: largest.category, currency, amount: Math.abs(largest.amount), previous: null, period: null, previousPeriod: null, transactions: [largest], previousTransactions: [], count: 1 });
        const income = new Map<string, T[]>();
        for (const row of all.filter(row => row.amount > 0 && row.description.trim())) {
            const key = groupKey(row);
            const list = income.get(key) ?? [];
            list.push(row);
            income.set(key, list);
        }
        const repeat = [...income.values()].sort((a, b) => b.length - a.length || sum(b) - sum(a))[0];
        if (repeat && repeat.length > 1)
            facts.push({ id: `repeat-income:${currency}`, kind: "repeat-income", trend: "neutral", percentChange: null, impact: "observation", category: repeat[0]!.category, currency, amount: sum(repeat), previous: null, period: null, previousPeriod: null, transactions: repeat, previousTransactions: [], count: repeat.length });
    }
    // Deterministic business rules: observed unfavorable movement first, then favorable movement, then observations. No invented priority score.
    const order = { attention: 0, positive: 1, observation: 2 };
    return facts.sort((a, b) => order[a.impact] - order[b.impact] || a.id.localeCompare(b.id));
}
