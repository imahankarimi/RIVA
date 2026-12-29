// node --experimental-strip-types --test scripts/financial-check.mjs
import test from "node:test";
import assert from "node:assert/strict";
import JSZip from "jszip";
import { formatCurrency } from "../lib/currency/index.ts";
import { toCsv } from "../lib/importExport/csv.ts";
import { forecast, findings, shift } from "../components/advisor/workspace.ts";
import { spreadsheet } from "../lib/importExport/spreadsheet.ts";

test("negative balances retain their sign and currency", () => {
  assert.equal(formatCurrency(-10.23, "USD", "en"), "−$10.23");
  assert.equal(formatCurrency(-1000, "IRR", "en"), "−1,000 IRR");
  assert.equal(formatCurrency(1000, "TOMAN", "en"), "1,000 TOMAN");
  assert.equal(formatCurrency(50, "USD", "en", {signed:true}), "+$50.00");
});

test("scenarios require adjacent closed months and ignore incomplete months", () => {
  const months = ["2025-11", "2025-12", "2026-01", "2026-02"].map((period, i) => ({
    period, revenue: String((i+1)*20), expenses: "10", profit: String(i*20+10), entries: 1
  }));
  const snapshot = { months, as_of: "2026-02-01T10:00:00Z" };
  assert.equal(shift("2025-12",1),"2026-01");
  assert.equal(forecast(snapshot).revenue,40);
  assert.equal(forecast({...snapshot, months:months.slice(1)}),null);
  assert.equal(forecast({...snapshot, months:months.filter((_,i)=>i!==1)}),null);
  assert.deepEqual(findings(months[1], months[0]).map(x=>x.key), ["growth"]);
  assert.deepEqual(findings({...months[0],profit:"-1"}).map(x=>x.key), ["loss"]);
});

test("flat file exports quote text and preserve signed numeric amounts", async () => {
  const row = { date:"2026-02-01", description:'=A1 & "value", دفتر', category:"Food", amount:-12.25, currency:"USD", status:"posted" };
  assert.ok(toCsv([row]).includes('"\'=A1 & ""value"", دفتر"'));
  for (const kind of ["xlsx","ods"]) {
    const bytes = await spreadsheet([row],kind);
    const archive = await JSZip.loadAsync(bytes);
    const xml = await archive.file(kind==="xlsx"?"xl/worksheets/sheet1.xml":"content.xml").async("text");
    assert.ok(xml.includes("=A1 &amp;"));
    assert.ok(xml.includes("-12.25"));
    assert.doesNotMatch(xml, /<f>|table:formula/);
  }
});
