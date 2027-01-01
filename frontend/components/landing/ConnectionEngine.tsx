import s from "./IntelligenceStory.module.css";

// The plane is projected into a rhombus. Each input terminates at a
// different depth, and a change of finding illuminates the stack again.
const plate="M-144 -8 Q-158 0 -144 8 L-14 78 Q0 86 14 78 L144 8 Q158 0 144 -8 L14 -78 Q0 -86 -14 -78Z";
export function ConnectionEngine({selected}:{selected:number}) {
  return <div className={s.core}>
    <svg viewBox="-180 -172 360 344" role="img" aria-label="RIVA">
      <defs>
        <linearGradient id="edge" x2="1" y2=".2">
          <stop stopColor="var(--campaign-sky)"/><stop offset=".32" stopColor="var(--campaign-sea)"/>
          <stop offset=".5" stopColor="var(--campaign-ink)"/><stop offset=".55" stopColor="var(--campaign-sea)"/>
          <stop offset="1" stopColor="var(--campaign-sky)"/>
        </linearGradient>
        <linearGradient id="facet" x2=".35" y2="1">
          <stop stopColor="var(--campaign-sea)" stopOpacity=".42"/>
          <stop offset=".52" stopColor="var(--campaign-sky)" stopOpacity=".09"/>
          <stop offset="1" stopColor="var(--campaign-sea)" stopOpacity=".27"/>
        </linearGradient>
      </defs>
      <g key={selected}>
        {[4,3,2,1,0].map((level,i)=>
          <g key={level} transform={`translate(0 ${(level-2)*28})`}>
            <g className={s.plane} style={{animationDelay:`calc(var(--dur-stagger) * ${i})`}}>
              <path d={plate} transform="translate(0 7)" fill="url(#edge)" opacity=".76"/>
              <path d={plate} fill="var(--campaign-night)" stroke="url(#edge)"/>
              <path d={plate} fill="url(#facet)" stroke="url(#edge)" strokeWidth="1.5"/>
              <path d={plate} transform="scale(.92)" fill="none" stroke="var(--campaign-sea)" opacity=".48"/>
              <path d={plate} fill="none" pathLength="100" stroke="var(--campaign-ink)" strokeWidth="2.5" strokeLinecap="round" strokeDasharray="6 94" className={s.scan} style={{animationDelay:-i*.48+"s"}}/>
              {level===0 && <image href="/brand/riva-mark-dark.svg" x="-54" y="-39" width="108" height="78" transform="scale(1 .82)"/>}
            </g>
          </g>)}
      </g>
    </svg>
  </div>;
}
