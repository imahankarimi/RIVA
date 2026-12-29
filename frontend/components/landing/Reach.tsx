import { type CSSProperties, useState } from "react";
import { useI18n } from "@/lib/i18n";
import { months, money } from "./picture";
import { ReachFlow, Weave } from "./ReachFlow";
import s from "./Reach.module.css";

// Both series use a shared scale from −$3,000 to $12,000.
function Bar({ value }: { value: number }) {
  return <i style={{
    transformOrigin: value < 0 ? "top" : "bottom",
    height: `${Math.abs(value) / 150}%`,
    bottom: `${20 + Math.min(value, 0) / 150}%`,
  }} />;
}

export function Reach() {
  const [index, choose] = useState(2);
  const m = months[index]!;
  const fa = useI18n().dir === "rtl";
  const l = (en: string, ir: string) => fa ? ir : en;
  const profit = l("Profit", "سود");
  const cash = l("Cash flow", "جریان نقدی");
  const gap = money(Math.abs(m.gap));
  const month = fa ? m.fa : m.name;
  const explanation = m.cash < 0
    ? l(`The business earned ${money(m.profit)} in profit, but customers paid only ${money(m.collected)} against ${money(m.expenses)} in expenses. Cash fell by ${money(-m.cash)}.`,
      `سود کسب‌وکار ${money(m.profit)} بود، اما در برابر ${money(m.expenses)} هزینه تنها ${money(m.collected)} دریافت شد. نقدینگی ${money(-m.cash)} کاهش یافت.`)
    : m.gap > 0
    ? l(`The business recorded ${money(m.sales)} in sales but collected ${money(m.collected)}. That ${gap} gap reduced cash flow relative to profit.`,
      `دریافتی از مشتریان ${gap} کمتر از فروش ثبت‌شده بود. به همین دلیل جریان نقدی به همین میزان از سود کمتر بود.`)
    : l(`Customers paid ${gap} more than this month’s sales as they settled earlier invoices. Cash flow exceeded profit by ${gap}.`,
      `مشتریان با تسویه فاکتورهای قبلی ${gap} بیشتر از فروش این ماه پرداخت کردند. جریان نقدی به همین میزان از سود بیشتر بود.`);

  return <section id="reach" className={s.track} aria-labelledby="picture-title">
    <Weave />
    <div className={s.stage}>
      <div className={s.copy}>
        <h2 id="picture-title">{l("Compare profit", "مقایسه سود")}{" "}
          <span>{l("with cash flow.", "و جریان نقدی")}</span>
        </h2>
        <p>{l("RIVA shows why profit and cash flow can differ. Profit counts sales when you earn them. Cash flow counts payments when money changes hands.",
          "ریوا فروش و هزینه‌ها را با دریافت‌ها و پرداخت‌ها مقایسه می‌کند تا ببینید کسب‌وکارتان چقدر سود داشته و چه مقدار پول وارد یا خارج شده است.")}</p>
      </div>

      <div className={s.chart}>
        <div className={s.legend}>
          <span>{profit} <bdi>{money(m.profit)}</bdi></span>
          <span>{cash} <bdi>{money(m.cash)}</bdi></span>
          <small>{l("Example · USD", "مثال فرضی · دلار آمریکا")}</small>
        </div>
        <div className={s.plot} dir="ltr" role="group" aria-label={l("Select a month to compare", "انتخاب ماه برای مقایسه")}>
          <div className={s.axis} aria-hidden>{["$12k","$9k","$6k","$3k","$0","−$3k"].map(t=><span key={t}>{t}</span>)}</div>
          {months.map((row,i)=>
            <button type="button" key={row.short} style={{"--month": (i+.5)/6} as CSSProperties} aria-pressed={i===index} aria-controls="month-comparison"
              aria-label={`${fa ? row.fa : row.name}, ${profit} ${money(row.profit)}, ${cash} ${money(row.cash)}`}
              onClick={()=>choose(i)}>
              <span className={s.bars} aria-hidden><Bar value={row.profit}/><Bar value={row.cash}/></span>
              <span>{fa ? row.fa : row.short}</span>
            </button>
          )}
          <ReachFlow index={index} />
        </div>
        <p className={s.hint}>{l("Select a month to see the calculation.", "برای دیدن محاسبات، ماه را انتخاب کنید.")}</p>
      </div>

      <div id="month-comparison" className={s.detail} aria-live="polite" aria-atomic="true">
        <h3>{l(`${month} breakdown`, `جزئیات ${month}`)}</h3>
        <table key={index}>
          <thead><tr><td/><th scope="col">{profit}</th><th scope="col">{cash}</th></tr></thead>
          <tbody>
            <tr><th scope="row">{l("Sales recorded","فروش ثبت‌شده")}</th><td>{money(m.sales)}</td><td>—</td></tr>
            <tr><th scope="row">{l("Payments received","دریافتی‌ها")}</th><td>—</td><td>{money(m.collected)}</td></tr>
            <tr><th scope="row">{l("Expenses paid","هزینه‌های پرداخت‌شده")}</th><td>{money(-m.expenses)}</td><td>{money(-m.expenses)}</td></tr>
          </tbody>
          <tfoot><tr><th scope="row">{l("Net result","خالص")}</th><td>{money(m.profit)}</td><td>{money(m.cash)}</td></tr></tfoot>
        </table>
        <p className={s.note}>{l(`Profit margin: ${(m.margin*100).toFixed(1)}%. All expenses were paid in the same month.`,
          `حاشیه سود ${(m.margin*100).toFixed(1)}٪ است. همه هزینه‌ها در همان ماه پرداخت شده‌اند.`)}</p>
        <div className={s.insight} key={`note-${index}`}>
          <strong>{m.cash<0 ? l("Why cash fell despite a profit", "چرا با وجود سود، نقدینگی کم شد؟")
            : m.gap>0 ? l("Why cash flow was lower than profit","چرا جریان نقدی از سود کمتر بود؟")
            : l("Why cash flow exceeded profit","چرا جریان نقدی از سود بیشتر بود؟")}</strong>
          <p>{explanation}</p>
        </div>
      </div>
    </div>
    <Weave />
  </section>;
}
