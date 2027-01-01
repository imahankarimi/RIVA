"use client";

import { useRef, useState } from "react";
import { ChevronLeft, ChevronRight } from "lucide-react";
import { useI18n } from "@/lib/i18n";
import { AnimatePresence, motion, useReducedMotion } from "framer-motion";
import { DURATION, EASE_REVEAL } from "@/lib/motion/tokens";
import type { Transaction } from "@/lib/types";
import { TransactionRow } from "./TransactionRow";

const PAGE_SIZE = 40;

export function TransactionList({ rows, table = false }: { rows: Transaction[]; table?: boolean }) {
  const { t, locale } = useI18n();
  const [cursor, setCursor] = useState({ rows, page: 0 });
  const page = cursor.rows === rows ? cursor.page : 0;
  const start = page * PAGE_SIZE;
  const visible = rows.slice(start, start + PAGE_SIZE);
  const reduced = useReducedMotion();
  const compact = !reduced && rows.length <= PAGE_SIZE;
  const top = useRef<HTMLDivElement>(null);
  const number = new Intl.NumberFormat(locale);
  const range = t("transactions.pageRange", {
    start: number.format(start + 1),
    end: number.format(start + visible.length),
    total: number.format(rows.length),
  });

  function move(next: number, fromBottom: boolean) {
    setCursor({ rows, page: next });
    if (fromBottom) {
      top.current?.focus({ preventScroll: true });
      top.current?.scrollIntoView({ block: "start" });
    }
  }

  function controls(bottom = false) {
    return (
      <div className="flex items-center justify-between gap-2 px-3 py-2">
        <button type="button" className="grid h-11 w-11 shrink-0 place-items-center rounded-xl bg-surfaceMuted disabled:opacity-40" aria-label={t("transactions.previousPage")} disabled={!page} onClick={() => move(page - 1, bottom)}><ChevronLeft className="rtl:rotate-180" size={18} /></button>
        <span aria-live={bottom ? "off" : "polite"} className="text-center text-sm tabular-nums">{range}</span>
        <button type="button" className="grid h-11 w-11 shrink-0 place-items-center rounded-xl bg-surfaceMuted disabled:opacity-40" aria-label={t("transactions.nextPage")} disabled={start + PAGE_SIZE >= rows.length} onClick={() => move(page + 1, bottom)}><ChevronRight className="rtl:rotate-180" size={18} /></button>
      </div>
    );
  }

  return (
    <div className={`ledger-list relative divide-y ${table ? "divide-line-soft/60" : "divide-line-soft"}`}>
      {rows.length > PAGE_SIZE && <div ref={top} tabIndex={-1} className="scroll-mt-20">{controls()}</div>}
      <div className="divide-y divide-line-soft">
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
      </div>
      {rows.length > PAGE_SIZE && controls(true)}
    </div>
  );
}
