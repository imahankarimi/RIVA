"use client";

import { useState } from "react";
import { Banknote, FileText } from "lucide-react";
import { AccountSummary } from "@/components/dashboard/AccountSummary";
import { RecentTransactions } from "@/components/dashboard/RecentTransactions";
import { useI18n } from "@/lib/i18n";
import { payment, reference, share } from "./payment";
import s from "./Payment.module.css";

// Each engraved division occupies an equal fraction of its own sector.
// Leave a hairline between divisions without rounding the sector boundary.
function divisions(start: number, span: number, count: number) {
  const point = (fraction: number, radius: number) => {
    const a = 2 * Math.PI * fraction - Math.PI / 2;
    return [Math.cos(a)*radius,Math.sin(a)*radius].map(v=>v.toFixed(2)).join(" ");
  };
  return Array.from({length:count},(_,i)=>{
    const a = start + span*i/count;
    const b = a + .78*span/count;
    const edge = 233 - 14*Math.cos(a*12*Math.PI);
    return `M${point(a,154)}Q${point(a+.033,195)} ${point(a+.027,edge)}L${point(b+.027,edge)}Q${point(b+.033,195)} ${point(b,154)}Z`;
  }).join("");
}
const opening = divisions(share,1-share,168);
const deposit = divisions(0,share,24);

function BalanceDial({paid}:{paid:boolean}) {
  const {t,locale} = useI18n();
  const values = payment(locale);
  return <div className={s.dial} data-paid={paid}>
    <svg viewBox="-284 -284 568 568" aria-hidden="true">
      <defs>
        <linearGradient id="balance-ink" x1="0" y1="0" x2="1" y2="1">
          {[1,.45,1,.65,1].map((opacity,i)=>
            <stop key={i} offset={i/4} stopColor="currentColor" stopOpacity={opacity}/>)}
        </linearGradient>
      </defs>
      <g fill="none" stroke="currentColor">
        <circle r="266" opacity=".22"/>
        <circle r="257" pathLength="120" strokeDasharray=".09 .91" strokeWidth="5"/>
        <circle r="257" pathLength="12" strokeDasharray=".012 .988" strokeWidth="15"/>
        <circle r="143" opacity=".22"/>
      </g>
      <path d={opening} fill="url(#balance-ink)"/>
      <path d={deposit} fill="currentColor" opacity=".09"/>
      <g className={s.deposit} data-deposit=""><path d={deposit}/></g>
    </svg>
    <div aria-live="polite">
      <span>{t("paymentStory.operating")}</span>
      <bdi dir="ltr">{paid?values.after:values.before}</bdi>
      <small>{paid ? <bdi dir="ltr">{values.incoming}</bdi> : t("paymentStory.before")}</small>
    </div>
  </div>;
}

export function PaymentLanding() {
  const {locale,t} = useI18n();
  const v = payment(locale);
  const [paid,setPaid] = useState(true);
  const l = (en:string,fa:string)=>locale==="fa"?fa:en;
  const invoice = l("Invoice 042","فاکتور ۰۴۲");
  return <section id="payment" className={s.page}>
    <div id="payment-track" className={s.event}>
      <div className={s.lead}>
        <div className={s.kicker}>01 / {t("paymentStory.eyebrow")} <span>{t("paymentStory.example")}</span></div>
        <h2>{l("From invoice to cash.","فاکتور به پول نقد تبدیل می‌شود.")}</h2>
        <p>{l("A $12,400 payment brings your cash balance to $98,700 and clears the customer’s debt.","مشتری ۱۲٬۴۰۰ دلار پرداخت می‌کند. موجودی نقدی شما به‌اندازهٔ طلبتان بیشتر می‌شود.")}</p>
        <div className={s.toggle}>
          {["billed","paid"].map((stage,i)=>
            <button type="button" key={stage} aria-pressed={paid===!!i} onClick={()=>setPaid(!!i)}>{t("story."+stage)}</button>)}
        </div>
      </div>
      <BalanceDial paid={paid}/>
      <div className={s.record}>
        {paid ? <RecentTransactions transactions={[{
          id:reference, description:invoice, category:reference, date:"2026-04-15T12:00:00",
          amount:v.received, currency:"USD", status:"posted", icon:"wallet",
        }]}/> : <div className={s.unpaid}>
          <strong>{invoice}</strong>
          <div>{t("story.owed")} <bdi dir="ltr">{v.magnitude}</bdi></div>
        </div>}
      </div>
    </div>
    <section id="intelligence" className={s.ledger}>
      <div id="insights" className={s.inner}>
        <div className={s.kicker}>02 / {invoice} <span>{reference} · {t("paymentStory.example")}</span></div>
        <div className={s.heading}>
          <h2 id="calculation">{l("One sale. Two dates.","یک فروش، دو تاریخ.")}</h2>
          <p>{l("You earned the revenue in March. When the customer paid in April, cash replaced the receivable. The sale counted once.","درآمد در تاریخ صدور فاکتور ثبت شد و پول بعداً رسید. اگر هر دو را فروش حساب کنید، درآمد این فاکتور دو برابر می‌شود.")}</p>
        </div>
        <div className={s.map} data-paid={paid}>
          <div className={s.column}>
            <strong>{l("Mar 24 · Invoiced","۴ فروردین · صدور فاکتور")}</strong>
            <span>{t("paymentStory.receivable")}</span>
            <bdi dir="ltr">{v.magnitude}</bdi>
            <span>{t("story.sale")}</span>
            <bdi dir="ltr">{v.magnitude}</bdi>
          </div>
          <svg data-transfer="" viewBox="0 0 640 260" preserveAspectRatio="none" aria-hidden="true">
            {Array.from({length:36},(_,i)=>
              <path key={i} d={`M0 ${84+i*.6} C190 ${-60+i*4.8} 450 ${232-i*5.2} 640 ${84+i*.6}`}/>)}
            <path d="M0 220H285M355 220H640" strokeDasharray="3 5"/>
            <path d="M302 216H338M302 224H338" stroke="currentColor" strokeWidth="3"/>
          </svg>
          <div className={s.column}>
            <strong>{l("Apr 15 · Collected","۲۶ فروردین · وصول وجه")}</strong>
            <span>{t("story.cash")}</span>
            <bdi dir="ltr">{v.incoming}</bdi>
            <span>{t("story.sale")}</span>
            <bdi dir="ltr">{v.magnitude}</bdi>
          </div>
        </div>
        <div className={s.proof}>
          <div>
            <div className={s.toggle}>
              {["before","after"].map((key,i)=>
                <button key={key} type="button" aria-pressed={paid===!!i} onClick={()=>setPaid(!!i)}>{t("paymentStory."+key)}</button>)}
            </div>
            <p><Banknote/>{t("story.cash")} <bdi dir="ltr">{paid?v.magnitude:v.zero}</bdi></p>
            <p><FileText/>{t("story.owed")} <bdi dir="ltr">{paid?v.zero:v.magnitude}</bdi></p>
          </div>
          <div className={s.accounts} data-paid={paid}>
            <AccountSummary currency="USD" accounts={[
              {id:"cash",name:t("paymentStory.operating"),type:"asset",balance:paid?v.balance:v.opening},
              {id:"ar",name:t("paymentStory.receivable"),type:"asset",balance:paid?0:v.received}
            ]}/>
          </div>
        </div>
      </div>
    </section>
  </section>;
}
