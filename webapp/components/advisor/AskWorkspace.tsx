"use client";

import { useState } from "react";
import Link from "next/link";
import { ArrowUpRight, ChartNoAxesCombined, ClipboardCheck, Compass, Target } from "lucide-react";
import { useI18n } from "@/lib/i18n";
import { formatCurrency, type BackendCurrency } from "@/lib/currency";
import { findings, type Snapshot, type Month } from "./workspace";
import { selectAdvisorEvidence } from "./ask-evidence";
import "../../../design-system/conversation.css";

type Topic = "health" | "findings" | "goals" | "actions";
const TOPICS = [{ id: "health", icon: ChartNoAxesCombined }, { id: "findings", icon: Compass }, { id: "goals", icon: Target }, { id: "actions", icon: ClipboardCheck }] as const;

/** This is an evidence navigator, not a second model or chat backend. All
 * results read the already-authorized Advisor snapshot. Nothing is retained
 * across workspace switches, transmitted, or written to the ledger. */
export function AskWorkspace({ data, businessName, currency }: { data: Snapshot; businessName: string; currency: BackendCurrency }) {
  const { t, locale } = useI18n();
  const fa = locale === "fa";
  const l = (en: string, persian: string) => fa ? persian : en;
  const [period, setPeriod] = useState("");
  const [topic, setTopic] = useState<Topic | null>(null);
  const { months, workspace, as_of } = data;
  const { current, month, previous, goals, actions } = selectAdvisorEvidence(data, period);

  const display = (amount: string) => formatCurrency(amount, currency, locale);
  const labels = { revenue: t("overview.revenue"), expenses: t("overview.expenses"), profit: l("Profit", "سود") };
  const questions: Record<Topic, string> = {
    health: l("How is my business performing?", "عملکرد کسب‌وکار چگونه است؟"),
    findings: l("What needs my attention?", "چه مواردی به توجه نیاز دارند؟"),
    goals: l("Where do my goals stand?", "وضعیت اهداف من چگونه است؟"),
    actions: l("What is still to be done?", "چه اقداماتی باقی مانده‌اند؟"),
  };
  const activeFindings = month ? findings(month, previous).filter(item => !workspace.dismissed.includes(item.id)) : [];
  const details = {
    loss: [l("Expenses exceed revenue", "هزینه بیشتر از درآمد است"), l("Review the largest expenses.", "بزرگ‌ترین هزینه‌ها را بررسی کنید."), "profit"] as const,
    cost: [l("Spending increased", "هزینه افزایش یافته است"), l("Compare categories with last month.", "دسته‌ها را با ماه قبل مقایسه کنید."), "expenses"] as const,
    growth: [l("Revenue increased", "درآمد افزایش یافته است"), l("Review the source of the increase.", "منبع رشد درآمد را بررسی کنید."), "revenue"] as const,
  };
  const periodLabel = (record: Month) => `${record.period}${record.period === current ? ` · ${l("to date", "تا امروز")}` : ""}`;
  const statusLabel = { open: l("Open", "باز"), active: l("In progress", "در حال انجام"), done: l("Done", "انجام شد") };
  return <section className="riva-advisor-dialogue space-y-4 rounded-lg border border-line p-4 sm:p-6" aria-label={l("Ask RIVA", "پرسش از ریوا")}>
    <div className="conversation-intro"><span className="conversation-mark"><Compass size={24}/></span><p className="mt-3 text-riva-label font-semibold text-ink-soft">RIVA Advisor · {l("Workspace evidence", "شواهد فضای کاری")}</p><h3 className="mt-2 font-display text-riva-section text-ink">{l("Stay Ahead. RIVA Advises.", "یک قدم جلوتر؛ ریوا راهنمای شماست.")}</h3><p className="mt-3 text-riva-body text-ink-soft">{l("Explore guided questions about your current Advisor workspace. Answers reflect posted entries and saved goals or plans; free-form Advisor AI chat is not connected here.", "پرسش‌های راهنمای فضای کاری کنونی را بررسی کنید. پاسخ‌ها از اسناد ثبت‌شده و اهداف یا برنامه‌های ذخیره‌شده می‌آیند؛ گفت‌وگوی آزاد هوش مصنوعی مشاور در این بخش متصل نیست.")}</p></div>
    <div className="flex flex-wrap items-end justify-between gap-3 border-b border-line pb-3"><div className="min-w-0"><p className="text-xs text-ink-faint">{l("Authorized workspace", "فضای کاری مجاز")}</p><p className="break-words font-semibold text-ink" dir="auto">{businessName}</p><p className="text-xs text-ink-faint"><bdi>{as_of.slice(0,16).replace("T"," ")} UTC</bdi></p></div>{month && <label className="space-y-1 text-riva-ui text-ink-soft">{l("Evidence period", "دوره شواهد")}<select value={month.period} onChange={event => setPeriod(event.target.value)} aria-label={l("Evidence period", "دوره شواهد")}><option value="" disabled>—</option>{months.map(m => <option key={m.period} value={m.period}>{periodLabel(m)}</option>)}</select></label>}</div>
    <div className="grid grid-cols-1 gap-2 sm:grid-cols-2" role="group" aria-label={l("Guided questions", "پرسش‌های راهنما")}>{TOPICS.map(({ id, icon: Icon }) => <button key={id} type="button" aria-pressed={topic === id} onClick={() => setTopic(id)} className={`min-h-12 rounded-md border p-3 text-start ${topic === id ? "border-primary bg-surfaceMuted" : "border-line bg-surface"}`}><Icon size={18} className="shrink-0 text-advisor-recommendation"/><span>{questions[id]}</span></button>)}</div>
    {topic && <div className="space-y-3" aria-live="polite"><div className="flex justify-end"><p className="rounded-md bg-surfaceMuted px-4 py-3 text-riva-body text-ink">{questions[topic]}</p></div><article className="conversation-answer space-y-4"><div><p className="text-riva-label font-semibold text-advisor-recommendation">{l("Advisor evidence", "شواهد مشاور")}</p><p className="text-xs text-ink-faint">{l("Rule-based, current workspace · not a generated answer", "بر اساس قواعد، فضای کاری جاری · پاسخ تولیدشده نیست")}</p></div>
      {(topic === "health" || topic === "findings") && !month && <p className="text-riva-body text-ink-soft">{l("No posted entries are available for this workspace. Record transactions to explore financial evidence.", "سند ثبت‌شده‌ای برای این فضای کاری در دسترس نیست. برای بررسی شواهد مالی تراکنش‌ها را ثبت کنید.")}</p>}
      {topic === "health" && month && <><h4 className="text-lg font-semibold text-ink">{periodLabel(month)}</h4><dl className="grid gap-2 sm:grid-cols-3">{(["revenue", "expenses", "profit"] as const).map(metric => <div key={metric} className="min-w-0 rounded-md border border-line bg-surface p-3"><dt className="text-riva-label text-ink-soft">{labels[metric]}</dt><dd className="break-all font-mono text-lg font-semibold text-ink"><bdi>{display(month[metric])}</bdi></dd></div>)}</dl><p className="text-riva-label text-ink-soft">{month.entries} {t("transactions.title")} · {l("Posted journal entries", "اسناد ثبت‌شده")}</p><a href="#health">{l("Explore business health", "بررسی سلامت کسب‌وکار")} ↗</a></>}
      {topic === "findings" && month && <><h4 className="text-lg font-semibold text-ink">{periodLabel(month)}</h4>{!activeFindings.length ? <p>{l("No undismissed rule-based findings for this period. This does not imply absence of risk.", "برای این دوره یافته بررسی‌نشده‌ای وجود ندارد. این موضوع به معنی نبود ریسک نیست.")}</p> : activeFindings.map(signal => { const [title, next, metric] = details[signal.key]; return <div key={signal.id} className="rounded-md border border-line bg-surface p-4"><p className={signal.level === "risk" ? "text-advisor-risk" : "text-advisor-recommendation"}>{signal.level === "risk" ? l("Risk", "ریسک") : signal.level === "recommendation" ? l("Recommendation", "پیشنهاد") : l("Insight", "بینش")}</p><h4 className="font-semibold text-ink">{title}</h4><p className="text-riva-ui text-ink-soft">{labels[metric]} · {previous && signal.key !== "loss" && <><bdi>{previous.period} {display(previous[metric])}</bdi> → </>}<bdi>{display(month[metric])}</bdi></p><p>{next}</p></div>; })}<p className="text-xs text-ink-faint">{l("Period comparisons require adjacent completed months. Current partial months are not compared.", "مقایسه دوره‌ها به ماه‌های کامل متوالی نیاز دارد. ماه جاری ناقص مقایسه نمی‌شود.")}</p><a href="#intelligence">{l("Review prioritized findings", "بررسی یافته‌های اولویت‌دار")} ↗</a></>}
      {topic === "goals" && <>{goals.length ? goals.map(goal => <div className="rounded-md border border-line bg-surface p-4" key={goal.id}><h4 className="font-semibold text-ink" dir="auto">{goal.title}</h4><p className="text-riva-label text-ink-soft">{statusLabel[goal.status]}{goal.due ? ` · ${goal.due}` : ""}</p>{goal.metric && goal.target && <><p className="text-riva-ui">{labels[goal.metric]} · {l("Target", "هدف")}: <bdi>{display(goal.target)}</bdi></p><p className="text-riva-ui">{l("Actual", "مقدار واقعی")} {month ? <><bdi>{display(month[goal.metric])}</bdi> · {periodLabel(month)}</> : l("unavailable", "در دسترس نیست")}</p></>}</div>) : <p>{l("No saved goals in this workspace.", "هدفی در این فضای کاری ذخیره نشده است.")}</p>}<a href="#goals">{l("Review goals and strategy", "بررسی اهداف و راهبرد")} ↗</a></>}
      {topic === "actions" && <><p className="font-mono text-riva-section text-ink">{actions.filter(action => action.status === "done").length} / {actions.length}</p><p className="text-riva-label text-ink-soft">{l("Actions completed", "اقدام انجام‌شده")}</p>{actions.filter(action => action.status !== "done").length ? actions.filter(action => action.status !== "done").map(action => <div key={action.id} className="rounded-md border border-line bg-surface p-3"><p className="font-medium text-ink" dir="auto">{action.title}</p><p className="text-riva-label text-ink-soft">{statusLabel[action.status]}{action.due ? ` · ${action.due}` : ""}{action.due && action.due < as_of.slice(0,10) ? ` · ${l("Overdue", "عقب‌افتاده")}` : ""}</p></div>) : <p>{l("No open actions.", "اقدام بازی وجود ندارد.")}</p>}<a href="#actions">{l("Review action plans", "بررسی برنامه‌های اقدام")} ↗</a></>}
    </article></div>}
    <div className="flex flex-wrap items-center justify-between gap-2 border-t border-line pt-3 text-riva-ui text-ink-soft"><span>{l("Need a free-form question about the core ledger?", "پرسش آزاد درباره دفتر مالی دارید؟")}</span><Link href="/assistant">{l("Open separate RIVA AI chat", "گفت‌وگوی مستقل ریوا") } <ArrowUpRight size={16}/></Link></div>
  </section>;
}
