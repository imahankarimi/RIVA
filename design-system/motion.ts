// Central place for motion timing so every animation in the product
// feels like it belongs to the same system. Keep feedback responsive
// and give larger entrances and data reveals time to settle.

export const EASE_OUT = [0.16, 1, 0.3, 1] as const;
export const EASE_REVEAL = [0.22, 0.61, 0.36, 1] as const;
export const EASE_STANDARD = [0.4, 0, 0.2, 1] as const;

export const DURATION = {
  fast: 0.15,
  base: 0.24,
  moderate: 0.36,
  slow: 0.46,
  entrance: 0.42,
  reveal: 0.7,
  chart: 0.8,
  barChart: 0.6,
  donutChart: 0.68,
  chartPoint: 0.2,
};

export const STAGGER_SECONDS = 0.05;
export const CHART_DURATION_MS = DURATION.chart * 1000;
export const BAR_CHART_DURATION_MS = DURATION.barChart * 1000;
export const DONUT_CHART_DURATION_MS = DURATION.donutChart * 1000;

export const SPRING_SNAPPY = { type: "spring", stiffness: 500, damping: 32 } as const;
export const SPRING_SOFT = { type: "spring", stiffness: 300, damping: 26 } as const;

/** Entrance: fade + rise, the workhorse for cards/messages/panels. */
export const fadeUp = {
  hidden: { opacity: 0, y: 10 },
  show: { opacity: 1, y: 0, transition: { duration: DURATION.entrance, ease: EASE_REVEAL } },
};

/** For lists — pass to a parent `motion.ul`/`motion.div` with `initial`/`animate`. */
export const staggerContainer = (staggerMs = STAGGER_SECONDS, delayMs = 0) => ({
  hidden: {},
  show: {
    transition: { staggerChildren: staggerMs, delayChildren: delayMs },
  },
});

export const staggerItem = {
  hidden: { opacity: 0, y: 8 },
  show: { opacity: 1, y: 0, transition: { duration: DURATION.moderate, ease: EASE_REVEAL } },
};

/** Subtle "alive" hover used on cards — direction-agnostic, safe for RTL. */
export const hoverLift = {
  rest: { scale: 1, y: 0 },
  hover: { scale: 1.015, y: -2, transition: SPRING_SOFT },
  tap: { scale: 0.99 },
};

export const hoverScaleSmall = {
  rest: { scale: 1 },
  hover: { scale: 1.02, transition: SPRING_SOFT },
  tap: { scale: 0.97 },
};

/** Motion gates keep reduced-motion behavior explicit at the component seam.
 * These recipes preserve current desktop centered and mobile native-dialog
 * transitions; they are not a mandate to replace feature-specific choreography. */
export const motionDuration = (duration: number, reduced: boolean | null | undefined) => reduced ? 0 : duration;

export function centeredDialogMotion(reduced: boolean | null | undefined) {
  const instant = Boolean(reduced);
  return {
    initial: instant ? false as const : { opacity: 0, scale: 0.97, y: 8 },
    animate: { opacity: 1, scale: 1, y: 0 },
    exit: { opacity: 0, scale: 0.97, y: 8, transition: { duration: motionDuration(DURATION.base, instant), ease: EASE_REVEAL } },
    transition: { duration: motionDuration(DURATION.slow, instant), ease: EASE_REVEAL },
  };
}

export function nativeDialogMotion(reduced: boolean | null | undefined) {
  return {
    initial: reduced ? false as const : { opacity: 0, y: 8 },
    animate: { opacity: 1, y: 0 },
    transition: { duration: motionDuration(DURATION.base, reduced), ease: EASE_REVEAL },
  };
}
