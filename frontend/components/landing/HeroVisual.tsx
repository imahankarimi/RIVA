"use client";

import dynamic from "next/dynamic";
import { memo, useState } from "react";
import { useI18n } from "@/lib/i18n";
import { useChartColors } from "@/components/reports/chartColors";
import { useStoryMotion } from "./useStoryMotion";
import styles from "./Profit.module.css";

const ReportChart = dynamic(
  () => import("@/components/reports/RevenueExpenseChart").then(m => m.RevenueExpenseChart),
  { ssr: false }
);

// March includes the invoice. Its April settlement adds no revenue.
const revenue = [64,76,86,93,104,113,120,128,138,148,160,170];
const expenses = [38,44,49,56,62,68,73,78,83,89,96,102];
// Adapter for Reports. Only revenue and expenses are shown by this chart.
const sampleMonths = revenue.map((value,monthIndex) => ({
  key: `2026-${String(monthIndex+1).padStart(2,"0")}-15`,
  monthIndex,
  revenue: value*1000,
  expenses: expenses[monthIndex]!*1000,
  cashFlow: 0,
  count: 0,
}));

// Both ribbons use the same vertical scale at every month. The gap between
// them opens for legibility and never contributes to either amount.
const x = (i:number) => 30+i*90;
function thread(profit:boolean, fraction:number) {
  const points = revenue.map((sales,i)=>{
    const costs = expenses[i]!;
    const seam = 185 + 33*Math.sin(i*.64) - 5*i;
    const gap = 6+25*(i/11)**2;
    return profit ? seam-gap-(sales-costs)*fraction*1.6 : seam+gap+costs*fraction*1.6;
  });
  return points.map((y,i)=>{
    if (!i) return `M${x(i)} ${y}`;
    const prev = points[i-1]!;
    const startSlope = (y-(points[i-2]??prev))/6;
    const endSlope = ((points[i+1]??y)-prev)/6;
    return `C${x(i)-60} ${prev+startSlope} ${x(i)-30} ${y-endSlope} ${x(i)} ${y}`;
  }).join("");
}
const ribbons = [true,false].map(profit=>
  Array.from({length:profit?28:40},(_,i)=>thread(profit,i/(profit?27:39))));

const Ribbons = memo(function Ribbons() {
  return <>
        {ribbons.map((lines,i)=>
          <g key={i} transform="matrix(1 0 0 1 0 0)" data-stream={i} className={i?styles.expenses:styles.profit}>
            {lines.map((d,j)=><path d={d} key={j} strokeWidth={j%5===0?2.3:1.35}/>)}
          </g>)}
  </>;
});

export function HeroVisual() {
  const {t,locale} = useI18n();
  const colors = useChartColors();
  const motion = useStoryMotion();
  const fa = locale==="fa";
  const [month,setMonth] = useState(11);
  const [expanded,setExpanded] = useState(false);
  const selected = sampleMonths[month]!;
  const number = new Intl.NumberFormat(fa?"fa-IR":"en-US");
  const monthName = new Intl.DateTimeFormat(fa?"fa-IR":"en-US",{month:"long",calendar:"gregory"});
  const name = monthName.format(new Date(selected.key));
  const profit = fa?"سود عملیاتی":"Operating profit";
  return <figure className={styles.figure}>
    <figcaption><span>{t("paymentStory.example")} · 2026</span><strong>{name}</strong></figcaption>
    <dl aria-live="polite">
      {[t("landing.Revenue"),t("landing.Expenses"),profit].map((label,i)=>
        <div key={label}>
          <dt>{label}</dt>
          <dd dir="ltr">${number.format([selected.revenue,selected.expenses,selected.revenue-selected.expenses][i]!)}</dd>
        </div>)}
    </dl>
    <div className={styles.plot} dir="ltr">
      <svg data-trends="" aria-hidden="true" viewBox="0 0 1050 360" preserveAspectRatio="none">
        {sampleMonths.map((m,i)=><path key={m.key} d={`M${x(i)} 0V360`} stroke="currentColor" opacity=".22" strokeDasharray="2 5"/>)}
        <Ribbons/>
        <rect x={x(month)-29} width="58" height="360" fill="currentColor" opacity=".07"/>
        <path d={`M${x(month)} 0V360`} stroke="currentColor" strokeWidth="2"/>
        <circle cx={x(month)} cy="6" r="6" fill="currentColor"/>
      </svg>
      <div className={styles.months}>
        {sampleMonths.map((m,i)=>
          <button type="button" key={m.key} aria-pressed={month===i}
            aria-label={monthName.format(new Date(m.key))}
            onPointerMove={e=>{if(e.pointerType==="mouse" && e.movementX) setMonth(i)}}
            onKeyDown={event=>{
              if(event.key!=="ArrowLeft" && event.key!=="ArrowRight") return;
              event.preventDefault();
              const next = Math.max(0,Math.min(11,i+(event.key==="ArrowLeft"?-1:1)));
              setMonth(next);
              event.currentTarget.parentElement?.querySelectorAll("button")[next]?.focus();
            }}
            onClick={()=>setMonth(i)}>{number.format(i+1)}</button>)}
      </div>
    </div>
    <details onToggle={event=>setExpanded(event.currentTarget.open)}>
      <summary>{fa?"مشاهدهٔ همین سال در گزارش‌های ریوا":"View the same year in RIVA Reports"}</summary>
      {expanded && (motion ? <>
          <ReportChart months={sampleMonths} currency="USD"/>
          {/* The product legend compares translated labels with raw data keys. */}
          <div className={styles.legend}>
            <span><i style={{background:colors.revenue}}/>{t("landing.Revenue")}</span>
            <span><i style={{background:colors.expenses}}/>{t("landing.Expenses")}</span>
          </div>
        </> :
        <table>
          <thead><tr><th>{t("story.month")}</th><th>{t("landing.Revenue")}</th><th>{t("landing.Expenses")}</th><th>{profit}</th></tr></thead>
          <tbody>{sampleMonths.map(m=><tr key={m.key}>
            <th>{number.format(m.monthIndex+1)}</th>
            {[m.revenue,m.expenses,m.revenue-m.expenses].map((value,i)=>
              <td key={i} dir="ltr">${number.format(value)}</td>)}
          </tr>)}</tbody>
        </table>)}
    </details>
  </figure>;
}
