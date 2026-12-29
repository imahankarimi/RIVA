import type { SVGProps } from "react";

export function AdvisorMark({ size = 22, className }: SVGProps<SVGSVGElement> & { size?: number }) {
  return (
    <svg aria-hidden="true" width={size} height={size} viewBox="0 0 24 24" className={className}>
      <path d="M14 2.7A9.5 9.5 0 0 0 2.7 14M10 21.3A9.5 9.5 0 0 0 21.3 10" fill="none" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" />
      <g className="advisor-needle">
        <path d="M22 2 15 15 2 22 9 9Z" fill="currentColor" />
        <path d="M22 2 12 12 9 9Z" fill="white" opacity=".6" />
        <path d="M22 2 15 15 12 12Z" fill="#2875ec" />
        <path d="M2 22 12 12 15 15Z" fill="#129e97" />
      </g>
    </svg>
  );
}
