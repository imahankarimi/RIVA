import { useId, useState, type CSSProperties, type ReactNode } from "react";
import {
  Activity,
  ArrowUpRight,
  Bell,
  BookOpen,
  Boxes,
  Brain,
  ChartSpline,
  Check,
  ChevronRight,
  CircleAlert,
  CircleOff,
  Database,
  Landmark,
  Layers,
  ListChecks,
  Mail,
  NotebookPen,
  ShieldCheck,
  Target,
  Users,
  Wallet,
} from "lucide-react";
import { initial, sources, type Demo } from "./demo";
import "./collections.css";

// A different family of contour lines for each workspace. The lines are
// decorative, independent of financial values and permission counts.
export function Contours({ page }: { page: number }) {
  const gradient = useId();
  return (
    <svg className="contours" aria-hidden="true" viewBox="-200 -92 400 184">
      <defs>
        <linearGradient id={gradient} x2="95%" y2="65%">
          <stop stopColor="var(--accent)" />
          <stop offset=".5" stopColor="rgb(var(--c-brand-soft-white))" />
          <stop offset="1" stopColor="var(--hue)" />
        </linearGradient>
      </defs>
      <g fill="none" stroke={`url(#${gradient})`} strokeWidth=".95">
        {Array.from({ length: 42 }, (_, i) => {
          const f = i / 41;
          const twist = (f - 0.5) * (page === 8 ? 94 : page === 10 ? 48 : 128);
          const offset = (f - 0.5) * (page === 9 ? 120 : 85);
          return (
            <g
              key={i}
              transform={`translate(${offset} ${page === 9 ? 44 * f - 22 : 0}) rotate(${page === 9 ? -24 : twist})`}
            >
              {page === 8 || page === 9 ? (
                <rect
                  x="-78"
                  y="-44"
                  width="156"
                  height="88"
                  rx={page === 8 ? 24 : 42}
                />
              ) : page === 10 ? (
                <path d="M0 -70 Q30 -52 68 -47 Q74 35 0 76 Q-74 35 -68 -47 Q-30 -52 0 -70Z" />
              ) : (
                <ellipse rx={page === 2 ? 110 : 84} ry={page === 2 ? 31 : 48} />
              )}
            </g>
          );
        })}
      </g>
    </svg>
  );
}

const dimensions = [Wallet, Activity, ChartSpline, Layers, Target];
export function Dimensions({
  names,
  values,
  children,
}: {
  names: string[];
  values: string[];
  children: (index: number) => ReactNode;
}) {
  const [index, select] = useState(0);
  const id = useId();
  return (
    <section className="dimensions">
      <div>
        <h2>Health by dimension</h2>
        {names.map((name, i) => {
          const Icon = dimensions[i]!;
          return (
            <button
              key={name}
              aria-controls={id}
              aria-pressed={i === index}
              onClick={() => select(i)}
            >
              <Icon size={18} />
              <span>
                {name}
                <small>{values[i]}</small>
              </span>
              <ChevronRight size={16} />
            </button>
          );
        })}
      </div>
      <div id={id} role="region" aria-label={names[index]}>
        <div key={index} className="dimension-view">
          <h2>{names[index]}</h2>
          {children(index)}
        </div>
      </div>
    </section>
  );
}

const controls = [
  [Mail, "Show the weekly summary in Advisor hub."],
  [Bell, "Show risk notifications in Advisor hub."],
  [Brain, "Save approved plans in business memory."],
  [ShieldCheck, "Ask for approval before activating a plan."],
  [ChartSpline, "Save custom forecasts in Scenario studio."],
] as const;

export function Controls({
  settings,
  change,
}: {
  settings: Demo["settings"];
  change: (key: string) => void;
}) {
  return (
    <div className="studio-controls">
      {Object.entries(settings).map(([name, enabled]) => {
        const [Icon, description] = controls[
          Object.keys(initial.settings).indexOf(name)
        ] ?? [Activity, ""];
        return (
          <label key={name}>
            <Icon size={18} />
            <span>
              {name}
              <small>{description}</small>
            </span>
            <input
              type="checkbox"
              role="switch"
              aria-label={name}
              checked={enabled}
              onChange={() => change(name)}
            />
          </label>
        );
      })}
    </div>
  );
}

const sourceIcons = [BookOpen, Landmark, Users, ListChecks, Boxes];
export function SourceLibrary({
  disabled,
  open,
}: {
  disabled: number[];
  open: (i: number) => void;
}) {
  const active = sources.filter((_, i) => !disabled.includes(i)).length;
  return (
    <section className="source-library">
      <div className="source-summary">
        <Database size={22} />
        <h2>Sample sources</h2>
        <div className="source-count" aria-live="polite">
          {active} / {sources.length}
        </div>
        <span>Access enabled</span>
        <div className="source-meter" aria-hidden="true">
          {sources.map((s, i) => (
            <i
              key={s}
              data-state={
                disabled.includes(i) ? "off" : i === 2 ? "review" : "ready"
              }
            />
          ))}
        </div>
        <p>
          Access is simulated. Historical insights stay visible when you disable
          a source.
        </p>
      </div>
      <div>
        {sources.map((name, i) => {
          const off = disabled.includes(i);
          const Icon = sourceIcons[i]!;
          const Status = off ? CircleOff : i === 2 ? CircleAlert : Check;
          return (
            <button key={name} onClick={() => open(i)}>
              <Icon size={19} />
              <span>
                {name}
                <small>Dec 31, 2026</small>
              </span>
              <small data-state={off ? "off" : i === 2 ? "review" : "ready"}>
                <Status size={14} />
                {off
                  ? "Access disabled"
                  : i === 2
                    ? "Review required"
                    : "Available"}
              </small>
              <ChevronRight size={16} />
            </button>
          );
        })}
      </div>
    </section>
  );
}

export function MemoryLibrary({
  items,
  open,
}: {
  items: string[];
  open: (i: number) => void;
}) {
  return (
    <div className="memory-library">
      {!items.length && <p>No memories saved yet.</p>}
      {items.map((text, i) => {
        const inferred = text === initial.memory[2];
        const client = text === initial.memory[1];
        const Icon = inferred ? Brain : client ? Users : NotebookPen;
        return (
          <button
            key={i}
            onClick={() => open(i)}
            style={
              {
                "--note": inferred
                  ? "var(--warning)"
                  : client
                    ? "var(--accent)"
                    : "var(--green)",
                "--delay": Math.min(i, 6) * 65 + "ms",
              } as CSSProperties
            }
          >
            <span>
              <Icon size={19} />
              <ArrowUpRight size={17} />
            </span>
            <bdi>{text}</bdi>
            <small>
              {inferred
                ? "Inferred · Unverified"
                : client
                  ? "Client pipeline"
                  : "Owner provided"}
            </small>
          </button>
        );
      })}
    </div>
  );
}
