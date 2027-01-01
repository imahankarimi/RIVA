import { test } from "node:test";
import assert from "node:assert/strict";
import { responseBlocks, numericCell, safeResponseLink } from "./conversation-format.ts";

test("explicit tables preserve exact values and adjacent prose", () => {
  assert.deepEqual(responseBlocks("Summary\n| Period | Profit |\n| --- | ---: |\n| Dec | −$9,999,999,999.99 |\n\nNo estimate."), [
    { kind: "text", text: "Summary" },
    { kind: "table", headers: ["Period", "Profit"], rows: [["Dec", "−$9,999,999,999.99"]] },
    { kind: "text", text: "\nNo estimate." },
  ]);
});
test("malformed tables and prose containing pipes are not promoted", () => {
  for (const text of ["A | B", "A | B\n--- | ---\nonly one", "A | B\nnot | separator\n1 | 2", "```\nA | B\n--- | ---\n1 | 2\n```", "A\\|B | C\n--- | ---\n1 | 2"]) assert.deepEqual(responseBlocks(text), [{ kind: "text", text }]);
});
test("numbers are typographic, not computed; dangerous links remain plain text", () => {
  assert.equal(numericCell("−۱۲٬۳۴۵ تومان"), true);
  assert.equal(numericCell("2026-12"), false);
  assert.equal(numericCell("Forecast not available"), false);
  assert.equal(safeResponseLink("javascript:alert(1)"), null);
  assert.equal(safeResponseLink("https://example.com/report"), "https://example.com/report");
});
