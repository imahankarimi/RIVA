"use client";

import { useState } from "react";
import { ChevronLeft, ChevronRight } from "lucide-react";
import { useI18n } from "@/lib/i18n";
import { AnimatePresence, motion, useReducedMotion } from "framer-motion";
import { DURATION, EASE_REVEAL } from "@/lib/motion/tokens";
import type { Transaction } from "@/lib/types";
import { TransactionRow } from "./TransactionRow";

export function TransactionList({ rows, table = false }: { rows: Transaction[]; table?: boolean }) {
  const { t } = useI18n();
  const [cursor, setCursor] = useState({ rows, page: 0 });
  const page = cursor.rows === rows ? cursor.page : 0;
  const size = 40;
  const start = page * size;
  const visible = rows.slice(start, start + size);
  const reduced = useReducedMotion();
  // Bound layout measurement and simultaneous exits on large imports.
  const compact = !reduced && rows.length <= 40;
  return (
    <div className={`ledger-list relative divide-y ${table ? "divide-line-soft/60" : "divide-line-soft"}`}>
      <AnimatePresence mode="popLayout">
        {visible.map((tx) => (
          <motion.div key={tx.id} layout={compact ? "position" : false}
            initial={false}
            animate={{ opacity: 1, y: 0, pointerEvents: "auto" }}
            exit={compact ? { opacity: 0, y: -3, pointerEvents: "none", transition: { duration: DURATION.fast } } : undefined}
            transition={{ duration: DURATION.moderate, ease: EASE_REVEAL }}
            className={table ? "transition-colors active:bg-surfaceMuted/30 sm:hover:bg-surfaceMuted/20" : undefined}>
            <TransactionRow tx={tx} table={table} />
          </motion.div>
        ))}
      </AnimatePresence>
      {rows.length > size && <div className="flex items-center justify-between gap-2 px-3 py-2">
        <button className="grid h-11 w-11 place-items-center rounded-xl bg-surfaceMuted disabled:opacity-40" aria-label={t("webapp.cash.previous")} disabled={!page} onClick={() => setCursor({ rows, page: page - 1 })}><ChevronLeft className="rtl:rotate-180" size={18} /></button>
        <span aria-live="polite" dir="ltr" className="text-sm tabular-nums">{start + 1}–{start + visible.length} / {rows.length}</span>
        <button className="grid h-11 w-11 place-items-center rounded-xl bg-surfaceMuted disabled:opacity-40" aria-label={t("webapp.cash.next")} disabled={start + size >= rows.length} onClick={() => setCursor({ rows, page: page + 1 })}><ChevronRight className="rtl:rotate-180" size={18} /></button>
      </div>}
    </div>
  );
}
