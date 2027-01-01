import { memo, useId } from "react";
import { motion, useReducedMotion } from "framer-motion";

export const Silk = memo(function Silk({ phase, className = "ledger-silk" }: { phase: number; className?: string }) {
  const gradient = useId();
  const reduce = useReducedMotion();
  const bend = 74 * Math.sin(phase * 1.7);
  return <svg className={className} aria-hidden="true" viewBox="0 0 760 260" preserveAspectRatio="none">
    <defs>
      <linearGradient id={gradient}>
        <stop stopColor={'rgb(var(--tone))'} stopOpacity="0" />
        <stop offset=".32" stopColor={'rgb(var(--tone))'} />
        <stop offset=".56" stopColor={'rgb(var(--c-brand-soft-white))'} />
        <stop offset=".79" stopColor={'rgb(var(--tone))'} />
        <stop offset="1" stopColor={'rgb(var(--c-brand-electric-blue))'} />
      </linearGradient>
    </defs>
    <g fill="none" stroke={`url(#${gradient})`} strokeWidth=".95">
      {Array.from({length: 56}, (_, i) => {
        const f = i / 55;
        const curl = Math.sin(f * Math.PI);
        const d = `M0 ${205-115*f} C${135+80*f} ${-90+450*f+bend} ${275-60*curl} ${380-510*f} ${410+90*curl} ${142+50*f-bend} S${655+105*f} ${-175+490*f+bend} 840 ${155-165*f}`;
        return <motion.path key={i} d={d} initial={reduce ? false : {pathLength:0}}
          animate={{ d, pathLength:1 }} transition={{duration:reduce ? 0 : .85, ease:[.22,1,.36,1], delay:reduce ? 0 : f*.23}}/>;
      })}
    </g>
  </svg>;
});
