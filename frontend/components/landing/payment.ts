import { formatCurrency } from "@/lib/currency";
import type { Locale } from "@/lib/i18n";

const opening = 8_630_000;
const receipt = 1_240_000;
const closing = opening + receipt;

export const reference = "PMT-042";
export const share = receipt / closing;

export function payment(locale: Locale) {
  function money(cents: number, signed = false) {
    return formatCurrency(cents / 100, "USD", locale, { signed });
  }
  return {
    before: money(opening),
    incoming: money(receipt, true),
    magnitude: money(receipt),
    after: money(closing),
    received: receipt / 100,
    opening: opening / 100,
    balance: closing / 100,
    zero: money(0),
  };
}
