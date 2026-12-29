"use client";

import { useCallback, useEffect, useState } from "react";
import Link from "next/link";
import { ArrowUpRight, Compass } from "lucide-react";
import { useAuth, useBusiness } from "@/app/providers";
import { useI18n } from "@/lib/i18n";
import { ApiError, apiRequest } from "@/lib/api/client";
import { formatCurrency } from "@/lib/currency";
import { GuestLockedSectionView } from "@/components/preview/views/GuestLockedSectionView";
import { BusinessContextSection } from "@/components/settings/BusinessContextSection";
import { TRANSACTIONS_CHANGED_EVENT } from "@/components/transactions/AddIncomeContext";
import { ErrorState } from "@/components/ui/StateViews";
import { AdvisorBrand } from "@/components/advisor/AdvisorBrand";
import { Planner } from "@/components/advisor/Planner";
import { Scenarios } from "@/components/advisor/Scenarios";
import { findings, shift, type Snapshot, type Workspace } from "@/components/advisor/workspace";
import { FinancialLoading } from "../../../../design-system/FinancialLoading";
import "./advisor.css";

const sections = [
  ["overview", "Overview", "نمای کلی"], ["intelligence", "Intelligence", "تحلیل"],
  ["health", "Business health", "سلامت کسب‌وکار"], ["forecasts", "Forecasts", "پیش‌بینی"],
  ["ask", "Ask RIVA", "پرسش از ریوا"], ["goals", "Goals & strategy", "اهداف و راهبرد"],
  ["actions", "Action plans", "برنامه اقدام"], ["profile", "Business profile", "پروفایل کسب‌وکار"],
  ["memory", "Business memory", "حافظه کسب‌وکار"], ["sources", "Data sources", "منابع داده"],
  ["trust", "Trust & governance", "اعتماد و دسترسی"], ["hub", "Advisor hub", "اعلان‌ها"],
  ["preferences", "Preferences", "ترجیحات"],
] as const;

export default function Advisor() {
  const { business } = useAuth();
  const { t } = useI18n();
  if (!business) return <GuestLockedSectionView title={t("advisor.title")} description={t("advisor.tagline")}
    icon={Compass} reasonKey="preview.signInForInsights" body={t("advisor.insightsDesc")} />;
  return <WorkspaceView key={business.id} />;
}

function WorkspaceView() {
  const { business, businesses } = useBusiness();
  const { switchBusiness } = useAuth();
  const { t, locale } = useI18n();
  const fa = locale === "fa";
  const l = (en: string, persian: string) => fa ? persian : en;
  const [page, navigate] = useState("overview");
  const [data, setData] = useState<Snapshot>();
  const [period, select] = useState("");
  const [error, fail] = useState("");
  const [saving, busy] = useState(false);
  const [attempt, retry] = useState(0);
  const [source, link] = useState<string>();
  const path = "/api/businesses/" + business.id + "/advisor";
  const reload = useCallback(() => retry(v => v + 1), []);
  useEffect(() => {
    const read = () => navigate(sections.find(([id]) => id === location.hash.slice(1))?.[0] ?? "overview");
    read();
    window.addEventListener("hashchange", read);
    window.addEventListener(TRANSACTIONS_CHANGED_EVENT, reload);
    return () => {
      window.removeEventListener("hashchange", read);
      window.removeEventListener(TRANSACTIONS_CHANGED_EVENT, reload);
    };
  }, [reload]);
  useEffect(() => {
    const controller = new AbortController();
    fail("");
    apiRequest<Snapshot>(path, { signal: controller.signal }).then(value => {
      if (!controller.signal.aborted) setData(current =>
        current && current.workspace.revision > value.workspace.revision ? { ...value, workspace:current.workspace } : value
      );
    }).catch(() => { if (!controller.signal.aborted) fail("load"); });
    return () => controller.abort();
  }, [attempt, path]);

  async function save(workspace: Workspace) {
    if (saving || !data) return false;
    busy(true);
    try {
      const updated = await apiRequest<Workspace>(path, { method: "PUT", body: workspace });
      setData(current => current && { ...current, workspace: updated });
      if (updated.items.length > data.workspace.items.length) link(undefined);
      fail("");
      return true;
    } catch (e) {
      fail(e instanceof ApiError && e.status === 409 ? "conflict" : "save");
      return false;
    } finally { busy(false); }
  }
  const problem = <ErrorState title={error === "conflict" ? l("Plans changed in another tab. Reload to review.", "برنامه‌ها تغییر کرده‌اند. صفحه را تازه کنید.") : t("common.pageError")} onRetry={reload} retryLabel={t("common.retry")} />;
  if (!data) return <div className="p-6">{error ? problem : <FinancialLoading view="reports" t={t} />}</div>;
  const { months, workspace: w, as_of } = data;
  const current = as_of.slice(0, 7);
  const month = months.find(m => m.period === period) ?? months.at(-1);
  const previous = month && months.find(m => m.period === shift(month.period, -1));
  const signals = month ? findings(month, month.period === current ? undefined : previous) : [];
  const visible = signals.filter(f => !w.dismissed.includes(f.id));
  const money = (n: number) => formatCurrency(n, business.currency, locale, { signed: n < 0 });
  const title = sections.find(([key]) => key === page)![fa ? 2 : 1];
  const overdue = w.items.filter(item => item.status !== "done" && item.due && item.due < as_of.slice(0, 10));
  const details = {
    loss: [l("Expenses exceed revenue", "هزینه بیشتر از درآمد است"), l("Review the largest expenses.", "بزرگ‌ترین هزینه‌ها را بررسی کنید.")],
    cost: [l("Spending increased", "هزینه افزایش یافته است"), l("Compare categories with last month.", "دسته‌ها را با ماه قبل مقایسه کنید.")],
    growth: [l("Revenue increased", "درآمد افزایش یافته است"), l("Review the source of the increase.", "منبع رشد درآمد را بررسی کنید.")],
  };
  const labels = { revenue: t("overview.revenue"), expenses: t("overview.expenses"), profit: l("Profit", "سود") };
  const periodLabel = month && [month.period, month.period === current ? l("to date", "تا امروز") : "", month.entries + " " + t("transactions.title")].filter(Boolean).join(" · ");
  const showHealth = page === "overview" || page === "health";
  const showSignals = page === "overview" || page === "intelligence" || page === "hub";
  return <div className="mx-auto w-full max-w-content px-4 pb-8 sm:px-6">
    <div className="advisor-live" dir={fa ? "rtl" : "ltr"}>
      <header className="adv-head">
        <div><h1><span className="sr-only">{t("advisor.title")}</span><AdvisorBrand compact={false} /></h1>
          <p>{t("advisor.tagline")}</p></div>
        <select aria-label={t("settings.business")} disabled={saving} value={business.id} onChange={async event => {
          busy(true);
          try { await switchBusiness(event.target.value); } catch { fail("load"); } finally { busy(false); }
        }}>{businesses.map(b => <option value={b.id} key={b.id}>{b.name}</option>)}</select>
      </header>
      <div className="adv-body">
        <nav aria-label={t("advisor.title")}>{sections.map(([key,en,faLabel]) =>
          <a key={key} href={"#" + key} aria-current={page === key ? "page" : undefined}>{l(en,faLabel)}
            {key === "hub" && w.alerts && (visible.length + overdue.length > 0) && <b>{visible.length + overdue.length}</b>}</a>)}</nav>
        <select className="adv-mobile" aria-label={t("advisor.title")} value={page} onChange={event => { location.hash = event.target.value; }}>
          {sections.map(([key,en,faLabel]) => <option key={key} value={key}>{l(en,faLabel)}</option>)}
        </select>
        <fieldset className="adv-content" disabled={saving} aria-busy={saving}>
          <div className="adv-head"><h2>{title}</h2>
            {(showHealth || showSignals) && month && <select aria-label={t("analytics.period")} value={month.period} onChange={event => select(event.target.value)}>
              {months.map(m => <option key={m.period}>{m.period}</option>)}</select>}
          </div>
          {error && problem}
          {saving && <p role="status">{t("common.loading")}</p>}
          {(showHealth || showSignals) && !month && <div className="adv-panel"><h3>{t("transactions.emptyAllTitle")}</h3><Link href="/transactions">{t("transactions.title")} ↗</Link></div>}
          {showHealth && month && <>
            <section className="adv-panel"><small>{periodLabel} · {business.currency}</small>
              <div className="adv-grid">{(["revenue","expenses","profit"] as const).map(metric => <div key={metric}>
                <p>{labels[metric]}</p><strong><bdi>{money(Number(month[metric]))}</bdi></strong>
              </div>)}</div>
              {Number(month.revenue) > 0 && <p>{l("Net margin", "حاشیه سود")} · {(100 * Number(month.profit) / Number(month.revenue)).toFixed(1)}%</p>}
              <Link href="/reports">{t("nav.reports")} ↗</Link>
            </section>
            {months.length > 1 ? <section className="adv-panel"><h3>{l("Monthly profit", "سود ماهانه")}</h3>
              <div className="adv-trend" dir="ltr">{months.map(m => {
                const peak = Math.max(1, ...months.map(row => Math.abs(Number(row.profit))));
                const n = Number(m.profit);
                return <button aria-pressed={month === m} key={m.period} onClick={() => select(m.period)}
                  aria-label={m.period + " " + money(n)} title={m.period + " " + money(n)}>
                  <i style={{ height: Math.abs(n) / peak * 45 + "%", [n < 0 ? "top" : "bottom"]: "50%" }} />
                  <small>{m.period.slice(5)}</small>
                </button>;
              })}</div>
            </section> : <section className="adv-panel">
              <h3>{l("Monthly comparison", "مقایسه ماهانه")}</h3>
              <p>{l("A second month of entries will unlock the profit trend.", "برای نمایش روند سود به اسناد ماه دوم نیاز است.")}</p>
              <Link href="/transactions">{t("transactions.title")} ↗</Link>
            </section>}
          </>}
          {page === "hub" && overdue.map(item => <article className="adv-panel" key={item.id}>
            <small>{l("Overdue", "عقب‌افتاده")} · {item.due}</small><h3>{item.title}</h3>
            <a href={item.kind === "goal" ? "#goals" : "#actions"}>{t("common.edit")} ↗</a></article>)}
          {showSignals && month && !visible.length && <p>{l("No new findings for this period.", "برای این دوره یافته تازه‌ای وجود ندارد.")}</p>}
          {showSignals && month && visible.map(signal => {
            const metric = signal.key === "growth" ? "revenue" : signal.key === "cost" ? "expenses" : "profit";
            return <article className="adv-panel" data-level={signal.level} key={signal.id}>
              <small>{signal.level === "risk" ? l("Risk", "ریسک") : signal.level === "insight" ? l("Insight", "بینش") : l("Recommendation", "پیشنهاد")} · {periodLabel}</small><h3>{details[signal.key][0]}</h3>
              <p>{labels[metric]} · {signal.key !== "loss" && previous && <>{previous.period} · {money(Number(previous[metric]))} → </>}{money(Number(month[metric]))}</p>
              <p>{details[signal.key][1]}</p>
              <div className="flex flex-wrap gap-2">
                <Link href={signal.key === "growth" ? "/income" : "/expenses"}>{t("transactions.title")} ↗</Link>
                <button onClick={() => { link(signal.id); location.hash = "actions"; }}>{l("Plan action", "برنامه اقدام")}</button>
                <button onClick={() => save({ ...w, dismissed: [...w.dismissed, signal.id].slice(-100) })}>{l("Dismiss", "رد کردن")}</button>
              </div>
            </article>;
          })}
          {page === "forecasts" && <Scenarios data={data} save={save} money={money} />}
          {page === "ask" && <section className="adv-panel"><h3>{t("preview.assistantTitle")}</h3><p>{t("webapp.home.aiBody")}</p><Link href="/assistant">RIVA AI <ArrowUpRight size={16} /></Link></section>}
          {["actions","goals","memory"].includes(page) && <>
            <p>{l("Private to you in this business. Changes never post to the ledger.", "خصوصی برای شما در این کسب‌وکار. این تغییرات سند حسابداری ایجاد نمی‌کنند.")}</p>
            <Planner key={page} kind={page === "goals" ? "goal" : page === "actions" ? "action" : "memory"}
              workspace={w} save={save} money={money} current={months.find(m => m.period === current)}
              evidence={page === "actions" ? source : undefined} />
          </>}
          {page === "profile" && <><h3>{business.name} · {business.currency}</h3><BusinessContextSection /><Link href="/settings">{t("nav.settings")} ↗</Link></>}
          {page === "sources" && <section className="adv-panel"><h3>{business.name}</h3>
            <p>{l("Posted journal entries only. Months without postings are omitted. All dates use UTC.", "فقط اسناد ثبت‌شده. ماه‌های بدون سند نمایش داده نمی‌شوند. تاریخ‌ها به وقت جهانی هستند.")}</p>
            <small>{as_of.slice(0,16).replace("T"," ")} UTC</small>
            <Link href="/transactions">{t("transactions.title")} ↗</Link><button onClick={reload}>{l("Refresh", "تازه‌سازی")}</button></section>}
          {page === "trust" && <section className="adv-panel">
            <h3>{l("How decisions are made", "روش تصمیم‌گیری")}</h3>
            <p>{l("Revenue uses credits less debits. Expenses use debits less credits. Profit is the difference. Only adjacent completed months are compared.", "درآمد از بستانکار منهای بدهکار و هزینه از بدهکار منهای بستانکار محاسبه می‌شود. سود اختلاف این دو است. فقط ماه‌های کامل متوالی مقایسه می‌شوند.")}</p>
            <p>{l("Findings are rule-based. No plan, memory or forecast executes a payment or updates your accounts.", "یافته‌ها بر اساس قواعد هستند. برنامه‌ها و یادداشت‌ها پرداخت یا تغییر حساب انجام نمی‌دهند.")}</p>
          </section>}
          {page === "preferences" && <section className="adv-panel">
            <label><input type="checkbox" checked={w.alerts} onChange={e => save({ ...w, alerts: e.target.checked })} /> {l("Show the Advisor hub count", "نمایش شمارنده اعلان‌ها")}</label>
            <button disabled={!w.dismissed.length} onClick={() => save({ ...w, dismissed: [] })}>{l("Restore dismissed findings", "بازیابی یافته‌ها")} ({w.dismissed.length})</button>
          </section>}
        </fieldset>
      </div>
    </div>
  </div>;
}
