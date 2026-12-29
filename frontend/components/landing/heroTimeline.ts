// The sticky interval is measured, not inferred from the next section.
// No previous sample or input direction participates in the scroll pose.
function ease(value: number) {
  const x = Math.max(0, Math.min(1, value));
  return x * x * (3 - 2 * x);
}

// Entrance runs from the last frame of the explosion back to its first.
// The page clock never drives the outward journey.
export function burstAmount(progress: number) {
  return ease((progress - .25) / .7);
}

export function heroPose(hero: HTMLElement) {
  const distance = Math.max(0, -hero.getBoundingClientRect().top);
  const runway = Math.max(1, hero.offsetHeight - innerHeight);
  const progress = Math.min(1, distance / runway);
  const copy = distance / (.9 * innerHeight);
  return {
    progress,
    scatter: burstAmount(progress),
    // Only after the last outward frame, gather the field above the next title.
    gather: ease((distance - runway * .95) / (.52 * innerHeight)),
    // The remaining particles travel out with the sticky panel.
    leave: Math.max(0, distance - runway),
    lift: ease(copy),
    copyFade: ease(copy * 1.25),
  };
}
