import { useState } from "react";
import { motion } from "framer-motion";
import { DURATION, EASE_STANDARD } from "@/lib/motion/tokens";
import s from "./Advisor.module.css";
import type { StoryProps } from "./Advisor";

// Northstar demo, December actual followed by Jan–Mar scenarios in whole USD.
// The fourth series applies the cost adjustment to the expected sales path.
const scenarios = [
  { name: "best", note: "up", profit: [26964, 41460, 42068, 37276] },
  { name: "expected", note: "base", profit: [26964, 28000, 28400, 23800] },
  { name: "worst", note: "down", profit: [26964, 12500, 12660, 8220] },
  { name: "expected", note: "custom", profit: [26964, 31060, 31508, 26956] },
];

function curve(values: number[], reverse = false) {
  return values
    .map((amount, i) => {
      const y = 200 - amount / 240;
      if (!i) return reverse ? `L490 ${y}` : `M10 ${y}`;
      const x = reverse ? 490 - i * 160 : 10 + i * 160;
      const mid = reverse ? x + 80 : x - 80;
      return `C${mid} ${200 - values[i - 1]! / 240} ${mid} ${y} ${x} ${y}`;
    })
    .join(" ");
}

export function AdvisorForecast({ copy, money, animate }: StoryProps) {
  const [choice, select] = useState(1);
  const current = scenarios[choice]!;
  const months = copy("months").split(",");
  const duration = animate ? DURATION.barChart : 0;
  return (
    <>
      <div className={s.tabs}>
        <span>{copy("scenario")}</span>
        {scenarios.slice(0, 3).map(({ name }, index) => (
          <button
            key={name}
            data-beat={name}
            aria-pressed={current.name === name}
            onClick={() => select(index)}
          >
            {copy(name)}
          </button>
        ))}
      </div>
      <div className={s.reading}>
        <div>
          {copy("project")}
          <strong key={choice} dir="ltr">
            {money(current.profit[1]!)}
          </strong>
        </div>
        <span>
          {copy("projection")}
          <bdi>{money(current.profit.slice(1).reduce((sum, value) => sum + value, 0))}</bdi>
        </span>
      </div>
      <div className={s.chart} dir="ltr">
        <div className={s.plot}>
          <svg
            viewBox="0 0 500 205"
            preserveAspectRatio="none"
            role="img"
            aria-label={current.profit.map((v, i) => months[i] + " " + money(v)).join(", ")}
          >
            {[0, 1, 2, 3, 4].map((i) => (
              <path key={i} d={`M10 ${i * 50}h480`} className={s.rule} />
            ))}
            <path
              className={s.range}
              d={curve(scenarios[0]!.profit) + curve([...scenarios[2]!.profit].reverse(), true) + "Z"}
            />
            {scenarios.slice(0, 3).map((row) => (
              <path key={row.name} d={curve(row.profit)} />
            ))}
            <motion.path
              className={s.selected}
              initial={false}
              animate={{ d: curve(current.profit) }}
              transition={{ duration, ease: EASE_STANDARD }}
            />
          </svg>
          {current.profit.map((amount, i) => (
            <i
              key={i}
              aria-hidden
              style={{
                insetInlineStart: 2 + i * 32 + "%",
                top: ((200 - amount / 240) / 205) * 100 + "%",
              }}
            />
          ))}
        </div>
        <div className={s.axis}>
          {months.map((month) => (
            <span key={month}>{month}</span>
          ))}
        </div>
      </div>
      <div className={s.foot}>
        <span key={choice}>{copy(current.note)}</span>
        <button
          data-beat="adjust"
          aria-pressed={choice === 3}
          onClick={() => select(choice === 3 ? 1 : 3)}
        >
          {copy("adjust")}
        </button>
      </div>
    </>
  );
}
