import { useState } from "react";
import { ChevronRight, CalendarDays } from "lucide-react";
import { goalFor, type Demo, type Goal } from "./demo";
import { Reading } from "./Motion";
import "./goals.css";

const states = ["At risk", "In progress", "Achieved"];
function state(g: Goal) {
  return (g.lower ? g.value <= g.target : g.value >= g.target)
    ? 2
    : (g.lower ? g.target / g.value : g.value / g.target) < 0.8
      ? 0
      : 1;
}
function format(g: Goal, n: number) {
  const amount = n.toLocaleString("en-US", { maximumFractionDigits: 4 });
  return g.unit === "$"
    ? "$" + amount
    : amount + (g.unit === "%" ? "%" : " units");
}
function date(g: Goal) {
  return new Date(g.due + "T00:00:00").toLocaleDateString("en-GB", {
    day: "numeric",
    month: "short",
    year: "numeric",
  });
}

export function GoalRow({
  goal: g,
  parent,
  edit,
}: {
  goal: Goal;
  parent?: Goal;
  edit: () => void;
}) {
  const status = state(g);
  const delta = Math.abs(g.value - g.target);
  const gap =
    g.unit === "%" ? Number(delta.toFixed(4)) + " pp" : format(g, delta);
  const fraction = g.value / Math.max(g.value, g.target);
  return (
    <button className="strategy-item" data-level={status} onClick={edit}>
      <span className="strategy-name">
        <strong>{g.name}</strong>
        <span className="strategy-state">{states[status]}</span>
        {parent && <small>Part of {parent.name}</small>}
      </span>
      <span className="goal-scale">
        <span>
          <b>{format(g, g.value)}</b>
          <span>
            {g.lower ? "Limit" : "Target"} {format(g, g.target)}
          </span>
        </span>
        <span className="scale-track" aria-hidden>
          <i style={{ transform: "scaleX(" + fraction + ")" }} />
          {g.value > g.target && (
            <em
              style={{
                left: (g.target / g.value) * 100 + "%",
                background: g.lower ? "var(--warning)" : "var(--green)",
              }}
            />
          )}
        </span>
        <span>
          {status === 2
            ? "Target reached"
            : g.lower
              ? gap + " over limit"
              : gap + " to go"}
          {!g.lower && (
            <b>{status === 2 ? 100 : Math.floor(fraction * 1000) / 10}%</b>
          )}
        </span>
      </span>
      <span className="strategy-date">
        <CalendarDays size={14} />
        <time dateTime={g.due}>{date(g)}</time>
      </span>
      <ChevronRight size={16} />
    </button>
  );
}

export function GoalBoard({
  goals,
  edit,
}: {
  goals: Goal[];
  edit: (i: number) => void;
}) {
  const [filter, pick] = useState(-1);
  const counts = states.map(
    (_, i) => goals.filter((g) => state(g) === i).length,
  );
  const visible = goals
    .map((goal, i) => ({ goal, i }))
    .filter(({ goal }) => filter === -1 || state(goal) === filter);
  const next = visible
    .filter(({ goal }) => state(goal) !== 2)
    .sort((a, b) => a.goal.due.localeCompare(b.goal.due))[0];
  return (
    <div className="strategy-board">
      <section className="strategy-summary">
        <h2>Goal status</h2>
        <button
          className="status-wheel"
          aria-label="Show all goals"
          aria-pressed={filter === -1}
          onClick={() => pick(-1)}
        >
          <svg viewBox="0 0 180 180" aria-hidden>
            <circle
              cx="90"
              cy="90"
              r="85"
              fill="none"
              stroke="currentColor"
              opacity=".45"
              strokeWidth="5"
              strokeDasharray="1 4.34"
            />
            <circle
              cx="90"
              cy="90"
              r="68"
              fill="none"
              stroke="var(--line)"
              strokeWidth="14"
            />
            {counts.map((count, i) => {
              const length = (count * 100) / goals.length;
              const start =
                (counts.slice(0, i).reduce((a, b) => a + b, 0) * 100) /
                goals.length;
              return (
                count > 0 && (
                  <circle
                    key={i}
                    data-level={i}
                    cx="90"
                    cy="90"
                    r="68"
                    pathLength="100"
                    strokeDasharray={Math.max(0.05, length - 0.85) + " 100"}
                    strokeDashoffset={-start}
                    transform="rotate(-90 90 90)"
                    strokeWidth="14"
                    fill="none"
                    stroke="var(--tone)"
                    opacity={filter === -1 || filter === i ? 1 : 0.18}
                  />
                )
              );
            })}
          </svg>
          <span>
            <Reading>{String(visible.length)}</Reading>
            {filter === -1 ? "Total goals" : states[filter]}
          </span>
        </button>
        <div className="strategy-filters">
          {states.map((s, i) => (
            <button
              key={s}
              data-level={i}
              aria-pressed={filter === i}
              onClick={() => pick(filter === i ? -1 : i)}
            >
              {s}
              <b>{counts[i]}</b>
            </button>
          ))}
        </div>
        {next && (
          <button className="next-due" onClick={() => edit(next.i)}>
            <small>Next deadline · {date(next.goal)}</small>
            <b>
              {next.goal.name} <ChevronRight size={14} />
            </b>
          </button>
        )}
      </section>
      <section className="strategy-list">
        <div className="between">
          <h2>{filter === -1 ? "All goals" : states[filter]}</h2>
          {filter !== -1 && (
            <button className="link" onClick={() => pick(-1)}>
              Show all
            </button>
          )}
        </div>
        <div key={filter}>
          {visible.map(({ goal, i }) => (
            <GoalRow
              key={i}
              goal={goal}
              parent={goals[goal.parent]}
              edit={() => edit(i)}
            />
          ))}
        </div>
        {!visible.length && <p>No goals in this view.</p>}
        <small>
          At risk means below 80% progress. “pp” means percentage points.
        </small>
      </section>
    </div>
  );
}

function quarter(due: string) {
  return "Q" + Math.ceil(Number(due.slice(5, 7)) / 3) + " " + due.slice(0, 4);
}

export function Roadmap({
  data,
  open,
}: {
  data: Demo;
  open: (name: string, index: number) => void;
}) {
  const [selected, select] = useState("");
  const ordered = data.goals
    .map((goal, i) => ({ goal, i }))
    .sort((a, b) => a.goal.due.localeCompare(b.goal.due));
  const quarters = Array.from(
    new Set(ordered.map(({ goal }) => quarter(goal.due))),
  );
  const period = quarters.includes(selected) ? selected : "";
  const visible = ordered.filter(
    ({ goal }) => !period || quarter(goal.due) === period,
  );
  const dates = Array.from(new Set(visible.map(({ goal }) => goal.due)));
  return (
    <section className="roadmap">
      <div className="between">
        <h2>Goal deadlines</h2>
        <button
          className="link"
          aria-pressed={!period}
          onClick={() => select("")}
        >
          All quarters · {ordered.length}
        </button>
      </div>
      <div
        className="quarter-strip"
        role="group"
        aria-label="Filter deadlines by quarter"
      >
        {quarters.map((q) => {
          const group = ordered.filter(({ goal }) => quarter(goal.due) === q);
          const risk = group.filter(({ goal }) => state(goal) === 0).length;
          return (
            <button
              key={q}
              aria-pressed={period === q}
              onClick={() => select(period === q ? "" : q)}
            >
              <b>{q}</b>
              <span className="milestones" aria-hidden>
                {group.map(({ goal, i }) => (
                  <i key={i} data-level={state(goal)} />
                ))}
              </span>
              <span>
                {group.length} {group.length === 1 ? "goal" : "goals"}{" "}
                {risk > 0 && <em> · {risk} at risk</em>}
              </span>
            </button>
          );
        })}
      </div>
      <div key={period} className="date-path">
        {dates.map((due) => {
          const group = visible.filter(({ goal }) => goal.due === due);
          return (
            <div className="due-group" key={due}>
              <time dateTime={due}>{date(group[0]!.goal)}</time>
              <div>
                {group.map(({ goal, i }) => {
                  const plans = data.plans
                    .map((plan, index) => ({ plan, index }))
                    .filter(({ plan }) => goalFor[plan.id] === i);
                  return (
                    <div className="due-goal" key={i}>
                      <GoalRow
                        goal={goal}
                        parent={data.goals[goal.parent]}
                        edit={() => open("Goal", i)}
                      />
                      {plans.length > 0 && (
                        <details>
                          <summary>
                            {plans.length} linked{" "}
                            {plans.length === 1 ? "plan" : "plans"}
                          </summary>
                          {plans.map(({ plan, index }) => (
                            <button
                              key={index}
                              className="link"
                              onClick={() => open("Action plan", index)}
                            >
                              {plan.name} · {plan.status}
                              <ChevronRight size={14} />
                            </button>
                          ))}
                        </details>
                      )}
                    </div>
                  );
                })}
              </div>
            </div>
          );
        })}
      </div>
    </section>
  );
}
