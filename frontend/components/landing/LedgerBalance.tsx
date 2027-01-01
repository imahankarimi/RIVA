import { useI18n } from "@/lib/i18n";
import s from "./Continuum.module.css";

const ticks=Array.from({length:121},(_,i)=>i);

// The pans counter-rotate around their own suspension points as the
// crossbar tips. Both sides settle at equal height for a balanced entry.
export function LedgerBalance({amount}:{amount:string}) {
  const {t}=useI18n();
  return <div className={s.balance} dir="ltr">
    <svg viewBox="0 0 900 380" aria-hidden>
      <defs>
        <linearGradient id="brass">
          {["--gold","--snow","--gold","--snow","--gold"].map((color,i)=>
            <stop key={i} offset={i/4} stopColor={`var(${color})`} stopOpacity={i%2?1:.68}/>)}
        </linearGradient>
        <linearGradient id="polished" x1="0" y1="0" x2="0" y2="1">
          <stop stopColor="var(--snow)"/><stop offset=".25" stopColor="var(--beam)"/>
          <stop offset=".62" stopColor="var(--blue)"/><stop offset="1" stopColor="var(--panel)"/>
        </linearGradient>
        <radialGradient id="enamel">
          <stop stopColor="var(--blue)" stopOpacity=".55"/><stop offset="1" stopColor="var(--glassless)"/>
        </radialGradient>
      </defs>
      <g className={s.calibration} fill="none" stroke="var(--steel)">
        {[156,164,196].map(r=><circle key={r} cx="450" cy="202" r={r} opacity=".28" strokeDasharray={r===196?"2 5":undefined}/>)}
        {ticks.map(i=><path key={i} d={`M450 13 v${i%5===0?17:6}`} transform={`rotate(${i*2-120} 450 202)`}
          stroke={i%5===0?"var(--gold)":"var(--steel)"} opacity={i%5===0?.9:.45}/>)}
      </g>
      <g fill="url(#brass)">
        <path d="M446 83 H454 L463 333 H437Z"/>
        <path d="M450 48 457 69H443Z"/>
        <path d="M431 320H469L480 340H420Z"/>
        <path d="M402 343H498L513 351H387Z"/>
      </g>
      <g className={s.beam}>
        <path d="M140 98 Q265 105 450 74 Q635 105 760 98 L760 104 Q585 105 450 94 Q315 105 140 104Z" fill="url(#brass)"/>
        {[140,760].map(x=><g key={x} transform={`translate(${x} 101)`}>
          <g className={s.pan}>
            <path d="M-121 189 0 0 121 189" stroke="url(#brass)" fill="none" strokeWidth="1.6"/>
            <ellipse cy="187" rx="124" ry="10" fill="var(--glassless)" stroke="var(--beam)"/>
            <path d="M-124 187 Q0 207 124 187 Q94 233 0 233 Q-94 233 -124 187" fill="url(#polished)"/>
            <path d="M-106 205 Q0 225 106 205" fill="none" stroke="var(--snow)" opacity=".5"/>
            <circle r="9" fill="var(--void)" stroke="url(#brass)" strokeWidth="4"/>
            <circle r="3" fill="var(--snow)"/>
          </g>
        </g>)}
      </g>
      <circle cx="450" cy="84" r="29" fill="url(#enamel)" stroke="url(#brass)" strokeWidth="5"/>
      <circle cx="450" cy="84" r="20" fill="var(--void)" stroke="var(--gold)"/>
      <path d="M439 80 H461 M439 88 H461" stroke="var(--snow)" strokeWidth="3"/>
    </svg>
    {["debit","credit"].map((key,i)=><div key={key}>
      <span>{t("paymentStory."+key)}</span>
      <bdi dir="ltr">{amount}</bdi>
      <span>{t(i?"paymentStory.operating":"journey.utilities")}</span>
    </div>)}
  </div>;
}
