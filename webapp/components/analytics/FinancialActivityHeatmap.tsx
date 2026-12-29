"use client";

import { useInView, useReducedMotion } from "framer-motion";
import { useEffect, useMemo, useRef, useState } from "react";
import {
  Activity,
  ChevronLeft,
  ChevronRight,
  ArrowDownLeft,
  ArrowUpRight,
} from "lucide-react";
import { formatCurrency, type BackendCurrency } from "@/lib/currency";
import { useI18n } from "@/lib/i18n";
import type { AnalyticsData } from "@/lib/analytics";
import "./activity.css";

export function FinancialActivityHeatmap({
  data,
  currency,
}: {
  data: AnalyticsData;
  currency: BackendCurrency;
}) {
  const { t, locale } = useI18n(),
    fa = locale === "fa";
  const money = (n: number, signed = false) =>
    formatCurrency(n, currency, locale, { signed });
  const [selected, select] = useState("");
  const [preview, peek] = useState("");
  const track = useRef<HTMLDivElement>(null);
  const { weeks, days, peak, total, maxWeek, range, weekdays } = useMemo(() => {
    const lang = fa ? "fa-IR-u-ca-gregory" : "en-US";
    const format = (options: Intl.DateTimeFormatOptions) =>
      new Intl.DateTimeFormat(lang, { timeZone: "UTC", ...options }).format;
    const date = format({ month: "short", day: "numeric", year: "numeric" });
    const month = format({ month: "short" });
    const weekday = format({ weekday: "short" });
    const weekdays = Array.from({ length: 7 }, (_, i) =>
      weekday(Date.UTC(2023, 0, i + 1)),
    );
    const start = Date.parse(data.rangeStart),
      end = Date.parse(data.rangeEnd);
    const offset = new Date(start).getUTCDay();
    const weeks = Array.from(
      { length: Math.ceil(((end - start) / 86400000 + 1 + offset) / 7) },
      () => ({ income: 0, expense: 0, label: "", first: "", last: "" }),
    );
    let peak = 0,
      total = 0;
    const days = [];
    for (let ms = start, i = offset; ms <= end; ms += 86400000, i++) {
      const d = new Date(ms),
        key = d.toISOString().slice(0, 10),
        col = Math.floor(i / 7),
        week = weeks[col]!;
      const entry = data.dailyActivity.get(key);
      if (!week.first) week.first = date(ms);
      week.last = date(ms);
      if (d.getUTCDate() === 1 || ms === start) week.label = month(ms);
      if (entry) {
        week.income += entry.income;
        week.expense += entry.expense;
        peak = Math.max(peak, entry.total);
        total += entry.total;
      }
      days.push({ key, col, row: d.getUTCDay(), entry, label: date(ms) });
    }
    return {
      weeks,
      days,
      peak,
      total,
      maxWeek: Math.max(0.01, ...weeks.flatMap((w) => [w.income, w.expense])),
      range: date(start) + " – " + date(end),
      weekdays,
    };
  }, [data, fa]);
  const panel = useRef<HTMLElement>(null);
  const visible = useInView(panel, { amount: 0.2 });
  const reduced = useReducedMotion();
  const active = days.filter((d) => d.entry);
  const current = active.find((d) => d.key === selected) ?? active.at(-1);
  const day = active.find((d) => d.key === preview) ?? current;
  const index = active.indexOf(current!);
  const entry = day?.entry;
  useEffect(() => {
    const el = track.current;
    const cell = el?.querySelector<HTMLElement>("[aria-pressed=true]");
    if (el && cell && el.scrollWidth > el.clientWidth) {
      const x = cell.offsetLeft;
      if (
        x < el.scrollLeft ||
        x + cell.offsetWidth > el.scrollLeft + el.clientWidth
      )
        el.scrollTo({
          left: x - el.clientWidth / 2,
          behavior: reduced ? "auto" : "smooth",
        });
    }
  }, [current, reduced]);
  const choose = (key: string) => {
    peek("");
    select(key);
  };
  const net = entry ? entry.income - entry.expense : 0;
  return (
    <section ref={panel} className="activity-map" data-visible={visible}>
      <div className="activity-overview">
        <header>
          <div>
            <h3>
              <Activity size={18} />
              {t("analytics.financialActivity")}
            </h3>
            <small>{range}</small>
          </div>
          <div>
            <bdi>{money(total)}</bdi>
            <small>{fa ? "مجموع درآمد و هزینه" : "Income + expenses"}</small>
          </div>
        </header>
        <div className="activity-legend">
          <span>{fa ? "جمع هفتگی" : "Weekly totals"}</span>
          <span className="inflow">{t("nav.income")}</span>
          <span className="outflow">{t("nav.expenses")}</span>
        </div>
        <div className="calendar-layout" dir="ltr">
          <div className="day-labels">
            {weekdays.map((name, i) => (
              <span key={i} style={{ gridRow: i + 2 }}>
                {name}
              </span>
            ))}
          </div>
          <div className="week-scroll" ref={track}>
            <div
              className="week-field"
              key={range}
              style={{
                gridTemplateColumns: `repeat(${weeks.length},minmax(19px,1fr))`,
              }}
              onMouseLeave={() => peek("")}
            >
              {day && (
                <div
                  aria-hidden
                  className="week-marker"
                  style={{ transform: `translateX(${day.col * 100}%)` }}
                />
              )}
              <div aria-hidden className="activity-scan" />
              {weeks.map((w, i) => (
                <div
                  className="pulse-week"
                  key={i}
                  style={{
                    gridColumn: i + 1,
                    animationDelay: (i / weeks.length) * 340 + "ms",
                  }}
                  title={`${w.first} – ${w.last} · ${t("nav.income")} ${money(w.income)} · ${t("nav.expenses")} ${money(w.expense)}`}
                >
                  <div>
                    <i
                      className="inflow"
                      style={{
                        minHeight: w.income ? 3 : 0,
                        height: (100 * w.income) / maxWeek + "%",
                      }}
                    />
                  </div>
                  <div>
                    <i
                      className="outflow"
                      style={{
                        minHeight: w.expense ? 3 : 0,
                        height: (100 * w.expense) / maxWeek + "%",
                      }}
                    />
                  </div>
                  <span>{w.label}</span>
                </div>
              ))}
              {days.map((d) => {
                const style = {
                  gridColumn: d.col + 1,
                  gridRow: d.row + 2,
                  animationDelay: (d.col / weeks.length) * 340 + "ms",
                };
                if (!d.entry)
                  return (
                    <span className="quiet-day" key={d.key} style={style} />
                  );
                const label = d.label + " · " + money(d.entry.total);
                return (
                  <button
                    className="active-day"
                    style={style}
                    key={d.key}
                    aria-label={label}
                    title={label}
                    aria-pressed={current === d}
                    data-lit={day === d}
                    onMouseEnter={() => peek(d.key)}
                    onMouseLeave={() => peek("")}
                    onClick={() => choose(d.key)}
                    onFocus={() => peek(d.key)}
                    onBlur={() => peek("")}
                  >
                    <i
                      style={{
                        opacity:
                          0.46 + 0.54 * Math.sqrt(d.entry.total / (peak || 1)),
                        scale:
                          0.68 + 0.32 * Math.sqrt(d.entry.total / (peak || 1)),
                      }}
                    />
                  </button>
                );
              })}
            </div>
          </div>
        </div>
        <footer>
          <span>
            {active.length} {fa ? "روز فعال" : "active days"}
          </span>
          <span>
            {fa ? "فعالیت روزانه" : "Daily activity"} <i /> <i /> <i /> <i />{" "}
            {money(peak)}
          </span>
        </footer>
      </div>
      {entry && day ? (
        <aside>
          <div className="day-controls">
            <select
              aria-label={fa ? "روز فعال" : "Active day"}
              value={day.key}
              onChange={(e) => choose(e.target.value)}
            >
              {active.map((d) => (
                <option value={d.key} key={d.key}>
                  {d.label}
                </option>
              ))}
            </select>
            <button
              aria-label={fa ? "روز فعال قبلی" : "Previous active day"}
              disabled={index <= 0}
              onClick={() => choose(active[index - 1]!.key)}
            >
              <ChevronLeft size={17} />
            </button>
            <button
              aria-label={fa ? "روز فعال بعدی" : "Next active day"}
              disabled={index === active.length - 1}
              onClick={() => choose(active[index + 1]!.key)}
            >
              <ChevronRight size={17} />
            </button>
          </div>
          <div aria-live="polite">
            <small>
              {fa ? "خالص روز" : "Daily net"} · {entry.transactionCount}{" "}
              {fa
                ? "تراکنش"
                : entry.transactionCount === 1
                  ? "transaction"
                  : "transactions"}
            </small>
            <strong
              key={day.key}
              className={net < 0 ? "outflow" : net > 0 ? "inflow" : ""}
            >
              <bdi>{money(net, true)}</bdi>
            </strong>
            <div className="day-meter" aria-hidden="true">
              <span key={day.key} />
              <i
                style={{
                  width: (100 * entry.income) / (entry.total || 1) + "%",
                }}
              />
              <i
                style={{
                  width: (100 * entry.expense) / (entry.total || 1) + "%",
                }}
              />
            </div>
            <div className="day-line">
              <ArrowDownLeft className="inflow" size={16} />
              {t("nav.income")}
              <bdi key={day.key}>{money(entry.income)}</bdi>
            </div>
            <div className="day-line">
              <ArrowUpRight className="outflow" size={16} />
              {t("nav.expenses")}
              <bdi key={day.key}>{money(entry.expense)}</bdi>
            </div>
          </div>
        </aside>
      ) : (
        <aside>
          <p>{t("analytics.emptyActivityBody")}</p>
        </aside>
      )}
    </section>
  );
}
