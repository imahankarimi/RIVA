// Decorative linework inspired by the engraving on banknotes.
export function AccountSeal({ seed, className = "ledger-seal" }: { seed: number; className?: string }) {
  return <svg className={className} viewBox="-100 -100 200 200" aria-hidden="true">
    {Array.from({length: 40}, (_, i) => <ellipse key={i} cx={14 + seed % 16} rx="68"
      ry={21 + seed % 24} transform={`rotate(${i * 9})`} />)}
  </svg>;
}
