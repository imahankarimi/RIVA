/** Decorative scene for an empty workspace, independent of recorded progress. */
export function GoalSummit() {
  return (
    <svg className="goal-summit" viewBox="0 0 640 340" preserveAspectRatio="xMidYMax slice" aria-hidden="true" fill="none">
      <defs>
        <linearGradient id="goal-sun" x2="0" y2="1">
          <stop stopColor="var(--sunlight)" />
          <stop offset="1" stopColor="var(--sunset)" />
        </linearGradient>
        <linearGradient id="goal-ridge" x2=".3" y2="1">
          <stop stopColor="var(--ice)" />
          <stop offset=".5" stopColor="var(--sea)" />
          <stop offset="1" stopColor="var(--night)" />
        </linearGradient>
        <linearGradient id="goal-shadow" x2=".7" y2=".8">
          <stop stopColor="var(--blue)" />
          <stop offset="1" stopColor="var(--night)" />
        </linearGradient>
      </defs>
      <g className="summit-sun">
        <circle cx="298" cy="145" r="118" stroke="var(--sunlight)" opacity=".32" />
        <circle cx="298" cy="145" r="98" stroke="var(--sunlight)" strokeDasharray="1 5" />
        <circle cx="298" cy="145" r="76" fill="url(#goal-sun)" />
      </g>
      <g stroke="var(--snow)" opacity=".6" strokeLinecap="round">
        <path d="M92 135h164m-48-8h71m204 2h117m-95 9h52M120 144h67" />
        <path className="summit-birds" d="M165 78q6-2 10 4 3-6 10-6m-2-15q5-1 8 3 3-5 8-5" strokeWidth="2" />
      </g>
      <path className="summit-distance" d="M0 279l140-95 39 15 83-58 45 38 38-18 83 48 108-65 104 33v163H0Z" fill="url(#goal-shadow)" opacity=".66" />
      <path d="M0 313l135-84 30 5 97-93-19 42 21-7-78 93 161-98 104 85 134-76 55 27v133H0Z" fill="url(#goal-ridge)" />
      <path d="M65 340l154-88 65-42 45-47 22-6 63-70 63 77 25 8 72 77 66 40v51Z" fill="url(#goal-ridge)" />
      <path d="M414 87l63 77 25 8 72 77 66 40v51H312l111-153-21-26 31 16Z" fill="url(#goal-shadow)" />
      <path d="M351 157l63-70 39 48-23-15 5 19-25-26-20 27 3-14-27 28 8-14Z" fill="var(--snow)" />
      <path d="M414 87l-22 60-36 37-77 122 39-105-66 63 77-101 22-6Z" fill="var(--ice)" opacity=".28" />
      <path d="M640 177l-68 28-68 61-70 16-70 58h276Z" fill="url(#goal-ridge)" />
      <path className="summit-foreground" d="M0 239l133 32 77 42 122 27H0Zm640-6-88 30-45 38-94 39h227Z" fill="var(--night)" />
      <defs><path id="summit-trail" pathLength="1" d="M188 348Q202 318 298 298T323 254Q263 242 337 212T362 175Q350 170 376 150L414 87" /></defs>
      <use href="#summit-trail" className="summit-route" stroke="var(--sunlight)" strokeWidth="4" strokeLinecap="round" />
      <use href="#summit-trail" className="summit-beacon" />
      <g className="summit-flag" stroke="var(--night)" strokeWidth="3">
        <path d="M414 88V33" />
        <path className="summit-fabric" d="M415 33c18-12 30 10 53-1l-9 13 8 10c-21 11-35-10-52 2Z" fill="var(--sunlight)" stroke="none" />
        <circle cx="414" cy="87" r="6" fill="var(--sunlight)" />
      </g>
    </svg>
  );
}
