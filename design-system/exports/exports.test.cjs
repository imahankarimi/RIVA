// Run from the repo root with node --test design-system/exports/exports.test.cjs.
// Use the desktop app's installed compiler and readers, without browser globals.
const { test } = require("node:test");
const assert = require("node:assert/strict");
const { createRequire } = require("node:module");
const app = createRequire(require.resolve("../../frontend/package.json"));
const ts = app("typescript");
const JSZip = app("jszip");
const XLSX = app("xlsx");
require.extensions[".ts"] = (module, file) => {
  const source = require("node:fs").readFileSync(file, "utf8");
  module._compile(
    ts.transpile(source, {
      module: ts.ModuleKind.CommonJS,
      target: ts.ScriptTarget.ES2020,
    }),
    file,
  );
};
const { report, toXml, toTxt } = require("./report.ts");
const { parseCsvPreview, toCsv } = require("./csv.ts");
const { workbook } = require("./workbook.ts");
const context = {
  business: "A & B",
  scope: "Selected entries",
  generated: "2026-03-16T00:00:00Z",
};
const seed = {
  id: "001",
  date: "2026-02-01",
  description: 'Coffee, "beans"\nInvoice 123 ',
  category: "Sales",
  amount: 0.1,
  currency: "USD",
  status: "posted",
};
const rows = [
  seed,
  { ...seed, id: "002", amount: 0.2 },
  {
    ...seed,
    id: "003",
    amount: -0.07,
    description: "=1+2",
    date: "2026-01-31",
    status: "pending",
  },
];

test("Selections reconcile across statuses and currencies without converting or sorting the input", () => {
  const data = report(
    [
      ...rows,
      { ...seed, currency: "IRR", amount: 2000 },
      { ...seed, currency: "TOMAN", amount: 400 },
    ],
    context,
  );
  assert.equal(rows[0].id, "001");
  assert.equal(data.period, "2026-01-31 to 2026-02-01");
  assert.deepEqual(
    data.groups.map((g) => g.money(g.total.net)),
    ["0.23", "2,000", "400"],
  );
  const g = data.groups[0];
  assert.equal(g.posted.net, 30);
  assert.equal(g.pending.net, -7);
  assert.deepEqual(
    g.monthly.map((b) => b.net),
    [-7, 30],
  );
  assert.equal(g.breakdown[0].net, 23);
  assert.match(toXml(data), /A &amp; B/);
  assert.match(toTxt(data), /0.23 USD/);
  for (const invalid of [
    { amount: NaN },
    { date: "2026-02-30" },
    { amount: Number.MAX_SAFE_INTEGER },
  ]) {
    assert.throws(() => report([{ ...seed, ...invalid }], context));
  }
});
test("CSV import preview preserves quoted fields and signed numbers, neutralizes formulas", () => {
  const data = report(rows, context);
  const { headers, rows: preview } = parseCsvPreview(toCsv(data.rows), 2);
  assert.equal(preview.length, 2);
  assert.equal(preview[0][headers.indexOf("description")], "'=1+2");
  assert.equal(preview[0][headers.indexOf("amount")], "-0.07");
  assert.equal(preview[1][headers.indexOf("description")], seed.description);
});
for (const ext of ["xlsx", "ods"])
  test(
    ext + " preserves IDs, text, signs, running net and cached totals",
    async () => {
      const blob = await workbook(new JSZip(), report(rows, context), ext);
      const book = XLSX.read(await blob.arrayBuffer(), { type: "array" });
      assert.deepEqual(book.SheetNames, [
        "Overview",
        "Transactions",
        "Monthly",
        "Categories",
      ]);
      const s = book.Sheets.Transactions;
      assert.equal(s.G6.v, "001");
      assert.equal(s.B6.v, seed.description);
      assert.equal(s.B5.v, "=1+2");
      assert.equal(s.B5.f, undefined);
      assert.equal(s.D5.v, -0.07);
      assert.equal(s.H7.v, 0.23);
      assert.equal(book.Sheets.Overview.E7.f, "C7-D7");
      assert.equal(book.Sheets.Overview.E7.v, 0.23);
    },
  );
