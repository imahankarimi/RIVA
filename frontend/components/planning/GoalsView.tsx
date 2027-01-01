"use client";
import { useState } from "react";
import { Flag, Plus, Minus, Check, Trash2, Target, Wallet, CircleCheck, Info } from "lucide-react";
import { chartPercent, dayFraction, goalHistoryPoints } from "../../../design-system/planning-data";
import { GoalSummit } from "../../../design-system/GoalSummit";
import { useI18n } from "@/lib/i18n";
import { Button } from "@/components/ui/Button";
import {
  Actions,
  AddAction,
  EmptyPlan,
  Metric,
  clamp,
  type Labels,
} from "./Primitives";
import type { Goal, GoalEvent, GoalSnapshot } from "./types";

export function GoalsView({
  data,
  labels: l,
  onCreate,
  onEdit,
  onDelete,
  onActivity,
  onDeleteEvent,
}: {
  data: GoalSnapshot;
  labels: Labels;
  onCreate: () => void;
  onEdit: (item: Goal) => void;
  onDelete: (item: Goal) => void;
  onActivity: (item: Goal, mode: "contribute" | "withdraw") => void;
  onDeleteEvent: (item: Goal, event: GoalEvent) => void;
}) {
  const { locale } = useI18n();
  const count = new Intl.NumberFormat(locale);
  const empty = data.items.length === 0;
  const [selected, setSelected] = useState<string>();
  const [filter, setFilter] = useState("all");
  const items = data.items.filter(
    (g) =>
      filter === "all" ||
      (filter === "complete" ? g.complete : !g.complete && g.status === filter),
  );
  const goal = items.find((g) => g.id === selected) ?? items[0];
  const create = data.can_write && (
    <AddAction label={l.label("newGoal")} onClick={onCreate} />
  );
  return (
    <>
      <section className="plan-goals-summary">
        {empty && (
          <div className="goal-welcome">
            <GoalSummit />
            <div className="goal-copy">
              <h2>{l.label(data.can_write ? "emptyGoals" : "noGoals")}</h2>
              {data.can_write && <p>{l.label("emptyGoalsBody")}</p>}
              {create}
            </div>
          </div>
        )}
        <div className="goal-totals">
          <div className="goal-total">
            <Wallet aria-hidden size={18} />
            <Metric label={l.label("goalTotal")} value={l.money(data.summary.saved)} />
          </div>
          <div className="goal-total">
            <Target aria-hidden size={18} />
            <Metric label={l.label("targetTotal")} value={l.money(data.summary.target)} />
          </div>
          <div className="goal-total">
            <CircleCheck aria-hidden size={18} />
            <Metric label={l.label("complete")} value={empty
              ? count.format(data.summary.completed)
              : `${count.format(data.summary.completed)} / ${count.format(data.items.length)}`} />
          </div>
          {!empty && create}
        </div>
        {empty && <p className="goal-note"><Info size={16} aria-hidden />{l.label("manualGoal")}</p>}
      </section>
      {!empty && (
        <div className="goal-workspace">
          <aside className="plan-panel goal-index">
            <div className="plan-section-head">
              <h2>
                {l.label("all")} · {count.format(data.items.length)}
              </h2>
              <select
                aria-label={l.label("status")}
                value={filter}
                onChange={(e) => setFilter(e.target.value)}
              >
                {["all", "active", "paused", "complete"].map((key) => (
                  <option key={key} value={key}>
                    {l.label(key)}
                  </option>
                ))}
              </select>
            </div>
            <div className="plan-list">
              {items.map((item) => (
                <button
                  className={`plan-record goal-record ${goal?.id === item.id ? "chosen" : ""}`}
                  key={item.id}
                  onClick={() => setSelected(item.id)}
                  aria-pressed={goal?.id === item.id}
                >
                  <span className="goal-mini-ring">
                    <svg viewBox="0 0 44 44" aria-hidden>
                      <circle cx="22" cy="22" r="17" />
                      <circle
                        cx="22"
                        cy="22"
                        r="17"
                        pathLength="100"
                        strokeDasharray={`${clamp(Number(item.progress))} 100`}
                      />
                    </svg>
                    {item.complete ? <Check size={17} /> : <Flag size={14} />}
                  </span>
                  <span>
                    <b>{item.name}</b>
                    <small>
                      {l.label(item.category)} · {l.percent(item.progress)}
                    </small>
                  </span>
                </button>
              ))}
            </div>
          </aside>
          {goal ? (
            <div className="goal-detail" key={goal.id}>
              <section className="plan-panel goal-hero">
                <div className="plan-section-head">
                  <div>
                    <h2>{goal.name}</h2>
                    <p>{goal.description}</p>
                  </div>
                  <span className="plan-tag">
                    {l.label(goal.complete ? "complete" : goal.status)}
                  </span>
                </div>
                <strong className="plan-hero-number">
                  {l.money(goal.balance)}
                </strong>
                <span className="plan-subtle">
                  {l.label("goalTotal")} · {l.percent(goal.progress)}
                </span>
                <GoalJourney goal={goal} l={l} />
                <GoalHistory goal={goal} asOf={data.as_of} l={l} />
                <div className="plan-metrics">
                  <Metric
                    label={l.label("opening")}
                    value={l.money(goal.starting_amount)}
                  />
                  <Metric
                    label={l.label("target")}
                    value={l.money(goal.target_amount)}
                  />
                  <Metric
                    label={l.label("remaining")}
                    value={l.money(goal.remaining)}
                  />
                </div>
                <div className="plan-metrics">
                  <Metric
                    label={l.label("targetDate")}
                    value={goal.target_date ? l.date(goal.target_date) : "—"}
                  />
                  {!goal.complete && goal.required_per_day !== null && (
                    <Metric
                      label={l.label("perDay")}
                      value={l.money(goal.required_per_day)}
                    />
                  )}
                </div>
                {!goal.complete &&
                  goal.target_date &&
                  goal.target_date <= data.as_of && (
                    <p className="plan-warning">{l.label(goal.target_date === data.as_of ? "dueTodayGoal" : "overdueGoal")}</p>
                  )}
                {data.can_write && (
                  <div className="plan-actions">
                    <Button onClick={() => onActivity(goal, "contribute")}>
                      <Plus size={16} />
                      {l.label("contribute")}
                    </Button>
                    <Button
                      variant="outline"
                      onClick={() => onActivity(goal, "withdraw")}
                      disabled={Number(goal.balance) <= 0}
                    >
                      <Minus size={16} />
                      {l.label("withdraw")}
                    </Button>
                  </div>
                )}
              </section>
              <section className="plan-panel">
                <div className="plan-section-head">
                  <h2>{l.label("activity")}</h2>
                  <span className="plan-tag">{l.label("manual")}</span>
                </div>
                <p className="plan-caption">{l.label("manualGoal")}</p>
                {goal.events.length ? (
                  <div className="plan-history">
                    {[...goal.events].reverse().map((e) => (
                      <div key={e.id} className="plan-history-row">
                        <span>
                          <b>{l.date(e.date)}</b>
                          <small>
                            {e.note ||
                              l.label(
                                Number(e.amount) > 0
                                  ? "contribute"
                                  : "withdraw",
                              )}
                          </small>
                        </span>
                        <strong
                          className={
                            Number(e.amount) < 0
                              ? "plan-negative"
                              : "plan-positive"
                          }
                        >
                          {l.money(e.amount)}
                        </strong>
                        {data.can_write && (
                          <button
                            className="plan-icon-button"
                            aria-label={l.label("deleteEvent")}
                            onClick={() => onDeleteEvent(goal, e)}
                          >
                            <Trash2 size={16} />
                          </button>
                        )}
                      </div>
                    ))}
                  </div>
                ) : (
                  <p className="plan-caption">{l.label("noActivity")}</p>
                )}
                {data.can_write && (
                  <Actions
                    labels={l}
                    onEdit={() => onEdit(goal)}
                    onDelete={() => onDelete(goal)}
                  />
                )}
              </section>
            </div>
          ) : (
            <EmptyPlan title={l.label("noMatchingPlans")} body={l.label("filterHint")}
              action={<Button variant="outline" onClick={() => setFilter("all")}>{l.label("all")}</Button>} />
          )}
        </div>
      )}
    </>
  );
}

function GoalJourney({ goal, l }: { goal: Goal; l: Labels }) {
  const progress = clamp(Number(goal.progress));
  const milestones = goal.milestone_details;
  return (
    <div className="goal-journey">
      <div className="plan-section-head">
        <h3>{l.label("journey")}</h3>
        <span>{l.date(goal.start_date)}</span>
      </div>
      <div className="goal-path" aria-hidden>
        <div className="goal-path-fill" style={{ width: `${progress}%` }} />
        <i
          className="goal-position"
          style={{ insetInlineStart: `${progress}%` }}
        />
        {milestones.map((m) => (
          <i
            key={m.amount}
            className={`goal-milestone ${m.reached_on ? "reached" : ""}`}
            style={{
              insetInlineStart: `${chartPercent(m.amount, goal.target_amount)}%`,
            }}
          />
        ))}
      </div>
      <div className="plan-record-top plan-subtle">
        <span>{l.percent("0")}</span>
        <span>{l.percent("100")}</span>
      </div>
      <div className="goal-milestones">
        {milestones.map((m) => (
          <span key={m.amount} className={m.reached_on ? "reached" : ""}>
            {m.reached_on ? <Check size={14} /> : <Flag size={14} />}
            <span>
              {l.money(m.amount)}
              <small>
                {m.reached_on
                  ? l.date(m.reached_on)
                  : l.label("upcomingMilestone")}
              </small>
            </span>
          </span>
        ))}
      </div>
    </div>
  );
}


/** A recorded-balance timeline, not a projection: the opening amount and daily
 * net changes are the same history the server uses to validate withdrawals. */
function GoalHistory({ goal, asOf, l }: { goal: Goal; asOf: string; l: Labels }) {
  const points = goalHistoryPoints(goal, asOf);
  const [selected, setSelected] = useState("current");
  const point = points.find((entry) => entry.key === selected) ?? points[points.length - 1];
  if (!point || !goal.events.length) return null;
  const highest = points.reduce((max, entry) => Math.max(max, Number(entry.balance)), Math.max(1, Number(goal.target_amount)));
  const x = (date: string) => 12 + dayFraction(date, goal.start_date, asOf) * 296;
  const y = (value: string) => 112 - (Number(value) / highest) * 100;
  let path = `M${x(goal.start_date)} ${y(goal.starting_amount)}`;
  for (const entry of points.slice(1)) path += ` H${x(entry.date)} V${y(entry.balance)}`;
  const describe = (entry: typeof point) => `${l.date(entry.date)} · ${l.label(entry.kind === "opening" ? "opening" : entry.kind === "current" ? "today" : "dailyNetChange")}`;
  return (
    <div className="goal-history-instrument">
      <div className="plan-section-head">
        <h3>{l.label("recordedProgress")}</h3>
        <span>{l.label("manual")}</span>
      </div>
      <svg viewBox="0 0 320 124" className="goal-history-plot" role="img"
        aria-label={`${l.label("opening")}: ${l.money(goal.starting_amount)} · ${l.label("goalTotal")}: ${l.money(goal.balance)}`}>
        <line x1="12" x2="308" y1={y(goal.target_amount)} y2={y(goal.target_amount)} className="plan-chart-limit" />
        <path d={`${path} L${x(asOf)} 112 L12 112 Z`} className="goal-history-area" />
        <path d={path} className="goal-history-line" />
        <line x1={x(point.date)} x2={x(point.date)} y1="12" y2="112" className="plan-chart-cursor" />
        <circle cx={x(point.date)} cy={y(point.balance)} r="5" className="plan-line-point" />
      </svg>
      <div className="plan-record-top plan-subtle" dir="ltr"><span dir="auto">{l.date(goal.start_date)}</span><span dir="auto">{l.date(asOf)}</span></div>
      <div className="goal-history-controls">
        <label className="plan-timeline-control">
          <span>{l.label("selectRecordedDate")}</span>
          <select value={point.key} onChange={(e) => setSelected(e.target.value)}>
            {points.map((entry) => <option key={entry.key} value={entry.key}>{describe(entry)}</option>)}
          </select>
        </label>
        <Metric label={l.label("recordedBalance")} value={l.money(point.balance)} />
        {point.change !== undefined && <Metric label={l.label("dailyNetChange")} value={l.money(point.change)} danger={Number(point.change) < 0} />}
      </div>
    </div>
  );
}
