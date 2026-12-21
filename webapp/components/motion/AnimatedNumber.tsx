"use client";

// Show the exact formatted amount on the first frame and on every update.
export function AnimatedNumber({ value, format, className }: {
  value: number;
  format: (value: number) => string;
  className?: string;
}) {
  const amount = format(value);
  return <span className={className}><span key={amount} className="riva-value">{amount}</span></span>;
}
