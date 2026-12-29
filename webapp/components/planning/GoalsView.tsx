"use client";
import { useState } from "react";
import { Flag, Plus, Minus, Check, Trash2 } from "lucide-react";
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
        <div>
          <h2>{l.label("goalTotal")}</h2>
          <strong className="plan-hero-number">
            {l.money(data.summary.saved)}
          </strong>
        </div>
        <div className="plan-metrics">
          <Metric
            label={l.label("targetTotal")}
            value={l.money(data.summary.target)}
          />
          <Metric
            label={l.label("complete")}
            value={`${data.summary.completed} / ${data.items.length}`}
          />
        </div>
        {create}
      </section>
      {!data.items.length ? (
        <EmptyPlan
          title={l.label("emptyGoals")}
          body={l.label("emptyGoalsBody")}
          action={create}
        />
      ) : (
        <div className="goal-workspace">
          <aside className="plan-panel goal-index">
            <div className="plan-section-head">
              <h2>
                {l.label("all")} · {data.items.length}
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
                  goal.target_date < data.as_of && (
                    <p className="plan-warning">{l.label("overdueGoal")}</p>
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
            <EmptyPlan title={l.label("noActivity")} body="" />
          )}
        </div>
      )}
    </>
  );
}

function GoalJourney({ goal, l }: { goal: Goal; l: Labels }) {
  const progress = clamp(Number(goal.progress));
  const target = Number(goal.target_amount);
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
              insetInlineStart: `${(Number(m.amount) / target) * 100}%`,
            }}
          />
        ))}
      </div>
      <div className="plan-record-top plan-subtle">
        <span>0%</span>
        <span>100%</span>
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
