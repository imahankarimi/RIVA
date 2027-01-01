import { useEffect, useRef, useState } from "react";
import { Check, Landmark } from "lucide-react";
import { useI18n } from "@/lib/i18n";
import { payment, reference } from "./payment";
import { useStoryMotion } from "./useStoryMotion";
import { BrandMark } from "./BrandMark";
import s from "./Continuum.module.css";

// The two ends stay anchored to the paper and the account as they move.
function Transfer({paid}:{paid:boolean}) {
  return <svg className={s.transfer} viewBox="0 0 600 340" preserveAspectRatio="none" aria-hidden>
    <defs>
      <linearGradient id="thread">
        <stop stopColor="var(--gold)"/><stop offset=".47" stopColor="var(--snow)"/>
        <stop offset=".64" stopColor="var(--beam)"/><stop offset="1" stopColor="var(--blue)"/>
      </linearGradient>
    </defs>
    {Array.from({length:36},(_,i)=>{
      const y=i*7-122;
      const path=`M0 ${167+y} C130 ${167+y} 155 ${60-y} 280 ${154-y*.6} S440 ${250+y*1.18} 600 ${150+y*.5}`;
      return <g key={i}>
        <path d={path} stroke="url(#thread)" opacity={paid ? .65 : .24}/>
        {i%3===0 && <path key={String(paid)} d={path} pathLength="100" className={s.pulse}
          style={{animationDelay:i*11+"ms"}}/>}
      </g>;
    })}
  </svg>;
}

export function PaymentLanding(){
  const {locale,t}=useI18n();
  const [paid,change]=useState(false);
  const motion=useStoryMotion();
  const exchange=useRef<HTMLDivElement>(null);
  const manual=useRef(false);
  // Play the settlement once on arrival. A visitor's choice always wins.
  useEffect(()=>{
    if(!motion || manual.current || paid)return;
    let timer:number;
    const observer=new IntersectionObserver(([entry])=>{
      window.clearTimeout(timer);
      if(entry && entry.intersectionRatio>=.55){
        timer=window.setTimeout(()=>{if(!manual.current)change(true)},1800);
      }
    },{threshold:.55});
    observer.observe(exchange.current!);
    return ()=>{observer.disconnect();window.clearTimeout(timer)};
  },[motion,paid]);
  const v=payment(locale);
  return <section id="payment" className={s.outcome}>
    <div className={s.head}>
      <div><small>{t("journey.outcome")}</small>
        <h2>{t("journey.clear")} <em>{t("journey.run")}</em></h2>
      </div>
      <p>{t("journey.sale")}</p>
    </div>
    <div id="payment-track" className={s.book} data-paid={paid}>
      <div className={s.timeline}>
        {["billed","paid"].map((key,i)=><button key={key} aria-pressed={paid===!!i}
          aria-controls="intelligence" onClick={()=>{manual.current=true;change(!!i)}}>
          <span>{t(i?"journey.aprilDay":"journey.marchDay")}</span>{t("story."+key)}
        </button>)}
      </div>
      <div id="intelligence" ref={exchange} className={s.exchange} aria-live="polite">
        <Transfer paid={paid}/>
        <div data-paper="">
          <div className={s.paper}>
            <header><BrandMark tone="dark" width={76}/><bdi>{reference}</bdi></header>
            <div>{t("journey.invoice")} <span>{t("journey.issuedDate")}</span></div>
            <span>{t("story.sale")}</span>
            <bdi dir="ltr">{v.magnitude}</bdi>
            <div className={s.tear}>{t("story.owed")}<bdi dir="ltr" key={String(paid)}>{paid?v.zero:v.magnitude}</bdi></div>
            <div className={s.encoding} aria-hidden/>
            {paid && <strong className={s.stamp}><Check size={18}/>{t("journey.received")}</strong>}
          </div>
        </div>
        <div data-account="">
          <div className={s.account}>
            <svg viewBox="0 0 450 280" preserveAspectRatio="none" aria-hidden>
              {Array.from({length:40},(_,i)=><path key={i} d={`M${i*9-30} 300 Q${420-i*4} ${270-i*8} 470 ${180-i*5}`}/>)}
            </svg>
            <header><Landmark size={23}/>{t("paymentStory.operating")}<BrandMark tone="light" width={70}/></header>
            <bdi key={String(paid)} dir="ltr">{paid?v.after:v.before}</bdi>
            <div>{t("story.cash")}<bdi dir="ltr">{paid?v.incoming:v.zero}</bdi></div>
            <span>{t(paid?"journey.paidDate":"journey.issuedDate")}</span>
          </div>
        </div>
      </div>
      <div id="insights" className={s.journal}>
        <small>{t("paymentStory.example")} · {reference}</small>
        <h3 id="calculation">{t("journey.dates")}</h3>
        <p key={String(paid)}>{t(paid?"journey.collected":"journey.issued")}</p>
      </div>
    </div>
  </section>;
}
