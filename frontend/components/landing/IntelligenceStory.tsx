import { useEffect, useRef, useState } from "react";
import Image from "next/image";
import { ArrowDown, ArrowUpRight, FileSpreadsheet, Landmark, Network } from "lucide-react";
import { useI18n } from "@/lib/i18n";
import { ConnectionEngine } from "./ConnectionEngine";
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

function OutputPlot({ index }: { index: number }) {
  const { t, locale } = useI18n();
  const values: readonly number[] = outputs[index]!.trend;
  const low = Math.min(0, ...values);
  const height = Math.max(...values) - low;
  const y = (value: number) => 70 - (value - low) * 62 / height;
  const points = values.map((v, i) => [6 + i * 308 / (values.length - 1), y(v)] as const);
  const path = points.map(([x, top], i) => {
    if (!i) return `M${x} ${top}`;
    const [prev, bottom] = points[i - 1]!;
    const mid = (prev + x) / 2;
    return index === 4 ? `L${x} ${top}` : `C${mid} ${bottom} ${mid} ${top} ${x} ${top}`;
  }).join(" ");
  const labels = [["start", "end"], ["start", "march"], ["buyers"], ["share"], ["now", "six"], ["q1", "q2"]][index]!;
  const endpoint = (value:number) => {
    if (index === 0) return new Intl.NumberFormat(locale, {style:"percent"}).format(value / 100);
    if (index === 2 || index === 3) return "";
    return new Intl.NumberFormat(locale, {style:"currency",currency:"USD",maximumFractionDigits:0}).format(value * 1000);
  };
  return <div className={s.plot} dir="ltr" aria-hidden>
    <svg viewBox="0 0 320 78" preserveAspectRatio="none">
      {index === 3 ? Array.from({length: 50}, (_, i) =>
        <rect key={i} x={i * 6.4} y="14" width="4" height="50" rx="2" fill="currentColor" opacity={i * 2 < values[0]! ? 1 : .2} />)
      : index === 2 || index === 5 ? values.map((v, i) => {
        const step = 320 / values.length;
        return <rect key={i} x={i * step + 4} y={y(v)} width={step - 8} height={70 - y(v)}
          rx="3" fill="currentColor" opacity={i === values.length - 1 ? 1 : .42}/>;
      }) : <>
        <defs><linearGradient id="output-area" x2="0" y2="1">
          <stop stopColor="currentColor" stopOpacity=".36"/>
          <stop offset="1" stopColor="currentColor" stopOpacity=".02"/>
        </linearGradient></defs>
        <path d={path + ` L314 ${y(0)} H6 Z`} fill="url(#output-area)"/>
        <path d={`M0 ${y(0)} H320`} stroke="currentColor" opacity=".45" strokeDasharray="3 4"/>
        <path d={path} stroke="currentColor" fill="none" strokeWidth="2.5" strokeDasharray={index === 4 ? "6 5" : undefined}/>
        {points.map(([x, top], i) => <circle key={i} cx={x} cy={top} r="4" fill="var(--campaign-night)" stroke="currentColor" strokeWidth="2"/>)}
      </>}
    </svg>
    <div>{labels.map((key, i) => <span key={key} dir="auto">
        {t("cashComparison." + key)} <bdi>{endpoint(i ? values[values.length - 1]! : values[0]!)}</bdi>
      </span>)}</div>
  </div>;
}

function Streams({ selected }: { selected: number }) {
  const ports = outputs.map((_, i) => 8 + i * 6);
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
  const {dir,t}=useI18n();
  const fa=dir==="rtl";
  const [selected, select] = useState(1);
  const root=useRef<HTMLElement>(null);
  useEffect(()=>{
    const section=root.current!;
    const observer=new IntersectionObserver(([entry])=>section.toggleAttribute("data-visible",!!entry?.isIntersecting));
    observer.observe(section);
    return ()=>observer.disconnect();
  },[]);
  const example = outputs[selected]!;
  const value = selected === 4 ? t("cashComparison.runway") : example.value;
  const display = fa ? value.replace(/\d/g, digit => "۰۱۲۳۴۵۶۷۸۹"[Number(digit)]!).replace("%", "٪") : value;
  return <section ref={root} id="riva-ai" aria-labelledby="connect-title" className={s.section}>
    <div className={s.content}>
      <div className={s.intro}>
        <h2 id="connect-title"><span>{fa ? "همه چیز را متصل کنید." : "Connect Everything."}</span>{" "}
          {fa ? "تمام کسب‌وکارتان را در یک نگاه روشن ببینید." : "Bring Your Entire Business Into One Clear View."}</h2>
        <p>{fa ? "همه بخش‌های کسب‌وکارتان را در یک اکوسیستم هوشمند گرد هم بیاورید. با هوش مصنوعی ریوا، داده‌های پراکنده به منبعی یکپارچه برای شفافیت، بینش عمیق‌تر و تصمیم‌های هوشمندانه‌تر تبدیل می‌شوند." : "Bring every part of your business into one intelligent ecosystem. Powered by RIVA AI, disconnected data becomes a unified source of clarity, deeper insights, and smarter business decisions."}</p>
      </div>
      <div className={s.map} dir="ltr">
        <div className={s.sources}>
          <h3>{fa ? "منابع داده در برنامه توسعه" : "Planned data sources"}</h3>
          <ul>{sources.map(([name, slug],index) => {
            const Icon = symbols[name];
            return <li key={name} style={{animationDelay:`calc(var(--dur-stagger) * ${index%3+Math.floor(index/3)})`}}>
              <div>{slug ? <Image unoptimized src={`/sources/${slug}.svg`} alt="" width={32} height={32} />
                : Icon ? <Icon aria-hidden /> : <FileSpreadsheet aria-hidden/>}</div>
              <span>{name}</span>
            </li>;
          })}</ul>
        </div>
        <Streams selected={selected}/>
        <ConnectionEngine selected={selected}/>
        <div className={s.results} role="group" aria-labelledby="outputs-title" aria-describedby="output-help" dir={fa ? "rtl" : "ltr"}>
          <p className="sr-only" id="output-help">{fa ? "برای دیدن یک پرسش نمونه، موضوع را انتخاب کنید." : "Select an output to see a sample finding, an Advisor recommendation and a question for RIVA AI."}</p>
          <h3 id="outputs-title">{fa ? "نتایج هوشمند" : "Intelligent outputs"}</h3>
          <small className={s.sample}>{fa ? "نمونه" : "Examples"}</small>
          <div className={s.readout} id="output-finding" aria-live="polite">
            <div key={selected}>
              <h4>{example.title[fa ? 1 : 0]}</h4>
              <bdi>{display}</bdi>
              <OutputPlot index={selected}/>
              <p>{example.finding[fa ? 1 : 0]}</p>
            </div>
          </div>
          <div className={s.choices}>
            {outputs.map((item, i) => <button type="button" key={item.title[0]}
              aria-pressed={selected === i} aria-controls="output-finding riva-question output-advice"
              onClick={() => select(i)}>{item.title[fa ? 1 : 0]}</button>)}
          </div>
          <a className={s.advisor} href="#advisor">
            <strong>{t("advisorStory.brand")}<ArrowUpRight aria-hidden /></strong>
            <span id="output-advice" key={selected}>{example.action[fa?1:0]}</span>
          </a>
        </div>
      </div>
      <div className={s.question} id="riva-question" aria-live="polite">
        <span>{t("landingStory.questionLabel")}</span>
        <p key={selected}>{example.question[fa?1:0]}</p>
        <a href="#reach">{t("landingStory.seeExample")}<ArrowDown size={15}/></a>
      </div>
    </div>
  </section>;
}
