"use client";

import { useEffect, useRef, useState } from "react";
import gsap from "gsap";
import { ScrollTrigger } from "gsap/ScrollTrigger";
import { ArrowUpRight, AudioLines } from "lucide-react";
import { useI18n } from "@/lib/i18n";
import { books, costs, usd } from "./northstar";
import s from "./Advisor.module.css";

// Illustrative March comparison in the same order as Northstar's April ledger.
const march = [16200, 4500, 3000, 1500, 1200, 600];
const revenue = 43500;
const expenses = march.reduce((sum, n) => sum + n, 0);
const profit = revenue - expenses;
const drivers = costs.map(([en,fa,value], i) => ({
  en, fa, value, before: march[i]!, change: value - march[i]!
})).filter(row => row.change).sort((a,b) => b.change-a.change);
const margin = (n:number, sales=books.revenue) => (100*n/sales).toFixed(2)+"%";
const growth = (a:number,b:number) => "+"+Number((100*(b/a-1)).toFixed(2))+"%";

function useAdvisorMotion(fa:boolean) {
  const ref = useRef<HTMLElement>(null);
  useEffect(() => {
    const root = ref.current!;
    const stage = root.firstElementChild as HTMLElement;
    gsap.registerPlugin(ScrollTrigger);
    const media = gsap.matchMedia();
    media.add("(prefers-reduced-motion: no-preference) and (min-height: 760px) and (min-width: 360px), (prefers-reduced-motion: no-preference) and (min-width: 960px) and (min-height: 650px)", () => {
      root.dataset.motion = "";
      const scenes = gsap.utils.toArray<HTMLElement>("[data-scene]",root);
      const film = gsap.timeline({defaults:{ease:"power2.inOut"},scrollTrigger:{
        trigger:root, start:"top top", end:()=>"+="+(root.offsetHeight-stage.offsetHeight-root.lastElementChild!.getBoundingClientRect().height),
        scrub:true, invalidateOnRefresh:true
      }});
      const desk = root.querySelector("[data-desk]")!;
      film.from(desk,{rotateY:fa?9:-9,rotateX:5,scale:.91,y:36,duration:.72},0);
      scenes.forEach((scene,i)=>{
        const at = i*1.65;
        const title = root.querySelectorAll("h2")[i]!;
        const pair = [title,scene];
        if(i) {
          film.from(pair,{autoAlpha:0,y:24,duration:.36},at);
          film.to(desk,{scale:[1,1.045,1,1.025][i],rotationY:i===2?2:0,duration:.8},at-.4);
        }
        film.from(scene.querySelectorAll("[data-step]"),{
          y:14,opacity:0,stagger:.10,duration:.42
        },at+.12);
        const bars = scene.querySelectorAll("[data-bar]");
        if(bars.length) film.from(bars,{scaleX:0,stagger:.08,duration:.55},at+.23);
        if(i<3) film.to(pair,{autoAlpha:0,y:-22,duration:.34},at+1.44);
      });
      film.fromTo(root.querySelector("[data-progress]"),{scaleX:0},{scaleX:1,ease:"none",duration:6.5},0);
      return ()=>{delete root.dataset.motion;};
    });
    // Short screens need the full height of each response, including the
    // interactive scenario. Scrub each article in normal document flow.
    media.add("(prefers-reduced-motion: no-preference) and (max-width: 959px) and (max-height: 759px)", () => {
      root.querySelectorAll<HTMLElement>("[data-scene]").forEach(scene => {
        const sequence = gsap.timeline({scrollTrigger:{
          trigger:scene, start:"top 94%", end:"top 35%", scrub:true
        }});
        sequence.from(scene.querySelector("h3"),{y:24,rotationX:18,transformOrigin:"bottom",duration:.4});
        sequence.from(scene.querySelectorAll("[data-step]"),{
          y:20,opacity:0,stagger:.09,duration:.42
        },.1);
        const bars = scene.querySelectorAll("[data-bar]");
        if(bars.length) sequence.from(bars,{scaleX:0,stagger:.08,duration:.6},.24);
      });
    });
    return ()=>media.revert();
  },[fa]);
  return ref;
}

export function Advisor(){
  const fa = useI18n().locale==="fa";
  const l = (en:string,ir:string)=>fa?ir:en;
  const root = useAdvisorMotion(fa);
  const [selected,select] = useState(0);
  const [saving,setSaving] = useState(profit-books.profit);
  const titles = fa ? ["ریوا کسب‌وکارتان را می‌شناسد.","آنچه از دیدتان پنهان است می‌بیند.","بینش فقط آغاز راه است.","با ریوا فکر کنید."] :
    ["RIVA Understands Your Business.","It Sees What You Might Miss.","Insight Is Only the Beginning.","Think It Through With RIVA."];
  const chapters = fa ? ["مشاهده","کشف","مشاوره","بررسی"] : ["Observe","Discover","Advise","Explore"];
  const sales = l("Revenue","درآمد"), spend = l("Operating expenses","هزینه‌های عملیاتی");
  const earnings = l("Operating profit","سود عملیاتی"), rate = l("Operating margin","حاشیه سود عملیاتی");
  const metrics = [
    [sales,usd(books.revenue),growth(revenue,books.revenue)],
    [spend,usd(books.expenses),growth(expenses,books.expenses)],
    [earnings,usd(books.profit),"−"+usd(profit-books.profit)],
    [l("Closing cash","مانده نقد"),usd(books.closing),"+"+usd(books.closing-books.opening)]
  ];
  const comparison = (name:string, before:string, after:string) =>
    <div key={name} className={s.line}><span>{name}</span><bdi dir="ltr">{before} → {after}</bdi></div>;
  const breakdown = drivers.map(d=>comparison(l(d.en,d.fa),usd(d.before),usd(d.value)));
  const priorities = [
    l("Match the extra $2,700 in contractor fees to client invoices. Which hours were billable, and which were rework?","۲٬۷۰۰ دلار افزایش هزینه پیمانکاران را با فاکتور مشتریان تطبیق دهید. چند ساعت صرف دوباره‌کاری شده؟"),
    l("Separate overtime from base pay in the $1,800 payroll increase. Only carry recurring pay into May’s budget.","اضافه‌کاری را از افزایش ۱٬۸۰۰ دلاری حقوق جدا کنید. فقط پرداخت‌های تکراری را در بودجه مه لحاظ کنید."),
    l("Before renewing the extra $900 in ads, check the profit on orders those campaigns brought in.","پیش از تمدید ۹۰۰ دلار تبلیغات اضافه، سود سفارش‌های حاصل از آن را بسنجید.")
  ];
  const questions = [
    l("Revenue is growing. Why isn’t profit improving?","چرا با رشد درآمد، سود بیشتر نشده؟"),
    l("What should I investigate first?","اول چه چیزی را بررسی کنم؟"),
    l("Which expenses rose most?","کدام هزینه‌ها بیشتر رشد کردند؟"),
    l("How did my margin change?","حاشیه سود چه تغییری کرد؟"),
    l("What if I cut expenses?","اگر هزینه‌ها را کم کنم چه می‌شود؟")
  ];
  const answers = [
    l("April brought in $4,500 more, but costs rose $5,400. Contractors alone accounted for half the increase.","درآمد ۴٬۵۰۰ دلار و هزینه‌ها ۵٬۴۰۰ دلار رشد کردند. نیمی از رشد هزینه مربوط به پیمانکاران بود."),
    priorities[0],
    l("Contractors rose $2,700, payroll $1,800 and marketing $900. All other costs held steady.","پیمانکاران ۲٬۷۰۰، حقوق ۱٬۸۰۰ و بازاریابی ۹۰۰ دلار بیشتر شدند. سایر هزینه‌ها ثابت ماندند."),
    l("You kept 32.5 cents of operating profit per dollar in April, down from about 38 cents in March.","سود عملیاتی از هر دلار درآمد از حدود ۳۸ سنت در مارس به حدود ۳۲٫۵ سنت در آوریل رسید."),
    l("If revenue stays at $48,000, saving $900 would restore March’s profit in dollars. Matching its margin would take about $2,607.","با درآمد ثابت ۴۸٬۰۰۰ دلار، صرفه‌جویی ۹۰۰ دلاری سود مارس را برمی‌گرداند. برای حاشیه سود قبلی حدود ۲٬۶۰۷ دلار لازم است.")
  ];
  const evidence = [
    [comparison(sales,usd(revenue),usd(books.revenue)),comparison(spend,usd(expenses),usd(books.expenses)),comparison(earnings,usd(profit),usd(books.profit))],
    breakdown.slice(0,2),breakdown,
    [comparison(earnings,usd(profit),usd(books.profit)),comparison(rate,margin(profit,revenue),margin(books.profit))],
    <div key="model">
      <label>{l("Illustrative savings","صرفه‌جویی فرضی")} <bdi dir="ltr">{usd(saving)}</bdi>
        <input dir="ltr" type="range" min="0" max="2700" step="1" value={saving} onChange={e=>setSaving(+e.target.value)}/>
      </label>
      {comparison(earnings,usd(books.profit),usd(books.profit+saving))}
      {comparison(rate,margin(books.profit),margin(books.profit+saving))}
    </div>
  ];
  const scenes = [
    <>
      <p>{l("How did April go?","آوریل چطور گذشت؟")}</p>
      <strong data-step="">{l("Revenue reached $48,000.","درآمد به ۴۸٬۰۰۰ دلار رسید.")}</strong>
      {metrics.map(([name,value,delta])=><div data-step="" key={name} className={s.line}>
        <span>{name}</span><bdi dir="ltr">{value}</bdi><bdi dir="ltr">{delta}</bdi>
      </div>)}
      <p data-step="">{l("Cash rose too. But each dollar of sales left you with less profit.","نقدینگی هم رشد کرد، اما از هر دلار فروش سود کمتری ماند.")}</p>
    </>,
    <>
      <strong>{l("Expenses rose 20%. Sales rose 10.34%.","هزینه‌ها ۲۰٪ و فروش ۱۰٫۳۴٪ رشد کردند.")}</strong>
      <div className={s.plot} dir="ltr" data-step="">
        <svg data-bar="" viewBox="0 0 300 120" preserveAspectRatio="none" aria-hidden>
          <defs><pattern id="ad-hatch" width="6" height="6" patternUnits="userSpaceOnUse"><path d="M0 6L6 0" stroke="currentColor" opacity=".35"/></pattern></defs>
          <path d="M2 110H298 M2 60H298 M2 10H298" stroke="currentColor" opacity=".2" strokeDasharray="3 4"/>
          <path d="M2 110L298 10V58.28Z" fill="url(#ad-hatch)"/>
          <path d="M2 110L298 58.28" stroke="rgb(var(--c-signal-400))" strokeWidth="3"/>
          <path d="M2 110L298 10" stroke="currentColor" strokeWidth="3"/>
        </svg>
        <b>{spend} +20%</b><b>{sales} +10.34%</b>
        <small>{l("Mar · 0%","مارس · ۰٪")}</small><small>{l("Apr","آوریل")}</small>
      </div>
      {drivers.map(d=><div key={d.en} data-step="" className={s.line}>
        <span>{l(d.en,d.fa)}</span><i><em data-bar="" style={{width:d.change/drivers[0]!.change*100+"%"}}/></i><bdi dir="ltr">+{usd(d.change)}</bdi>
      </div>)}
      <div data-step="">{comparison(earnings,usd(profit),usd(books.profit))}{comparison(rate,margin(profit,revenue),margin(books.profit))}</div>
    </>,
    <>
      <strong>{l("Profit fell $900. Start with labor.","سود ۹۰۰ دلار کم شد. از نیروی کار شروع کنید.")}</strong>
      <p data-step="">{l("Extra contractor fees and payroll absorbed the entire $4,500 sales gain. Marketing added another $900.","رشد حقوق و هزینه پیمانکاران تمام ۴٬۵۰۰ دلار درآمد اضافه را جذب کرد. بازاریابی هم ۹۰۰ دلار بیشتر شد.")}</p>
      {priorities.map((text,i)=><div data-step="" key={i} className={s.note}><bdi>0{i+1}</bdi>{text}</div>)}
    </>,
    <>
      <div className={s.response} aria-live="polite" aria-atomic="true">
        <strong>{questions[selected]}</strong>
        <p>{answers[selected]}</p>
        {evidence[selected]}
      </div>
      <div className={s.ask} data-step="" role="group" aria-label={l("Explore a question","پرسشی را انتخاب کنید")}>
        {questions.map((q,i)=><button type="button" key={q} aria-pressed={i===selected} onClick={()=>select(i)}>{i===0?l("Why did profit fall?","چرا سود افت کرد؟"):q}<ArrowUpRight size={14}/></button>)}
      </div>
    </>
  ];
  return <section id="advisor" ref={root} className={s.track} aria-label="RIVA Advisor">
    <div className={s.stage}>
      <div className={s.layout}>
        <div className={s.copy}>
          <small>06 / RIVA Advisor</small>
          {titles.map((title,i)=><h2 key={i}><small>0{i+1} — {chapters[i]}</small>{title}</h2>)}
          <div className={s.rail}><i data-progress=""/></div>
        </div>
        <div className={s.desk} data-desk="">
          <div className={s.top}><AudioLines size={21}/>RIVA Advisor <small>{l("Product vision","چشم‌انداز محصول")}</small></div>
          <div className={s.meta}>{l("Northstar Studio · Fictional example","استودیو نورث‌استار · نمونه فرضی")} <bdi dir="ltr">Mar → Apr 2026</bdi></div>
          {scenes.map((scene,i)=><article data-scene="" key={i}><h3>{titles[i]}</h3>{scene}</article>)}
        </div>
      </div>
    </div>
    <div className={s.close}>
      <p>{l("Don't Just Run Your Business. Understand Where to Take It.","فقط کسب‌وکارتان را اداره نکنید. مسیر آینده‌اش را بشناسید.")}</p>
      {l("RIVA — Beyond Accounting. Into Intelligence.","ریوا — فراتر از حسابداری. به سوی هوشمندی.")}
    </div>
  </section>;
}
