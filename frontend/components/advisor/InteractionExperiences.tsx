"use client";

import { useState, useRef, type FormEvent, type ReactNode } from "react";
import {
  ArrowDownRight,
  ArrowRight,
  CalendarDays,
  CheckCircle2,
  CircleDot,
  ClipboardCheck,
  FileSearch,
  Flag,
  Layers,
  ShieldCheck,
  Target,
} from "lucide-react";
import { useI18n } from "@/lib/i18n";
import { DraftForm } from "./workspace";
import {
  findings,
  goalFor,
  history,
  metrics,
  fmt,
  plan,
  type Demo,
  type Goal,
} from "./demo";
import { executionReadout, formatGoal, goalReadout } from "./interaction-model";
import "./interaction-experiences.css";

const stageIcons = [FileSearch, ClipboardCheck, Target] as const;
const displayDate = (date: string) => {
  const d = new Date(date + "T00:00:00");
  return Number.isNaN(d.getTime())
    ? "Date unavailable"
    : d.toLocaleDateString("en-GB", {
        day: "numeric",
        month: "short",
        year: "numeric",
      });
};

export function PlanCreation({
  draft,
  initialIndex,
  initialName,
  requiresApproval,
  goals,
  onSubmit,
}: {
  draft: string;
  initialIndex: number;
  initialName?: string;
  requiresApproval: boolean;
  goals: Goal[];
  onSubmit: (event: FormEvent<HTMLFormElement>) => void;
}) {
  const safeIndex =
    Number.isInteger(initialIndex) && findings[initialIndex] ? initialIndex : 0;
  const [linked, select] = useState(safeIndex);
  const [name, rename] = useState(initialName ?? "");
  const sync = (data: FormData) => {
    const id = Number(data.get("id"));
    if (Number.isInteger(id) && findings[id]) select(id);
    const value = data.get("name");
    if (typeof value === "string") rename(value);
  };
  const finding = findings[linked]!;
  const preview = plan(name, linked);
  const target = goals[goalFor[linked] ?? -1];
  const { t, dir } = useI18n();
  const [review, setReview] = useState(false);
  const heading = useRef<HTMLHeadingElement>(null);
  function step(next: boolean) {
    setReview(next);
    requestAnimationFrame(() => {
      heading.current?.closest("dialog")?.scrollTo(0, 0);
      heading.current?.focus({ preventScroll: true });
    });
  }
  return (
    <DraftForm
      dir={dir}
      draft={draft}
      className="advisor-plan-composer"
      onDraftRestored={sync}
      onChange={(event) => sync(new FormData(event.currentTarget))}
      onSubmit={(event) => {
        if (!review) {
          event.preventDefault();
          step(true);
          return;
        }
        onSubmit(event);
      }}
    >
      <div className="interaction-intro">
        <span className="interaction-kicker">
          <Flag size={16} /> {t("overlay.planDemo")}
        </span>
        <h2 tabIndex={-1} ref={heading}>
          {t(review ? "overlay.review" : "overlay.define")}
        </h2>
        <div className="ap-steps" aria-hidden>
          <i />
          <i data-active={review} />
        </div>
      </div>
      <div className="plan-composer-grid">
        <div className="plan-composer-fields">
          <div hidden={review}>
            <label>
              {t("overlay.planName")}
              <textarea
                name="name"
                rows={2}
                required
                defaultValue={initialName}
              />
            </label>
            <label>
              {t("overlay.insight")}
              <select name="id" required defaultValue={safeIndex}>
                {findings.map((x, i) => (
                  <option key={i} value={i}>
                    {x[1]}
                  </option>
                ))}
              </select>
            </label>
          </div>
          {review && (
            <div className="ap-title">
              <span>{t("overlay.planName")}</span>
              <strong dir="auto">{name}</strong>
            </div>
          )}
          <div className="interaction-evidence" key={linked}>
            <span className="interaction-kicker">
              <Layers size={15} /> {t("overlay.evidence")} · {finding[0]}
            </span>
            <strong dir="auto">{finding[1]}</strong>
            <p dir="auto">{finding[2]}</p>
            {target && (
              <span className="interaction-linked">
                <Target size={15} /> <bdi>{target.name}</bdi>
              </span>
            )}
          </div>
        </div>
        <div className="plan-composer-preview">
          <h3>
            {t("overlay.proposed")} · {preview.tasks.length}
          </h3>
          <ol
            className="plan-preview-timeline"
            key={linked + String(review)}
            aria-label={t("overlay.proposed")}
          >
            {preview.tasks.map((task, i) => {
              const Icon = stageIcons[i] ?? FileSearch;
              return (
                <li key={i}>
                  <span className="timeline-marker">
                    <Icon size={18} />
                  </span>
                  <div>
                    <span className="interaction-kicker">
                      {t("overlay.stage" + i)}
                    </span>
                    <strong dir="auto">{task.title}</strong>
                    <span className="timeline-meta">
                      {task.owner} · {displayDate(task.due)}
                    </span>
                  </div>
                </li>
              );
            })}
          </ol>
          {review && (
            <div className="approval-note">
              <ShieldCheck size={18} />
              <div>
                <strong>
                  {t(requiresApproval ? "overlay.approval" : "overlay.ready")}
                </strong>
                <p>
                  {t(
                    requiresApproval ? "overlay.pending" : "overlay.immediate",
                  )}
                </p>
              </div>
            </div>
          )}
        </div>
      </div>
      <footer className="interaction-submit">
        {review && (
          <button type="button" className="control" onClick={() => step(false)}>
            {t("overlay.back")}
          </button>
        )}
        {review ? (
          <button key="create" className="primary" type="submit">
            <ClipboardCheck size={17} />
            {t("overlay.createPlan")}
          </button>
        ) : (
          <button
            key="review"
            className="primary"
            type="button"
            onClick={(event) => {
              event.preventDefault();
              if (event.currentTarget.form?.reportValidity()) step(true);
            }}
          >
            {t("overlay.review")} <ArrowRight className="flip-rtl" size={17} />
          </button>
        )}
      </footer>
    </DraftForm>
  );
}

export function GoalProgressExperience({
  goal,
  linkedPlans,
}: {
  goal: Goal;
  linkedPlans: Demo["plans"];
}) {
  const { t, locale } = useI18n();
  const [tasksView, showTasks] = useState(false);
  const readout = goalReadout(goal);
  const tasks = linkedPlans.flatMap((item) => item.tasks);
  const progress = executionReadout(tasks);
  if (!readout) return <p role="status">{t("overlay.invalidGoal")}</p>;
  const gap = readout.reached
    ? t("overlay.reached")
    : formatGoal(readout.distance, goal.unit, true) +
      " " +
      t(goal.lower ? "overlay.over" : "overlay.remaining");
  const taskCount = progress.complete + " / " + progress.total;
  const fraction = tasksView
    ? progress.percentage / 100
    : Math.min(1, goal.value / goal.target);
  const ratio = Math.round((goal.value / goal.target) * 100);
  const label = t(
    tasksView
      ? "overlay.tasks"
      : goal.lower
        ? "overlay.used"
        : "overlay.ofTarget",
  );
  return (
    <div className="goal-detail-experience" data-reached={readout.reached}>
      <div className="interaction-intro">
        <span className="interaction-kicker">
          <Target size={16} /> {t("overlay.demo")}
        </span>
        <h2 dir="auto">{goal.name}</h2>
      </div>
      <div className="advisor-gauge">
        <div
          className="ag-dial"
          role="img"
          aria-label={(tasksView ? taskCount : ratio + "%") + " " + label}
        >
          <svg
            key={String(tasksView)}
            viewBox="0 0 200 200"
            fill="none"
            aria-hidden
          >
            <g transform="rotate(135 100 100)">
              <circle
                cx="100"
                cy="100"
                r="80"
                className="ag-track"
                strokeWidth="10"
                pathLength="4"
                strokeDasharray="3 1"
                strokeLinecap="round"
              />
              <circle
                className="ag-arc"
                cx="100"
                cy="100"
                r="80"
                stroke="currentColor"
                strokeWidth="10"
                pathLength="4"
                strokeDasharray="3 4"
                strokeDashoffset={3 * (1 - fraction)}
                strokeLinecap={fraction ? "round" : "butt"}
              />
              {Array.from({ length: 41 }, (_, i) => (
                <path
                  key={i}
                  transform={"rotate(" + i * 6.75 + " 100 100)"}
                  d={i % 5 ? "M190 100h3" : "M190 100h7"}
                  stroke={
                    i <= fraction * 40
                      ? "currentColor"
                      : "rgb(var(--c-border-strong))"
                  }
                  strokeWidth="1.5"
                />
              ))}
            </g>
          </svg>
          <div>
            <strong dir="ltr">{tasksView ? taskCount : ratio + "%"}</strong>
            <span>{label}</span>
          </div>
        </div>
        <div className="ag-inspector">
          {tasks.length > 0 && (
            <div className="ag-modes">
              {[false, true].map((value) => (
                <button
                  type="button"
                  key={String(value)}
                  aria-pressed={tasksView === value}
                  onClick={() => showTasks(value)}
                >
                  {t(value ? "overlay.milestones" : "overlay.measure")}
                </button>
              ))}
            </div>
          )}
          {tasksView ? (
            <ol className="ag-tasks">
              {tasks.map((task, i) => (
                <li key={i}>
                  {task.done ? (
                    <CheckCircle2 size={18} aria-label={t("overlay.done")} />
                  ) : (
                    <CircleDot size={18} aria-label={t("overlay.open")} />
                  )}
                  <div>
                    <bdi>{task.title}</bdi>
                    <span>
                      {task.owner} · {displayDate(task.due)}
                    </span>
                  </div>
                </li>
              ))}
            </ol>
          ) : (
            <div className="ag-readout">
              <div>
                <span>{t("overlay.current")}</span>
                <strong dir="ltr">{formatGoal(goal.value, goal.unit)}</strong>
              </div>
              <div>
                <span>
                  {t(goal.lower ? "overlay.limit" : "overlay.target")}
                </span>
                <strong dir="ltr">{formatGoal(goal.target, goal.unit)}</strong>
              </div>
              <p aria-live="polite">
                <b>{gap}</b> ·{" "}
                {t(goal.lower ? "overlay.lower" : "overlay.higher")}
              </p>
            </div>
          )}
        </div>
      </div>
      <div className="ag-facts">
        <span>
          <CalendarDays size={16} />
          {t("overlay.deadline")}{" "}
          <bdi>
            {new Date(goal.due + "T00:00:00").toLocaleDateString(
              locale === "fa" ? "fa-IR" : "en-GB",
              { day: "numeric", month: "short", year: "numeric" },
            )}
          </bdi>
        </span>
        <span>
          <Layers size={16} />
          {t("overlay.linked")}{" "}
          <bdi>
            {linkedPlans.length} ·{" "}
            {linkedPlans.filter((p) => p.status === "Active").length}{" "}
            {t("overlay.active")}
          </bdi>
        </span>
      </div>
    </div>
  );
}

export function ExecutionExperience({
  entry,
  goalName,
}: {
  entry: Demo["plans"][number];
  goalName: string | undefined;
}) {
  const progress = executionReadout(entry.tasks);
  return (
    <div className="execution-experience">
      <div className="interaction-intro">
        <span className="interaction-kicker">
          <ClipboardCheck size={16} /> Execution board · Demo workspace
        </span>
        <h2>{entry.name}</h2>
        <p>
          {goalName
            ? `Linked goal: ${goalName}`
            : "Review this plan's saved tasks."}
        </p>
      </div>
      <div className="execution-progress" role="status">
        <div>
          <strong>
            {progress.complete}
            <span> / {progress.total}</span>
          </strong>
          <span>Tasks complete · {entry.status}</span>
        </div>
        <div className="execution-segments" aria-hidden>
          {entry.tasks.map((task, i) => (
            <i
              key={i}
              data-complete={task.done}
              data-next={progress.nextIndex === i}
            />
          ))}
        </div>
      </div>
      {progress.nextIndex >= 0 && (
        <div className="execution-next">
          <CircleDot size={18} />
          <div>
            <span className="interaction-kicker">Next incomplete task</span>
            <strong>{entry.tasks[progress.nextIndex]?.title}</strong>
          </div>
          <ArrowDownRight size={16} />
        </div>
      )}
    </div>
  );
}

export function MetricEvidenceExperience({
  index,
  end,
  children,
  onExplore,
}: {
  index: number;
  end: number;
  children: ReactNode;
  onExplore: () => void;
}) {
  const current = history[end],
    prior = history[end - 1],
    label = metrics[index],
    value = current?.values[index],
    old = prior?.values[index];
  if (!current || !label || value === undefined)
    return <p role="status">This sample metric is unavailable.</p>;
  const change = old === undefined ? undefined : value - old;
  const delta =
    change === undefined
      ? null
      : index === 5
        ? `${change >= 0 ? "+" : "−"}${Math.abs(change).toFixed(1)} pp`
        : `${change >= 0 ? "+" : "−"}${fmt(Math.abs(change), index)}`;
  return (
    <div className="metric-evidence-experience">
      <div className="interaction-intro">
        <span className="interaction-kicker">
          <FileSearch size={16} /> Metric evidence · Demo workspace
        </span>
        <h2>{label}</h2>
        <p>
          {current.name} 2026 ·{" "}
          {index === 4
            ? "Opening balance + receipts − payments"
            : "Accounting ledger · Accrual basis"}
        </p>
      </div>
      <div className="metric-evidence-summary">
        <div>
          <span>Current reading</span>
          <strong>{fmt(value, index)}</strong>
        </div>
        {prior && old !== undefined && (
          <div>
            <span>{prior.name} 2026</span>
            <strong>{fmt(old, index)}</strong>
            {delta && <span className="metric-delta">Change {delta}</span>}
          </div>
        )}
      </div>
      <div className="metric-evidence-plot">
        <span className="interaction-kicker">
          Monthly recorded sample values
        </span>
        {children}
      </div>
      <footer className="interaction-submit">
        <p>
          <strong>See the business in context.</strong>
          <span>Sample ledger evidence, not a forecast.</span>
        </p>
        <button className="primary" type="button" onClick={onExplore}>
          Explore business health <ArrowRight size={17} />
        </button>
      </footer>
    </div>
  );
}
