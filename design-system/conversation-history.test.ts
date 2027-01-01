import { test } from "node:test";
import assert from "node:assert/strict";
import { normalizeMessages as desktop } from "../frontend/lib/chat/normalizeMessages.ts";
import { normalizeMessages as mobile } from "../webapp/lib/chat/normalizeMessages.ts";
const row = { id: "preview-1", role: "assistant" as const, msgType: "confirmation_required", content: "Check both entries.", createdAt: "2026-01-01" };
const transaction = { intent: "payment", amount: 10, currency: "USD" as const, description: "Fixture" };
test("history keeps previews distinct, readable and non-actionable on both apps", () => {
  for (const normalize of [desktop, mobile]) {
    const result = normalize([{ ...row, action: { transactions: [transaction, transaction] } }]);
    assert.equal(result.length, 3);
    assert.equal(result[0]?.text, row.content);
    assert.equal(new Set(result.map(message => message.id)).size, 3);
    assert.deepEqual(result.slice(1).map(message => message.status), ["archived", "archived"]);
  }
});
test("a subsequent historical success is not falsely assigned to a specific receipt", () => {
  for (const normalize of [desktop, mobile]) {
    const result = normalize([{ ...row, action: transaction }, { ...row, id: "success", msgType: "success", content: "Recorded" }]);
    assert.equal(result[1]?.status, "archived");
    assert.equal(result[2]?.kind, "success");
  }
});
