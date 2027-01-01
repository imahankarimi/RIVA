import "./outlook.css";
import { CHART_COLORS } from "../reports/chartColors";
import { useWorkspace } from "./workspace";
import { memo, useId, useRef, useLayoutEffect, useState } from "react";
import { Reading } from "./Motion";
import {
  ResponsiveContainer,
  ComposedChart,
  Area,
  Line,
  XAxis,
  YAxis,
  Tooltip,
  CartesianGrid,
  ReferenceArea,
  ReferenceLine,
} from "recharts";
import {
  Demo,
  Update,
  scenarioRows,
  weeklyActuals,
  decemberReview,
  history,
  metrics,
  fmt,
  months,
} from "./demo";
export const Wave = memo(function Wave() {
  return (
    <svg
      className="wave"
      aria-hidden
      viewBox="0 0 640 260"
      preserveAspectRatio="none"
    >
      <defs>
        <linearGradient id="tide">
          <stop stopColor="#2784ff" stopOpacity="0" />
          <stop offset=".36" stopColor="#186aff" />
          <stop offset=".68" stopColor="#5dfaff" />
          <stop offset="1" stopColor="#3572ff" />
        </linearGradient>
      </defs>
      {[0, 1, 2].map((layer) => (
        <g key={layer}>
          {Array.from(
            { length: 86 },
            (_, i) =>
              i % 3 === layer && (
                <path
                  key={i}
                  d={`M0 ${195 + i * 0.9} C180 ${275 - i * 2.7} 210 ${-80 + i * 4.5} 380 ${116 + i * 1.35} S540 ${-10 + i * 3.4} 680 ${55 + i * 0.95}`}
                  stroke="url(#tide)"
                  fill="none"
                  strokeWidth={i % 9 === 0 ? 1.3 : 0.7}
                  opacity={0.75 - i * 0.006}
                />
              ),
          )}
        </g>
      ))}
      {Array.from({ length: 150 }, (_, i) => (
        <circle
          key={i}
          cx={110 + ((i * 137) % 530)}
          cy={(i * i * 73) % 260}
          r={i % 7 === 0 ? 1.6 : 0.75}
          fill="#91ebff"
          opacity={(i % 9) / 12}
        />
      ))}
    </svg>
  );
});
export function Spark({ k, end }: { k: number; end: number }) {
  const id = useId(),
    vals = history.slice(0, end + 1).map((h) => h.values[k]!),
    min = Math.min(...vals),
    range = Math.max(...vals) - min;
  const points = vals.map((v, i) => [
    (i * 110) / (vals.length - 1),
    34 - ((v - min) * 30) / (range || 1),
  ]);
  const depth = k === 0 ? CHART_COLORS.revenueDepth : k === 1 ? CHART_COLORS.expensesDepth : "currentColor";
  const path = points
    .map(([x = 0, y], i) => (i ? `L${x} ${y}` : `M0 ${y}`))
    .join(" ");
  return (
    <svg
      className="spark"
      key={end}
      width="100%"
      height="42"
      viewBox="0 0 116 42"
      preserveAspectRatio="none"
      aria-hidden
    >
      <defs>
        <linearGradient id={id} x2="0" y2="1">
          <stop stopColor="currentColor" stopOpacity=".25" />
          <stop offset="1" stopColor={depth} stopOpacity="0" />
        </linearGradient>
      </defs>
      <path d={path + "V42H0Z"} fill={`url(#${id})`} />
      <path
        d={path}
        fill="none"
        stroke="currentColor"
        strokeLinejoin="round"
        strokeWidth="2"
        vectorEffect="non-scaling-stroke"
      />
      <circle cx="110" cy={points.at(-1)?.[1]} r="2.6" fill="currentColor" />
    </svg>
  );
}
export function Plot({
  k,
  end = 11,
  future = [],
  compare = false,
  range,
}: {
  k: number;
  end?: number;
  future?: number[][];
  compare?: false | [string, string];
  range?: number[][];
}) {
  // Defer hidden evidence charts until their disclosure is opened.
  const host = useRef<HTMLDivElement>(null);
  const [visible, reveal] = useState(false);
  useLayoutEffect(() => {
    const disclosure = host.current?.closest("details");
    if (!disclosure || disclosure.open) {
      reveal(true);
      return;
    }
    const open = () => {
      if (disclosure.open) reveal(true);
    };
    disclosure.addEventListener("toggle", open);
    return () => disclosure.removeEventListener("toggle", open);
  }, []);
  const actualColor = k === 0 ? CHART_COLORS.revenue : k === 1 ? CHART_COLORS.expenses : compare ? "var(--accent)" : "#508cff";
  const projectionColor = k === 0 ? CHART_COLORS.revenue : k === 1 ? CHART_COLORS.expenses : compare ? "var(--green)" : "#10bba7";
  const comparisonColor = k === 0 ? CHART_COLORS.revenueDepth : k === 1 ? CHART_COLORS.expensesDepth : compare ? "var(--outlook-alt)" : "#eb9846";
  const rows = history
    .slice(future.length ? 7 : 0, end + 1)
    .map((h) => ({ name: h.name, Actual: h.values[k] }));
  const data = [
    ...rows.slice(0, -1),
    {
      ...rows.at(-1),
      Projection: future.length ? rows.at(-1)?.Actual : undefined,
      Range: range ? [rows.at(-1)?.Actual, rows.at(-1)?.Actual] : undefined,
      Comparison: compare ? rows.at(-1)?.Actual : undefined,
    },
    ...future.map(([Projection, Comparison], i) => ({
      name: months[i] + " ’27",
      Projection,
      Range: range?.[i],
      Comparison,
    })),
  ];
  return (
    <div
      dir="ltr"
      ref={host}
      className="plot"
      role="group"
      aria-label={metrics[k] + " trend"}
    >
      {visible && (
        <ResponsiveContainer width="100%" height={250}>
          <ComposedChart
            accessibilityLayer
            data={data}
            margin={{ right: 20, top: 15 }}
          >
            <CartesianGrid
              vertical={false}
              stroke="var(--line)"
              strokeDasharray="4 4"
            />
            {compare && (
              <ReferenceArea
                x1="Dec"
                x2={data.at(-1)?.name}
                fill="var(--green)"
                fillOpacity={0.055}
              />
            )}
            {compare && (
              <ReferenceLine
                x="Dec"
                stroke="var(--muted)"
                strokeDasharray="3 4"
              />
            )}
            <XAxis
              dataKey="name"
              tickLine={false}
              axisLine={false}
              fontSize={11}
              stroke="var(--muted)"
            />
            <YAxis
              width={compare ? 55 : 72}
              domain={["auto", "auto"]}
              tickFormatter={(v) =>
                compare && Math.abs(v) >= 1000
                  ? "$" + Number((v / 1000).toFixed(1)) + "k"
                  : fmt(v, k)
              }
              fontSize={11}
              axisLine={false}
              tickLine={false}
              stroke="var(--muted)"
            />
            <Tooltip
              content={
                compare
                  ? ({ active, label, payload }) =>
                      active && payload?.length ? (
                        <div className="outlook-tip">
                          <b>
                            {label}
                            {payload.some((e) => e.dataKey === "Actual")
                              ? " 2026"
                              : ""}
                          </b>
                          {payload
                            .filter(
                              (e) => label !== "Dec" || e.dataKey === "Actual",
                            )
                            .map((e) => (
                              <div key={String(e.dataKey)}>
                                <span><i style={{ backgroundColor: e.color }} />{e.name}</span>
                                <b className="tip-value">
                                  {Array.isArray(e.value)
                                    ? e.value
                                        .map((v) => fmt(Number(v), k))
                                        .join(" – ")
                                    : fmt(Number(e.value), k)}
                                </b>
                              </div>
                            ))}
                        </div>
                      ) : null
                  : undefined
              }
              isAnimationActive={false}
              wrapperStyle={{maxWidth:"min(15rem, 64vw)", pointerEvents:"none"}}
              contentStyle={{
                background: "var(--panel)",
                maxWidth:"100%", whiteSpace:"normal", overflowWrap:"anywhere",
                boxShadow:"var(--shadow-raised)",
                borderRadius: "var(--r-md)",
                borderColor: "var(--line)",
              }}
              formatter={(v) =>
                Array.isArray(v)
                  ? v.map((x) => fmt(Number(x), k)).join(" – ")
                  : fmt(Number(v), k)
              }
              animationDuration={0}
            />
            {range && (
              <Area
                dataKey="Range"
                type="linear"
                fill="#508cff"
                fillOpacity={0.13}
                stroke="none"
                isAnimationActive={false}
              />
            )}
            {["Actual", "Projection", "Comparison"].map((key, i) => (
              <Line
                key={key + "-" + k + "-" + end + "-" + future.length}
                type="monotone"
                dataKey={key}
                name={compare ? ["Actual", ...compare][i] : key}
                stroke={
                  [actualColor, projectionColor, comparisonColor][i]
                }
                strokeWidth={3}
                strokeDasharray={i === 2 ? "5 5" : i ? "10 3" : undefined}
                dot={false}
                isAnimationActive={false}
              />
            ))}
          </ComposedChart>
        </ResponsiveContainer>
      )}
    </div>
  );
}
export function Forecast({ d, update }: { d: Demo; update: Update }) {
  const [s, set] = useWorkspace("forecast.set", d.scenarios[0]!),
    [other, pick] = useWorkspace("forecast.pick", 2),
    [n, horizon] = useWorkspace("forecast.horizon", 6),
    [k, metric] = useWorkspace("forecast.metric", 0),
    [name, rename] = useWorkspace("forecast.rename", "");
  const [band, showBand] = useState(false);
  const rows = scenarioRows(n, s, d.scenarios[other] ?? d.scenarios[0]!);
  const bounds = band
    ? scenarioRows(n, d.scenarios[1]!, d.scenarios[2]!).map((pair) =>
        pair.map((v) => v[k]!).sort((a, b) => a - b),
      )
    : undefined;
  const duplicate = d.scenarios.some((x) => x.name === name.trim());
  const [week, review] = useWorkspace("forecast.review", 4);
  const estimate = decemberReview
    .slice(0, week)
    .reduce((total, period) => total + period[k]!, 0);
  const actual = history[11]!.values[k]!;
  const base = d.scenarios.find((x) => x.name === s.name);
  const adjusted =
    !base ||
    base.sales !== s.sales ||
    base.cost !== s.cost ||
    base.delay !== s.delay;
  const primary = s.name + (adjusted ? " (adjusted)" : "");
  const secondary = (d.scenarios[other] ?? d.scenarios[0]!).name;
  const total = (i: number, j: number) =>
    rows.reduce((sum, row) => sum + row[j]![i]!, 0);
  const difference = total(k, 0) - total(k, 1);
  const signed = (v: number) => (v > 0 ? "+" : "") + fmt(v, k);

  return (
    <>
      <div className="forecast-tools">
        <label>
          Scenario
          <select
            aria-label="Scenario"
            value={s.name}
            onChange={(e) =>
              set(d.scenarios.find((x) => x.name === e.target.value)!)
            }
          >
            {d.scenarios.map((x) => (
              <option key={x.name}>{x.name}</option>
            ))}
          </select>
        </label>
        <label>
          Compare with
          <select
            aria-label="Comparison"
            value={other}
            onChange={(e) => pick(+e.target.value)}
          >
            {d.scenarios.map((x, i) => (
              <option key={x.name} value={i}>
                {x.name}
              </option>
            ))}
          </select>
        </label>
        <div className="outlook-period">
          Forecast horizon
          <div role="group" aria-label="Horizon">
            {[3, 6, 12].map((i) => (
              <button key={i} aria-pressed={i === n} onClick={() => horizon(i)}>
                {i} months
              </button>
            ))}
          </div>
        </div>
      </div>
      <section className="outlook">
        <div className="outlook-caption">
          {primary} totals · Jan – {months[n - 1]} 2027
        </div>
        <div
          className="outlook-metrics"
          role="group"
          aria-label="Select a metric to compare"
        >
          {metrics.slice(0, 4).map((m, i) => {
            const pairs = rows.map((row) => row.map((values) => values[i]!));
            const min = Math.min(...pairs.flat()),
              span = Math.max(...pairs.flat()) - min || 1;
            return (
              <button key={m} aria-pressed={k === i} onClick={() => metric(i)}>
                <span>{m}</span>
                <strong>
                  <Reading>{fmt(total(i, 0), i)}</Reading>
                </strong>
                <svg
                  key={n + primary + secondary}
                  aria-hidden
                  viewBox="0 0 200 32"
                  preserveAspectRatio="none"
                >
                  {[1, 0].map((j) => (
                    <polyline
                      key={j}
                      points={pairs
                        .map(
                          (pair, t) =>
                            (t * 200) / (n - 1) +
                            "," +
                            (29 - (26 * (pair[j]! - min)) / span),
                        )
                        .join(" ")}
                      fill="none"
                      stroke={i === 0 ? (j ? CHART_COLORS.revenueDepth : CHART_COLORS.revenue) : i === 1 ? (j ? CHART_COLORS.expensesDepth : CHART_COLORS.expenses) : j ? "var(--outlook-alt)" : "var(--green)"}
                      strokeDasharray={j ? "4 4" : undefined}
                      strokeWidth={j ? 1.6 : 2.2}
                      vectorEffect="non-scaling-stroke"
                    />
                  ))}
                </svg>
              </button>
            );
          })}
        </div>
        <div className="outlook-heading">
          <div>
            <h2>Monthly {metrics[k]!.toLowerCase()}</h2>
            <div className="outlook-key">
              <span>Actuals · 2026</span>
              <span>{primary}</span>
              <span>{secondary}</span>
            </div>
          </div>
          <div aria-live="polite" className="outlook-gap">
            <strong>
              <Reading>{signed(difference)}</Reading>
            </strong>
            <span>
              {n}-month difference vs {secondary}
            </span>
          </div>
        </div>
        <div className="forecast-plot" key={s.name + ":" + other}>
          <Plot
            k={k}
            future={rows.map((x) => x.map((y) => y[k]!))}
            compare={[primary, secondary]}
            range={bounds}
          />
        </div>
        <label>
          <input
            type="checkbox"
            role="switch"
            checked={band}
            onChange={() => showBand(!band)}
          />
          Show Best–Worst scenario range
        </label>
        {band && (
          <p className="state-label">
            The shaded area spans the two sample presets. It does not estimate
            probability.
          </p>
        )}
        <details>
          <summary>Monthly comparison · 2027</summary>
          <div className="outlook-table">
            <table>
              <thead>
                <tr>
                  <th>Month</th>
                  <th>{primary}</th>
                  <th>{secondary}</th>
                  <th>Difference</th>
                </tr>
              </thead>
              <tbody>
                {rows.map((x, i) => (
                  <tr key={i}>
                    <th scope="row">{months[i]}</th>
                    <td>{fmt(x[0]![k]!, k)}</td>
                    <td>{fmt(x[1]![k]!, k)}</td>
                    <td>{signed(x[0]![k]! - x[1]![k]!)}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </details>
      </section>
      <section>
        <h2>December forecast review</h2>
        <p>
          Original December estimate vs recorded {metrics[k]?.toLowerCase()}.
          Weekly updates show cumulative figures.
        </p>
        <div className="row">
          {[1, 2, 3, 4].map((i) => (
            <button
              key={i}
              aria-pressed={week === i}
              className={week === i ? "selected" : "control"}
              onClick={() => review(i)}
            >
              {i === 4 ? "Month end" : "Week " + i}
            </button>
          ))}
        </div>
        <p key={week + "-" + k} className="state-label">
          Forecast {fmt(estimate, k)} · Actual{" "}
          {fmt(
            week === 4
              ? actual
              : weeklyActuals.slice(0, week).reduce((t, x) => t + x[k]!, 0),
            k,
          )}
        </p>
        <p>
          Month-end variance{" "}
          {fmt(actual - decemberReview.reduce((t, x) => t + x[k]!, 0), k)}. One
          month is insufficient to establish reliability.
        </p>
      </section>
      <section className="scenario-studio">
        <h2>Scenario studio</h2>
        <p>
          Illustrative monthly estimates. Cash adjustments assume same-month
          settlement. Confidence falls beyond March as renewals become
          uncertain.
        </p>
        <div className="scenario-controls">
          {(["sales", "cost"] as const).map((key) => {
            const value = s[key];
            return (
              <label key={key}>
                <span>{key === "sales" ? "Revenue" : "Expenses"} vs expected</span>
                <output>{value > 0 ? "+" : ""}{value}%</output>
                <input
                  aria-label={key === "sales" ? "Revenue vs expected" : "Expenses vs expected"}
                  aria-valuetext={value + "%"}
                  style={{
                    backgroundSize: "50% 4px, 1px 12px, 100% 4px",
                    backgroundPosition: value < 0 ? "left, center, center" : "right, center, center",
                    backgroundImage: `linear-gradient(to ${value < 0 ? "left" : "right"}, ${key === "sales" ? CHART_COLORS.revenue : CHART_COLORS.expenses} ${Math.abs(value) / 15 * 100}%, transparent 0), linear-gradient(var(--muted),var(--muted)), linear-gradient(var(--line),var(--line))`,
                  }}
                  type="range"
                  min="-15"
                  max="15"
                  value={value}
                  onChange={(e) => set({ ...s, [key]: +e.target.value })}
                />
                <small aria-hidden="true">−15%</small>
                <small aria-hidden="true">+15%</small>
              </label>
            );
          })}
        </div>
        <label className="receipt-delay">
          Move $24,000 receipt from February to March
          <input
            type="checkbox"
            role="switch"
            checked={s.delay}
            onChange={() => set({ ...s, delay: !s.delay })}
          />
        </label>
        <form
          className="row"
          onSubmit={(e) => {
            e.preventDefault();
            const next = { ...s, name: name.trim() };
            update({ scenarios: [...d.scenarios, next] }, "Saved " + next.name);
            set(next);
            rename("");
          }}
        >
          <input
            aria-label="Scenario name"
            placeholder="Scenario name"
            aria-invalid={duplicate}
            value={name}
            onChange={(e) => rename(e.target.value)}
          />
          <button
            className="primary"
            disabled={
              !d.settings["Allow scenario saving"] || !name.trim() || duplicate
            }
          >
            Save scenario
          </button>
        </form>
        {duplicate && <p role="alert">That scenario name is already in use.</p>}
        {!d.settings["Allow scenario saving"] && (
          <p role="status">Saving is disabled in Preferences.</p>
        )}
      </section>
    </>
  );
}
