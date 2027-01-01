/** Empty-state artwork. The lighthouse and boat never represent payment data. */
export function DebtHarbor() {
  return (
    <svg className="debt-harbor" viewBox="0 0 640 340" preserveAspectRatio="xMidYMax slice" fill="none" aria-hidden="true">
      <defs>
        <linearGradient id="harbor-sky" x2="0" y2="1">
          <stop stopColor="var(--harbor-sky)" />
          <stop offset="1" stopColor="var(--harbor-cyan)" />
        </linearGradient>
        <linearGradient id="harbor-sea" x2=".2" y2="1">
          <stop stopColor="var(--harbor-cyan)" />
          <stop offset=".46" stopColor="var(--harbor-teal)" />
          <stop offset="1" stopColor="var(--harbor-night)" />
        </linearGradient>
        <linearGradient id="harbor-beam">
          <stop stopColor="var(--harbor-gold)" stopOpacity="0" />
          <stop offset="1" stopColor="var(--harbor-gold)" stopOpacity=".84" />
        </linearGradient>
        <radialGradient id="harbor-glow">
          <stop stopColor="var(--harbor-gold)" stopOpacity=".7" />
          <stop offset="1" stopColor="var(--harbor-gold)" stopOpacity="0" />
        </radialGradient>
      </defs>
      <path d="M0 0h640v222H0Z" fill="url(#harbor-sky)" />
      <g className="harbor-moon">
        <circle cx="266" cy="85" r="52" stroke="var(--harbor-white)" strokeDasharray="1 5" opacity=".6" />
        <path d="M280 54a34 34 0 1 0 18 42 30 30 0 0 1-18-42" fill="var(--harbor-white)" />
      </g>
      <g className="harbor-clouds" stroke="var(--harbor-white)" strokeLinecap="round" opacity=".58">
        <path d="M134 102h102m-66 7h88m254-29h86m-56 7h68" />
        <path d="M338 64q7-1 12 5 5-7 12-7m-6-10q5-1 8 3 3-5 9-5" strokeWidth="2" />
      </g>
      <path d="M0 200Q53 154 112 185T218 201Q286 176 329 184T441 168Q517 149 640 126V237H0Z" fill="var(--harbor-blue)" opacity=".42" />
      <path d="M0 205Q77 172 156 203T359 196L640 167V231H0Z" fill="var(--harbor-night)" opacity=".55" />
      <path d="M0 217H640V340H0Z" fill="url(#harbor-sea)" />
      <g className="harbor-tower">
        <path d="M418 106h46l14 111h-74Z" fill="var(--harbor-white)" />
        <path d="M415 132h52l3 23h-58Zm-6 48h64l3 22h-70Z" fill="var(--harbor-teal)" />
        <path d="M447 106h17l14 111h-22Z" fill="var(--harbor-night)" opacity=".24" />
        <path d="M434 217v-16a7 7 0 0 1 14 0v16m-10-52h6v10h-6Zm0-49h6v10h-6Z" fill="var(--harbor-night)" />
        <path d="M406 99h70l-11 12h-48Zm14 0V70h42v29Z" fill="var(--harbor-night)" />
        <path d="M425 75h32v21h-32Z" fill="var(--harbor-gold)" />
        <path d="M439 49h4v11l27 11h-58l27-11Z" fill="var(--harbor-night)" />
        <path d="M410 99V87h62v12m-38-25v24m14-24v24" stroke="var(--harbor-night)" strokeWidth="2" />
      </g>
      <path className="harbor-beam" d="M441 80 46 112v154L441 92Z" fill="url(#harbor-beam)" />
      <circle className="harbor-glow" cx="441" cy="86" r="49" fill="url(#harbor-glow)" />
      <path d="M313 232l54-20 33-5 87 2 37-31 34-7 82-53v118Z" fill="var(--harbor-night)" />
      <path d="M487 209l37-31 34-7 82-53-37 52-56 23-22 27Z" fill="var(--harbor-blue)" opacity=".6" />
      <path d="M587 218l53-60v73Z" fill="var(--harbor-teal)" />
      <g className="harbor-boat">
        <path d="M181 255h99l-20 16h-66Z" fill="var(--harbor-night)" />
        <path d="M191 249l39-77v77Z" fill="var(--harbor-white)" />
        <path d="M236 187q28 25 36 62h-36Z" fill="var(--harbor-gold)" />
        <path d="M233 164v92" stroke="var(--harbor-night)" strokeWidth="3" />
        <path d="M232 164l-21 7 21 4Z" fill="var(--harbor-gold)" />
      </g>
      <g className="harbor-ripples" stroke="var(--harbor-white)" opacity=".66" strokeLinecap="round" strokeWidth="2">
        <path d="M126 236h42m-28 32h52m-13 8h85m28-27h64m24-10h85m-58 8h37m-80 17h33m-89 16h29m151-24h83" />
      </g>
      <path className="harbor-swell" d="M-70 292Q49 252 211 302T503 289T720 282V380H-70Z" fill="var(--harbor-night)" opacity=".56" />
      <path className="harbor-wave" d="M-80 318Q35 348 197 310T475 312T720 306V380H-80Z" fill="var(--harbor-night)" stroke="var(--harbor-cyan)" strokeOpacity=".64" />
    </svg>
  );
}
