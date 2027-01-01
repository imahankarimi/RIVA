import { useState } from "react";
import { ArrowDown } from "lucide-react";
import { useI18n } from "@/lib/i18n";
import { history } from "@/components/advisor/demo";
import { AdvisorCompass } from "./AdvisorCompass";
import s from "./AdvisorIntro.module.css";

// Scale the instrument to the sample's 0–40% range. One tick is half
// a percentage point. The unfilled marker retains November's reading.
const angle=(value:number)=>value*6-120;
const prior=history[10]!.values[5]!;
const current=history[11]!.values[5]!;
const ticks=Array.from({length:81},(_,i)=>i);
const arc="M-164.54 95 A190 190 0 1 1 164.54 95";

export function AdvisorIntro() {
  const { t,locale } = useI18n();
  const [latest,select]=useState(true);
  const value=latest?current:prior;
  const number=(n:number)=>n.toLocaleString(locale==="fa"?"fa-IR":"en-US");
  const month=new Intl.DateTimeFormat(locale==="fa"?"fa-IR":"en-US",{calendar:"gregory",month:"long"});
  return (
    <section className={s.intro} aria-labelledby="advisor-title">
      <AdvisorCompass shape="wave" />
      <div className={s.text}>
        <small>{t("advisorStory.brand")}</small>
        <h2 id="advisor-title">
          {t("advisorStory.ahead")} <em>{t("advisorStory.advises")}</em>
        </h2>
        <p>{t("advisorStory.intro")}</p>
        <a href="#advisor">{t("landingStory.advisorHint")}<ArrowDown size={17} aria-hidden/></a>
      </div>
      <div className={s.instrument}>
        <div className={s.face}>
          <svg viewBox="-236 -236 472 400" aria-hidden>
            <defs>
              <linearGradient id="cut" x2=".83" y2="1">
                <stop stopColor="var(--steel)"/><stop offset=".26" stopColor="var(--bright)"/>
                <stop offset=".52" stopColor="var(--ocean)"/><stop offset=".83" stopColor="var(--steel)"/>
                <stop offset="1" stopColor="var(--ice)"/>
              </linearGradient>
              <radialGradient id="dial" cx=".45" cy=".24" r=".78">
                <stop stopColor="var(--surface)"/><stop offset=".89" stopColor="var(--ink)"/>
                <stop offset="1" stopColor="var(--ocean)"/>
              </radialGradient>
            </defs>
            <circle r="221" fill="url(#dial)" stroke="url(#cut)" strokeWidth="3"/>
            <circle r="214" stroke="var(--line)" strokeWidth="6" fill="none"/>
            <circle r="205" stroke="url(#cut)" opacity=".6" fill="none"/>
            <path d={arc} stroke="var(--line)" strokeWidth="7" fill="none"/>
            <g className={s.sweep}>
              <path className={s.reading} d={arc} pathLength="100" stroke="var(--campaign-sea)" strokeWidth="6" fill="none" strokeDasharray="100 100" strokeDashoffset={100-value*2.5}/>
            </g>
            {ticks.map(i=><path key={i} transform={`rotate(${angle(i/2)})`} d={`M0 -178v${i%10?i%2?7:12:22}`}
              stroke={i%10?"var(--steel)":"var(--ice)"} strokeWidth={i%10?1:2}/>)}
            {[0,10,20,30,40].map(v=><g key={v} transform={`rotate(${angle(v)}) translate(0 -135) rotate(${-angle(v)})`}>
              <text textAnchor="middle" dominantBaseline="central" fill="var(--soft)" fontSize="14">{number(v)}</text>
            </g>)}
            <g transform={`rotate(${angle(prior)})`}>
              <circle cy="-190" r="7" fill="var(--ink)" stroke="var(--ice)" strokeWidth="2"/>
            </g>
            <g className={s.pointer} style={{transform:`rotate(${angle(value)}deg)`}}>
              <path d="M-10 -199 H10 L0 -173Z" fill={latest?"var(--coral)":"var(--bright)"}/>
              <path d="M-8 -99 L0 -120 8 -99 0 -103Z" fill={latest?"var(--coral)":"var(--bright)"}/>
            </g>
          </svg>
          <div aria-live="polite" className={s.readout}>
            <span>{t("advisorStory.margin")}</span>
            <bdi key={value} dir="ltr">{number(value)}%</bdi>
            <span>{latest?t("advisorStory.points"):month.format(new Date(2026,10,15))}</span>
          </div>
          <div className={s.months} dir="ltr">
            {[10,11].map(i=><button key={i} aria-pressed={latest===(i===11)}
              onClick={()=>select(i===11)}>{month.format(new Date(2026,i,15))}</button>)}
          </div>
        </div>
        <div className={s.caption}>{t("landingStory.northstar")} · {t("landingStory.marginPeriod")}</div>
      </div>
    </section>
  );
}
