import type { Snapshot } from "./workspace";

/** Resolve only the provided workspace snapshot; never query another business
 * or interpret partial/missing periods as a complete adjacent month. */
export function selectAdvisorEvidence(data: Snapshot, period: string) {
  const current = data.as_of.slice(0, 7);
  const month = data.months.find(item => item.period === period) ?? data.months.at(-1);
  const previousDate = month && new Date(`${month.period}-01T00:00:00Z`);
  if (previousDate) previousDate.setUTCMonth(previousDate.getUTCMonth() - 1);
  const previous = month && month.period < current && previousDate && Number.isFinite(previousDate.getTime())
    ? data.months.find(item => item.period === previousDate.toISOString().slice(0, 7))
    : undefined;
  return { current, month, previous, goals: data.workspace.items.filter(item => item.kind === "goal"), actions: data.workspace.items.filter(item => item.kind === "action") };
}
