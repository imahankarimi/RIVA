"use client";

import { useId } from "react";
import { AlertTriangle } from "lucide-react";
import { SUPPORTED_CURRENCIES, CURRENCY_META, type BackendCurrency } from "@/lib/currency";
import { useI18n } from "@/lib/i18n";
import { Label } from "@/components/ui/Label";

/** Native selection intentionally supports keyboard and mobile OS controls. */
export function CurrencySelect({ value, onChange, label, disabled }: {
  value: BackendCurrency;
  onChange: (currency: BackendCurrency) => void;
  label: string;
  disabled?: boolean;
}) {
  const { locale } = useI18n();
  const id = useId();
  return (
    <div>
      <Label htmlFor={id}>{label}</Label>
      <select id={id} value={value} disabled={disabled}
        onChange={(event) => {
          const selected = SUPPORTED_CURRENCIES.find((currency) => currency === event.target.value);
          if (selected) onChange(selected);
        }}
        className="block min-h-riva-control-touch w-full rounded-md border border-line bg-surface px-3 py-2 text-base text-ink focus-visible:outline focus-visible:outline-2 focus-visible:outline-signal-500 disabled:opacity-50">
        {SUPPORTED_CURRENCIES.map((currency) => {
          const meta = CURRENCY_META[currency];
          return <option key={currency} value={currency}>{meta.flag} {locale === "fa" ? meta.nameFa : meta.name} ({currency})</option>;
        })}
      </select>
    </div>
  );
}

export function CurrencyLockWarning({ title, body }: { title: string; body: string }) {
  return (
    <div className="flex items-start gap-2 rounded-md bg-amber-100 px-4 py-3 text-amber-700">
      <span aria-hidden className="mt-px shrink-0"><AlertTriangle size={15} strokeWidth={2} /></span>
      <p className="text-riva-label leading-5"><span className="font-semibold">{title}</span><br />{body}</p>
    </div>
  );
}
