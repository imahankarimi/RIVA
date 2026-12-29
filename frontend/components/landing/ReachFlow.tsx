import { memo } from "react";
import { months } from "./picture";
import s from "./Reach.module.css";

// Each knot sits at the center of its month, on the same scale as the bars.
const lines = (["profit", "cash"] as const).map(field => {
  const values = months.map(m => 120 - m[field] / 100);
  const path = values.map((y,i) => `${i ? "L" : "M"}${50 + 100*i} ${y}`).join(" ");
  return {field, values, path};
});

export function ReachFlow({ index }: { index: number }) {
  return <svg aria-hidden className={s.trends} viewBox="0 0 600 150" preserveAspectRatio="none">
    <defs>
      <linearGradient id="reach-cash" x2="0" y2="1">
        <stop stopColor="var(--cash)" stopOpacity=".4"/>
        <stop offset="1" stopColor="var(--cash)" stopOpacity=".025"/>
      </linearGradient>
    </defs>
    {lines.map(({field,path,values})=>
      <g key={field} style={{color:`var(--${field})`}}>
        {field==="cash" && <path d={path+" V120 H50 Z"} fill="url(#reach-cash)"/>}
        <path d={path} fill="none" stroke="currentColor" strokeWidth={field==="cash"?3:1.75} vectorEffect="non-scaling-stroke"/>
        <path d={path} fill="none" pathLength="100" className={s.glint}/>
        {values.map((y,i)=><path key={i} d={`M${50+i*100} ${y}h.01`}
          stroke="currentColor" strokeLinecap="square" strokeWidth={index===i?9:5} vectorEffect="non-scaling-stroke"/>)}
      </g>
    )}
  </svg>;
}

// The two strands converge at the section boundaries. Only their light
// travels with time; the opening of the weave is controlled by scroll.
export const Weave = memo(function Weave() {
  return <svg className={s.weave} viewBox="0 0 1200 120" preserveAspectRatio="none" aria-hidden>
    {[1,-1].map(side=><g key={side} stroke={side===1?"var(--profit)":"var(--cash)"}>
      {Array.from({length:15},(_,i)=>{
        const lift=side*(16+i*3.1);
        const d=`M-10 60 C230 ${60-lift} 335 ${60+lift*1.6} 602 60 S930 ${60-lift} 1210 60`;
        return <path key={i} d={d} pathLength="100" className={i===9?s.spark:undefined}/>;
      })}
    </g>)}
  </svg>;
});
