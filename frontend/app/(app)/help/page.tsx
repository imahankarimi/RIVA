"use client";
import { useState } from "react";
import Link from "next/link";
import {
  ChevronDown,
  ArrowUpRight,
  Search,
  BookOpen,
  ReceiptText,
  Settings,
  ChartNoAxesCombined,
} from "lucide-react";
import { Topbar } from "@/components/layout/Topbar";
import { useI18n } from "@/lib/i18n";
import { useAddIncome } from "@/components/transactions/AddIncomeContext";
import "./help.css";

export default function HelpPage() {
  const { t, locale } = useI18n();
  const { openAddIncome } = useAddIncome();
  const [term, set] = useState(""),
    [group, pick] = useState(0);
  const fa = locale === "fa";
  const groups = fa
    ? ["همه راهنماها", "تراکنش‌ها", "حساب‌ها", "تنظیمات", "مشاور"]
    : ["All guides", "Transactions", "Accounts", "Settings", "Advisor"];
  const icons = [
    BookOpen,
    ReceiptText,
    BookOpen,
    Settings,
    ChartNoAxesCombined,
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
      url: "/settings",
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
      url: "/settings",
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
  const shown = guides.filter(
    (x) =>
      (!group || x.g === group) &&
      (x.q + " " + x.a).toLowerCase().includes(term.trim().toLowerCase()),
  );
  return (
    <div className="flex min-h-screen flex-col">
      <Topbar title={t("nav.help")} />
      <main className="help-home">
        <h2>
          {fa ? "چطور می‌توانیم کمک کنیم؟" : "What do you need help with?"}
        </h2>
        <label className="riva-field">
          <Search size={19} />
          <input
            aria-label={fa ? "جست‌وجو" : "Search guides"}
            type="search"
            value={term}
            onChange={(e) => set(e.target.value)}
            placeholder={
              fa ? "جست‌وجو در راهنماها" : "Search by task, account or feature"
            }
          />
        </label>
        <div className="guide-grid">
          <nav aria-label={fa ? "موضوعات" : "Guide topics"}>
            {groups.map((x, i) => {
              const Icon = icons[i]!;
              return (
                <button
                  key={i}
                  aria-pressed={i === group}
                  onClick={() => pick(i)}
                >
                  <Icon size={17} />
                  {x}
                </button>
              );
            })}
          </nav>
          <div>
            <p role="status">
              {groups[group]} · {shown.length}
            </p>
            {shown.map((x) => (
              <details key={x.q}>
                <summary>
                  {x.q}
                  <ChevronDown size={17} />
                </summary>
                <p>{x.a}</p>
                {x.url ? (
                  <Link href={x.url}>
                    {x.cta}
                    <ArrowUpRight size={15} />
                  </Link>
                ) : (
                  <button onClick={openAddIncome}>
                    {x.cta}
                    <ArrowUpRight size={15} />
                  </button>
                )}
              </details>
            ))}
            {!shown.length && (
              <div className="guide-empty">
                {fa ? "نتیجه‌ای یافت نشد" : "No matching guides"}
                <button
                  onClick={() => {
                    set("");
                    pick(0);
                  }}
                >
                  {fa ? "نمایش همه" : "Show all guides"}
                </button>
              </div>
            )}
            <footer>
              {fa
                ? "در حال حاضر فقط راهنماهای داخل برنامه در دسترس هستند."
                : "Support is currently limited to these in-app guides. Live chat and ticket submission are unavailable."}
            </footer>
          </div>
        </div>
      </main>
    </div>
  );
}
