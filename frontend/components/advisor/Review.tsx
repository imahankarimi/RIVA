import { motion, useReducedMotion } from "framer-motion";
import { useState } from "react";
import {
  ArrowRight,
  Target,
  Building2,
  ChevronDown,
  Database,
  Search,
  X,
  SlidersHorizontal,
  ClipboardList,
  ShieldCheck,
  ArrowUpRight,
} from "lucide-react";
import { goalFor, findings, sources, sourceFor, type Demo } from "./demo";
import { useWorkspace } from "./workspace";
import "./review.css";
import { EvidencePreview, FindingEvidence } from "./FindingEvidence";
import { RivaAiIcon } from "@/components/ui/RivaAiIcon";
import {
  Layers,
  TriangleAlert,
  ChartSpline,
  TrendingUp,
  Lightbulb,
  Activity,
} from "lucide-react";
const symbols = {
  All: Layers,
  Risk: TriangleAlert,
  Forecast: ChartSpline,
  Opportunity: TrendingUp,
  Anomaly: Lightbulb,
  Performance: Activity,
};

type Open = (name: string, index: number) => void;

// Short summaries of the fixed December sample. Keep the original finding IDs
// for links, status changes, related plans and the evidence drawer.
const summary = [
  ["Profit margin fell as costs grew", "21%", "25% in November"],
  [
    "A late payment could leave February cash flow negative",
    "−$12,000",
    "If Atlas pays in March",
  ],
  ["Two clients want ongoing support", "+$8,000", "Potential monthly sales"],
  ["Sales depend heavily on Atlas", "28%", "Of December sales"],
  ["18 software licenses appear unused", "$900", "Monthly cost to check"],
  ["Too many milestones shipped late", "86%", "On time · 95% target"],
  ["Retainer work earns more per dollar", "30%", "Profit margin on retainers"],
  [
    "Expenses grew faster than revenue",
    "−$1,536",
    "Profit change since November",
  ],
] as const;
const implications = [
  "The business kept $21 in profit per $100 of sales, down from $25 in November. Contractors accounted for $11,000 of the $15,936 increase in costs. A one-time launch may explain the increase.",
  "If Atlas pays its $24,000 invoice in March, February shifts from a $12,000 cash gain to a $12,000 outflow. Current reserves cover the gap.",
  "Two $4,000 contracts would raise monthly recurring sales from $68,400 to $76,400. Neither client has signed yet.",
  "Atlas contributed $36,000 in December. Its agreement ends in March, and renewal is uncertain.",
  "No one has used these accounts for 60 days. Each costs $50 a month, but seasonal contractors may still need access.",
  "Seven of 50 milestones were late. Five late projects shared a reviewer, though client revisions may also have contributed.",
  "Monthly contracts generated $20,520 of the $26,964 December profit. Project work earned about 11 cents per dollar compared with 30 cents for contracts. Shared costs are estimates.",
  "Sales rose $14,400 in December while costs grew by $15,936. Check whether launch work temporarily raised costs before reducing staff capacity.",
];
const categories = Array.from(new Set(findings.map((f) => f[0])));
export const reviewStates = [
  "Open",
  "Monitoring",
  "In action",
  "Resolved",
  "Dismissed",
];
export function Review({
  data,
  open,
  ask,
}: {
  data: Demo;
  open: Open;
  ask: (i: number) => void;
}) {
  const reduced = useReducedMotion();
  const [query, search] = useWorkspace("search", "");
  const [category, setCategory] = useWorkspace("review.category", "All");
  const [status, setStatus] = useWorkspace("review.status", "All");
  const [order, sort] = useWorkspace("review.order", "Priority");
  const [chosen, select] = useState<number | null>(null);
  const terms = query.trim().toLowerCase().split(/\s+/).filter(Boolean);
  const available = findings
    .map((_, i) => i)
    .filter(
      (i) =>
        (status === "All" || status === data.states[i]) &&
        terms.every((term) =>
          [
            ...findings[i]!,
            ...summary[i]!,
            implications[i],
            sources[sourceFor[i]!],
          ]
            .join(" ")
            .toLowerCase()
            .includes(term),
        ),
    );
  const matches = available.filter(
    (i) => category === "All" || category === findings[i]![0],
  );
  matches.sort((a, b) =>
    order === "Category"
      ? findings[a]![0].localeCompare(findings[b]![0])
      : reviewStates.indexOf(data.states[a]!) -
        reviewStates.indexOf(data.states[b]!),
  );
  const active =
    chosen === -1 ? -1 : (matches.find((i) => i === chosen) ?? matches[0]);
  const reset = () => {
    search("");
    setCategory("All");
    setStatus("All");
    sort("Priority");
    select(null);
  };
  const filtered = query || category !== "All" || status !== "All";
  return (
    <div className="review">
      <div
        className="review-kinds"
        role="group"
        aria-label="Filter by category"
      >
        {(["All", ...categories] as const).map((kind) => {
          const Icon = symbols[kind];
          return (
            <button
              key={kind}
              aria-pressed={category === kind}
              onClick={() => {
                setCategory(kind);
                select(null);
              }}
            >
              {category === kind && (
                <motion.span
                  className="category-selection"
                  layoutId={reduced ? undefined : "intelligence-category"}
                  transition={{ type: "spring", stiffness: 440, damping: 38 }}
                  aria-hidden
                />
              )}
              <Icon size={16} />
              {kind}
              <b>
                {
                  available.filter(
                    (i) => kind === "All" || findings[i]![0] === kind,
                  ).length
                }
              </b>
            </button>
          );
        })}
      </div>
      <div className="review-filters">
        <div className="finding-search">
          <label htmlFor="finding-query">Search this review</label>
          <div className="riva-field">
            <Search size={17} aria-hidden />
            <input
              id="finding-query"
              type="search"
              value={query}
              placeholder="Search findings…"
              aria-describedby="finding-count"
              onKeyDown={(e) => {
                if (e.key === "Escape") {
                  search("");
                  select(null);
                }
                if (e.key === "Enter" && matches.length) {
                  e.preventDefault();
                  select(matches[0]!);
                  document
                    .querySelector<HTMLButtonElement>(".finding-head")
                    ?.focus();
                }
              }}
              onChange={(e) => {
                search(e.target.value);
                select(null);
              }}
            />
            {query && (
              <button
                aria-label="Clear search"
                onClick={() => {
                  search("");
                  select(null);
                  document.getElementById("finding-query")?.focus();
                }}
              >
                <X size={15} />
              </button>
            )}
          </div>
        </div>
        {(
          [
            ["Status", status, setStatus, ["All", ...reviewStates]],
            ["Sort by", order, sort, ["Priority", "Category"]],
          ] as const
        ).map(([label, value, set, options]) => (
          <label key={label}>
            <span>{label}</span>
            <select
              aria-label={label}
              value={value}
              onChange={(e) => {
                set(e.target.value);
                select(null);
              }}
            >
              {options.map((x) => (
                <option key={x} value={x}>
                  {x === "All"
                    ? "All statuses"
                    : x === "Priority"
                      ? "Priority first"
                      : x}
                </option>
              ))}
            </select>
          </label>
        ))}
      </div>
      <div className="review-count">
        <span role="status" id="finding-count">
          <span key={matches.length}>
            {matches.length} of {findings.length} findings
            {terms.length > 0 ? " · Includes evidence and sources" : ""}
          </span>
        </span>
        {filtered && <button onClick={reset}>Clear filters</button>}
      </div>
      {!matches.length ? (
        <div className="nothing">
          <SlidersHorizontal />
          <h2>No findings match</h2>
          <p>Try a different keyword or broaden the filters.</p>
          <button className="control" onClick={reset}>
            Show all findings
          </button>
        </div>
      ) : (
        <div className="review-list" key={[category, status, order].join("/")}>
          {matches.map((i) => {
            const [kind, , , next] = findings[i]!;
            const [title, value, context] = summary[i]!;
            const expanded = active === i;
            const Icon = symbols[kind];
            const plan = data.plans.findIndex((x) => x.id === i);
            const source = sourceFor[i]!;
            const goalIndex = goalFor[i]!;
            const goal = data.goals[goalIndex];
            const unit = (value: number) =>
              goal?.unit === "$"
                ? "$" + value.toLocaleString("en-US")
                : value.toLocaleString("en-US") + goal?.unit;
            const done = ["Resolved", "Dismissed"].includes(data.states[i]!);
            return (
              <div className="finding" key={i} data-kind={kind}>
                <button
                  className="finding-head"
                  aria-expanded={expanded}
                  aria-controls={"finding-" + i}
                  onClick={() => select(expanded ? -1 : i)}
                >
                  <div>
                    <span className="finding-symbol">
                      <Icon size={21} aria-hidden />
                    </span>
                    <div className="finding-meta">
                      <span>{kind}</span>
                      <span className="review-state" key={data.states[i]}>
                        {data.states[i]}
                      </span>
                      {order === "Priority" &&
                        i === matches[0] &&
                        !filtered &&
                        data.states[i] === "Open" && <em>Review first</em>}
                    </div>
                    <h3>{title}</h3>
                  </div>
                  <span className="evidence-preview">
                    <EvidencePreview id={i} />
                  </span>
                  <div className="finding-value">
                    {value}
                    <small>{context}</small>
                  </div>
                  <ChevronDown size={18} />
                </button>
                <div
                  id={"finding-" + i}
                  className="finding-reveal"
                  aria-hidden={!expanded}
                  ref={(node) => {
                    if (node) node.inert = !expanded;
                  }}
                  onTransitionEnd={(event) => {
                    if (
                      !expanded ||
                      event.propertyName !== "grid-template-rows"
                    )
                      return;
                    const button = event.currentTarget.previousElementSibling;
                    if (button === document.activeElement)
                      button?.scrollIntoView({ block: "nearest" });
                  }}
                >
                  <div className="finding-clip">
                    <div className="finding-body">
                      <FindingEvidence id={i} />
                      <div>
                        <h4>
                          {kind === "Forecast"
                            ? "What could happen"
                            : "Why it matters"}
                        </h4>
                        {i === 0 ? (
                          <>
                            <p>{implications[i]}</p>
                            <div className="expense-share">
                              <span>
                                Contractors <b>69%</b>
                              </span>
                              <span>Other costs 31%</span>
                              <div aria-hidden>
                                <i />
                              </div>
                            </div>
                          </>
                        ) : (
                          <p>{implications[i]}</p>
                        )}
                        <button
                          className="review-link"
                          onClick={() => open("Source", source)}
                        >
                          {sources[source]}
                          {data.disabled.includes(source)
                            ? " · Access disabled"
                            : ""}
                          <ArrowUpRight size={14} />
                        </button>
                      </div>
                      <div>
                        <h4>
                          {done
                            ? "Original recommendation"
                            : "Suggested next step"}
                        </h4>
                        <p>{next}</p>
                        {plan >= 0 ? (
                          <button
                            className="plan-link"
                            onClick={() => open("Action plan", plan)}
                          >
                            <ClipboardList size={16} />
                            <div>
                              <small>{data.plans[plan]!.status} plan</small>
                              {data.plans[plan]!.name}
                            </div>
                            <ArrowRight size={16} />
                          </button>
                        ) : (
                          !done && (
                            <button
                              className="primary"
                              onClick={() => open("Create action plan", i)}
                            >
                              Create action plan
                            </button>
                          )
                        )}
                      </div>
                      <div className="review-actions">
                        {goal && (
                          <button
                            className="finding-goal"
                            onClick={() => open("Goal", goalIndex)}
                          >
                            <Target size={17} /> {goal.name}
                            <span>
                              {unit(goal.value)} ·{" "}
                              {goal.lower ? "Limit" : "Target"}{" "}
                              {unit(goal.target)}
                            </span>
                            <ArrowUpRight size={14} />
                          </button>
                        )}
                        <button onClick={() => open("Insight", i)}>
                          View details &amp; update status{" "}
                          <ArrowRight size={15} />
                        </button>
                        <button onClick={() => ask(i)}>
                          <RivaAiIcon size={17} /> Ask RIVA about this
                        </button>
                      </div>
                    </div>
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}

export function WorkspaceDetails({
  data,
  go,
}: {
  data: Demo;
  go: (page: number) => void;
}) {
  const profile = data.profile;
  return (
    <div className="workspace-details">
      <div className="workspace-id">
        <Building2 />
        <div>
          <small>Demo workspace</small>
          <h2>{profile.Business}</h2>
        </div>
      </div>
      <p>
        {profile.Industry} · {profile.Team}
      </p>
      <dl>
        <div>
          <dt>Reporting period</dt>
          <dd>December 2026</dd>
        </div>
        <div>
          <dt>Currency</dt>
          <dd>US dollars (USD)</dd>
        </div>
        <div>
          <dt>Business model</dt>
          <dd>{profile.Model}</dd>
        </div>
      </dl>
      <div className="demo-note">
        <ShieldCheck size={19} />
        <div>
          <h3>Sample data only</h3>
          <p>
            Changes stay in this browser. They won’t affect your RIVA accounts
            or send anything to clients.
          </p>
        </div>
      </div>
      <button onClick={() => go(7)}>
        <Building2 size={19} />
        <div>
          Edit business profile
          <small>Change company details and strategy</small>
        </div>
        <ArrowRight size={17} />
      </button>
      <button onClick={() => go(9)}>
        <Database size={19} />
        <div>
          Review data sources
          <small>
            {sources.length - data.disabled.length} of {sources.length} sample
            sources enabled
          </small>
        </div>
        <ArrowRight size={17} />
      </button>
    </div>
  );
}
