/** The receipt rises out of the envelope. Its seal uses the RIVA favicon mark. */
export function BudgetEnvelope() {
  return (
    <svg className="budget-envelope" viewBox="0 0 400 240" fill="none" aria-hidden="true">
      <defs>
        <linearGradient id="budget-fold" x1="0" y1="0" x2=".8" y2="1">
          <stop stopColor="var(--envelope-cyan)" />
          <stop offset="1" stopColor="var(--envelope-teal)" />
        </linearGradient>
        <linearGradient id="budget-front" x1=".2" y1="0" x2=".5" y2="1">
          <stop stopColor="var(--envelope-cyan)" />
          <stop offset=".68" stopColor="var(--envelope-teal)" />
          <stop offset="1" stopColor="var(--envelope-deep)" />
        </linearGradient>
        <linearGradient id="budget-orbit" x1="0" y1=".5" x2="1" y2=".5">
          <stop stopColor="var(--envelope-blue)" stopOpacity="0" />
          <stop offset=".25" stopColor="var(--envelope-blue)" />
          <stop offset=".72" stopColor="var(--envelope-cyan)" />
          <stop offset="1" stopColor="var(--envelope-cyan)" stopOpacity="0" />
        </linearGradient>
        <linearGradient id="budget-coin" x1="0" y1="0" x2=".72" y2="1">
          <stop stopColor="var(--envelope-sheet)" />
          <stop offset=".42" stopColor="var(--envelope-gold)" />
          <stop offset="1" stopColor="var(--envelope-copper)" />
        </linearGradient>
        <clipPath id="budget-seal-face">
          <circle cx="200" cy="156" r="25" />
        </clipPath>
        <clipPath id="budget-pocket">
          <path d="M75 0H330V184H75Z" />
        </clipPath>
      </defs>
      <g className="budget-orbits" stroke="url(#budget-orbit)">
        <g opacity=".32" transform="rotate(-16 200 120)">
          <ellipse cx="200" cy="120" rx="320" ry="81" />
          <ellipse cx="200" cy="120" rx="260" ry="71" />
          <ellipse cx="200" cy="120" rx="201" ry="60" />
        </g>
        <circle cx="200" cy="120" r="141" opacity=".23" />
        <circle cx="200" cy="120" r="116" strokeWidth="3" strokeDasharray="1 6" opacity=".8" />
        <circle cx="200" cy="120" r="99" opacity=".28" />
      </g>
      <g className="budget-orbit-points">
        <circle cx="78" cy="190" r="4" fill="var(--envelope-blue)" />
        <circle cx="316" cy="39" r="5" fill="var(--envelope-cyan)" />
        <circle cx="264" cy="217" r="3" fill="var(--envelope-gold)" />
        <circle cx="93" cy="76" r="3" fill="var(--envelope-cyan)" />
      </g>
      <g transform="rotate(-6 200 130)">
        <g className="budget-pocket">
          <path d="M96 98l95-63q9-6 18 0l95 63v95q0 12-12 12H108q-12 0-12-12Z"
            fill="var(--envelope-deep)" stroke="var(--envelope-cyan)" />
          <g clipPath="url(#budget-pocket)">
            <g className="budget-paper">
              <g transform="rotate(-8 197 115)">
                <rect x="128" y="46" width="146" height="138" rx="10" fill="var(--envelope-blue)" />
                <path d="M138 60h126" stroke="var(--envelope-ink)" strokeWidth="9" opacity=".45" />
              </g>
              <g transform="rotate(12 200 110)">
                <rect x="135" y="28" width="136" height="156" rx="10" fill="var(--envelope-sheet)" stroke="var(--envelope-edge)" />
                <path d="M153 48h45" stroke="var(--envelope-ink)" strokeWidth="6" strokeLinecap="round" />
                <path d="M152 60h101" stroke="var(--envelope-line)" opacity=".32" />
                {[75, 92, 109].map(y => (
                  <g key={y} transform={`translate(152 ${y})`}>
                    <rect y="-4" width="8" height="8" rx="2" fill="var(--envelope-teal)" />
                    <path className="budget-ink" pathLength="1" d="M18 0h39m28 0h14" stroke="var(--envelope-line)" opacity=".58" strokeWidth="4" strokeLinecap="round" />
                  </g>
                ))}
              </g>
            </g>
          </g>
          <path d="M96 98l104 62 104-62v95q0 12-12 12H108q-12 0-12-12Z" fill="url(#budget-fold)" />
          <path d="M96 98l104 62-101 41q-3-3-3-8Z" fill="var(--envelope-ink)" opacity=".14" />
          <path d="M96 98l104 62 104-62" stroke="var(--envelope-edge)" opacity=".48" />
          <path d="M98 199l92-55q10-6 20 0l92 55q-3 6-10 6H108q-7 0-10-6Z" fill="url(#budget-front)" />
          <path d="M98 199l92-55q10-6 20 0l92 55" stroke="var(--envelope-edge)" opacity=".56" />
          <g className="budget-seal">
            <circle cx="200" cy="160" r="26" fill="var(--envelope-shade)" opacity=".26" />
            <circle cx="200" cy="156" r="26" fill="url(#budget-coin)" stroke="var(--envelope-gold)" />
            <circle cx="200" cy="156" r="22" stroke="var(--envelope-copper)" />
            <circle cx="200" cy="156" r="21" stroke="var(--envelope-sheet)" strokeOpacity=".64" />
            <path transform="translate(186 146) scale(.138)" fill="var(--envelope-ink)" fillRule="evenodd"
              d="M76.176 0 L0 76.172 L70.84 146.999 L98.37 119.471 L53.505 74.608 L96.417 31.698 L143.822 79.102 L104.593 118.332 L133.272 147 L202.819 77.466 L125.35 0 Z M77.561 2.273 L86.915 2.273 L153.753 69.111 L146.103 76.761 L77.561 8.881 Z" />
            <g clipPath="url(#budget-seal-face)">
              <path className="budget-glint" d="M176 126h12l-28 60h-12Zm17 0h4l-28 60h-4Z" fill="var(--envelope-edge)" />
            </g>
          </g>
        </g>
      </g>
    </svg>
  );
}
