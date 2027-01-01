import { useId } from "react";
import { motion, useReducedMotion } from "framer-motion";
import { DURATION, EASE_REVEAL } from "@/lib/motion/tokens";
import s from "./Advisor.module.css";

// Adapt the product's contour family and priority wave to the landing palette.
export function AdvisorCompass({ shape }: { shape: "wave" | "health" | "memory" | "plan" | "profile" }) {
  const id = useId();
  return (
    <svg
      aria-hidden
      className={s[shape]}
      viewBox="0 0 600 200"
      preserveAspectRatio={shape === "wave" || shape === "plan" ? "none" : "xMidYMid meet"}
    >
      <defs>
        <linearGradient id={id}>
          <stop stopColor="var(--steel)" stopOpacity=".4" />
          <stop offset=".46" stopColor="var(--ice)" />
          <stop offset="1" stopColor="var(--steel)" />
        </linearGradient>
      </defs>
      <g stroke={`url(#${id})`} fill="none" strokeWidth=".9">
        {Array.from({ length: 54 }, (_, i) => {
          const f = i / 53;
          if (shape === "wave")
            return (
              <path
                key={i}
                d={`M-20 ${158 + 55 * f} C150 ${210 - 140 * f} 180 ${-76 + 320 * f} 345 ${109 + 66 * f} S520 ${-20 + 260 * f} 630 ${38 + 75 * f}`}
              />
            );
          if (shape === "plan")
            return <path key={i} d={`M0 100 Q75 ${i * 2} 150 100 T300 100 T450 100 T600 100`} />;
          const angle = (f - 0.5) * (shape === "profile" ? 360 : 128);
          return (
            <g key={i} transform={`translate(${300 + (f - 0.5) * 94} 105) rotate(${angle})`}>
              {shape === "memory" ? (
                <rect x="-88" y="-46" width="176" height="92" rx="26" />
              ) : (
                <ellipse rx="105" ry={shape === "health" ? 31 : 65} />
              )}
            </g>
          );
        })}
      </g>
    </svg>
  );
}

export function Trend({
  values,
  second,
  label,
  compact = false,
}: {
  values: number[];
  second?: number[];
  label: string;
  compact?: boolean;
}) {
  const id = useId();
  const reduced = useReducedMotion();
  const all = values.concat(second ?? []);
  const low = Math.min(...all),
    spread = Math.max(...all) - low || 1;
  function path(row: number[]) {
    const step = 480 / (row.length - 1);
    const y = (v: number) => 146 - ((v - low) / spread) * 128;
    return row
      .map((v, i) => {
        const x = 10 + i * step,
          mid = x - step / 2;
        return i === 0 ? `M10 ${y(v)}` : `C${mid} ${y(row[i - 1]!)} ${mid} ${y(v)} ${x} ${y(v)}`;
      })
      .join(" ");
  }
  return (
    <svg
      className={compact ? s.spark : s.trend}
      role="img"
      aria-label={label}
      viewBox="0 0 500 170"
      preserveAspectRatio="none"
    >
      <defs>
        <linearGradient id={id} x2="0" y2="1">
          <stop stopColor="var(--steel)" stopOpacity=".42" />
          <stop offset="1" stopColor="var(--steel)" stopOpacity="0" />
        </linearGradient>
      </defs>
      {!compact && [20, 64, 108, 152].map((y) => <path key={y} className={s.rule} d={`M0 ${y}h500`} />)}
      <path d={path(values) + " V170 H10Z"} fill={`url(#${id})`} />
      {[values, second].map(
        (row, index) =>
          row && (
            <motion.path
              key={index}
              d={path(row)}
              fill="none"
              stroke={index ? "var(--negative)" : "var(--ice)"}
              strokeWidth={compact ? 2 : 3}
              vectorEffect="non-scaling-stroke"
              initial={reduced ? false : { pathLength: 0 }}
              animate={{ pathLength: 1 }}
              transition={{ duration: DURATION.chart, ease: EASE_REVEAL }}
            />
          ),
      )}
    </svg>
  );
}
