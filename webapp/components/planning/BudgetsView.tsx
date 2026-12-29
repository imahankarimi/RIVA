"use client";
import { useState } from "react";
import { ArrowUpRight, CircleAlert } from "lucide-react";
import {
  Actions,
  AddAction,
  EmptyPlan,
  Metric,
  ProgressLine,
  clamp,
  type Labels,
} from "./Primitives";
import type { Budget, BudgetSnapshot, Period } from "./types";

export function BudgetsView({
  data,
  labels: l,
  onPeriod,
  onCreate,
  onEdit,
  onDelete,
}: {
  data: BudgetSnapshot;
  labels: Labels;
  onPeriod: (period: Period) => void;
  onCreate: () => void;
  onEdit: (item: Budget) => void;
  onDelete: (item: Budget) => void;
}) {
  const [selected, setSelected] = useState<string>();
  const budget =
    data.items.find((item) => item.id === selected) ?? data.items[0];
  const summary = data.summary;
  const periodKey = `${data.start_date}/${data.end_date}`;
  const canCreate = data.can_write && data.accounts.length > 0;
  const value = Number(summary.progress);
  return (
    <>
      <div className="plan-toolbar">
        <label>
          {l.label("period")}
          <select
            value={periodKey}
            onChange={(event) => {
              const [start_date, end_date] = event.target.value.split("/");
              if (start_date && end_date) onPeriod({ start_date, end_date });
            }}
          >
            {data.periods.map((p) => (
              <option
                key={`${p.start_date}/${p.end_date}`}
                value={`${p.start_date}/${p.end_date}`}
              >
                {l.date(p.start_date)} – {l.date(p.end_date)}
              </option>
            ))}
          </select>
        </label>
        {canCreate && (
          <AddAction label={l.label("newBudget")} onClick={onCreate} />
        )}
      </div>
      <section className="plan-panel budget-hero">
        <div className="budget-hero-top">
          <div>
            <h2>{l.label("consumption")}</h2>
            <strong
              className={`plan-hero-number ${Number(summary.remaining) < 0 ? "plan-negative" : ""}`}
            >
              {l.money(summary.remaining)}
            </strong>
            <span className="plan-subtle">{l.label("remaining")}</span>
          </div>
          <div className={`budget-gauge ${value > 100 ? "plan-negative" : ""}`}>
            <svg viewBox="0 0 120 120" aria-hidden="true">
              <circle cx="60" cy="60" r="48" className="budget-gauge-track" />
              <circle
                cx="60"
                cy="60"
                r="48"
                pathLength="100"
                strokeDasharray={`${clamp(value)} 100`}
                className="budget-gauge-value"
              />
            </svg>
            <strong>{l.percent(summary.progress)}</strong>
          </div>
        </div>
        <div className="plan-metrics">
          <Metric
            label={l.label("allocated")}
            value={l.money(summary.allocated)}
          />
          <Metric label={l.label("spent")} value={l.money(summary.spent)} />
          <Metric
            label={l.label("actualExpenses")}
            value={l.money(summary.actual_expenses)}
          />
          <Metric label={l.label("income")} value={l.money(summary.income)} />
        </div>
        {data.items.length > 0 && (
          <div className="budget-allocation" aria-label={l.label("allocation")}>
            {data.items.map((item, index) => (
              <button
                key={item.id}
                className={budget?.id === item.id ? "chosen" : ""}
                style={{
                  flexGrow: Number(item.allocation),
                  opacity: 1 - (index % 4) * 0.15,
                }}
                onClick={() => setSelected(item.id)}
                aria-label={`${item.name}: ${l.percent(item.allocation)}`}
                title={`${item.name} · ${l.percent(item.allocation)}`}
                aria-pressed={budget?.id === item.id}
              />
            ))}
          </div>
        )}
        <p className="plan-caption">{l.label("budgetBasis")}</p>
      </section>
      {!budget ? (
        <EmptyPlan
          title={l.label("emptyBudgets")}
          body={
            data.accounts.length
              ? l.label("emptyBudgetsBody")
              : l.label("noAccounts")
          }
          action={
            canCreate && (
              <AddAction label={l.label("newBudget")} onClick={onCreate} />
            )
          }
        />
      ) : (
        <div className="plan-split">
          <section className="plan-panel">
            <div className="plan-section-head">
              <h2>{l.label("categories")}</h2>
              <span>{data.items.length}</span>
            </div>
            <div className="plan-list">
              {data.items.map((item) => {
                const progress = Number(item.progress);
                return (
                  <button
                    key={item.id}
                    className={`plan-record budget-record ${budget?.id === item.id ? "chosen" : ""}`}
                    onClick={() => setSelected(item.id)}
                    aria-pressed={budget?.id === item.id}
                  >
                    <div className="plan-record-top">
                      <span>
                        <b>{item.name}</b>
                        <small>{item.category}</small>
                      </span>
                      <strong>{l.money(item.spent)}</strong>
                    </div>
                    <ProgressLine
                      value={item.progress}
                      danger={progress > 100}
                    />
                    <div className="plan-record-top plan-subtle">
                      <span>
                        {l.percent(item.allocation)} ·{" "}
                        {l.money(item.limit_amount)}
                      </span>
                      <span
                        className={
                          progress > 100
                            ? "plan-negative"
                            : progress >= 80
                              ? "plan-warning"
                              : ""
                        }
                      >
                        {progress > 100
                          ? l.label("over")
                          : progress >= 80
                            ? l.label("near")
                            : l.label("onTrack")}
                      </span>
                    </div>
                  </button>
                );
              })}
            </div>
          </section>
          <section className="plan-panel budget-detail">
            <div className="plan-section-head">
              <h2>{budget.name}</h2>
              <ArrowUpRight size={20} aria-hidden />
            </div>
            <Metric
              label={l.label("remaining")}
              value={l.money(budget.remaining)}
              danger={Number(budget.remaining) < 0}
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
            {Number(budget.progress) >= 80 && (
              <p className="plan-alert">
                <CircleAlert size={18} />
                {l.label(Number(budget.progress) > 100 ? "over" : "near")}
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
          <BudgetTrend data={data} l={l} />
        </section>
      )}
    </>
  );
}

function BudgetTrend({ data, l }: { data: BudgetSnapshot; l: Labels }) {
  const limit = Number(data.summary.allocated);
  const series = data.series.map((p) => Number(p.spent));
  const low = Math.min(0, ...series),
    high = Math.max(1, limit, ...series);
  const y = (v: number) => 126 - ((v - low) / (high - low)) * 112;
  const days = Math.max(
    1,
    (Date.parse(data.end_date) - Date.parse(data.start_date)) / 86400000,
  );
  const points = data.series
    .map((p, index) => `${12 + (index / days) * 616},${y(Number(p.spent))}`)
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
        {points && (
          <>
            <polyline points={points} className="plan-actual-line" />
            <circle
              cx={12 + ((data.series.length - 1) / days) * 616}
              cy={y(series[series.length - 1] ?? 0)}
              r="4"
              className="plan-line-point"
            />
          </>
        )}
      </svg>
      <div className="plan-record-top plan-subtle">
        <span>{l.date(data.start_date)}</span>
        <span>{l.date(data.end_date)}</span>
      </div>
    </>
  );
}
