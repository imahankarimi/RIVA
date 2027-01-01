import assert from "node:assert/strict";
import test from "node:test";
import { formatCurrency as desktop } from "../frontend/lib/currency/index.ts";
import { formatCurrency as pwa } from "../webapp/lib/currency/index.ts";

const currencies = ["IRR", "TOMAN", "USD", "EUR", "GBP"] as const;
const locales = ["en", "fa"] as const;

test("both apps preserve the sign of negative balances by default", () => {
  for (const currency of currencies) {
    for (const locale of locales) {
      for (const format of [desktop, pwa]) {
        const negative = format(-1234.5, currency, locale);
        assert.ok(negative.startsWith("−"));
        assert.equal(negative, format("-1234.50", currency, locale));
        assert.equal(negative, format(-1234.5, currency, locale, { signed: true }));
        assert.ok(format(1234.5, currency, locale, { signed: true }).startsWith("+"));
        assert.ok(!format(0, currency, locale, { signed: true }).startsWith("+"));
      }
      assert.equal(desktop(-1234.5, currency, locale), pwa(-1234.5, currency, locale));
    }
  }
});

test("decimal ledger balances retain their full negative magnitude", () => {
  const amount = "-123456789012345678.90";
  for (const format of [desktop, pwa]) {
    assert.equal(format(amount, "USD", "en"), "−$123,456,789,012,345,678.90");
  }
});
