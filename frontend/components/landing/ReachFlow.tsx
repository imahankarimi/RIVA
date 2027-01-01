import { useEffect, useRef } from "react";
import gsap from "gsap";
import { DURATION } from "@/lib/motion/tokens";
import { useStoryMotion } from "./useStoryMotion";
import { months } from "./picture";
import s from "./Reach.module.css";

// One plot unit per $100, with a shared zero at 120. Horizontal tangents
// keep the curve between its measured endpoints, even at March's trough.
const lines = (["profit", "cash"] as const).map(field => {
  const values = months.map(month => 120 - month[field] / 100);
  const path = values.map((top, i) => {
    const center = i * 100 + 50;
    return i === 0 ? `M50 ${top}` : `C${center - 50} ${values[i - 1]} ${center - 50} ${top} ${center} ${top}`;
  }).join(" ");
  return {field, values, path};
});

// Sample the same cubic controls as the two series so the measuring line
// stays attached even when the curves cross or a selection is interrupted.
function measure(position: number) {
  const i = Math.min(Math.floor(position), months.length - 2);
  const t = position - i;
  const x = 50 + 100 * (i + t * (1.5 - t * (1.5 - t)));
  const mix = t * t * (3 - 2 * t);
  const [profit, cash] = lines.map(({values}) => values[i]! + (values[i + 1]! - values[i]!) * mix);
  return `M${x} ${profit} V${cash}`;
}

export function ReachFlow({ index }: { index: number }) {
  const motion = useStoryMotion();
  const marker = useRef<SVGPathElement>(null);
  const cursor = useRef({position:index});
  const x = index * 100 + 50;

  useEffect(() => {
    const node = marker.current!;
    const state = cursor.current;
    const draw = () => node.setAttribute("d", measure(state.position));
    if (!motion || state.position === index) {
      state.position = index;
      draw();
      return;
    }
    const tween = gsap.to(state, {
      position:index, duration:DURATION.slow, ease:"power2.inOut", onUpdate:draw,
    });
    return () => { tween.kill(); };
  }, [index, motion]);

  return <svg className={s.trends} viewBox="0 0 600 150" preserveAspectRatio="none" aria-hidden>
    <defs>
      <linearGradient id="reach-depth" x2="0" y2="1">
        <stop stopColor="var(--cash)" stopOpacity=".26"/>
        <stop offset="1" stopColor="var(--cash)" stopOpacity="0"/>
      </linearGradient>
    </defs>
    <path d={lines[1]!.path + " V120 H50 Z"} fill="url(#reach-depth)"/>
    <path d={`M${x} 0V150`} stroke="var(--rule)" strokeDasharray="2 3"/>
    <path ref={marker} d={measure(index)} stroke="var(--difference)" strokeWidth="4" vectorEffect="non-scaling-stroke"/>
    {lines.map(({field, path, values}) => <g key={field} style={{color:`var(--${field})`}}>
      <path d={path} fill="none" stroke="currentColor" strokeWidth="2.5" strokeDasharray={field === "profit" ? "6 5" : undefined} vectorEffect="non-scaling-stroke"/>
      {values.map((top, i) => <g key={i} strokeLinecap="round" stroke="currentColor">
        <path d={`M${50 + i * 100} ${top}h.01`} strokeWidth={index === i ? 14 : 7} vectorEffect="non-scaling-stroke"/>
        {index === i && <path d={`M${x} ${top}h.01`} stroke="var(--campaign-night)" strokeWidth="7" vectorEffect="non-scaling-stroke"/>}
      </g>)}
    </g>)}
  </svg>;
}
