"use client";
import { useRef, useState } from "react";
import Link from "next/link";
import {
  ChevronDown,
  ArrowUpRight,
  Search,
  BookOpen,
  ReceiptText,
  Settings,
  ScanLine,
  Wallet,
  LifeBuoy,
  X,
} from "lucide-react";
import { Topbar } from "@/components/layout/Topbar";
import { useI18n } from "@/lib/i18n";
import { useAddIncome } from "@/components/transactions/AddIncomeContext";
import { matchGuide } from "./help-search";
import "./help.css";

export default function HelpPage() {
  const { t, locale } = useI18n();
  const { openAddIncome } = useAddIncome();
  const [term, set] = useState(""),
    [group, pick] = useState(0);
  const fa = locale === "fa";
  const search = useRef<HTMLInputElement>(null);
  const groups = fa
    ? ["همه راهنماها", "تراکنش‌ها", "حساب‌ها", "تنظیمات", "مشاور"]
    : ["All guides", "Transactions", "Accounts", "Settings", "Advisor"];
  const icons = [
    BookOpen,
    ReceiptText,
    Wallet,
    Settings,
    ScanLine,
  ];
  const guides = [
    {
      g: 1,
      q: fa
        ? "چگونه درآمد یا هزینه ثبت کنم؟"
        : "How do I record income or an expense?",
      a: fa
        ? "نوع تراکنش و مبلغ را مشخص کنید. حساب دریافت یا پرداخت و حساب درآمد یا هزینه را انتخاب کنید. پیش از ثبت، مبلغ و نام کسب‌وکار را بررسی کنید."
        : "Choose Income or Expense and enter the amount. Select the account that received or paid the money, then the revenue or expense account. Check the business and amount before saving.",
      cta: fa ? "باز کردن فرم" : "Open transaction form",
    },
    {
      g: 1,
      q: fa
        ? "چگونه تراکنش گمشده را پیدا کنم؟"
        : "Why can’t I find a transaction?",
      a: fa
        ? "ابتدا کسب‌وکار فعلی را بررسی کنید. در تراکنش‌ها، همه دسته‌ها و کل زمان را انتخاب و شرح را جست‌وجو کنید."
        : "Check the current business in your account menu. In Transactions, choose All categories and All time, then search for a word in the description.",
      cta: t("nav.transactions"),
      url: "/transactions",
    },
    {
      g: 2,
      q: fa ? "چرا دو حساب لازم است؟" : "Why do I need two accounts?",
      a: fa
        ? "حساب اول محل دریافت یا پرداخت پول را نشان می‌دهد. حساب دوم نوع درآمد یا هزینه را ثبت می‌کند. این دو بخش یک تراکنش هستند."
        : "The first account tracks where money moved, such as a bank account. The second explains why it moved, such as service revenue. Both entries belong to one transaction.",
      cta: t("nav.accounts"),
      url: "/accounts",
    },
    {
      g: 3,
      q: fa ? "چگونه کسب‌وکار را تغییر دهم؟" : "How do I switch businesses?",
      a: fa
        ? "در منوی حساب، نام کسب‌وکار فعلی را انتخاب کنید و سپس کسب‌وکار مورد نظر را برگزینید. برای مدیریت، بخش کسب‌وکار در تنظیمات را باز کنید."
        : "Open your profile in the top bar and select the current business. Choose a name to switch. To manage businesses, open the Business tab in Settings.",
      cta: t("nav.settings"),
      url: "/settings#business",
    },
    {
      g: 3,
      q: fa
        ? "چگونه زبان و ظاهر را تغییر دهم؟"
        : "How do I change the language or theme?",
      a: fa
        ? "برای انتخاب زبان از بخش زبان در تنظیمات استفاده کنید. نماد ماه یا خورشید حالت نمایش را تغییر می‌دهد."
        : "Choose Language in Settings. The moon and sun switch between dark and light mode. More display options are in Settings.",
      cta: t("nav.settings"),
      url: "/settings#language",
    },
    {
      g: 3,
      q: fa ? "چگونه رمز عبورم را تغییر دهم؟" : "How do I change my password?",
      a: fa ? "در بخش امنیت تنظیمات، رمز عبور فعلی و رمز عبور جدید را وارد کنید. پس از تأیید، نتیجه تغییر رمز عبور نمایش داده می‌شود." : "Open Security in Settings. Enter your current password and the new password twice. The app confirms whether the change succeeds.",
      cta: fa ? "تنظیمات امنیت" : "Security settings",
      url: "/settings#security",
    },
    {
      g: 3,
      q: fa ? "چگونه فایل داده را پیش‌نمایش یا صادر کنم؟" : "How can I export records or preview an import?",
      a: fa ? "در بخش داده در تنظیمات، ابزار خروجی تراکنش‌ها و پیش‌نمایش فایل ورودی را باز کنید. پیش‌نمایش فایل در حال حاضر اطلاعات حسابداری را تغییر نمی‌دهد." : "Open Data in Settings to export transactions or preview an import file. Import previews do not currently write to your accounting records.",
      cta: fa ? "مدیریت داده" : "Manage data",
      url: "/settings#data",
    },
    {
      g: 4,
      q: fa
        ? "آیا مشاور از داده‌های واقعی من استفاده می‌کند؟"
        : "Does Advisor use my live accounts?",
      a: fa
        ? "خیر. مشاور از داده‌های نمونه استفاده می‌کند. پرسش‌ها و برنامه‌ها در این مرورگر می‌مانند و تغییری در حساب‌های شما ایجاد نمی‌کنند."
        : "Advisor uses a separate sample business. Questions, findings and action plans stay in this browser. They do not update your accounting records.",
      cta: t("nav.advisor"),
      url: "/advisor?returnTo=%2Fhelp",
    },
  ];
  const shown = guides.filter((guide) =>
    (!group || guide.g === group) && matchGuide(term, guide.q, guide.a, guide.cta, groups[guide.g] ?? ""),
  );
  const counts = groups.map((_, i) => guides.filter((guide) =>
    (!i || guide.g === i) && matchGuide(term, guide.q, guide.a, guide.cta, groups[guide.g] ?? ""),
  ).length);
  const number = new Intl.NumberFormat(locale);
  const clearSearch = () => { set(""); search.current?.focus(); };
  const reset = () => { pick(0); set(""); search.current?.focus(); };

  return (
    <div className="flex min-h-screen flex-col">
      <Topbar title={t("nav.help")} />
      <main className="help-home">
        <section className="help-intro" aria-labelledby="help-title">
          <div className="help-intro-copy">
            <p className="help-kicker"><LifeBuoy aria-hidden size={18} /> {fa ? "مرکز راهنمای ریوا" : "RIVA help center"}</p>
            <h2 id="help-title">{fa ? "چطور می‌توانیم کمک کنیم؟" : "Find your way forward."}</h2>
            <p>{fa ? "راهنمای کار با ریوا، از ثبت اولین تراکنش تا مدیریت کسب‌وکار." : "Clear guidance for everyday tasks, so you can get back to what matters."}</p>
          </div>
          <div className="help-search">
            <Search aria-hidden size={20} />
            <label htmlFor="help-search-field" className="sr-only">{fa ? "جست‌وجو در راهنماها" : "Search help articles"}</label>
            <input id="help-search-field" ref={search} type="search" value={term}
              onChange={(event) => set(event.target.value)}
              placeholder={fa ? "جست‌وجو در راهنماها" : "Search by task, account or feature"}
            />
            {term && <button type="button" onClick={clearSearch} aria-label={fa ? "پاک کردن جست‌وجو" : "Clear search"}><X size={18} aria-hidden /></button>}
          </div>
        </section>

        <div className="guide-grid">
          <nav aria-label={fa ? "موضوعات راهنما" : "Browse guide topics"} className="help-topics">
            <h3>{fa ? "موضوعات" : "Browse by topic"}</h3>
            {groups.map((label, index) => {
              const Icon = icons[index] ?? BookOpen;
              return <button type="button" key={index} aria-pressed={index === group} onClick={() => pick(index)}>
                <Icon size={18} aria-hidden />
                <span>{label}</span>
                <span className="help-topic-count">{number.format(counts[index] ?? 0)}</span>
              </button>;
            })}
          </nav>
          <section className="help-articles" aria-labelledby="help-results-heading">
            <div className="help-results-heading">
              <div>
                <h3 id="help-results-heading">{groups[group]}</h3>
                <p role="status">{number.format(shown.length)} {fa ? "راهنما" : shown.length === 1 ? "guide" : "guides"}</p>
              </div>
              {group !== 0 && <button type="button" className="help-text-action" onClick={() => pick(0)}>{fa ? "همه موضوعات" : "All topics"}</button>}
            </div>
            {shown.length ? (
              <div className="help-article-list">
                {shown.map((guide) => (
                  <details key={guide.q}>
                    <summary><span>{guide.q}</span><ChevronDown size={18} aria-hidden /></summary>
                    <div className="help-answer">
                      <p>{guide.a}</p>
                      {guide.url ? <Link href={guide.url}>{guide.cta}<ArrowUpRight size={16} aria-hidden /></Link>
                        : <button type="button" onClick={openAddIncome}>{guide.cta}<ArrowUpRight size={16} aria-hidden /></button>}
                    </div>
                  </details>
                ))}
              </div>
            ) : (
              <div className="guide-empty">
                <Search size={24} aria-hidden />
                <h4>{fa ? "راهنمایی پیدا نشد" : "No matching guides"}</h4>
                <p>{fa ? "عبارت دیگری امتحان کنید یا همه موضوعات را ببینید." : "Try a different search or browse every topic."}</p>
                <button type="button" onClick={reset}>{fa ? "نمایش همه راهنماها" : "Browse all guides"}</button>
              </div>
            )}
          </section>
        </div>

        <aside className="help-availability" aria-labelledby="help-availability-title">
          <LifeBuoy size={22} aria-hidden />
          <div>
            <h3 id="help-availability-title">{fa ? "راه‌های دریافت پشتیبانی" : "Support availability"}</h3>
            <p>{fa ? "در حال حاضر پشتیبانی ریوا محدود به راهنماهای داخل برنامه است. گفت‌وگوی زنده و ثبت درخواست پشتیبانی هنوز در دسترس نیستند." : "RIVA currently offers these in-app guides. Live chat and support tickets are not available yet."}</p>
          </div>
        </aside>
      </main>
    </div>
  );
}
