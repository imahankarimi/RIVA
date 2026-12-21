"use client";

import { AnimatePresence, motion, useReducedMotion } from "framer-motion";
import { DURATION, EASE_OUT } from "@/lib/motion/tokens";
import type { Transaction } from "@/lib/types";
import { TransactionRow } from "./TransactionRow";

export function TransactionList({ rows, table = false }: { rows: Transaction[]; table?: boolean }) {
  const reduced = useReducedMotion();
  // Bound layout measurement and simultaneous exits on large imports.
  const compact = !reduced && rows.length <= 40;
  return (
    <div className={`relative divide-y ${table ? "divide-line-soft/60" : "divide-line-soft"}`}>
      <AnimatePresence mode="popLayout">
        {rows.map((tx, i) => (
          <motion.div key={tx.id} layout={compact ? "position" : false}
            initial={!reduced && i < 6 ? { opacity: 0.6, y: 4 } : false}
            animate={{ opacity: 1, y: 0, pointerEvents: "auto" }}
            exit={compact ? { opacity: 0, y: -3, pointerEvents: "none", transition: { duration: DURATION.fast } } : undefined}
            transition={{ duration: DURATION.base, ease: EASE_OUT, delay: Math.min(i, 3) * 0.025 }}
            className={table ? "transition-colors active:bg-surfaceMuted/30 sm:hover:bg-surfaceMuted/20" : undefined}>
            <TransactionRow tx={tx} />
          </motion.div>
        ))}
      </AnimatePresence>
    </div>
  );
}
