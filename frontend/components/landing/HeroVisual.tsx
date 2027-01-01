"use client";

import { ChevronLeft, ChevronRight } from "lucide-react";
import dynamic from "next/dynamic";
import { useState } from "react";
import { useI18n } from "@/lib/i18n";
import { useChartColors } from "@/components/reports/chartColors";
import { useStoryMotion } from "./useStoryMotion";
import styles from "./Continuum.module.css";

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
  const margin=(selected.revenue-selected.expenses)/selected.revenue;
  const marginLabel=new Intl.NumberFormat(fa?"fa-IR":"en-US",{style:"percent",maximumFractionDigits:1}).format(margin);
  const profit = t("journey.profit");
  return <section id="visibility" className={styles.report}>
    <div id="decision" className={styles.head}>
      <div>
        <small>{t("story.profitLabel")}</small>
        <h2>{t("journey.sales")} <em>{t("journey.keep")}</em></h2>
      </div>
      <p>{t("story.reportBody")}</p>
    </div>
    <figure className={styles.figure}>
    <figcaption>
      <span>{t("paymentStory.example")} · 2026</span>
      <div dir="ltr">
        <button aria-label={t("journey.lastMonth")} disabled={month===0} onClick={()=>setMonth(month-1)}><ChevronLeft size={18}/></button>
        <strong>{name}</strong>
        <button aria-label={t("journey.nextMonth")} disabled={month===11} onClick={()=>setMonth(month+1)}><ChevronRight size={18}/></button>
      </div>
    </figcaption>
    <dl aria-live="polite" aria-atomic="true">
      {[t("landing.Revenue"),t("landing.Expenses"),profit,t("journey.margin")].map((label,i)=>
        <div key={label}>
          <dt>{label}</dt>
          <dd key={month} dir="ltr">{i===3?marginLabel:"$"+number.format([selected.revenue,selected.expenses,selected.revenue-selected.expenses][i]!)}</dd>
        </div>)}
    </dl>
    <div className={styles.towers} dir="ltr" data-reports="">
      <div aria-hidden className={styles.beacon} style={{transform:`translateX(${month*100}%)`}}/>
      {sampleMonths.map((m,i)=><button key={m.key} aria-pressed={month===i}
          aria-label={monthName.format(new Date(m.key))}
          onPointerMove={e=>{if(e.pointerType==="mouse" && (e.movementX || e.movementY)) setMonth(i)}}
          onKeyDown={event=>{
            if(event.key!=="ArrowLeft" && event.key!=="ArrowRight") return;
            event.preventDefault();
            const next=Math.max(0,Math.min(11,i+(event.key==="ArrowLeft"?-1:1)));
            setMonth(next);
            event.currentTarget.parentElement?.querySelectorAll("button")[next]?.focus();
          }}
          onClick={()=>setMonth(i)}>
        <span className={styles.pillar} data-column="" style={{height:m.revenue/1700+"%"}}>
          <i style={{height:m.expenses/m.revenue*100+"%"}}/>
        </span>
        <bdi>{number.format(i+1)}</bdi>
      </button>)}
    </div>
    <p>{t("story.bridge")}</p>
    <details onToggle={event=>setExpanded(event.currentTarget.open)}>
      <summary>{t("journey.viewYear")}</summary>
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
  </figure>
  </section>;
}
