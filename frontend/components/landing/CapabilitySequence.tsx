import { useRef, useState } from "react";
import { ArrowLeft, ArrowRight, ChartNoAxesCombined, ArrowLeftRight, Landmark, Sparkles, ChartPie, BookOpen } from "lucide-react";
import { useI18n } from "@/lib/i18n";
import s from "./Continuum.module.css";

const topics = ["intelligence","transactions","accounts","assistant","reports","operations"];
// Each section of the same wire surface has a distinct rotational symmetry.
const contours=topics.map((_,i)=>Array.from({length:32},(_,j)=>{
  const phase=j/32*Math.PI*2;
  const points=[];
  for(let k=0;k<96;k++){
    const angle=k/96*Math.PI*2;
    const radius=75+18*Math.sin(angle*(i+2)+phase)+9*Math.cos(phase*2+angle*3);
    const x=120+radius*Math.cos(angle);
    const y=140+radius*Math.sin(angle)*(.88+.15*Math.cos(phase));
    points.push(x.toFixed(1)+","+y.toFixed(1));
  }
  return "M"+points.join("L")+"Z";
}));
const icons = [ChartNoAxesCombined,ArrowLeftRight,Landmark,Sparkles,ChartPie,BookOpen];

export function CapabilitySequence(){
  const {t,dir}=useI18n();
  const start=useRef<[number,number]>([0,0]);
  const [active,select]=useState(0);
  const move=(by:number)=>select((active+by+topics.length)%topics.length);
  return <section id="platform" className={s.library}>
    <div id="capabilities">
      <small>{t("capabilityStory.title")}</small>
      <div className={s.carousel}>
        <button aria-label={t("journey.prev")} onClick={()=>move(-1)}><ArrowLeft className="flip-rtl"/></button>
        <div aria-live="polite">
          <h2>{t("capabilityStory."+topics[active])}</h2>
          <p>{t("capabilityStory."+topics[active]+"Body")}</p>
        </div>
        <button aria-label={t("journey.next")} onClick={()=>move(1)}><ArrowRight className="flip-rtl"/></button>
      </div>
      <div className={s.fan}
        onTouchStart={event=>{
          const point=event.touches[0]!;
          start.current=[point.clientX,point.clientY];
        }}
        onTouchEnd={event=>{
          const point=event.changedTouches[0]!;
          const dx=point.clientX-start.current[0];
          if(Math.abs(dx)>Math.max(42,Math.abs(point.clientY-start.current[1])))
            move(Math.sign(dx)*(dir==="rtl"?1:-1));
        }}>
        {topics.map((topic,i)=>{
          const Icon=icons[i]!;
          const offset=(i-active+topics.length+3)%topics.length-3;
          const distance=dir==="rtl" && offset!==-3 ? -offset : offset;
          return <button key={topic} data-topic={topic} tabIndex={distance===0?0:-1} aria-pressed={active===i} data-distance={distance}
            aria-label={t("capabilityStory."+topic)} onClick={()=>select(i)}>
            <bdi>0{i+1}</bdi>
            <svg viewBox="0 0 240 280" aria-hidden>
              {contours[i]!.map((d,n)=><path key={n} d={d} opacity={.38+.5*n/32}/>)}
            </svg>
            <Icon size={36} strokeWidth={1.45} aria-hidden/>
            <span>{t("capabilityStory."+topic)}</span>
          </button>;
        })}
      </div>
      <div className={s.dots}>
        {topics.map((topic,i)=><button key={topic} data-topic={topic} aria-label={t("capabilityStory."+topic)} aria-pressed={active===i} onClick={()=>select(i)}/>)}
      </div>
    </div>
  </section>;
}
