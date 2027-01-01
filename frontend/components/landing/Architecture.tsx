import { useEffect, useRef, useState } from "react";
import { RivaAiIcon } from "@/components/ui/RivaAiIcon";
import { useI18n } from "@/lib/i18n";
import { books, invoices, usd } from "./northstar";
import { ParticleOrbit } from "./ParticleOrbit";
import { useStoryMotion } from "./useStoryMotion";
import s from "./Continuum.module.css";

const steps = ["data","ledger","ai","advisor"];
const open = invoices.filter(invoice => invoice.open);
const amounts = [books.revenue,books.profit,books.receivable,books.payable];

// Small wire studies of the four shapes in the particle renderer.
function Study({stage}:{stage:number}) {
  if(stage===2) return <RivaAiIcon size={48}/>;
  return <svg aria-hidden viewBox="-46 -39 92 78" fill="none" stroke="currentColor">
    {Array.from({length:14},(_,i)=>{
      const k=i/13;
      if(stage===0) return <ellipse key={i} rx="33" ry="18" transform={`rotate(${k*180})`}/>;
      if(stage===1) return <path key={i} d="M-33 0 0 -14 33 0 0 14Z" transform={`translate(0 ${k*40-20})`}/>;
      return <ellipse key={i} rx={6+k*34} ry={3+k*14} transform={`rotate(${k*48-36})`}/>;
    })}
  </svg>;
}

export function Architecture() {
  const {t,locale}=useI18n();
  const fa=locale==="fa";
  const root=useRef<HTMLElement>(null);
  const [step,select]=useState(0);
  const motion=useStoryMotion();
  const money=(n:number)=>fa ? "$"+n.toLocaleString("fa-IR") : usd(n);
  const number=(n:number)=>n.toLocaleString(fa?"fa-IR":"en-US");
  const comparison=step===3 ? ["outgoing","incoming"] : ["settled","pending"];
  const values=step===3 ? [books.payable,books.receivable] : [books.collected,books.receivable];
  const mark=useRef<SVGSVGElement>(null);
  const [highlight,setHighlight]=useState<number | null>(null);
  const selected=step===2 && highlight!==null ? open[highlight] : undefined;
  useEffect(()=>setHighlight(null),[step]);
  useEffect(()=>{
    const track=root.current!;
    if(!motion)return;
    let last=-1;
    function sample(){
      const box=track.getBoundingClientRect();
      const span=box.height-track.firstElementChild!.clientHeight;
      if(span<1)return;
      const index=Math.max(0,Math.min(3,Math.floor(-box.top/span*4)));
      if(last!==index){last=index;select(index)}
    }
    sample();
    window.addEventListener("scroll",sample,{passive:true});
    return ()=>window.removeEventListener("scroll",sample);
  },[motion]);
  return <section id="architecture" className={s.track} ref={root} aria-labelledby="ecosystem-title">
    <div className={s.stage} data-step={step}>
      <ParticleOrbit step={step} highlight={highlight} mark={mark}/>
      <div className={s.intelligence} aria-hidden>
        <RivaAiIcon ref={mark} size={160}/>
      </div>
      <div className={s.lead}>
        <small>{t("journey."+steps[step])}</small>
        <h2 id="ecosystem-title" key={step}>{t("journey.question"+step)} <em>{t("journey.focus"+step)}</em></h2>
      </div>
      <div className={s.core} aria-hidden/>
      <div className={s.proof} id="eco-proof" aria-live="polite">
        <div key={step}>
          {step===2 ? <p className={s.answer}>{t("journey.fact2",{
            sales:money(books.revenue),paid:money(books.collected),due:money(books.receivable),
          })}</p> : <>
          <span>{t("journey.metric"+step)}</span>
          <bdi dir="ltr">{money(amounts[step]!)}</bdi>
          <p>{t("journey.fact"+step,{
            collected:money(books.collected),expenses:money(books.expenses),
          })}</p></>}
        </div>
      </div>
      {step===2 ? <figure className={s.analysis} aria-label={t("journey.map2")}>
        <div className={s.sources}>
          {open.map(({id,amount},i)=><button type="button" key={id}
            aria-pressed={highlight===i} onClick={()=>setHighlight(highlight===i?null:i)}>
            <bdi dir="ltr">{id}</bdi>
            <bdi dir="ltr">{money(amount)}</bdi>
          </button>)}
        </div>
        <svg className={s.traces} aria-hidden viewBox="0 0 100 100" preserveAspectRatio="none">
          {open.map((_,i)=><g key={i} transform={i?"translate(100 0) scale(-1 1)":undefined}
            opacity={highlight===null||highlight===i?1:.14}>
            <path d="M19 0 C19 32 44 14 50 50" pathLength="1"/>
            <path d="M19 0 C19 32 44 14 50 50" pathLength="1"/>
          </g>)}
          <path d="M50 50 V100" pathLength="1"/>
        </svg>
        <figcaption aria-live="polite" aria-atomic="true">
          <span>{selected ? t("journey.part",{
            invoice:selected.id,
            share:(selected.amount/books.receivable).toLocaleString(fa?"fa-IR":"en-US",{style:"percent"}),
          }) : t("journey.metric2")}</span>
          <bdi dir="ltr">{money(books.receivable)}</bdi>
        </figcaption>
      </figure> : <figure className={s.key} aria-label={t("journey.map"+step)}>
        <figcaption>{t("journey.map"+step)}</figcaption>
        <div>
          {comparison.map((label,i)=><button type="button" key={i}
            aria-pressed={highlight===i} onClick={()=>setHighlight(highlight===i?null:i)}>
            {t("journey."+label,{count:number(i?open.length:invoices.length-open.length)})}
            <bdi dir="ltr">{money(values[i]!)}</bdi>
          </button>)}
        </div>
      </figure>}
      <div className={s.rail}>
        <small>{t("journey.studio")}</small>
        {steps.map((key,i)=><button key={key} aria-controls="eco-proof" aria-pressed={i===step}
          onClick={()=>{
            const box=root.current!.getBoundingClientRect();
            const span=box.height-root.current!.firstElementChild!.clientHeight;
            if(motion && span>innerHeight)window.scrollTo({top:scrollY+box.top+span*(i+.5)/4,behavior:"instant"});
            select(i);
          }}>
            <Study stage={i}/>
            <span><bdi>{(i+1).toLocaleString(fa?"fa-IR":"en-US",{minimumIntegerDigits:2})}</bdi>{t("journey."+key)}</span>
          </button>)}
      </div>
    </div>
  </section>;
}
