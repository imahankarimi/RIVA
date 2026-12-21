"use client";

import { useMemo, useRef, useState } from "react";
import {
  ChevronDown,
  X,
  ChevronLeft,
  ChevronRight,
  CalendarDays,
  Receipt,
  TrendingUp,
  Home,
} from "lucide-react";
import { AnimatePresence, motion, useReducedMotion } from "framer-motion";
import { DURATION, EASE_OUT } from "@/lib/motion/tokens";
import { Card } from "@/components/ui/Card";
import { cn } from "@/lib/utils";
import { useI18n } from "@/lib/i18n";
import { formatCurrency } from "@/lib/currency";

export interface CalendarEvent {
  id: string;
  day: number;
  title: string;
  amount: number;
  type: "income" | "expense" | "recurring";
  category: string;
}

export const demoEvents: CalendarEvent[] = [
  { id: "e1", day: 2, title: "Client Invoice #104", amount: 3200, type: "income", category: "Revenue" },
  { id: "e2", day: 5, title: "Office rent", amount: 1850, type: "expense", category: "Rent" },
  { id: "e3", day: 8, title: "SaaS subscriptions", amount: 340, type: "recurring", category: "Software" },
  { id: "e4", day: 11, title: "Supplier payment", amount: 890, type: "expense", category: "Supplies" },
  { id: "e5", day: 15, title: "Payroll", amount: 4200, type: "recurring", category: "Salaries" },
  { id: "e6", day: 19, title: "Client milestone", amount: 5600, type: "income", category: "Revenue" },
  { id: "e7", day: 22, title: "Marketing spend", amount: 640, type: "expense", category: "Marketing" },
  { id: "e8", day: 26, title: "Utilities", amount: 210, type: "recurring", category: "Utilities" },
];

const TYPE_ICON: Record<CalendarEvent["type"], React.ComponentType<{ className?: string }>> = {
  income: TrendingUp,
  expense: Receipt,
  recurring: Home,
};

const tones = {
  income: "text-fin-positive",
  expense: "text-fin-negative",
  recurring: "text-ink-soft",
};

function eventAmount(event: CalendarEvent, locale: "en" | "fa") {
  // Recurrence alone does not establish cash-flow direction.
  return formatCurrency(event.type === "expense" ? -event.amount : event.amount,
    "USD", locale, { signed: event.type !== "recurring" });
}

export function CalendarDemo() {
  const { locale, t } = useI18n();
  const reduced = useReducedMotion();
  const transition = { duration: reduced ? 0 : DURATION.moderate, ease: EASE_OUT };
  const dialog = useRef<HTMLDialogElement>(null);
  const [pickerYear, setPickerYear] = useState<number | null>(null);
  const [direction, setDirection] = useState(1);
  const today = new Date();
  const [cursor, setCursor] = useState(() => new Date());
  const [preferredDay, setPreferredDay] = useState(cursor.getDate());
  const year = cursor.getFullYear();
  const month = cursor.getMonth();
  const count = new Date(year, month + 1, 0).getDate();
  const selected = new Date(year, month, Math.min(preferredDay, count));

  function setSelected(date: Date) {
    setDirection(date > selected ? 1 : -1);
    setCursor(date);
    setPreferredDay(date.getDate());
  }

  const first = new Date(year, month, 1).getDay();
  const currentMonth = year === today.getFullYear() && month === today.getMonth();
  const dates = useMemo(() => {
    const lang = locale === "fa" ? "fa-IR-u-ca-gregory" : "en-US";
    return {
      name: new Intl.DateTimeFormat(lang, { month: "short" }),
      month: new Intl.DateTimeFormat(lang, { month: "long", year: "numeric" }),
      weekday: new Intl.DateTimeFormat(lang, { weekday: locale === "fa" ? "narrow" : "short" }),
      full: new Intl.DateTimeFormat(lang, { weekday: "long", day: "numeric", month: "long" }),
      number: new Intl.NumberFormat(lang),
    };
  }, [locale]);

  function navigate(delta: number) {
    setDirection(delta);
    setCursor(new Date(year, month + delta, 1));
  }

  function openPicker() {
    setPickerYear(year);
    dialog.current?.showModal();
  }

  function chooseMonth(index: number) {
    if (pickerYear === null) return;
    navigate((pickerYear - year) * 12 + index - month);
    setPickerYear(null);
  }

  const controls = "inline-flex size-10 items-center justify-center rounded-full text-ink-soft transition-colors hover:bg-surfaceMuted hover:text-ink focus-visible:ring-2 focus-visible:ring-ring";
  const events = demoEvents.filter(event => event.day === selected.getDate());

  return (
    <div className="grid min-w-0 grid-cols-1 items-start gap-4 xl:grid-cols-[minmax(0,1fr)_20rem]">
      <Card className="min-w-0 gap-0 rounded-2xl p-2 sm:p-4 [container-type:inline-size]">
        <header className="flex flex-wrap items-center justify-between gap-1 pb-3">
          <h2 aria-live="polite" className="text-[15px] font-semibold text-ink sm:text-lg">
            <button type="button" aria-haspopup="dialog" aria-expanded={pickerYear !== null}
              onClick={openPicker}
              className="flex h-10 items-center gap-1.5 rounded-full px-2 transition-colors hover:bg-surfaceMuted">
              <motion.span key={year * 12 + month} initial={reduced ? false : { opacity: 0, y: 4 }}
                animate={{ opacity: 1, y: 0 }} transition={transition}>{dates.month.format(selected)}</motion.span>
              <ChevronDown className="size-4 text-ink-soft" />
            </button>
          </h2>
          <div className="flex items-center gap-1">
            <button type="button" className="me-1 h-10 rounded-full bg-surfaceMuted px-3 transition-colors text-xs font-medium text-ink hover:bg-line" onClick={() => setSelected(new Date())}>
              {t("calendar.today")}
            </button>
            <button type="button" className={controls} aria-label={t("calendar.previousMonth")} onClick={() => navigate(-1)}>
              <ChevronLeft className="size-4 rtl:rotate-180" />
            </button>
            <button type="button" className={controls} aria-label={t("calendar.nextMonth")} onClick={() => navigate(1)}>
              <ChevronRight className="size-4 rtl:rotate-180" />
            </button>
          </div>
        </header>
        <div className="mb-2 grid grid-cols-7 gap-1 rounded-full bg-surfaceMuted/60 sm:gap-2 text-center text-xs font-medium text-ink-soft">
          {Array.from({ length: 7 }, (_, i) => (
            <div key={i} className="py-2.5">{dates.weekday.format(new Date(2023, 0, 1 + i))}</div>
          ))}
        </div>
        <motion.div key={year * 12 + month}
          initial={reduced ? false : { opacity: 0, x: (locale === "fa" ? -12 : 12) * direction }}
          animate={{ opacity: 1, x: 0 }} transition={transition}
          className="grid grid-cols-7 gap-1 sm:gap-2">
          {Array.from({ length: Math.ceil((first + count) / 7) * 7 }, (_, i) => {
            const day = i - first + 1;
            if (day < 1 || day > count) return <div key={i} />;
            const date = new Date(year, month, day);
            const active = day === selected.getDate();
            const now = currentMonth && day === today.getDate();
            const entries = demoEvents.filter(event => event.day === day);
            return (
              <motion.button key={i} type="button"
                whileHover={reduced ? undefined : { y: -2 }}
                whileTap={reduced ? undefined : { scale: 0.96 }}
                transition={transition} aria-pressed={active} aria-current={now ? "date" : undefined}
                aria-label={[dates.full.format(date), ...entries.map(e => e.title + " " + eventAmount(e, locale))].join(", ")}
                onClick={() => setSelected(date)}
                className="relative isolate flex min-h-14 flex-col items-center gap-1 rounded-xl bg-surfaceMuted/30 py-2 transition-colors hover:bg-surfaceMuted/80 focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-ring motion-reduce:transition-none [@container(min-width:640px)]:min-h-20">
                {active && <motion.span aria-hidden layoutId={reduced ? undefined : "calendar-selection"}
                  transition={transition}
                  className="absolute inset-0 -z-10 rounded-xl bg-surfaceMuted ring-1 ring-inset ring-ink-soft/60" />}
                <span className={cn("flex size-7 items-center justify-center rounded-full text-[13px] font-medium tabular-nums",
                  now ? "bg-primary text-primary-foreground" : "text-ink")}>{dates.number.format(day)}</span>
                {entries.map(event => (
                  <span key={event.id} className={cn("max-w-full", tones[event.type])}>
                    <span className="block size-1.5 rounded-full bg-current [@container(min-width:640px)]:hidden" />
                    <bdi dir="ltr" className="hidden font-mono text-[11px] font-medium [@container(min-width:640px)]:block">{eventAmount(event, locale)}</bdi>
                  </span>
                ))}
              </motion.button>
            );
          })}
        </motion.div>
      </Card>
      <Card className="min-w-0 gap-0 rounded-2xl p-2">
        <motion.section key={selected.getTime()} aria-live="polite" className="p-3"
          initial={reduced ? false : { opacity: 0, y: 6 }} animate={{ opacity: 1, y: 0 }} transition={transition}>
          <h3 className="flex items-center gap-2 text-[15px] font-semibold text-ink">
            <CalendarDays className="size-4 text-ink-soft" />{dates.full.format(selected)}
          </h3>
          {!events.length && <p className="mt-3 text-[13px] text-ink-soft">{t("calendar.noEvents")}</p>}
          {events.map(event => {
            const Icon = TYPE_ICON[event.type];
            return (
              <div key={event.id} className="mt-4 flex flex-wrap items-center gap-2">
                <Icon className={cn("size-4", tones[event.type])} />
                <div className="flex-1 basis-32">
                  <p className="text-[13px] font-medium">{event.title}</p>
                  <p className="text-xs text-ink-soft">{t(`calendar.${event.type}`)} · {event.category}</p>
                </div>
                <bdi dir="ltr" className={cn("font-mono text-xs font-semibold", tones[event.type])}>{eventAmount(event, locale)}</bdi>
              </div>
            );
          })}
        </motion.section>
        <h3 className="mb-1 mt-2 rounded-full bg-surfaceMuted/50 px-3 py-2 text-xs font-medium text-ink-soft">{t("calendar.agenda")}</h3>
        <ul className="space-y-0.5">
          {demoEvents.map(event => (
            <li key={event.id}>
              <button type="button" onClick={() => setSelected(new Date(year, month, event.day))}
                aria-pressed={event.day === selected.getDate()}
                className="flex w-full items-center gap-2 rounded-xl px-3 py-3 text-start text-xs transition-colors hover:bg-surfaceMuted aria-pressed:bg-surfaceMuted">
                <span className="w-5 text-ink-soft tabular-nums">{dates.number.format(event.day)}</span>
                <span className="flex-1 font-medium">{event.title}</span>
                <bdi dir="ltr" className={cn("font-mono", tones[event.type])}>{eventAmount(event, locale)}</bdi>
              </button>
            </li>
          ))}
        </ul>
      </Card>
      <dialog ref={dialog} aria-label={t("calendar.chooseMonth")}
        onCancel={event => { event.preventDefault(); setPickerYear(null); }}
        onClick={event => { if (event.target === event.currentTarget) setPickerYear(null); }}
        className="m-auto w-[min(22rem,calc(100%-2rem))] bg-transparent p-0 text-ink backdrop:bg-transparent">
        <AnimatePresence onExitComplete={() => dialog.current?.close()}>
          {pickerYear !== null && (
            <motion.div key="picker" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}
              transition={{ duration: reduced ? 0 : DURATION.base }}>
              <div aria-hidden className="fixed inset-0 bg-paper/70" onClick={() => setPickerYear(null)} />
              <motion.div className="relative rounded-2xl bg-surface p-4 shadow-raised ring-1 ring-inset ring-line"
                initial={{ y: 8, scale: 0.97 }} animate={{ y: 0, scale: 1 }} exit={{ y: 6, scale: 0.98 }}
                transition={transition}>
                <div className="flex items-center justify-between gap-2 ps-2">
                  <h3 className="text-sm font-semibold">{t("calendar.chooseMonth")}</h3>
                  <button type="button" className={controls} aria-label={t("common.close")} onClick={() => setPickerYear(null)}>
                    <X className="size-4" />
                  </button>
                </div>
                <div className="my-3 flex items-center justify-between rounded-full bg-surfaceMuted">
                  <button type="button" className={controls} aria-label={t("calendar.previousYear")}
                    onClick={() => setPickerYear(pickerYear - 1)}>
                    <ChevronLeft className="size-4 rtl:rotate-180" />
                  </button>
                  <motion.span key={pickerYear} aria-live="polite" className="font-semibold tabular-nums"
                    initial={{ opacity: 0, y: 4 }} animate={{ opacity: 1, y: 0 }} transition={transition}>
                    {pickerYear.toLocaleString(locale, { useGrouping: false })}
                  </motion.span>
                  <button type="button" className={controls} aria-label={t("calendar.nextYear")}
                    onClick={() => setPickerYear(pickerYear + 1)}>
                    <ChevronRight className="size-4 rtl:rotate-180" />
                  </button>
                </div>
                <div className="grid grid-cols-3 gap-2">
                  {Array.from({ length: 12 }, (_, index) => (
                    <button key={index} type="button" aria-pressed={year === pickerYear && month === index}
                      className="h-12 rounded-xl text-sm font-medium transition-colors hover:bg-surfaceMuted aria-pressed:bg-primary aria-pressed:text-primary-foreground"
                      onClick={() => chooseMonth(index)}>
                      {dates.name.format(new Date(pickerYear, index, 1))}
                    </button>
                  ))}
                </div>
              </motion.div>
            </motion.div>
          )}
        </AnimatePresence>
      </dialog>
    </div>
  );
}
