import { useState } from "react";
import { CHART_COLORS } from "../reports/chartColors";
import { history, money } from "./demo";

// December sample comparisons use a shared scale within each pair.
const nov = history[10]!,
  dec = history[11]!;
type Pair = [string, string, number, string, number];
const pairs: Record<number, Pair> = {
  1: ["February net cash flow", "Paid on time", 12000, "Paid in March", -12000],
  2: [
    "Monthly recurring sales",
    "Current",
    dec.retainers,
    "If both sign",
    dec.retainers + 8000,
  ],
  6: ["Profit per $100 of sales", "Projects", 6444 / 600, "Retainers", 30],
  7: [
    "December increase",
    "Sales",
    dec.values[0]! - nov.values[0]!,
    "Expenses",
    dec.values[1]! - nov.values[1]!,
  ],
};
const margins = history.slice(-6).map(({ name, values }, i) => ({
  month: name.slice(0, 3),
  value: values[5]!,
  x: 22 + i * 44,
  y: 80 - (values[5]! - 20) * 13,
}));
const curve = margins.reduce((path, point, i) => {
  const prior = margins[i - 1];
  return prior
    ? path +
        ` C${prior.x + 21} ${prior.y} ${point.x - 21} ${point.y} ${point.x} ${point.y}`
    : `M${point.x} ${point.y}`;
}, "");

function MarginTrend() {
  const [picked, pick] = useState(5);
  const [hover, preview] = useState<number | null>(null);
  const index = hover ?? picked;
  const point = margins[index]!;
  const prior = history[index + 5]!;
  const delta = Number((point.value - prior.values[5]!).toFixed(1));
  return (
    <figure
      className="proof margin-trend"
      dir="ltr"
      onPointerLeave={() => preview(null)}
    >
      <figcaption>
        Profit margin{" "}
        <strong>
          {delta > 0 ? "+" : ""}
          {delta} pts vs {prior.name}
        </strong>
      </figcaption>
      <output key={index}>
        {point.value.toFixed(1)}% <span>{point.month} 2026</span>
      </output>
      <svg
        viewBox="0 0 264 94"
        role="img"
        aria-label={margins
          .map((m) => `${m.month} ${m.value.toFixed(1)}%`)
          .join(", ")}
      >
        <defs>
          <linearGradient id="margin-wash" x2="0" y2="1">
            <stop stopColor="currentColor" stopOpacity=".32" />
            <stop offset="1" stopColor="currentColor" stopOpacity="0" />
          </linearGradient>
        </defs>
        <path
          d="M0 15H264M0 47H264M0 80H264"
          stroke="var(--line)"
          strokeDasharray="3 4"
        />
        <g className="trend-trace">
          <path d={curve + " V94 H22 Z"} fill="url(#margin-wash)" />
          <path d={curve} fill="none" stroke="currentColor" strokeWidth="2.5" />
          {margins.map(({ month, x, y, value }) => (
            <g key={month}>
              <title>
                {month} · {value.toFixed(1)}%
              </title>

              <circle
                cx={x}
                cy={y}
                r="3"
                stroke="currentColor"
                strokeWidth="2"
                fill="var(--panel)"
              />
            </g>
          ))}
          <g
            className="margin-cursor"
            style={{ transform: `translateX(${point.x}px)` }}
          >
            <path
              d="M0 0V94"
              stroke="currentColor"
              opacity=".5"
              strokeDasharray="2 2"
            />
            <circle cy={point.y} r="10" fill="currentColor" opacity=".22" />
            <circle
              cy={point.y}
              r="4"
              fill="currentColor"
              stroke="var(--panel)"
              strokeWidth="1.5"
            />
          </g>
        </g>
      </svg>
      <div role="group" aria-label="Inspect monthly profit margin">
        {margins.map((m, i) => (
          <button
            key={m.month}
            type="button"
            aria-pressed={picked === i}
            data-current={i === index}
            onPointerEnter={(e) => {
              if (e.pointerType === "mouse") preview(i);
            }}
            onFocus={() => preview(null)}
            onClick={() => {
              pick(i);
              preview(null);
            }}
          >
            {m.month}
          </button>
        ))}
      </div>
    </figure>
  );
}

export function FindingEvidence({ id }: { id: number }) {
  if (id === 0) return <MarginTrend />;
  if (id === 3)
    return (
      <figure className="proof share">
        <svg aria-hidden viewBox="0 0 80 80">
          <circle
            cx="40"
            cy="40"
            r="32"
            fill="none"
            stroke="var(--line)"
            strokeWidth="9"
          />
          <circle
            cx="40"
            cy="40"
            r="32"
            fill="none"
            stroke="var(--tone)"
            strokeWidth="9"
            pathLength="100"
            strokeDasharray="28 100"
            transform="rotate(-90 40 40)"
          />
          <text
            x="40"
            y="45"
            textAnchor="middle"
            fill="currentColor"
            fontSize="15"
          >
            28%
          </text>
        </svg>
        <figcaption>
          December sales
          <br />
          Atlas · 28%
          <br />
          Other clients · 72%
        </figcaption>
      </figure>
    );
  if (id === 4 || id === 5) {
    const seats = id === 4;
    return (
      <figure className="proof">
        <figcaption>
          {seats ? "18 inactive seats × $50" : "43 on time · 7 late"}
        </figcaption>
        <div
          className="proof-grid"
          aria-hidden
          style={{
            gridTemplateColumns: "repeat(" + (seats ? 9 : 10) + ",1fr)",
          }}
        >
          {Array.from({ length: seats ? 18 : 50 }, (_, i) => (
            <i
              key={i}
              style={{
                animationDelay: i * 5 + "ms",
                background: seats || i >= 43 ? "var(--tone)" : "var(--green)",
              }}
            />
          ))}
        </div>
        <span>
          {seats ? "60 days without activity" : "86% delivered on time"}
        </span>
      </figure>
    );
  }
  const [title, a, x, b, y] = pairs[id]!;
  const signed = y < 0;
  const comparisonColor = (i: number, value: number) =>
    id === 7 ? (i ? CHART_COLORS.expenses : CHART_COLORS.revenue) :
      value < 0 ? "rgb(var(--c-fin-negative-fill))" : i ? "var(--tone)" : "rgb(var(--c-fin-positive-fill))";
  return (
    <figure className="proof">
      <figcaption>{title}</figcaption>
      {[x, y].map((v, i) => (
        <div key={i} className="proof-row">
          <span>{i ? b : a}</span>
          <b>{money(Math.round(v))}</b>
          <div className={signed ? "signed" : ""} aria-hidden>
            <i
              style={{
                width:
                  (Math.abs(v) / Math.max(x, Math.abs(y))) *
                    (signed ? 50 : 100) +
                  "%",
                background: comparisonColor(i, v),
                marginLeft: signed && v > 0 ? "50%" : 0,
                transformOrigin: v < 0 ? "right" : "left",
              }}
            />
          </div>
        </div>
      ))}
    </figure>
  );
}

// Small previews use the same scales and values as their expanded evidence.
export function EvidencePreview({ id }: { id: number }) {
  const pair = pairs[id];
  if (pair) {
    const a = pair[2],
      b = pair[4];
    const scale = (b < 0 ? 39 : 78) / Math.max(a, Math.abs(b));
    const origin = b < 0 ? 40 : 1;
    return (
      <svg viewBox="0 0 80 28" aria-hidden>
        {[a, b].map((v, i) => (
          <rect
            key={i}
            x={origin + Math.min(v, 0) * scale}
            y={4 + i * 12}
            width={Math.abs(v) * scale}
            height="7"
            rx="3.5"
            fill={id === 7 ? (i ? CHART_COLORS.expenses : CHART_COLORS.revenue) : i ? (v < 0 ? "rgb(var(--c-fin-negative-fill))" : "currentColor") : "rgb(var(--c-fin-positive-fill))"}
          />
        ))}
      </svg>
    );
  }
  if (id === 0)
    return (
      <svg viewBox="0 0 264 94" aria-hidden>
        <path d={curve} stroke="currentColor" strokeWidth="7" fill="none" />
      </svg>
    );
  if (id === 3)
    return (
      <svg viewBox="0 0 80 34" aria-hidden>
        <circle
          cx="40"
          cy="17"
          r="14"
          fill="none"
          stroke="var(--line)"
          strokeWidth="5"
        />
        <circle
          cx="40"
          cy="17"
          r="14"
          fill="none"
          stroke="currentColor"
          pathLength="100"
          strokeDasharray="28 100"
          transform="rotate(-90 40 17)"
          strokeWidth="5"
        />
      </svg>
    );
  const cols = id === 4 ? 9 : 10;
  return (
    <svg viewBox="0 0 80 30" aria-hidden>
      {Array.from({ length: id === 4 ? 18 : 50 }, (_, i) => (
        <rect
          key={i}
          x={(i % cols) * 8}
          y={Math.floor(i / cols) * (id === 4 ? 14 : 6)}
          width="6"
          height={id === 4 ? 11 : 4}
          rx="1"
          fill={id === 4 || i >= 43 ? "currentColor" : "var(--green)"}
        />
      ))}
    </svg>
  );
}
