"use client";

import { motion, useInView, useReducedMotion, type Variants } from "framer-motion";
import { ArrowRight, Check, LineChart, Scale } from "lucide-react";
import { useRef } from "react";

import { EASE_OUT } from "@/lib/motion/tokens";
import { cn } from "@/lib/utils";

/**
 * Financial data → financial intelligence → better decisions.
 *
 * One rail, three artefacts. The connector draws first, then each stage
 * settles with the small piece of evidence that belongs to it. The section
 * is fully readable at rest and under reduced motion.
 */

const EASE = [...EASE_OUT] as [number, number, number, number];

const STAGES = [
  {
    kicker: "Records",
    title: "See the whole position",
    body: "Balance, revenue, expenses, and cash flow in one continuous view — across every account you keep.",
    icon: Scale,
    artefact: "ledger",
  },
  {
    kicker: "Intelligence",
    title: "Understand the movement",
    body: "Month-over-month comparisons, category breakdowns, and recurring charges, explained in plain language.",
    icon: LineChart,
    artefact: "trend",
  },
  {
    kicker: "Decisions",
    title: "Act with context",
    body: "Recommendations grounded in your recorded transactions, not generic industry benchmarks.",
    icon: ArrowRight,
    artefact: "decision",
  },
] as const;

const container: Variants = {
  hidden: {},
  show: { transition: { staggerChildren: 0.14, delayChildren: 0.12 } },
};

const stage: Variants = {
  hidden: { opacity: 0, y: 14 },
  show: { opacity: 1, y: 0, transition: { duration: 0.55, ease: EASE } },
};

const TREND_BARS = [34, 46, 40, 62, 56] as const;

function LedgerArtefact() {
  return (
    <div className="rounded-lg border border-line-soft bg-surfaceMuted/40 p-3">
      <div className="flex items-center justify-between gap-3">
        <p className="text-[9px] font-semibold uppercase tracking-[0.14em] text-ink-faint">
          Journal entry
        </p>
        <span className="inline-flex items-center gap-1 text-[9px] font-semibold text-moss-700">
          <Check size={10} strokeWidth={2.6} aria-hidden />
          Balanced
        </span>
      </div>
      <div className="mt-2.5 space-y-1.5 font-figures text-[10.5px] tabular-nums">
        <div className="flex items-baseline justify-between gap-3">
          <span className="text-ink-faint">Cash · 1000</span>
          <span className="text-ink">1,200.00</span>
        </div>
        <div className="flex items-baseline justify-between gap-3">
          <span className="text-ink-faint">Sales · 4000</span>
          <span className="text-ink">1,200.00</span>
        </div>
      </div>
      <div className="mt-2 border-t border-line-soft pt-1.5 text-[9px] text-ink-faint">
        Debits equal credits
      </div>
    </div>
  );
}

function TrendArtefact() {
  return (
    <div className="rounded-lg border border-line-soft bg-surfaceMuted/40 p-3">
      <div className="flex items-center justify-between gap-3">
        <p className="text-[9px] font-semibold uppercase tracking-[0.14em] text-ink-faint">
          Revenue vs. costs
        </p>
        <LineChart size={11} className="text-signal-400" aria-hidden />
      </div>
      <div
        className="mt-3 flex h-24 items-end gap-2 border-b border-line-soft pb-px"
        role="img"
        aria-label="Illustrative five-period revenue comparison"
      >
        {TREND_BARS.map((height, index) => (
          <motion.span
            key={index}
            className={cn(
              "block flex-1 origin-bottom rounded-t-[3px]",
              index === TREND_BARS.length - 1 ? "bg-signal-500" : "bg-signal-300"
            )}
            style={{ height: `${height}%` }}
            variants={{
              hidden: { scaleY: 0 },
              show: {
                scaleY: 1,
                transition: { duration: 0.45, ease: EASE, delay: 0.08 * index },
              },
            }}
          />
        ))}
      </div>
      <p className="mt-1.5 text-[9px] text-ink-faint">Five periods · one comparison</p>
    </div>
  );
}

function DecisionArtefact() {
  return (
    <div className="rounded-lg border border-line-soft bg-surfaceMuted/40 p-3">
      <p className="text-[9px] font-semibold uppercase tracking-[0.14em] text-ink-faint">
        Suggested next step
      </p>
      <div className="mt-2 flex items-center gap-2">
        <span className="flex size-5 shrink-0 items-center justify-center rounded-full bg-amber-100 text-amber-700">
          <ArrowRight size={10} strokeWidth={2.4} aria-hidden />
        </span>
        <p className="text-[10.5px] font-medium text-ink">Review recurring spend</p>
      </div>
      <p className="mt-1.5 text-[9px] text-ink-faint">Evidence attached · you decide</p>
    </div>
  );
}

function Artefact({ kind }: { kind: (typeof STAGES)[number]["artefact"] }) {
  if (kind === "ledger") return <LedgerArtefact />;
  if (kind === "trend") return <TrendArtefact />;
  return <DecisionArtefact />;
}

export function ValueFlow() {
  const ref = useRef<HTMLDivElement>(null);
  const inView = useInView(ref, { once: true, margin: "-80px" });
  const reduceMotion = useReducedMotion();
  const active = reduceMotion || inView;

  return (
    <div ref={ref} className="relative mt-14 border-t border-line pt-10 lg:mt-20">
      <div
        aria-hidden
        className="pointer-events-none absolute inset-x-0 top-[55px] hidden h-px overflow-hidden bg-line lg:block"
      >
        <motion.span
          className="block h-px origin-left bg-signal-300"
          initial={reduceMotion ? false : { scaleX: 0 }}
          animate={{ scaleX: active ? 1 : 0 }}
          transition={{ duration: 0.9, ease: EASE, delay: 0.05 }}
        />
      </div>
      <div
        aria-hidden
        className="pointer-events-none absolute bottom-8 left-[15px] top-4 w-px overflow-hidden bg-line lg:hidden"
      >
        <motion.span
          className="block h-full w-px origin-top bg-signal-300"
          initial={reduceMotion ? false : { scaleY: 0 }}
          animate={{ scaleY: active ? 1 : 0 }}
          transition={{ duration: 0.8, ease: EASE, delay: 0.05 }}
        />
      </div>

      <motion.ol
        variants={container}
        initial={reduceMotion ? false : "hidden"}
        animate={active ? "show" : "hidden"}
        className="grid gap-10 lg:grid-cols-3 lg:gap-8"
      >
        {STAGES.map((item, index) => {
          const Icon = item.icon;
          return (
            <motion.li
              key={item.kicker}
              variants={stage}
              className="relative max-w-[620px] ps-11 lg:max-w-none lg:ps-0"
            >
              <span className="absolute left-0 top-0 z-10 flex size-8 items-center justify-center rounded-full border border-line bg-paper text-signal-500 lg:static lg:mb-5">
                <Icon size={14} aria-hidden />
              </span>
              <p className="font-figures text-[9.5px] font-semibold uppercase tracking-[0.16em] text-ink-faint">
                <span className="text-signal-500">0{index + 1}</span> · {item.kicker}
              </p>
              <h3 className="mt-2.5 font-display text-[19px] font-semibold tracking-[-0.02em] text-ink">
                {item.title}
              </h3>
              <p className="mt-2 text-[13px] leading-[1.7] text-ink-soft">{item.body}</p>
              <div className="mt-4 max-w-[440px]">
                <Artefact kind={item.artefact} />
              </div>
            </motion.li>
          );
        })}
      </motion.ol>

      <p className="mt-5 text-[9.5px] text-ink-faint">Illustrative flow.</p>
    </div>
  );
}
