"use client";

import { motion, useReducedMotion, type HTMLMotionProps } from "framer-motion";
import { hoverLift, hoverScaleSmall } from "@/lib/motion/tokens";

interface HoverScaleProps extends HTMLMotionProps<"div"> {
  /** Slightly stronger lift for large surfaces like dashboard cards. */
  lift?: boolean;
}

/**
 * Wrap any interactive block (card, row, tile) to get the subtle
 * "zoom in on hover" feel used throughout the app. Scale amounts are
 * intentionally small (1.01–1.02) — see lib/motion/tokens.ts.
 */
export function HoverScale({ lift, children, ...props }: HoverScaleProps) {
  const reduced = useReducedMotion();
  return (
    <motion.div
      initial="rest"
      whileHover={reduced ? undefined : "hover"}
      whileTap={reduced ? undefined : "tap"}
      animate="rest"
      variants={lift ? hoverLift : hoverScaleSmall}
      {...props}
    >
      {children}
    </motion.div>
  );
}
