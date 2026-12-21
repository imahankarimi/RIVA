"use client";

import { useRef, useState } from "react";
import { CalendarIcon, ChevronLeft, ChevronRight, ChevronsLeft, ChevronsRight, X } from "lucide-react";
import { motion, useReducedMotion } from "framer-motion";
import { DURATION, EASE_OUT } from "@/lib/motion/tokens";
import { cn } from "@/lib/utils";
import { useI18n } from "@/lib/i18n";

export type DateRange = { from: Date; to: Date };

function shift(date: Date, delta: number) {
  return new Date(date.getFullYear(), date.getMonth() + delta, 1);
}

// The native top layer escapes the dashboard's clipped, transformed cards.
// Keep the draft separate so dismissal never applies half a range.
export function DateRangePicker({ selected, onSelect }: {
  selected?: DateRange;
  onSelect: (range?: DateRange) => void;
}) {
  const { dir, locale, t } = useI18n();
  const reduced = useReducedMotion();
  const dialog = useRef<HTMLDialogElement>(null);
  const [open, setOpen] = useState(false);
  const [month, setMonth] = useState(() => shift(new Date(), 0));
  const [direction, setDirection] = useState(1);
  const [anchor, setAnchor] = useState<Date>();
  const [hover, setHover] = useState<Date>();
  const language = locale === "fa" ? "fa-IR-u-ca-gregory" : "en-US";
  const label = new Intl.DateTimeFormat(language, { day: "numeric", month: "short", year: "numeric" });
  const title = new Intl.DateTimeFormat(language, { month: "long", year: "numeric" });
  const weekday = new Intl.DateTimeFormat(language, { weekday: locale === "fa" ? "narrow" : "short" });
  const number = new Intl.NumberFormat(language);
  const transition = { duration: reduced ? 0 : DURATION.base, ease: EASE_OUT };
  const start = anchor ?? selected?.from;
  const end = anchor ? hover ?? anchor : selected?.to;

  function show() {
    setAnchor(undefined);
    setHover(undefined);
    setMonth(shift(selected?.from ?? new Date(), 0));
    dialog.current?.showModal();
    dialog.current?.scrollTo(0, 0);
    setOpen(true);
  }

  function choose(day: Date) {
    if (!anchor) {
      setAnchor(day);
      setHover(undefined);
      return;
    }
    onSelect(day < anchor ? { from: day, to: anchor } : { from: anchor, to: day });
    setAnchor(undefined);
    setOpen(false);
  }

  function navigate(delta: number) {
    setHover(undefined);
    setDirection(Math.sign(delta) * (dir === "rtl" ? -1 : 1));
    setMonth(current => shift(current, delta));
  }

  return (
    <>
      <button type="button" aria-haspopup="dialog" aria-expanded={open} onClick={show}
        className="flex min-h-8 max-w-full items-center gap-2 rounded-full border border-border bg-background px-3 py-1 text-xs font-normal text-muted-foreground transition-colors hover:bg-muted hover:text-foreground">
        <CalendarIcon className="size-4 shrink-0" />
        {selected ? label.formatRange(selected.from, selected.to) : t("overview.pickRange")}
      </button>
      <dialog ref={dialog} dir={dir} aria-label={t("overview.pickRange")}
        className="riva-range !m-auto max-h-[92dvh] w-[min(42rem,94vw)] max-w-none overflow-auto rounded-2xl bg-transparent p-0 text-popover-foreground backdrop:bg-black/30"
        onCancel={event => { event.preventDefault(); setOpen(false); }}
        onClick={event => { if (event.target === event.currentTarget) setOpen(false); }}>
        <motion.div initial={false}
          animate={open ? { opacity: 1, scale: 1, y: 0 } : { opacity: 0, scale: 0.985, y: 4 }}
          transition={transition}
          onAnimationComplete={() => { if (!open) dialog.current?.close(); }}
          className="rounded-2xl border border-line bg-popover p-3 sm:p-5">
          <div className="flex items-center justify-between gap-1">
            {([-12, -1, 1, 12] as const).map(delta => {
              const Icon = delta === -12 ? ChevronsLeft : delta === -1 ? ChevronLeft : delta === 1 ? ChevronRight : ChevronsRight;
              const name = delta === -12 ? t("calendar.previousYear") : delta === -1 ? t("calendar.previousMonth") :
                delta === 1 ? t("calendar.nextMonth") : t("calendar.nextYear");
              return <button key={delta} type="button" aria-label={name} title={name} onClick={() => navigate(delta)}
                className="grid size-9 place-items-center rounded-full hover:bg-surfaceMuted">
                <Icon className="size-4 rtl:rotate-180" />
              </button>;
            })}
            <button type="button" aria-label={t("common.close")} onClick={() => setOpen(false)}
              className="grid size-9 place-items-center rounded-full hover:bg-surfaceMuted"><X size={16} /></button>
          </div>
          <div className="overflow-hidden">
            <motion.div key={month.getTime()} initial={reduced ? false : { x: direction * 10, opacity: 0.65 }}
              animate={{ x: 0, opacity: 1 }} transition={transition} className="grid gap-5 sm:grid-cols-2">
              {[month, shift(month, 1)].map((first, index) => {
                const days = new Date(first.getFullYear(), first.getMonth() + 1, 0).getDate();
                return <section key={first.getTime()} className={index ? "hidden sm:block" : ""}>
                  <h3 aria-live="polite" className="py-2 text-center text-sm font-semibold">{title.format(first)}</h3>
                  <div className="grid grid-cols-7 gap-y-1 text-center text-xs" onMouseLeave={() => setHover(undefined)}>
                    {Array.from({ length: 7 }, (_, i) =>
                      <span key={i} className="py-2 text-muted-foreground">{weekday.format(new Date(2023, 0, i + 1))}</span>)}
                    {Array.from({ length: 42 }, (_, i) => {
                      const n = i - first.getDay() + 1;
                      if (n < 1 || n > days) return <span key={i} className="h-9" />;
                      const day = new Date(first.getFullYear(), first.getMonth(), n);
                      const edge = +day === start?.getTime() || +day === end?.getTime();
                      const inside = start && end && ((start < day && day < end) || (end < day && day < start));
                      return <button key={i} type="button" aria-label={label.format(day)}
                        aria-pressed={!!(edge || inside)} onClick={() => choose(day)}
                        onMouseEnter={() => { if (anchor) setHover(day); }}
                        onFocus={() => { if (anchor) setHover(day); }}
                        className={cn("h-9 rounded-full transition-colors duration-180",
                          edge ? "bg-primary text-primary-foreground" : inside ? "rounded-lg bg-primary/15 text-foreground" :
                            "text-muted-foreground hover:bg-muted hover:text-foreground")}>
                        {number.format(n)}
                      </button>;
                    })}
                  </div>
                </section>;
              })}
            </motion.div>
          </div>
          <div className="mt-3 flex items-center justify-between gap-2 text-xs">
            <span aria-live="polite">{start && end ? label.formatRange(start < end ? start : end, start < end ? end : start) : t("overview.pickRange")}</span>
            <button type="button" className="rounded-full bg-surfaceMuted px-3 py-2"
              onClick={() => { onSelect(undefined); setOpen(false); }}>{locale === "fa" ? "پاک کردن" : "Clear"}</button>
          </div>
        </motion.div>
      </dialog>
    </>
  );
}
