import { forwardRef, useId } from "react";
import type { LucideProps } from "lucide-react";

/** RIVA AI's four-arm intelligence mark. Each instance owns its SVG paint IDs. */
export const RivaAiIcon = forwardRef<SVGSVGElement, LucideProps>(
  function RivaAiIcon({ size = 24, className, ...props }, ref) {
    const gradient = useId();

    return (
      <svg
        ref={ref}
        width={size}
        height={size}
        viewBox="0 0 24 24"
        aria-hidden="true"
        focusable="false"
        {...props}
        className={["riva-ai-icon", className].filter(Boolean).join(" ")}
      >
        <defs>
          <linearGradient id={gradient} x1="2" y1="14" x2="21" y2="10" gradientUnits="userSpaceOnUse">
            <stop stopColor="rgb(var(--c-brand-electric-blue))" />
            <stop offset="0.52" stopColor="rgb(var(--c-brand-bright-cyan))" />
            <stop offset="0.94" stopColor="rgb(var(--c-brand-vibrant-orange))" />
          </linearGradient>
        </defs>
        <path
          fill={`url(#${gradient})`}
          stroke="none"
          d="M13.5 1.1c.6-.3 1.2.1 1.2.8-.1 5.2 2.5 8 7.9 8.6.7.1.9 1 .2 1.4-5.1 2.1-9 4.7-10.7 10.5-.2.7-1.2.8-1.4 0C9.6 17 6.7 14.4 1.6 13.8c-.7-.1-.9-1-.2-1.4C7 9.9 10.4 6.6 12.5 2c.2-.5.5-.7 1-.9Z"
        />
        <path
          fill="rgb(var(--c-brand-midnight-navy) / 0.18)"
          stroke="none"
          d="M13.5 1.1C11 7.5 9.8 10.1 8.3 12.7c2.7-1.2 5.1-1.7 7.6-1.8-2.2-2.5-2.7-5.6-1.2-9-.1-.7-.6-1.1-1.2-.8Z"
        />
      </svg>
    );
  }
);
