"use client";

import { motion, useInView, useReducedMotion, type Variants } from "framer-motion";
import {
  Activity,
  AlertTriangle,
  ArrowRight,
  Database,
  LineChart,
  ShieldCheck,
} from "lucide-react";
import { useRef, type ReactNode } from "react";

import { EASE_OUT } from "@/lib/motion/tokens";

/**
 * The intelligence engine, shown as a trace rather than a chat.
 *
 * Evidence enters first, the comparison follows, the risk is explained, and
 * only then does a recommendation appear — still waiting for the owner. The
 * whole sequence runs once, reads at rest, and is skipped under reduced
 * motion. Figures are illustrative and labelled as such.
 */

const EASE = [...EASE_OUT] as [number, number, number, number];

const container: Variants = {
  hidden: {},
  show: { transition: { staggerChildren: 0.16, delayChildren: 0.1 } },
};

const step: Variants = {
  hidden: { opacity: 0, y: 12 },
  show: { opacity: 1, y: 0, transition: { duration: 0.5, ease: EASE } },
};

const REVENUE_PATH =
  "M0 50 C 28 47, 44 44, 68 42 S 116 37, 142 33 S 196 29, 226 24 S 266 20, 288 17";
const COST_PATH =
  "M0 53 C 28 50, 44 47, 68 44 S 116 38, 142 32 S 196 25, 226 16 S 266 10, 288 5";

function TraceStep({
  index,
  icon: Icon,
  title,
  children,
}: {
  index: number;
  icon: typeof Database;
  title: string;
  children: ReactNode;
}) {
  return (
    <motion.li variants={step} className="relative ps-9">
      <span className="absolute left-0 top-0 z-10 flex size-6 items-center justify-center rounded-full border border-warm-white/15 bg-deep-navy text-steel-blue">
        <Icon size={11} strokeWidth={2} aria-hidden />
      </span>
      <div className="flex items-baseline justify-between gap-3">
        <h3 className="text-[12px] font-semibold text-warm-white">{title}</h3>
        <span className="font-figures text-[8.5px] tracking-[0.14em] text-warm-white/25">
          0{index}
        </span>
      </div>
      <div className="mt-1.5 text-[11px] leading-[1.65] text-warm-white/[0.55]">{children}</div>
    </motion.li>
  );
}

function TrendChart() {
  return (
    <div className="mt-2.5 rounded-lg border border-warm-white/10 bg-deep-ink/40 p-3">
      <div className="flex flex-wrap items-center justify-between gap-x-3 gap-y-1 text-[9px]">
        <span className="inline-flex items-center gap-1.5 text-warm-white/55">
          <span className="size-1.5 rounded-full bg-moss-500" aria-hidden />
          Revenue
          <span className="font-figures font-semibold text-moss-500">+8.4%</span>
        </span>
        <span className="inline-flex items-center gap-1.5 text-warm-white/55">
          <span className="size-1.5 rounded-full bg-amber-500" aria-hidden />
          Operating costs
          <span className="font-figures font-semibold text-amber-500">+19.2%</span>
        </span>
      </div>
      <svg
        viewBox="0 0 292 62"
        className="mt-2 h-auto w-full"
        role="img"
        aria-label="Illustrative chart: operating costs rising faster than revenue over the period"
      >
        <g className="text-warm-white/10" stroke="currentColor" strokeWidth="0.6">
          <line x1="0" y1="14" x2="292" y2="14" />
          <line x1="0" y1="32" x2="292" y2="32" />
          <line x1="0" y1="50" x2="292" y2="50" />
        </g>
        <motion.path
          d={REVENUE_PATH}
          fill="none"
          stroke="currentColor"
          strokeWidth="1.5"
          strokeLinecap="round"
          className="text-moss-500"
          variants={{
            hidden: { pathLength: 0, opacity: 0 },
            show: {
              pathLength: 1,
              opacity: 1,
              transition: { duration: 0.75, ease: EASE, delay: 0.05 },
            },
          }}
        />
        <motion.path
          d={COST_PATH}
          fill="none"
          stroke="currentColor"
          strokeWidth="1.5"
          strokeLinecap="round"
          className="text-amber-500"
          variants={{
            hidden: { pathLength: 0, opacity: 0 },
            show: {
              pathLength: 1,
              opacity: 1,
              transition: { duration: 0.75, ease: EASE, delay: 0.18 },
            },
          }}
        />
      </svg>
    </div>
  );
}

export function IntelligenceTrace() {
  const ref = useRef<HTMLDivElement>(null);
  const inView = useInView(ref, { once: true, margin: "-80px" });
  const reduceMotion = useReducedMotion();
  const active = reduceMotion || inView;

  return (
    <div
      ref={ref}
      className="rounded-2xl border border-warm-white/10 bg-warm-white/[0.035] p-4 shadow-card sm:p-5"
    >
      <div className="flex items-start justify-between gap-3">
        <div className="flex items-center gap-2.5">
          <span className="flex size-8 items-center justify-center rounded-lg border border-warm-white/10 bg-warm-white/5 text-steel-blue">
            <Activity size={15} strokeWidth={2} aria-hidden />
          </span>
          <div>
            <p className="text-[9.5px] font-semibold uppercase tracking-[0.16em] text-warm-white/[0.45]">
              Intelligence trace
            </p>
            <p className="text-[12px] font-medium text-warm-white/80">An analysis in progress</p>
          </div>
        </div>
        <span className="inline-flex shrink-0 items-center gap-1.5 rounded-full border border-warm-white/10 bg-warm-white/5 px-2.5 py-1 text-[9px] font-medium uppercase tracking-[0.12em] text-warm-white/45">
          <span className="size-1.5 rounded-full bg-amber-500" aria-hidden />
          Illustrative
        </span>
      </div>

      <div className="relative mt-5">
        <span
          aria-hidden
          className="absolute bottom-2 left-3 top-2 w-px bg-warm-white/10"
        />
        <motion.span
          aria-hidden
          className="absolute bottom-2 left-3 top-2 w-px origin-top bg-signal-300/40"
          variants={{
            hidden: { scaleY: 0 },
            show: { scaleY: 1, transition: { duration: 1.1, ease: EASE, delay: 0.1 } },
          }}
          initial={reduceMotion ? false : "hidden"}
          animate={active ? "show" : "hidden"}
        />

        <motion.ol
          variants={container}
          initial={reduceMotion ? false : "hidden"}
          animate={active ? "show" : "hidden"}
          className="space-y-5"
        >
          <TraceStep index={1} icon={Database} title="Reads the ledger">
            <p>Reads recorded transactions and balances for the selected period.</p>
            <div className="mt-2 flex flex-wrap gap-1.5">
              {["46 transactions", "Last 30 days", "Balanced ledger"].map((item) => (
                <span
                  key={item}
                  className="rounded-md border border-warm-white/10 bg-warm-white/[0.04] px-1.5 py-0.5 text-[9px] text-warm-white/45"
                >
                  {item}
                </span>
              ))}
            </div>
          </TraceStep>

          <TraceStep index={2} icon={LineChart} title="Finds the pattern">
            <p>Compares period totals, category movement, and recurring vendors.</p>
            <TrendChart />
          </TraceStep>

          <TraceStep index={3} icon={AlertTriangle} title="Explains the risk">
            <div className="mt-0.5 rounded-lg border border-amber-500/25 bg-amber-500/[0.08] px-3 py-2.5">
              <p className="text-[9px] font-semibold uppercase tracking-[0.14em] text-amber-500">
                Risk detected
              </p>
              <p className="mt-1.5 text-[11.5px] font-medium leading-[1.55] text-warm-white/90">
                Revenue is growing, but operating costs are growing faster.
              </p>
              <p className="mt-1 text-[10px] leading-[1.55] text-warm-white/45">
                Operating margin narrowed 4.1 points versus the previous period.
              </p>
            </div>
          </TraceStep>

          <TraceStep index={4} icon={ArrowRight} title="Recommends — you decide">
            <div className="mt-0.5 rounded-lg border border-moss-500/25 bg-moss-500/[0.08] px-3 py-2.5">
              <p className="text-[9px] font-semibold uppercase tracking-[0.14em] text-moss-500">
                Recommended next step
              </p>
              <p className="mt-1.5 text-[11.5px] font-medium leading-[1.55] text-warm-white/90">
                Review the two largest recurring expenses before the next billing cycle.
              </p>
              <p className="mt-1.5 inline-flex items-center gap-1.5 text-[9px] text-moss-500">
                <ShieldCheck size={10} strokeWidth={2.2} aria-hidden />
                Awaiting your confirmation
              </p>
            </div>
            <p className="mt-2 text-[9.5px] leading-[1.55] text-warm-white/40">
              Nothing is written to the ledger until you confirm. The server
              re-validates accounts and currency first.
            </p>
          </TraceStep>
        </motion.ol>
      </div>

      <p className="mt-4 border-t border-warm-white/10 pt-3 text-[9px] text-warm-white/30">
        Illustrative scenario built from sample transactions.
      </p>
    </div>
  );
}
