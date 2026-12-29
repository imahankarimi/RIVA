import { useState } from "react";
import { history } from "./demo";
import { Reading } from "./Motion";

// Shared monthly growth scale for both series, including contractions.
const series = [0, 1].map((k) =>
  history
    .slice(6)
    .map(
      ({ values }, i) => 100 * (values[k]! / history[i + 5]!.values[k]! - 1),
    ),
);
const y = (value: number) => 82 - value * 3.6;
const traces = series.map((values) =>
  values.reduce((path, value, i) => {
    const x = 30 + i * 60;
    return i === 0
      ? `M30 ${y(value)}`
      : path +
          ` C${x - 36} ${y(values[i - 1]!)} ${x - 24} ${y(value)} ${x} ${y(value)}`;
  }, ""),
);

export function MarginComparison() {
  const [selected, setMonth] = useState(11);
  const [preview, previewMonth] = useState<number | null>(null);
  const month = preview ?? selected;
  const now = history[month]!,
    prior = history[month - 1]!;
  const growth = series.map((values) => values[month - 6]!);
  const spread = growth[1]! - growth[0]!;
  const gap = Number(Math.abs(spread).toFixed(1));
  const comparison =
    gap === 0
      ? "Revenue and expenses changed at the same rate"
      : growth.every(value => value < 0)
        ? `${spread > 0 ? "Revenue" : "Expenses"} fell ${gap} pp more`
        : `${spread > 0 ? "Expense" : "Revenue"} growth led by ${gap} pp`;
  const change = now.values[5]! - prior.values[5]!;
  const signed = (n: number) => (n > 0 ? "+" : "") + Number(n.toFixed(1));
  return (
    <div className="margin-comparison" dir="ltr">
      <div className="margin-heading">
        Net margin{" "}
        <span>
          {now.name} vs {prior.name} 2026
        </span>
      </div>
      <div className="margin-reading" aria-live="polite">
        <Reading>{Number(now.values[5]!.toFixed(1)) + "%"}</Reading>
        <span className="margin-delta" data-down={change < 0}>
          {signed(change)} percentage points
        </span>
      </div>
      {growth.map((value, i) => (
        <div className="growth" key={i}>
          <span>{i ? "Expenses" : "Revenue"}</span>
          <span className="growth-track" aria-hidden>
            <span style={{ transform: "scaleX(" + value / 25 + ")" }} />
          </span>
          <b>{signed(value)}%</b>
        </div>
      ))}
      <div
        className="growth-history"
        onPointerMove={(event) => {
          if (event.pointerType !== "touch" || !event.buttons) return;
          const { left, width } = event.currentTarget.getBoundingClientRect();
          const index = Math.max(
            0,
            Math.min(5, Math.floor((6 * (event.clientX - left)) / width)),
          );
          setMonth(index + 6);
        }}
        onPointerLeave={() => previewMonth(null)}
        onPointerCancel={() => previewMonth(null)}
      >
        <svg viewBox="0 0 360 106" preserveAspectRatio="none" aria-hidden>
          <defs>
            <linearGradient id="growth-halo" x2="0" y2="1">
              <stop stopColor="currentColor" stopOpacity=".24" />
              <stop offset="1" stopColor="currentColor" stopOpacity="0" />
            </linearGradient>
          </defs>
          <path
            d="M0 10H360 M0 46H360"
            stroke="currentColor"
            opacity=".14"
            strokeDasharray="2 4"
          />
          <path d="M0 82H360" stroke="currentColor" opacity=".27" />
          <text x="0" y="78" fill="currentColor" fontSize="10">
            0%
          </text>
          <g className="growth-lines">
            {series.map((_, i) => (
              <path
                key={i}
                d={traces[i] + " L330 82 H30 Z"}
                fill={i ? "var(--cost)" : "var(--sales)"}
                opacity=".07"
              />
            ))}
            {traces.map((path, i) => (
              <g key={i} style={{ color: i ? "var(--cost)" : "var(--sales)" }}>
                <path
                  d={path}
                  fill="none"
                  stroke="currentColor"
                  strokeWidth="2.3"
                  vectorEffect="non-scaling-stroke"
                />
                <path
                  d={path}
                  fill="none"
                  stroke="currentColor"
                  opacity=".09"
                  strokeWidth="8"
                />
              </g>
            ))}
          </g>
          <g
            className="growth-cursor"
            style={{ transform: `translateX(${30 + 60 * (month - 6)}px)` }}
          >
            <rect
              x="-28"
              width="56"
              height="106"
              fill="url(#growth-halo)"
              rx="8"
            />
            <path d="M0 0V106" stroke="currentColor" opacity=".36" />
            {growth.map((value, i) => (
              <circle
                key={i}
                style={{ transform: `translateY(${y(value)}px)` }}
                r="4"
                fill={i ? "var(--cost)" : "var(--sales)"}
                stroke="var(--night)"
                strokeWidth="1.5"
              />
            ))}
          </g>
        </svg>
        <div
          role="group"
          aria-label="Compare a month with the previous month"
          className="compare-months"
        >
          {history.slice(6).map(({ name }, i) => (
            <button
              type="button"
              aria-label={`${name}, revenue ${signed(series[0]![i]!)}%, expenses ${signed(series[1]![i]!)}%`}
              aria-pressed={selected === i + 6}
              data-current={month === i + 6}
              onPointerEnter={(event) => {
                if (event.pointerType !== "touch") previewMonth(i + 6);
              }}
              onFocus={() => previewMonth(null)}
              onKeyDown={(event) => {
                if (event.key !== "ArrowLeft" && event.key !== "ArrowRight")
                  return;
                event.preventDefault();
                const next = (i + (event.key === "ArrowRight" ? 1 : 5)) % 6;
                setMonth(next + 6);
                event.currentTarget.parentElement
                  ?.querySelectorAll("button")
                  [next]?.focus();
              }}
              key={name}
              onClick={() => {
                previewMonth(null);
                setMonth(i + 6);
              }}
            >
              <span>{name}</span>
            </button>
          ))}
        </div>
      </div>
      <div className="growth-summary" data-down={spread > 0}>
        <b>{now.name}</b>
        {comparison}
      </div>
    </div>
  );
}
