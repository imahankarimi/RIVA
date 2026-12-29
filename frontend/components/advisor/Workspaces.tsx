import { useRef, useState, type ReactNode } from "react";
import {
  Pencil,
  Building2,
  Check,
  ChevronRight,
  Compass,
  Layers,
  Target,
  CalendarDays,
} from "lucide-react";
import { goalFor, type Demo, type Update } from "./demo";
import { useWorkspace } from "./workspace";
import { Reading } from "./Motion";

import "./workspaces.css";

const phases = ["Investigate", "Execute", "Measure"];
export function PlanBoard({
  data,
  tab,
  choose,
  edit,
  children,
}: {
  data: Demo;
  tab: string;
  choose: (s: string) => void;
  edit: (i: number) => void;
  children: ReactNode;
}) {
  const plans = data.plans.map((plan, index) => {
    const phase = plan.tasks.findIndex((t) => !t.done);
    return {
      plan,
      index,
      phase,
      status: phase < 0 ? "Completed" : plan.status,
    };
  });
  const filters = ["All plans", "Active", "Pending approval", "Completed"];
  if (plans.some((p) => p.status === "Revision requested"))
    filters.splice(3, 0, "Revision requested");
  const current = filters.includes(tab) ? tab : "All plans";
  const [stage, setStage] = useState(-1);
  const cohort = (i: number) =>
    plans.filter((p) => p.status === "Active" && p.phase === i);
  const filter = (f: string) => {
    setStage(-1);
    choose(f);
  };
  const visible =
    stage >= 0
      ? cohort(stage)
      : plans.filter((p) => current === "All plans" || current === p.status);
  const tasks = data.plans.flatMap((p) => p.tasks);
  const done = tasks.filter((t) => t.done).length;
  const percent = tasks.length ? Math.round((done / tasks.length) * 100) : 0;
  return (
    <div className="plan-board">
      <section className="plan-summary">
        <div className="plan-total">
          <span className="plan-dial">
            <svg viewBox="0 0 80 80" aria-hidden>
              <circle
                cx="40"
                cy="40"
                r="37"
                fill="none"
                stroke="var(--muted)"
                strokeDasharray="1 4.81"
                strokeWidth="3"
              />
              <circle
                cx="40"
                cy="40"
                r="30"
                fill="none"
                stroke="var(--line)"
                strokeWidth="6"
              />
              <circle
                cx="40"
                cy="40"
                r="30"
                fill="none"
                stroke="var(--green)"
                strokeLinecap="round"
                strokeWidth="6"
                transform="rotate(-90 40 40)"
                pathLength="100"
                strokeDasharray={percent + " 100"}
              />
            </svg>
            <Reading>{percent + "%"}</Reading>
          </span>
          <span>
            <strong>All tasks</strong>
            <small>
              {done} of {tasks.length} complete
            </small>
          </span>
        </div>
        <div
          className="phase-flow"
          role="group"
          aria-label="Active plans by next step"
        >
          {phases.map((name, i) => (
            <button
              key={name}
              aria-pressed={i === stage}
              onClick={() => {
                choose("Active");
                setStage(stage === i ? -1 : i);
              }}
            >
              {i < 2 && (
                <svg
                  aria-hidden
                  viewBox="0 0 120 60"
                  preserveAspectRatio="none"
                >
                  {Array.from({ length: 11 }, (_, j) => (
                    <path
                      key={j}
                      d={`M0 30 C40 ${j * 5 - 17} 80 ${77 - j * 5} 120 30`}
                      fill="none"
                      stroke="currentColor"
                      opacity={0.24 + j * 0.05}
                    />
                  ))}
                </svg>
              )}
              <b>
                <Reading>{String(cohort(i).length)}</Reading>
              </b>
              <span>{name}</span>
            </button>
          ))}
        </div>
        {children}
      </section>
      <section className="plan-list">
        <div
          className="plan-filters"
          role="group"
          aria-label="Filter plans by status"
        >
          {filters.map((f) => (
            <button
              key={f}
              aria-pressed={stage < 0 && current === f}
              onClick={() => filter(f)}
            >
              <b>
                {f === "All plans"
                  ? plans.length
                  : plans.filter((p) => p.status === f).length}
              </b>
              {f}
            </button>
          ))}
        </div>
        {stage >= 0 && (
          <button className="stage-clear" onClick={() => filter("All plans")}>
            {phases[stage]} ×
          </button>
        )}
        <div className="plan-head">
          <span>Plan & goal</span>
          <span>Task progress</span>
          <span>Next step</span>
        </div>
        <div key={current + stage}>
          {visible.map(({ plan, index, phase, status }) => {
            const next = plan.tasks[phase];
            const active = status === "Active";
            return (
              <button
                key={index}
                className="plan-entry"
                onClick={() => edit(index)}
              >
                <span>
                  <strong>{plan.name}</strong>
                  <small>
                    <Target size={14} />
                    {data.goals[goalFor[plan.id]!]?.name}
                  </small>
                </span>
                <span>
                  <span className="plan-steps" aria-hidden>
                    {plan.tasks.map((t, i) => (
                      <i
                        key={i}
                        data-state={
                          t.done
                            ? "done"
                            : i === phase && active
                              ? "next"
                              : "waiting"
                        }
                      >
                        {t.done ? <Check size={14} /> : i + 1}
                      </i>
                    ))}
                  </span>
                  <small>
                    {status} · {plan.tasks.filter((t) => t.done).length} of{" "}
                    {plan.tasks.length} done
                  </small>
                </span>
                <span>
                  {active && next ? (
                    <>
                      <span>{next.title}</span>
                      <small>
                        <CalendarDays size={14} />
                        {next.owner} ·{" "}
                        {next.due
                          ? new Date(next.due + "T00:00:00").toLocaleDateString(
                              "en-GB",
                              {
                                day: "numeric",
                                month: "short",
                                year: "numeric",
                              },
                            )
                          : "No deadline"}{" "}
                        · {phases[phase]}
                      </small>
                    </>
                  ) : phase < 0 ? (
                    "All tasks complete"
                  ) : status === "Pending approval" ? (
                    "Review and approve"
                  ) : (
                    "Review requested changes"
                  )}
                </span>
                <ChevronRight size={17} />
              </button>
            );
          })}
        </div>
        {!visible.length && (
          <div className="plan-empty">
            <p>
              {current === "Completed"
                ? "No completed plans yet"
                : current === "Pending approval"
                  ? "No plans awaiting approval"
                  : "No plans in this view"}
            </p>
            {current !== "All plans" && (
              <button className="link" onClick={() => filter("All plans")}>
                View all plans
              </button>
            )}
          </div>
        )}
      </section>
    </div>
  );
}

const groups = [
  {
    title: "Business identity",
    Icon: Building2,
    keys: ["Business", "Industry", "Team"],
  },
  { title: "How you work", Icon: Layers, keys: ["Model", "Services"] },
  {
    title: "Financial priorities",
    Icon: Compass,
    keys: ["Financial context", "Strategy", "Owner preference"],
  },
];
const fields: Record<string, [string, string]> = {
  Business: ["Business name", "Use the name you want shown in Advisor."],
  Industry: ["Industry", "For example, digital services or retail."],
  Team: ["Team size", "Include contractors if they are part of your team."],
  Model: ["How you earn revenue", "Describe your pricing or income sources."],
  Services: ["Products and services", "What do you sell or deliver?"],
  "Financial context": [
    "Reporting and cash reserves",
    "Include currency, reporting frequency and any minimum cash balance.",
  ],
  Strategy: [
    "Business priorities",
    "What matters most over the next 12 months?",
  ],
  "Owner preference": [
    "Preferred updates",
    "Describe the format and frequency you prefer. This does not schedule notifications.",
  ],
};
export function BusinessProfile({
  profile,
  update,
}: {
  profile: Demo["profile"];
  update: Update;
}) {
  const [draft, setDraft] = useWorkspace<Record<string, string>>("profile", {});
  const [editing, setEditing] = useState("");
  const root = useRef<HTMLDivElement>(null);
  const value = (k: string) => draft[k] ?? profile[k] ?? "";
  const changed = (k: string) => value(k) !== profile[k];
  function finish(keys: string[], save: boolean) {
    if (save)
      update(
        {
          profile: {
            ...profile,
            ...Object.fromEntries(keys.map((k) => [k, value(k).trim()])),
          },
        },
        "Business profile saved",
      );
    setDraft(
      Object.fromEntries(
        Object.entries(draft).filter(([k]) => !keys.includes(k) && changed(k)),
      ),
    );
    setEditing("");
    const trigger = root.current?.querySelector<HTMLButtonElement>(
      '[aria-expanded="true"]',
    );
    trigger?.focus({ preventScroll: true });
  }
  const initials = profile.Business?.trim()
    .split(/\s+/)
    .slice(0, 2)
    .map((s) => s[0])
    .join("")
    .toUpperCase();
  return (
    <section className="profile-sheet">
      <div className="identity">
        <div className="engraving" aria-hidden>
          <svg viewBox="-130 -130 260 260">
            {[1, -1].map((sign) => (
              <g
                key={sign}
                fill="none"
                stroke={sign === 1 ? "#62e3da" : "#f6d69d"}
                strokeWidth=".7"
                opacity={sign === 1 ? 0.73 : 0.45}
              >
                {Array.from({ length: 36 }, (_, i) => (
                  <ellipse
                    key={i}
                    rx={sign === 1 ? 116 : 100}
                    ry={sign === 1 ? 59 : 54}
                    transform={`rotate(${i * 5})`}
                  />
                ))}
              </g>
            ))}
            <circle r="47" fill="#0b2333" stroke="#f4cf90" />
            <circle r="43" fill="none" stroke="#f4cf90" strokeDasharray="1 4" />
          </svg>
          <span key={initials}>{initials}</span>
        </div>
        <div>
          <small>Owner provided · Demo workspace</small>
          <h2>{profile.Business}</h2>
          <div>
            {profile.Industry} · {profile.Team}
          </div>
        </div>
        <div className="identity-mission">
          <small>Saved strategy</small>
          <p>{profile.Strategy}</p>
        </div>
      </div>
      <div className="profile-sections" ref={root}>
        {groups.map(({ title, Icon, keys }, index) => {
          const active = editing === title;
          const dirty = keys.filter(changed);
          return (
            <div className="profile-group" key={title}>
              <div className="profile-heading">
                <h3>
                  <Icon size={18} />
                  {title}
                </h3>
                <button
                  className="control"
                  aria-expanded={active}
                  aria-controls={"profile-group-" + index}
                  aria-label={(active ? "Close " : "Edit ") + title}
                  onClick={() => {
                    setEditing(active ? "" : title);
                    if (!active)
                      requestAnimationFrame(() =>
                        root.current
                          ?.querySelector<HTMLElement>(
                            "form input,form textarea",
                          )
                          ?.focus(),
                      );
                  }}
                >
                  {!active && <Pencil size={14} />}
                  {active ? "Close" : dirty.length ? "Resume draft" : "Edit"}
                </button>
              </div>
              <div id={"profile-group-" + index}>
                {active ? (
                  <form
                    key="edit"
                    aria-label={title}
                    onSubmit={(e) => {
                      e.preventDefault();
                      if (dirty.length) finish(keys, true);
                    }}
                  >
                    {keys.map((k) => {
                      const props = {
                        name: k,
                        required: true,
                        value: value(k),
                        "aria-describedby": "hint-" + k.replaceAll(" ", "-"),
                        onChange: (
                          e: React.ChangeEvent<
                            HTMLInputElement | HTMLTextAreaElement
                          >,
                        ) => setDraft({ ...draft, [k]: e.target.value }),
                      };
                      return (
                        <div className="profile-field" key={k}>
                          <label>
                            {fields[k]![0]}
                            {index === 0 ? (
                              <input {...props} />
                            ) : (
                              <textarea {...props} rows={2} />
                            )}
                          </label>
                          <small id={props["aria-describedby"]}>
                            {!value(k).trim()
                              ? "Enter a value to save."
                              : fields[k]![1]}
                          </small>
                        </div>
                      );
                    })}
                    <div className="profile-save">
                      <small role="status">
                        {dirty.length
                          ? dirty.length +
                            " unsaved " +
                            (dirty.length === 1 ? "change" : "changes")
                          : "No changes"}
                      </small>
                      <button
                        type="button"
                        className="control"
                        onClick={() => finish(keys, false)}
                      >
                        {dirty.length ? "Discard changes" : "Cancel"}
                      </button>
                      <button
                        className="primary"
                        disabled={
                          !dirty.length || keys.some((k) => !value(k).trim())
                        }
                      >
                        Save changes
                      </button>
                    </div>
                  </form>
                ) : (
                  <dl>
                    {keys.map((k) => (
                      <div key={k}>
                        <dt>{fields[k]![0]}</dt>
                        <dd>{profile[k]}</dd>
                      </div>
                    ))}
                  </dl>
                )}
              </div>
            </div>
          );
        })}
        <small>
          Only saved details appear in this demo profile. Closing an editor
          keeps your draft in this tab.
        </small>
      </div>
    </section>
  );
}
