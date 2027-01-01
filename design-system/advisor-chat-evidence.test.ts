import { test } from "node:test";
import assert from "node:assert/strict";
import { selectAdvisorEvidence } from "../webapp/components/advisor/ask-evidence.ts";
import type { Snapshot } from "../webapp/components/advisor/workspace.ts";
const data: Snapshot = { as_of: "2026-03-15T00:00:00Z", months: [
  { period: "2026-01", revenue: "9007199254740993.12", expenses: "1", profit: "9007199254740992.12", entries: 2 },
  { period: "2026-02", revenue: "10", expenses: "5", profit: "5", entries: 2 },
  { period: "2026-03", revenue: "1", expenses: "0", profit: "1", entries: 1 },
], workspace: { scenarios: [], revision: 1, items: [{ id: "goal", kind: "goal", title: "Synthetic goal", status: "open" }, { id: "action", kind: "action", title: "Synthetic action", status: "done" }], alerts: false, dismissed: [] } };
test("Advisor evidence retains exact decimal strings and adjacent completed months", () => {
  const result = selectAdvisorEvidence(data, "2026-02");
  assert.equal(result.previous?.revenue, "9007199254740993.12");
  assert.equal(result.month?.period, "2026-02");
  assert.equal(result.goals.length, 1);
  assert.equal(result.actions.length, 1);
});
test("no comparison for partial month or an absent adjacent month; no fake empty data", () => {
  assert.equal(selectAdvisorEvidence(data, "2026-03").previous, undefined);
  const missing = { ...data, months: data.months.filter(m => m.period !== "2026-01") };
  assert.equal(selectAdvisorEvidence(missing, "2026-02").previous, undefined);
  const empty = { ...data, months: [], workspace: { ...data.workspace, items: [] } };
  const result = selectAdvisorEvidence(empty, "2026-02");
  assert.equal(result.month, undefined); assert.equal(result.previous, undefined); assert.deepEqual(result.goals, []);
});
