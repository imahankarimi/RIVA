"use client";

import { motion, useInView, useReducedMotion, type Variants } from "framer-motion";
import { ArrowRight, Check, LockKeyhole, ScrollText, ShieldCheck } from "lucide-react";
import { useRef } from "react";

import { EASE_OUT } from "@/lib/motion/tokens";

/**
 * A verification trail rather than a security badge wall.
 *
 * The panel shows four things the implementation actually does: balance the
 * entry, scope the session, wait for confirmation, and write the audit row in
 * the same transaction. It is labelled illustrative and reads at rest.
 */

const EASE = [...EASE_OUT] as [number, number, number, number];

const container: Variants = {
  hidden: {},
  show: { transition: { staggerChildren: 0.14, delayChildren: 0.1 } },
};

const item: Variants = {
  hidden: { opacity: 0, y: 10 },
  show: { opacity: 1, y: 0, transition: { duration: 0.5, ease: EASE } },
};

const balance: Variants = {
  hidden: { scaleX: 0 },
  show: { scaleX: 1, transition: { duration: 0.7, ease: EASE, delay: 0.35 } },
};

export function TrustVerification() {
  const ref = useRef<HTMLDivElement>(null);
  const inView = useInView(ref, { once: true, margin: "-80px" });
  const reduceMotion = useReducedMotion();
  const active = reduceMotion || inView;

  return (
    <div
      ref={ref}
      className="rounded-2xl border border-line bg-surface p-4 shadow-card sm:p-5"
    >
      <div className="flex items-start justify-between gap-3">
        <div className="flex items-center gap-2.5">
          <span className="flex size-8 items-center justify-center rounded-lg border border-line bg-surfaceMuted text-signal-500">
            <ShieldCheck size={15} strokeWidth={2} aria-hidden />
          </span>
          <div>
            <p className="text-[9.5px] font-semibold uppercase tracking-[0.16em] text-ink-faint">
              Verification trail
            </p>
            <p className="text-[12px] font-medium text-ink">From preview to posted</p>
          </div>
        </div>
        <span className="inline-flex shrink-0 items-center gap-1.5 rounded-full border border-line bg-surfaceMuted/60 px-2.5 py-1 text-[9px] font-medium uppercase tracking-[0.12em] text-ink-faint">
          <span className="size-1.5 rounded-full bg-signal-400" aria-hidden />
          Illustrative
        </span>
      </div>

      <motion.div
        variants={container}
        initial={reduceMotion ? false : "hidden"}
        animate={active ? "show" : "hidden"}
        className="mt-4 space-y-3"
      >
        <motion.div
          variants={item}
          className="overflow-hidden rounded-lg border border-line-soft"
        >
          <div className="flex items-center justify-between gap-3 border-b border-line-soft px-3 py-2">
            <p className="text-[9px] font-semibold uppercase tracking-[0.14em] text-ink-faint">
              Journal entry
            </p>
            <span className="inline-flex items-center gap-1 text-[9px] font-semibold text-moss-700">
              <Check size={10} strokeWidth={2.6} aria-hidden />
              Balanced
            </span>
          </div>
          <div className="divide-y divide-line-soft">
            <div className="flex items-center justify-between gap-3 px-3 py-1.5 text-[10px]">
              <span className="min-w-0 text-ink-soft">
                <span className="mr-1.5 font-figures text-[8.5px] text-ink-faint">DR</span>
                Cash · 1000
              </span>
              <span className="font-figures tabular-nums text-ink">1,200.00</span>
            </div>
            <div className="flex items-center justify-between gap-3 px-3 py-1.5 text-[10px]">
              <span className="min-w-0 text-ink-soft">
                <span className="mr-1.5 font-figures text-[8.5px] text-ink-faint">CR</span>
                Sales · 4000
              </span>
              <span className="font-figures tabular-nums text-ink">1,200.00</span>
            </div>
          </div>
          <div className="flex items-center justify-between gap-3 border-t border-line-soft bg-surfaceMuted/40 px-3 py-1.5 font-figures text-[9px] text-ink-faint">
            <span>Debits 1,200.00</span>
            <span>Credits 1,200.00</span>
          </div>
          <div className="h-0.5 overflow-hidden bg-surfaceMuted">
            <motion.span
              className="block h-full origin-left bg-moss-500"
              variants={balance}
            />
          </div>
        </motion.div>

        <motion.div
          variants={item}
          className="flex items-center gap-3 rounded-lg border border-line-soft bg-surfaceMuted/30 px-3 py-2.5"
        >
          <span className="flex size-7 shrink-0 items-center justify-center rounded-full bg-signal-100 text-signal-600">
            <LockKeyhole size={12} strokeWidth={2.2} aria-hidden />
          </span>
          <div className="min-w-0 flex-1">
            <p className="text-[10.5px] font-medium text-ink">Access verified</p>
            <p className="text-[9px] leading-[1.5] text-ink-faint">
              Authenticated session · business workspace · role
            </p>
          </div>
          <Check size={12} strokeWidth={2.6} className="shrink-0 text-moss-500" aria-hidden />
        </motion.div>

        <motion.div
          variants={item}
          className="rounded-lg border border-line-soft p-3"
        >
          <div className="flex flex-wrap items-center gap-x-1.5 gap-y-1 text-[9.5px] text-ink-faint">
            <span>AI preview</span>
            <ArrowRight size={10} strokeWidth={2.2} aria-hidden />
            <span>Your confirmation</span>
            <ArrowRight size={10} strokeWidth={2.2} aria-hidden />
            <span className="font-medium text-ink">Posted</span>
          </div>
          <div className="mt-2 h-1 overflow-hidden rounded-full bg-surfaceMuted">
            <motion.span
              className="block h-full origin-left rounded-full bg-moss-500"
              variants={balance}
            />
          </div>
          <p className="mt-2 text-[9px] leading-[1.55] text-ink-faint">
            The server re-validates the accounts and currency before the entry is written.
          </p>
        </motion.div>

        <motion.div
          variants={item}
          className="flex items-start gap-2.5 border-t border-line-soft pt-3"
        >
          <ScrollText size={13} strokeWidth={2} className="mt-0.5 shrink-0 text-signal-400" aria-hidden />
          <div className="min-w-0 flex-1">
            <p className="text-[10.5px] font-medium text-ink">Audit record written with the entry</p>
            <p className="mt-0.5 truncate font-figures text-[9px] text-ink-faint">
              transaction_confirm · journal entry · same commit
            </p>
          </div>
          <Check size={12} strokeWidth={2.6} className="mt-0.5 shrink-0 text-moss-500" aria-hidden />
        </motion.div>
      </motion.div>

      <p className="mt-4 border-t border-line-soft pt-3 text-[9px] text-ink-faint">
        Illustrative trail. A confirmed write produces an audit record.
      </p>
    </div>
  );
}
