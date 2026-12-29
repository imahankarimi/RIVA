import { useId, useMemo, useState } from "react";

type Point = { day: string; amount: number; x: number; y: number };

function trace(points: Point[], layer: number) {
  let path = "";
  let previous = 0;
  points.forEach(({ x, y }, i) => {
    // The top edge is the running total. The fine threads fold into its shadow.
    const height =
      y + layer * (112 - y) * (0.66 + 0.3 * Math.cos(x / 87 + layer * 4));
    const last = points[i - 1];
    if (!last) path = `M0 ${height}`;
    else {
      const mid = (last.x + x) / 2;
      path += ` C${mid} ${previous} ${mid} ${height} ${x} ${height}`;
    }
    previous = height;
  });
  return path;
}

export function LedgerFlow({
  rows,
  locale,
  money,
  expenses,
}: {
  rows: { date: string; amount: number }[];
  locale: string;
  money: (amount: number) => string;
  expenses: boolean;
}) {
  const id = useId().replace(/:/g, "");
  const [cursor, setCursor] = useState<number | null>(null);
  const points = useMemo(() => {
    const days = new Map<string, number>();
    for (const row of rows) {
      const day = row.date.slice(0, 10);
      days.set(
        day,
        (days.get(day) ?? 0) + (expenses ? -row.amount : row.amount),
      );
    }
    let sum = 0,
      low = 0,
      high = 0;
    const series = [...days.keys()].sort().map((day, i) => {
      sum += days.get(day) ?? 0;
      low = Math.min(low, sum);
      high = Math.max(high, sum);
      return {
        day,
        amount: sum,
        x: days.size === 1 ? 500 : (i * 500) / (days.size - 1),
        y: 0,
      };
    });
    for (const point of series)
      point.y = 91 - (78 * (point.amount - low)) / (high - low || 1);
    return series;
  }, [rows, expenses]);
  const paths = useMemo(() => {
    // Limit decorative geometry for long histories, keeping every day selectable.
    const sample = points.filter(
      (_, i) =>
        i % Math.ceil(points.length / 150) === 0 || i === points.length - 1,
    );
    return Array.from({ length: 24 }, (_, i) =>
      trace(i ? sample : points, i / 24),
    );
  }, [points]);
  const index = Math.min(cursor ?? points.length - 1, points.length - 1);
  const active = points[index],
    first = points[0],
    last = points[points.length - 1];
  if (!active || !first || !last) return null;
  const fa = locale === "fa";
  const date = (p: Point) =>
    new Date(p.day + "T12:00:00").toLocaleDateString(locale, {
      month: "short",
      day: "numeric",
      year: "numeric",
    });
  const title = fa
    ? "جمع تجمعی در روزهای تراکنش"
    : "Running total by active day";
  return (
    <div className="ledger-flow">
      <div className="flow-caption">
        <small>
          {first === last
            ? date(first)
            : cursor === null
              ? title
              : date(active)}
        </small>
        <bdi>
          {first === last
            ? fa
              ? "یک روز"
              : "One active day"
            : cursor === null
              ? fa
                ? "↔ مرور"
                : "↔ Explore"
              : money(active.amount)}
        </bdi>
      </div>
      <div className="flow-plot" dir="ltr">
        <svg
          viewBox="0 0 500 112"
          preserveAspectRatio="none"
          aria-hidden="true"
        >
          <defs>
            <linearGradient id={id} gradientUnits="userSpaceOnUse" x2="500">
              <stop stopColor="rgb(var(--flow-start))" />
              <stop offset="1" stopColor="rgb(var(--tone))" />
            </linearGradient>
          </defs>
          <g stroke={`url(#${id})`} fill="none">
            {paths.map((path, i) => (
              <path
                key={i}
                d={points.length === 1 ? path + " H500" : path}
                vectorEffect="non-scaling-stroke"
                strokeWidth={i ? 0.85 : 2.5}
                opacity={i ? 0.56 - i * 0.021 : 1}
              />
            ))}
          </g>
        </svg>
        <i style={{ left: active.x / 5 + "%", top: active.y / 1.12 + "%" }} />
        <input
          type="range"
          disabled={first === last}
          min={0}
          max={points.length - 1}
          value={index}
          aria-label={title}
          aria-valuetext={date(active) + " " + money(active.amount)}
          onPointerMove={(e) => {
            const rect = e.currentTarget.getBoundingClientRect();
            setCursor(
              Math.round(
                Math.min(1, Math.max(0, (e.clientX - rect.left) / rect.width)) *
                  (points.length - 1),
              ),
            );
          }}
          onChange={(e) => setCursor(Number(e.target.value))}
          onFocus={() => setCursor(index)}
          onBlur={() => setCursor(null)}
          onPointerLeave={(e) => {
            if (
              e.pointerType === "mouse" &&
              !e.currentTarget.matches(":focus-visible")
            )
              setCursor(null);
          }}
          onKeyDown={(e) => {
            if (e.key === "Escape") e.currentTarget.blur();
          }}
        />
      </div>
      <div className="flow-dates" dir="ltr">
        {first !== last && <bdi>{date(first)}</bdi>}
        {last !== first && <bdi>{date(last)}</bdi>}
      </div>
    </div>
  );
}
