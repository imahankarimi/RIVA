"use client";
import { useEffect, useId, useRef } from "react";
import { animate, motion, useInView, useMotionValue, useReducedMotion, useTransform } from "framer-motion";
import type { OverviewStats } from "@/lib/hooks/useOverview";
import { useI18n } from "@/lib/i18n";
import { useBusiness } from "@/app/providers";
import { formatCurrency } from "@/lib/currency";
import Link from "next/link";
export function HealthScoreCard({ stats }: { stats: OverviewStats }) {
  const { locale } = useI18n(),
    fa = locale === "fa";
  const { business } = useBusiness();
  const money = (n: number) => formatCurrency(n, business.currency, locale);
  const { balance, revenue, expenses, cashFlow } = stats;

  const scorePct = (num: number) => Math.max(0, Math.min(100, Math.round(num)));

  // Margin factor: positive cash flow against revenue.
  const margin = revenue > 0 ? (cashFlow / revenue) * 100 : 0;
  const marginScore = scorePct(50 + margin * 0.6);

  // Spending discipline: expenses as a share of revenue (lower is better).
  const spendRatio = revenue > 0 ? expenses / revenue : 1.2;
  const spendScore = scorePct(
    Math.max(0, (1.2 - spendRatio) * 100) + (spendRatio <= 0.7 ? 20 : 0),
  );

  // Solvency: balance positive and not deeply leveraged.
  const leverageScore = scorePct(
    balance >= 0 ? 70 + (balance > 0 ? 20 : 0) : 35,
  );

  // Momentum: year runway proxy — average monthly net flow relative to balance.
  const momentumScore = scorePct(
    cashFlow !== 0
      ? Math.abs(cashFlow) > Math.abs(balance) * 0.25
        ? 72
        : 60
      : 55,
  );

  const overall = scorePct(
    marginScore * 0.3 +
      spendScore * 0.3 +
      leverageScore * 0.2 +
      momentumScore * 0.2,
  );

  const factors = [
    [
      fa ? "حاشیه سود" : "Profit margin",
      marginScore,
      30,
      revenue > 0
        ? (fa ? "درصد سود از درآمد" : "Revenue left after expenses") +
          " · " +
          margin.toFixed(1) +
          "%"
        : fa
          ? "درآمدی ثبت نشده"
          : "No revenue to calculate a margin",
      "/income",
    ],
    [
      fa ? "نسبت هزینه" : "Expense ratio",
      spendScore,
      30,
      revenue > 0
        ? (fa ? "درصد هزینه از درآمد" : "Revenue spent on expenses") +
          " · " +
          (spendRatio * 100).toFixed(1) +
          "%"
        : (fa ? "هزینه" : "Expenses") + " · " + money(expenses),
      "/expenses",
    ],
    [
      fa ? "خالص دارایی" : "Net assets",
      leverageScore,
      20,
      (fa ? "دارایی منهای بدهی" : "Assets less liabilities") +
        " · " +
        money(balance),
      "/accounts",
    ],
    [
      fa ? "تغییر خالص" : "Net movement",
      momentumScore,
      20,
      (fa ? "درآمد منهای هزینه" : "Income less expenses") +
        " · " +
        money(cashFlow) +
        (fa
          ? " · بر اساس اندازه تغییر"
          : " · Scored by size relative to net assets, regardless of direction."),
      "/transactions",
    ],
  ] as const;
  return (
    <section className="finance-panel health-report">
      <div className="finance-heading">
        <h3>{fa ? "سلامت مالی" : "Financial health"}</h3>
        <small>
          {fa ? "بر اساس مانده حساب‌ها" : "Based on account balances"}
        </small>
      </div>
      {!balance && !revenue && !expenses ? (
        <p>{fa ? "داده کافی نیست" : "No account activity to score yet."}</p>
      ) : (
        <div className="health-layout">
          <div className="score-story">
            <ScoreGauge score={overall} />
          </div>
          <div className="finance-rows">
            {factors.map(([name, value, weight, detail, href]) => (
              <details key={name}>
                <summary>
                  <span>{name}</span>
                  <b>{value} / 100</b>
                  <progress aria-label={name} value={value} max={100} />
                </summary>
                <p>{detail}</p>
                <small>
                  {weight}% {fa ? "وزن" : "weight"} · {(value * weight) / 100}{" "}
                  {fa ? "امتیاز" : "points toward the total"}
                </small>
                <Link className="finance-link" href={href}>
                  {fa ? "بررسی" : "Review"} {name} →
                </Link>
              </details>
            ))}
          </div>
        </div>
      )}
    </section>
  );
}

// A 250° sweep leaves space for the scale endpoints below the dial.
function ScoreGauge({ score }: { score: number }) {
  const id = useId();
  const reduced = useReducedMotion();
  const { locale } = useI18n();
  const dial = useRef<SVGSVGElement>(null);
  const visible = useInView(dial, { once: true, amount: 0.35 });
  const value = useMotionValue(reduced ? score : 0);
  const arc = useTransform(value, n => n / 100);
  const angle = useTransform(value, n => n * 2.5 - 125);
  const count = useTransform(value, n => String(Math.round(n)));

  useEffect(() => {
    if (reduced) {
      value.set(score);
      return;
    }
    if (!visible) return;
    const sweep = animate(value, score, {
      duration: value.get() === 0 ? 1.15 : 0.55,
      ease: [0.22, 0.65, 0.28, 1],
    });
    return () => sweep.stop();
  }, [visible, reduced, score, value]);

  const colors =
    score >= 60
      ? ["#138a8b", "#58ede5"]
      : score >= 40
        ? ["#bc763b", "#ffe1a1"]
        : ["#b94c55", "#ffa98e"];
  return (
    <svg
      ref={dial}
      className="health-dial"
      viewBox="0 0 220 188"
      role="img"
      aria-label={
        locale === "fa"
          ? `امتیاز وزنی ${score} از ۱۰۰`
          : `Weighted score ${score} out of 100`
      }
      direction="ltr"
    >
      <defs>
        <linearGradient id={id} x1="0" x2="1">
          <stop stopColor={colors[0]} />
          <stop offset="1" stopColor={colors[1]} />
        </linearGradient>
      </defs>
      <g transform="translate(110 104)" fill="none">
        {Array.from({ length: 51 }, (_, i) => (
          <path
            key={i}
            transform={`rotate(${i * 5 - 125})`}
            d={i % 5 === 0 ? "M0 -88V-98" : "M0 -91V-95"}
            stroke={i % 5 === 0 ? "#eacf97" : "#7996a9"}
            strokeWidth={i % 5 === 0 ? 1.6 : 1}
            opacity={i * 2 <= score ? 1 : 0.42}
          />
        ))}
        <g transform="rotate(145)">
          <circle
            r="79"
            pathLength="360"
            stroke="#30455b"
            strokeWidth="7"
            strokeDasharray="250 360"
            strokeLinecap="round"
          />
        </g>
        <motion.path
          d="M-64.713 45.312 A79 79 0 1 1 64.713 45.312"
          stroke={`url(#${id})`}
          strokeWidth="7"
          strokeLinecap="round"
          style={{ pathLength: arc }}
        />
        <path
          d="M-55.701 39.003 A68 68 0 1 1 55.701 39.003"
          stroke="#9bb7cc"
          opacity=".22"
        />
        <motion.g
          style={{ rotate: angle, transformOrigin: "50% 50%" }}
        >
          <circle r="86" opacity="0" />
          <circle
            cy="-79"
            r="6"
            fill="#102238"
            stroke="#f3d9a6"
            strokeWidth="2"
          />
          <circle cy="-79" r="2.5" fill="#fff2d6" />
        </motion.g>
      </g>
      <g textAnchor="middle" fill="#b9cbdb" fontSize="12">
        <text
          x="110"
          y="77"
          fill="#ead3a5"
          fontSize="10"
          letterSpacing={locale === "fa" ? 0 : 1.6}
        >
          {locale === "fa" ? "امتیاز وزنی" : "WEIGHTED"}
        </text>
        <motion.text
          style={{ fontVariantNumeric: "tabular-nums" }}
          x="110"
          y="125"
          fontSize="52"
          fontWeight="600"
          letterSpacing="-2"
          fill="#fffaf0"
        >
          {count}
        </motion.text>
        <text x="110" y="145">
          {locale === "fa" ? "از ۱۰۰" : "out of 100"}
        </text>
        <text x="45" y="172">
          0
        </text>
        <text x="175" y="172">
          100
        </text>
      </g>
    </svg>
  );
}
