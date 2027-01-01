/** Pure view models for existing Advisor sample records. No synthetic history,
 * target or task is generated here. These are safe to unit test independently. */
export interface GoalMetric { value: number; target: number; lower: boolean; unit: string }
const clamp = (n: number) => Math.min(1, Math.max(0, n));
export function goalReadout(goal: GoalMetric) {
  const { value, target, lower } = goal;
  if (!Number.isFinite(value) || !Number.isFinite(target) || value < 0 || target <= 0) return null;
  const scale = Math.max(value, target);
  const reached = lower ? value <= target : value >= target;
  const distance = reached ? 0 : lower ? value - target : target - value;
  // For a ceiling, the current amount can be lower than the target: that is
  // already success, never a misleading 0% progress. A zero value is safe.
  const completion = reached ? 100 : Math.round(clamp(lower ? target / value : value / target) * 100);
  return { reached, distance, completion, currentPosition: clamp(value / scale), targetPosition: clamp(target / scale) };
}
export function executionReadout(tasks: readonly { done: boolean }[]) {
  const total = tasks.length;
  const complete = tasks.filter(task=>task.done).length;
  return { total, complete, remaining: total-complete, percentage: total ? Math.round(100*complete/total) : 0, nextIndex: tasks.findIndex(task=>!task.done) };
}
export function formatGoal(value: number, unit: string, delta = false) {
  if (!Number.isFinite(value)) return "Unavailable";
  const number = value.toLocaleString("en-US", { maximumFractionDigits: 4 });
  return unit === "$" ? "$" + number : unit === "%" ? number + (delta ? " pp" : "%") : number + " units";
}
