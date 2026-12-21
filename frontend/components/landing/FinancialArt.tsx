import { useI18n } from "@/lib/i18n";
import { payment } from "./payment";
import styles from "./FinancialArt.module.css";

const factors = [
  ["ProfitMargin",86,"fin-positive"],
  ["SpendingDiscipline",74,"fin-caution"],
  ["Solvency",91,"fin-cash"],
  ["CashMomentum",78,"fin-neutral"],
] as const;

export function HealthRings() {
  const { t } = useI18n();
  return (
    <>
      <div className="flex flex-col items-center">
        <svg data-score="" viewBox="0 0 360 360" role="img" aria-label={t("landing.Score")} className={styles.rings}>
          <circle cx="180" cy="180" r="172" fill="none" stroke="currentColor" opacity=".55"
            strokeWidth="7" pathLength="100" strokeDasharray=".12 .88"/>
          {factors.map(([key,value,color],i)=>(
            <g key={key} fill="none" strokeWidth="13">
              <circle cx="180" cy="180" r={155-i*20} opacity=".1" stroke="currentColor"/>
              <circle cx="180" cy="180" r={155-i*20} pathLength="100" data-factor=""
                stroke={`rgb(var(--c-${color}))`} strokeDasharray={`${value} 100`} />
            </g>
          ))}
          <text x="180" y="194" fontSize="78" fontWeight="500" letterSpacing="-5" direction="ltr">82</text>
          <text x="180" y="220" fontSize="15">{t("landing.Excellent")}</text>
        </svg>
        <p className="mt-2 text-xs text-ink-soft">{t("landing.OverallHealthLast30Days")}</p>
      </div>
      <div>
        {factors.map(([key,value,color])=>(
          <div key={key} className={styles.factor} style={{"--tone":`rgb(var(--c-${color}))`} as React.CSSProperties}>
            <span>{t("landing."+key)}</span><bdi>{value}</bdi>
          </div>
        ))}
      </div>
    </>
  );
}

// A single transaction, viewed as a posting, comparison, equality and result.
export function PostingDiagram({step}:{step:number}) {
  const {t,locale} = useI18n();
  const values = payment(locale);
  const label = (key:string)=>t("paymentStory."+key);
  const sides = [
    [[label("debit"),values.magnitude],[label("credit"),values.magnitude]],
    [[label("before"),values.before],[label("after"),values.after]],
    [[label("operating"),values.incoming],[label("receivable"),"−"+values.magnitude]],
    [[label("received"),values.incoming],[label("revenueChange"),values.zero]],
  ] as const;
  const [first,second] = sides[step]!;
  return (
    <div className={styles.diagram}>
      <div key={step}>
        <span>{first[0]}</span><bdi dir="ltr">{first[1]}</bdi>
      </div>
      <svg key={"flow"+step} viewBox="0 0 160 76" aria-hidden="true" fill="none">
        {Array.from({length:11},(_,i)=>{
          const y = 8+6*i;
          const middle = [38+(i-5)*2,y,68-6*i,i<5?22:54][step]!;
          return (
            <path key={i} pathLength="1" stroke="currentColor"
              opacity={.45+Math.sin(Math.PI*i/10)*.55}
              d={`M0 ${y} C42 ${y} 46 ${middle} 80 ${middle} S122 ${y} 160 ${y}`}
              style={{animationDelay:i*24+"ms"}}/>
          );
        })}
      </svg>
      <div key={"to"+step}>
        <span>{second[0]}</span><bdi dir="ltr">{second[1]}</bdi>
      </div>
    </div>
  );
}

export function ArchitectureDrawing() {
  return (
    <svg data-stack="" viewBox="0 0 230 420" preserveAspectRatio="none" aria-hidden="true" className={styles.stack}>
      <defs>
        <pattern id="stack-fill" width="5" height="5" patternUnits="userSpaceOnUse" patternTransform="rotate(58)">
          <path d="M0 0V5" stroke="currentColor" strokeWidth="1.6"/>
        </pattern>
      </defs>
      <path d="M12 52V346M210 52V346M110 8V408" stroke="currentColor" strokeDasharray="3 5" opacity=".42"/>
      {[3,2,1,0].map(i=>(
        <g key={i} transform={`translate(0 ${i*97})`}>
          <g data-plane={3-i}>
            <path d="M12 52L110 8L210 52V65L110 111L12 65Z" fill="rgb(var(--c-signal-400))" stroke="currentColor"/>
            <path d="M12 52L110 8L210 52L110 98Z" fill="rgb(var(--c-signal-50))" stroke="currentColor"/>
            <path d="M26 52L110 14L196 52L110 91Z" fill={i===2?"currentColor":"url(#stack-fill)"}/>
            <path d="M110 98V111M210 52H230" stroke="currentColor"/>
          </g>
        </g>
      ))}
    </svg>
  );
}
