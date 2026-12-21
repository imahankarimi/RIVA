"use client";

import { useMemo, useState } from "react";
import { Card } from "@/components/ui/Card";
import { formatCurrency, type BackendCurrency } from "@/lib/currency";
import { useI18n } from "@/lib/i18n";
import { cn } from "@/lib/utils";
import type { AnalyticsData } from "@/lib/analytics";

const levels = ["bg-surfaceMuted", "bg-signal-500/25", "bg-signal-500/40", "bg-signal-500/60", "bg-signal-500/80"];

function intensity(amount: number, max: number) {
  const ratio = amount / max;
  return levels[!amount ? 0 : ratio < 0.2 ? 1 : ratio < 0.4 ? 2 : ratio < 0.65 ? 3 : 4];
}

export function FinancialActivityHeatmap({
  data,
  currency,
}: {
  data: AnalyticsData;
  currency: BackendCurrency;
}) {
  const { t, locale } = useI18n();
  const [hover, setHover] = useState<string | null>(null);
  const { grid, columns, total, max, months, weekdays, range } = useMemo(() => {
    // Match the UTC day keys used by deriveAnalytics, including across DST.
    const start = Date.parse(data.rangeStart);
    const end = Date.parse(data.rangeEnd);
    const offset = new Date(start).getUTCDay();
    const lang = locale === "fa" ? "fa-IR-u-ca-gregory" : "en-US";
    const date = new Intl.DateTimeFormat(lang, { timeZone: "UTC", month: "short", day: "numeric", year: "numeric" });
    const month = new Intl.DateTimeFormat(lang, { timeZone: "UTC", month: "short" });
    const weekday = new Intl.DateTimeFormat(lang, { timeZone: "UTC", weekday: locale === "fa" ? "narrow" : "short" });
    const weekdays = [1, 3, 5].map(row => weekday.format(Date.UTC(2023, 0, 1 + row)));
    const grid = [];
    const months = [];
    let total = 0;
    let max = 1;
    for (let time = start, index = offset; time <= end; time += 86400000, index++) {
      const d = new Date(time);
      const key = d.toISOString().slice(0, 10);
      const col = Math.floor(index / 7);
      const row = index % 7;
      if (time === start || (d.getUTCDate() <= 7 && row === 0 && col > 0)) {
        if (col === 1) months.pop();
        months.push({ col, label: month.format(d) });
      }
      const entry = data.dailyActivity.get(key);
      const amount = entry?.total ?? 0;
      total += amount;
      max = Math.max(max, amount);
      const label = entry
        ? `${date.format(d)} · ${formatCurrency(amount, currency, locale)} · ${t("nav.transactions")} (${entry.transactionCount})`
        : date.format(d);
      grid.push({ key, col, row, amount, label });
    }
    const columns = Math.ceil((grid.length + offset) / 7);
    return { grid, columns, total, max, months, weekdays, range: [date.format(start), date.format(end)] };
  }, [data, locale, currency, t]);

  return (
    <Card className="min-w-0 gap-0 p-0">
      <div className="flex flex-col gap-2 border-b border-line-soft px-5 py-4 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h3 className="font-display text-[14.5px] font-bold text-ink">
            {t("analytics.financialActivity")}
          </h3>
          <p className="mt-0.5 text-[12.5px] text-ink-soft">
            <span dir="ltr" className="inline-block font-mono font-figures font-semibold text-ink">
              {formatCurrency(total, currency, locale)}
            </span>{" "}
            {t("analytics.totalActivity")}
            <span className="text-ink-faint">
              {" "}· {range.join(" – ")}
            </span>
          </p>
        </div>
        <div className="flex items-center gap-1.5 text-[11.5px] text-ink-soft">
          <span>{t("analytics.less")}</span>
          {levels.map(level => <span key={level} className={cn("size-3 rounded-[3px]", level)} />)}
          <span>{t("analytics.more")}</span>
        </div>
      </div>
      <div className="relative px-3 py-4 sm:px-5" dir="ltr">
        <div className="grid gap-px sm:gap-0.5" onPointerLeave={() => setHover(null)}
          style={{ gridTemplateColumns: `2rem repeat(${columns}, minmax(0, 1fr))`, gridTemplateRows: "1.25rem repeat(7, 1rem)" }}>
          {months.map(({ label, col }, i) => (
            <span key={col} style={{ gridColumn: `${col + 2} / -1`, gridRow: 1 }}
              className={cn("text-[11px] text-ink-faint",
                columns - col < 2 && "invisible",
                i === 1 && col < 4 && "max-sm:invisible",
                columns > 40 && i % 3 !== 0 && "hidden md:block",
                columns > 20 && columns <= 40 && i % 2 !== 0 && "hidden sm:block",
                columns - col < 5 && columns > 20 && "max-sm:invisible")}>{label}</span>
          ))}
          {weekdays.map((label, i) => (
            <span key={label} style={{ gridColumn: 1, gridRow: 3 + i * 2 }} className="text-[11px] leading-4 text-ink-faint">{label}</span>
          ))}
          {grid.map(cell => (
            <div key={cell.key} role="img" aria-label={cell.label}
              style={{ gridColumn: cell.col + 2, gridRow: cell.row + 2 }}
              onPointerEnter={() => setHover(cell.key)}
              onClick={() => setHover(cell.key)}
              className={cn("rounded-[3px] hover:ring-1 hover:ring-ink", intensity(cell.amount, max))} />
          ))}
        </div>
        {hover && (
          <div className="pointer-events-none absolute inset-x-3 top-1 flex justify-center">
            <span className="rounded-md bg-signal-500 px-2 py-1 text-center text-xs text-onSignal shadow-subtle">
              {grid.find(cell => cell.key === hover)?.label}
            </span>
          </div>
        )}
      </div>

      {data.zeroSpend && data.all.length === 0 && (
        <p className="border-t border-line-soft px-5 py-3 text-[12.5px] text-ink-soft">
          {t("analytics.emptyActivityBody")}
        </p>
      )}
    </Card>
  );
}
