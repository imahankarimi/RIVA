import s from "./Advisor.module.css";

// Each unit spans five degrees. The dial compares Friday's commitment with output.
const bearing = (units: number) => (units - 100) * 5;
function point(units: number, radius: number) {
  const angle = bearing(units) * Math.PI / 180;
  return [300 + radius * Math.sin(angle), 300 - radius * Math.cos(angle)] as const;
}

const ticks = Array.from({length:41}, (_,i) =>
  `M${point(i+80,230)}L${point(i+80,i%5 ? 220 : 207)}`).join("");
const outcomes = [90,100,110] as const;

export function AdvisorCompass({step,measure,fa}:{step:number;measure:string;fa:boolean}) {
  const units = step===1 || step===2 ? 100 : 120;
  const accent = step===1 ? "#ff865c" : "#51dfef";
  return (
    <svg viewBox="0 0 600 600" className={s.dial} aria-hidden="true" direction="ltr">
      <defs>
        <linearGradient id="adv-steel" x2=".86" y2="1">
          <stop stopColor="#82979e"/><stop offset=".18" stopColor="white"/>
          <stop offset=".36" stopColor="#b6c4ca"/><stop offset=".55" stopColor="#64788a"/>
          <stop offset=".78" stopColor="#faffff"/><stop offset="1" stopColor="#84949d"/>
        </linearGradient>
        <radialGradient id="adv-face" cx=".28" cy=".2" r=".82">
          <stop stopColor="#22465a"/><stop offset=".62" stopColor="#0d2439"/><stop offset="1" stopColor="#051323"/>
        </radialGradient>
        <linearGradient id="adv-pointer" x2="0" y2="1">
          <stop stopColor="#fff"/><stop offset=".38" stopColor={accent}/><stop offset="1" stopColor="#236c88"/>
        </linearGradient>
      </defs>
      <circle cx="300" cy="300" r="277" fill="url(#adv-steel)" stroke="#94a7ae"/>
      <circle cx="300" cy="300" r="268" fill="#091929" stroke="white"/>
      <circle cx="300" cy="300" r="256" fill="url(#adv-face)" stroke="url(#adv-steel)" strokeWidth="5"/>
      <circle cx="300" cy="300" r="244" stroke="#92b6c7" strokeDasharray="1 3" fill="none"/>
      <path d={`M300 300V154A146 146 0 0 1 ${point(120,146)}Z`}
        fill={accent} opacity={step===1 || step===3 ? .13 : 0} className={s.branch}/>
      <path d={ticks} stroke="#b8d2dc" strokeWidth="2"/>
      <g fill="#e2eff5" fontSize="22" textAnchor="middle">
        {[80,90,100,110,120].map(n=>{
          const [x,y]=point(n,181);
          return <text key={n} x={x} y={y+7} fill={n===120?"#f6ce83":undefined}>{n}</text>;
        })}
      </g>
      <path d="M288 65H312L300 82Z" transform="rotate(100 300 300)" fill="#f6ce83"/>
      <circle cx="300" cy="300" r="146" stroke="#7798aa" strokeOpacity=".38" fill="none"/>
      <path className={s.arc} d={`M300 63A237 237 0 0 1 ${point(120,237)}`} fill="none" stroke={accent}
        pathLength="1" strokeDasharray="1" strokeDashoffset={step===0?1:0} strokeWidth="6"/>
      {outcomes.map((n,i)=>
        <g key={n} className={s.branch} style={{transform:`rotate(${step===2?bearing(n):0}deg)`,opacity:step===2?1:0}}>
          <path d="M300 300L300 152" stroke={["#ff845f","#51dfef","#81acff"][i]} strokeWidth="3" strokeDasharray="5 6"/>
          <circle cx="300" cy="154" r="7" fill={["#ff845f","#51dfef","#81acff"][i]}/>
        </g>)}
      <g className={s.pointer} style={{transform:`rotate(${bearing(units)}deg)`}}>
        <path d="M300 149L320 300 300 358 280 300Z" fill="url(#adv-pointer)"/>
        <path d="M300 149V358L320 300Z" fill="#052941" opacity=".48"/>
      </g>
      <circle cx="300" cy="300" r="37" fill="url(#adv-steel)"/>
      <circle cx="300" cy="300" r="32" fill="#0d2236"/>
      {step===4 ? <path d="M283 300l12 12 23-26" stroke={accent} strokeWidth="6" fill="none"/> :
        <image href="/brand/riva-mark-dark.svg" x="279" y="284" width="42" height="31"/>}
      <g textAnchor="middle">
        <text x="300" y="421" fontSize="58" fill="white">{units}</text>
        <text x="300" y="462" fontSize="23" fill="#b9dbe5" direction={fa?"rtl":"ltr"}>{measure}</text>
        <g transform="translate(300 499)">
          {Array.from({length:5},(_,i)=><circle key={i} cx={(i-2)*23} r="5" fill={i<=step?accent:"#41576c"}/>)}
        </g>
      </g>
    </svg>
  );
}
