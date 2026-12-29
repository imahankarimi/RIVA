import { useState } from "react";
import Image from "next/image";
import { ArrowUpRight, FileSpreadsheet, Landmark, Network } from "lucide-react";
import { useI18n } from "@/lib/i18n";
import s from "./IntelligenceStory.module.css";

const sources = [
  ["QuickBooks", "quickbooks"], ["Xero", "xero"], ["FreshBooks", ""],
  ["Shopify", "shopify"], ["WooCommerce", "woocommerce"], ["Amazon", "amazon"],
  ["Stripe", "stripe"], ["PayPal", "paypal"], ["Square", "square"],
  ["Microsoft Excel", "microsoftexcel"], ["Google Sheets", "googlesheets"], ["CSV / File Import", ""],
  ["Gusto", "gusto"], ["Bank Connections", ""], ["Open Banking", ""],
] as const;
const symbols: Partial<Record<typeof sources[number][0], typeof FileSpreadsheet>> = { "CSV / File Import": FileSpreadsheet, "Bank Connections": Landmark, "Open Banking": Network };

// Independent examples, never presented as connected customer records.
const outputs = [
  {
    title: ["Financial Insights", "بینش‌های مالی"],
    question: ["How much of each sale do we keep?", "چه سهمی از فروش به سود تبدیل می‌شود؟"],
    value: "25%", trend: [10,17,6,20,23,25],
    finding: ["June profit margin, up from 10% in January.", "حاشیه سود ژوئن، در مقایسه با ۱۰٪ در ژانویه."],
    action: ["Check which products drove the margin gain before changing prices.", "پیش از تغییر قیمت، محصولات مؤثر در رشد حاشیه سود را بررسی کنید."],
  },
  {
    title: ["Cash Flow Intelligence", "تحلیل جریان نقدی"],
    question: ["Why did cash fall in March?", "چرا نقدینگی در مارس کاهش یافت؟"],
    value: "−$1,000", trend: [2,5,-1],
    finding: ["March cash flow. Collections trailed sales by $3,000.", "جریان نقدی مارس. دریافتی‌ها ۳ هزار دلار کمتر از فروش بود."],
    action: ["Review outstanding invoices and follow up on overdue payments.", "فاکتورهای باز را بررسی و مطالبات معوق را پیگیری کنید."],
  },
  {
    title: ["Revenue Opportunities", "فرصت‌های درآمدی"],
    question: ["Which customers are due to reorder?", "زمان سفارش مجدد کدام مشتریان رسیده است؟"],
    value: "18", trend: [3,5,6,4,9,12,18],
    finding: ["Repeat buyers past their usual reorder date.", "مشتری ثابت از زمان معمول سفارش مجدد گذشته‌اند."],
    action: ["Start with the highest-value buyers who missed a reorder.", "ابتدا مشتریان باارزشی را پیگیری کنید که سفارش مجدد نداده‌اند."],
  },
  {
    title: ["Risk Detection", "شناسایی ریسک"],
    question: ["How dependent are we on one customer?", "چقدر به یک مشتری وابسته‌ایم؟"],
    value: "42%", trend: [42,58],
    finding: ["Share of revenue from your largest customer.", "۴۲٪ درآمد از یک مشتری تأمین می‌شود."],
    action: ["Test whether cash reserves could cover a late payment from this buyer.", "بررسی کنید آیا ذخیره نقدی برای تأخیر پرداخت این مشتری کافی است."],
  },
  {
    title: ["Forecasts & Predictions", "پیش‌بینی‌ها"],
    question: ["How long could our cash reserves last?", "ذخیره نقدی ما تا چه مدت کافی است؟"],
    value: "6 mo", trend: [60,50,40,30,20,10,0],
    finding: ["$60,000 in cash at $10,000 net outflow per month.", "۶۰ هزار دلار نقد با خروج خالص ماهانه ۱۰ هزار دلار."],
    action: ["Review recurring costs before committing to another monthly expense.", "پیش از تعهد جدید، هزینه‌های ماهانه را بررسی کنید."],
  },
  {
    title: ["Financial Reports", "گزارش‌های مالی"],
    question: ["How did quarterly profit change?", "سود فصلی چه تغییری کرد؟"],
    value: "$30,000", trend: [11,30],
    finding: ["Second-quarter profit, up from $11,000 in Q1.", "سود فصل دوم در مقایسه با ۱۱ هزار دلار در فصل اول."],
    action: ["Separate one-off sales from recurring income before setting next quarter’s budget.", "پیش از بودجه‌بندی فصل بعد، درآمدهای تکرارشونده را از فروش موردی جدا کنید."],
  },
] as const;

function Miniature({ index }: { index: number }) {
  const values: readonly number[] = outputs[index]!.trend;
  const max = Math.max(...values);
  const min = Math.min(0,...values);
  const y = (v:number) => 31 - (v-min)/(max-min)*27;
  const points = values.map((v,i)=>`${2+i*96/(values.length-1)},${y(v)}`).join(" ");
  return <svg className={s.mini} viewBox="0 0 100 35" aria-hidden>
    {index===3 ? <>
      <rect x="1" y="12" width="98" height="11" rx="3" fill="currentColor" opacity=".22"/>
      <rect x="1" y="12" width="41" height="11" rx="3" fill="currentColor"/>
    </> : index===2 || index===5 ? values.map((v,i)=>
      <rect key={i} x={i*100/values.length+2} y={y(v)} width={100/values.length-4}
        height={32-y(v)} rx="2" fill="currentColor" opacity={i===values.length-1?1:.48}/>)
    : <>
      <path d={`M2 ${y(0)} H98`} stroke="currentColor" opacity=".35"/>
      <polyline points={points} fill="none" stroke="currentColor" strokeWidth="2"
        strokeLinejoin="round" strokeDasharray={index===4?"5 4":undefined}/>
      <circle cx="98" cy={y(values[values.length-1]!)} r="2.6" fill="currentColor"/>
    </>}
  </svg>;
}

function Streams({ selected }: { selected: number }) {
  // Six 9% rows, plus 22% for the expanded finding and 24% for Advisor.
  const ports = outputs.map((_,i)=>4.5+9*i+(i>selected?22:i===selected?11:0));
  return <svg className={s.streams} viewBox="0 0 100 100" preserveAspectRatio="none" aria-hidden>
    {[10,30,50,70,90,...ports,88].map((y,i) => {
      const input = i < 5;
      const port = 50 + (i - (input ? 2 : 8)) * (input ? 5 : 4);
      const d = input
        ? `M0 ${y} C24 ${y} 20 ${port} 50 ${port}`
        : `M50 ${port} C80 ${port} 76 ${y} 100 ${y}`;
      return <g key={i} className={i===11 ? s.gold : i===selected+5 ? s.active : undefined}>
        <path d={d} pathLength="100" />
        <path d={d} pathLength="100" className={s.pulse}
          style={{animationDelay:`-${(i*1.71+1.2)%5}s`, animationDuration:`${4.8+i%3*.65}s`}} />
      </g>;
    })}
  </svg>;
}

export function IntelligenceStory() {
  const fa = useI18n().dir === "rtl";
  const [selected, select] = useState(0);
  const example = outputs[selected]!;
  return <section id="riva-ai" aria-labelledby="connect-title" className={s.section}>
    <div className={s.content}>
      <div className={s.intro}>
        <h2 id="connect-title"><span>{fa ? "همه چیز را متصل کنید." : "Connect Everything."}</span>{" "}
          {fa ? "تمام کسب‌وکارتان را در یک نگاه روشن ببینید." : "Bring Your Entire Business Into One Clear View."}</h2>
        <p>{fa ? "همه بخش‌های کسب‌وکارتان را در یک اکوسیستم هوشمند گرد هم بیاورید. با هوش مصنوعی ریوا، داده‌های پراکنده به منبعی یکپارچه برای شفافیت، بینش عمیق‌تر و تصمیم‌های هوشمندانه‌تر تبدیل می‌شوند." : "Bring every part of your business into one intelligent ecosystem. Powered by RIVA AI, disconnected data becomes a unified source of clarity, deeper insights, and smarter business decisions."}</p>
      </div>
      <div className={s.map} dir="ltr">
        <div className={s.sources}>
          <h3>{fa ? "منابع داده در برنامه توسعه" : "Planned data sources"}</h3>
          <ul>{sources.map(([name, slug]) => {
            const Icon = symbols[name];
            return <li key={name}>
              {slug ? <Image unoptimized src={`/sources/${slug}.svg`} alt="" width={32} height={32} />
                : Icon && <Icon aria-hidden />}
              <span>{name}</span>
            </li>;
          })}</ul>
        </div>
        <Streams selected={selected}/>
        <div className={s.core}>
          <Image unoptimized src="/brand/riva-logo-dark.svg" width={180} height={45} alt="RIVA"/>
          <span>{fa ? "هوش مالی" : "Financial intelligence"}</span>
        </div>
        <div className={s.results} role="group" aria-labelledby="outputs-title" aria-describedby="output-help" dir={fa ? "rtl" : "ltr"}>
          <p className="sr-only" id="output-help">{fa ? "برای دیدن یک پرسش نمونه، موضوع را انتخاب کنید." : "Select an output to see a sample finding, an Advisor recommendation and a question for RIVA AI."}</p>
          <h3 id="outputs-title">{fa ? "نتایج هوشمند" : "Intelligent outputs"}</h3>
          <small className={s.sample}>{fa ? "نمونه" : "Examples"}</small>
          {outputs.map((item, i) => {
            const active = selected === i;
            return <button type="button" key={item.title[0]} aria-pressed={active}
              aria-controls="riva-question output-advice" aria-label={active ? undefined : item.title[fa?1:0]} onClick={()=>select(i)}>
              <span className={s.name}>{item.title[fa?1:0]}</span>
              <Miniature index={i}/>
              {active && <span className={s.finding}>
                <bdi>{item.value}</bdi>
                <span><span className={s.mobileSample}>{fa ? "مثال · " : "Example · "}</span>{item.finding[fa?1:0]}</span>
              </span>}
            </button>;
          })}
          <a className={s.advisor} href="#advisor">
            <strong>RIVA Advisor<ArrowUpRight aria-hidden /></strong>
            <span id="output-advice">{example.action[fa?1:0]}</span>
          </a>
        </div>
      </div>
      <div className={s.question} id="riva-question" aria-live="polite">
        <span>{fa ? "نمونه پرسش از ریوا" : "Ask RIVA AI"}</span>
        <p>{example.question[fa?1:0]}</p>
      </div>
    </div>
  </section>;
}
