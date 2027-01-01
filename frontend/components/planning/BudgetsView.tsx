"use client";
import { useState } from "react";
import {
  ArrowDownLeft, ArrowUpRight, CalendarDays, ChevronDown, ChevronLeft, ChevronRight, CircleAlert,
  Info, ReceiptText, Wallet,
} from "lucide-react";
import { BudgetEnvelope } from "../../../design-system/BudgetEnvelope";
import { dayFraction } from "../../../design-system/planning-data";
import {
  Actions,
  AddAction,
  Metric,
  ProgressLine,
  clamp,
  type Labels,
} from "./Primitives";
import type { Budget, BudgetSnapshot, Period } from "./types";

function periodKey(period: Period) {
  return `${period.start_date}/${period.end_date}`;
}

export function BudgetPeriod({
  data, period, labels: l, onPeriod,
}: {
  data?: BudgetSnapshot;
  period?: Period;
  labels: Labels;
  onPeriod: (period: Period) => void;
}) {
  // Retain the focused control while the requested period loads, without
  // showing any figures from the previous snapshot.
  const current = data ?? period;
  if (!current) return null;
  const periods = data?.periods ?? [current];
  return (
    <label className="budget-period">
      <CalendarDays size={18} aria-hidden />
      <select
        aria-label={l.label("period")}
        value={periodKey(current)}
        onChange={(event) => {
          const next = periods.find((p) => periodKey(p) === event.target.value);
          if (next) onPeriod({ start_date: next.start_date, end_date: next.end_date });
        }}
      >
        {periods.map((p) => (
          <option key={periodKey(p)} value={periodKey(p)}>
            {l.date(p.start_date)} – {l.date(p.end_date)}
          </option>
        ))}
      </select>
    </label>
  );
}

function budgetState({ remaining, progress }: Pick<Budget, "remaining" | "progress">) {
  if (remaining.startsWith("-")) return "over";
  return Number(progress) >= 80 ? "near" : "onTrack";
}

function BudgetGauge({ summary, l }: { summary: BudgetSnapshot["summary"]; l: Labels }) {
  const progress = Number(summary.progress);
  const percent = l.percent(summary.progress);
  const state = budgetState(summary);
  return (
    <div className={percent.length > 7 ? "budget-gauge budget-gauge-long" : "budget-gauge"} data-state={state}>
      <svg viewBox="0 0 160 160" aria-hidden="true">
        <defs>
          <linearGradient id="budget-usage" x1="0" y1="0" x2="1" y2="1">
            <stop />
            <stop offset="1" />
          </linearGradient>
        </defs>
        <circle cx="80" cy="80" r="76" pathLength="100" strokeDasharray=".28 1.72" className="budget-ticks" />
        <circle cx="80" cy="80" r="65" className="budget-gauge-track" />
        {progress > 0 && (
          <circle
            cx="80" cy="80" r="65" pathLength="100"
            strokeDasharray={`${clamp(progress)} 100`}
            className="budget-gauge-value"
          />
        )}
      </svg>
      <strong dir="ltr">{percent}</strong>
      <span>{l.label(state)}</span>
    </div>
  );
}

const metrics = [
  ["allocated", "allocated", Wallet],
  ["spent", "budgetSpend", ReceiptText],
  ["actual_expenses", "actualExpenses", ArrowUpRight],
  ["income", "income", ArrowDownLeft],
] as const;

export function BudgetsView({
  data,
  labels: l,
  onCreate,
  onEdit,
  onDelete,
}: {
  data: BudgetSnapshot;
  labels: Labels;
  onCreate: () => void;
  onEdit: (item: Budget) => void;
  onDelete: (item: Budget) => void;
}) {
  const [selected, setSelected] = useState<string>();
  const budget =
    data.items.find((item) => item.id === selected) ?? data.items[0];
  const summary = data.summary;
  const selectedIndex = budget ? data.items.indexOf(budget) : -1;
  const allocationWidth = (item: Budget) => 100 * (Number(item.limit_amount) / Number(summary.allocated));
  const selectionCenter = budget
    ? data.items.slice(0, selectedIndex).reduce((offset, item) => offset + allocationWidth(item), 0) + allocationWidth(budget) / 2
    : 0;
  const selectedState = budget && budgetState(budget);
  const totals = metrics.map(([field, label, Icon]) => ({
    field, label, Icon, amount: l.money(summary[field]),
  }));
  const wide = totals.some(({ amount }) => amount.length > 13);
  const canCreate = data.can_write && data.accounts.length > 0;
  return (
    <>
      <section className="plan-panel budget-hero">
        <div className={budget ? "budget-hero-top" : "budget-hero-top budget-empty"}>
          <div className="budget-intro">
            {budget ? (
              <>
                <h2>{l.label("budgetRemaining")}</h2>
                <strong dir="ltr" className={`plan-hero-number ${budgetState(summary) === "over" ? "plan-negative" : ""}`}>
                  {l.money(summary.remaining)}
                </strong>
              </>
            ) : (
              <>
                <h2>{l.label("emptyBudgets")}</h2>
                {data.can_write && (
                  <p>{l.label(data.accounts.length ? "emptyBudgetsBody" : "noAccounts")}</p>
                )}
              </>
            )}
            {canCreate && <AddAction label={l.label("newBudget")} onClick={onCreate} />}
          </div>
          {budget ? (
            <div role="group" aria-label={l.label("consumption")} className="budget-instrument">
              <BudgetGauge summary={summary} l={l} />
              <span className="plan-subtle">{l.label("consumption")}</span>
            </div>
          ) : <BudgetEnvelope />}
        </div>
        <dl className={wide ? "budget-metrics budget-metrics-wide" : "budget-metrics"}>
          {totals.map(({ field, label, Icon, amount }) => (
            <div key={field} data-field={field}>
              <dt><Icon size={16} aria-hidden />{l.label(label)}</dt>
              <dd><bdi dir="ltr">{amount}</bdi></dd>
            </div>
          ))}
        </dl>
        <details className="budget-basis">
          <summary>
            <Info size={15} aria-hidden />
            {l.label("budgetCalculation")}
            <ChevronDown size={16} aria-hidden />
          </summary>
          <p className="plan-caption">{l.label("budgetBasis")}</p>
        </details>
      </section>
      {budget && (
        <section className="plan-panel budget-allocation-wrap">
          <div className="plan-section-head">
            <h2>{l.label("allocation")}</h2>
            <span>{l.label("allocated")} · <bdi>{l.money(summary.allocated)}</bdi></span>
          </div>
          <div className="budget-allocation-readout">
            <div className="budget-allocation-focus" aria-live="polite" aria-atomic="true">
              <div key={budget.id} className="budget-allocation-name">
                <span className="plan-subtle">{budget.category}</span>
                <h3>{budget.name}</h3>
                <bdi>{l.money(budget.limit_amount)}</bdi>
              </div>
              <strong className="budget-allocation-share"><bdi>{l.percent(budget.allocation)}</bdi></strong>
            </div>
            <div className="budget-allocation-nav">
              <button type="button" aria-label={l.label("previousCategory")} disabled={data.items[0]?.id === budget.id}
                onClick={() => setSelected(data.items[selectedIndex - 1]?.id)}>
                <ChevronLeft aria-hidden size={20} />
              </button>
              <button type="button" aria-label={l.label("nextCategory")} disabled={data.items[data.items.length - 1]?.id === budget.id}
                onClick={() => setSelected(data.items[selectedIndex + 1]?.id)}>
                <ChevronRight aria-hidden size={20} />
              </button>
            </div>
          </div>
          <div className="budget-allocation" role="group" aria-label={l.label("allocation")}>
            {data.items.map((item) => (
              <button type="button" key={item.id} className="budget-allocation-segment" data-chosen={budget.id === item.id}
                style={{ flexGrow: allocationWidth(item) }}
                aria-label={`${item.name} · ${l.percent(item.allocation)} · ${l.money(item.limit_amount)}`}
                aria-pressed={budget.id === item.id}
                title={`${item.name} · ${l.percent(item.allocation)}`}
                onClick={() => setSelected(item.id)}>
                <span className="budget-allocation-fill" aria-hidden="true" />
              </button>
            ))}
            <span className="budget-allocation-cursor" style={{ insetInlineStart: `${selectionCenter}%` }} aria-hidden="true" />
          </div>
          <div className="budget-allocation-caption plan-subtle">
            <span>{l.percent("0")}</span>
            <span>{l.percent("100")}</span>
          </div>
        </section>
      )}
      {budget && (
        <div className="plan-split budget-category-workspace">
          <section className="plan-panel budget-category-panel">
            <div className="plan-section-head">
              <h2>{l.label("categories")}</h2>
              <span>{data.items.length}</span>
            </div>
            <div className="plan-list budget-category-list">
              {data.items.map((item) => {
                const state = budgetState(item);
                return (
                  <button
                    key={item.id}
                    data-state={state}
                    className={`plan-record budget-record ${budget.id === item.id ? "chosen" : ""}`}
                    onClick={() => setSelected(item.id)}
                    aria-pressed={budget.id === item.id}
                  >
                    <div className="budget-category-heading">
                      <span className="budget-category-indicator" aria-hidden="true" />
                      <span className="budget-category-title">
                        <b>{item.name}</b>
                        <small>{item.category}</small>
                      </span>
                      <span className="budget-category-share"><bdi>{l.percent(item.allocation)}</bdi></span>
                    </div>
                    <div className="budget-category-meter" aria-hidden="true">
                      <span style={{ width: `${clamp(Number(item.allocation))}%` }} />
                    </div>
                    <div className="budget-category-values">
                      <span><small>{l.label("limit")}</small><bdi>{l.money(item.limit_amount)}</bdi></span>
                      <span><small>{l.label("spent")}</small><bdi>{l.money(item.spent)}</bdi></span>
                    </div>
                    <div className="budget-category-progress">
                      <span className="plan-subtle">{l.label("consumption")} · <bdi>{l.percent(item.progress)}</bdi></span>
                      <span className={state === "over" ? "plan-negative" : "plan-subtle"}>{l.label(state)}</span>
                    </div>
                    <ProgressLine value={item.progress} danger={state === "over"} />
                  </button>
                );
              })}
            </div>
          </section>
          <section key={budget.id} className="plan-panel budget-detail" data-state={selectedState} aria-live="polite">
            <div className="plan-section-head">
              <h2>{budget.name}</h2>
            </div>
            <Metric
              label={l.label("remaining")}
              value={l.money(budget.remaining)}
              danger={selectedState === "over"}
            />
            <div className="plan-metrics">
              <Metric
                label={l.label("limit")}
                value={l.money(budget.limit_amount)}
              />
              <Metric
                label={l.label("progress")}
                value={l.percent(budget.progress)}
              />
            </div>
            {selectedState && selectedState !== "onTrack" && (
              <p className="plan-alert">
                <CircleAlert size={18} />
                {l.label(selectedState)}
              </p>
            )}
            {data.can_write && (
              <Actions
                labels={l}
                onEdit={() => onEdit(budget)}
                onDelete={() => onDelete(budget)}
              />
            )}
          </section>
        </div>
      )}
      {data.items.length > 0 && (
        <section className="plan-panel">
          <div className="plan-section-head">
            <h2>{l.label("performance")}</h2>
            <span>
              {l.date(data.start_date)} – {l.date(data.end_date)}
            </span>
          </div>
          <BudgetTrend key={periodKey(data)} data={data} l={l} />
        </section>
      )}
    </>
  );
}

function BudgetTrend({ data, l }: { data: BudgetSnapshot; l: Labels }) {
  const [selectedDay, setSelectedDay] = useState<string>();
  const selectedIndex = data.series.findIndex((point) => point.date === selectedDay);
  const dayIndex = selectedIndex >= 0 ? selectedIndex : Math.max(0, data.series.length - 1);
  const selectedPoint = data.series[dayIndex];
  const limit = Number(data.summary.allocated);
  const series = data.series.map((p) => Number(p.spent));
  const low = Math.min(0, ...series),
    high = Math.max(1, limit, ...series);
  const y = (v: number) => 126 - ((v - low) / (high - low)) * 112;
  const x = (date: string) => 12 + dayFraction(date, data.start_date, data.end_date) * 616;
  const points = data.series
    .map((p) => `${x(p.date)},${y(Number(p.spent))}`)
    .join(" ");
  return (
    <>
      <div className="plan-chart-legend">
        <span>
          <i className="legend-dashed" />
          {l.label("planned")} · {l.money(data.summary.allocated)}
        </span>
        <span>
          <i />
          {l.label("actual")} · {l.money(data.summary.spent)}
        </span>
      </div>
      {selectedPoint ? (
        <div className="budget-day-readout">
          <Metric label={l.label("actualAsOf")} value={l.money(selectedPoint.spent)} />
          <span className="plan-subtle">{l.date(selectedPoint.date)}</span>
        </div>
      ) : <p className="plan-caption">{l.label("noPostedDays")}</p>}
      <svg
        className="plan-trend"
        viewBox="0 0 640 140"
        role="img"
        aria-label={`${l.label("performance")}: ${l.money(data.summary.spent)} / ${l.money(data.summary.allocated)}`}
        preserveAspectRatio="none"
      >
        {[14, 42, 70, 98, 126].map((n) => (
          <line
            key={n}
            x1="12"
            x2="628"
            y1={n}
            y2={n}
            className="plan-chart-grid"
          />
        ))}
        <line
          x1="12"
          x2="628"
          y1={y(limit)}
          y2={y(limit)}
          className="plan-chart-limit"
        />
        {points && selectedPoint && (
          <>
            <polyline points={points} className="plan-actual-line" />
            <line x1={x(selectedPoint.date)} x2={x(selectedPoint.date)} y1="14" y2="126" className="plan-chart-cursor" />
            <circle cx={x(selectedPoint.date)} cy={y(Number(selectedPoint.spent))} r="4" className="plan-line-point" />
          </>
        )}
      </svg>
      {data.series.length > 1 && selectedPoint && (
        <label className="plan-timeline-control">
          <span>{l.label("selectDay")}</span>
          <input type="range" min={0} max={data.series.length - 1} step={1} value={dayIndex}
            dir="ltr" aria-valuetext={`${l.date(selectedPoint.date)} · ${l.money(selectedPoint.spent)}`}
            onChange={(event) => setSelectedDay(data.series[Number(event.target.value)]?.date)} />
        </label>
      )}
      <div className="plan-record-top plan-subtle" dir="ltr">
        <span dir="auto">{l.date(data.start_date)}</span>
        <span dir="auto">{l.date(data.end_date)}</span>
      </div>
    </>
  );
}
