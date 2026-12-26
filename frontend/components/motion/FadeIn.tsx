"use client";

import { motion, useReducedMotion, type HTMLMotionProps } from "framer-motion";
import { fadeUp, DURATION, EASE_REVEAL } from "@/lib/motion/tokens";

interface FadeInProps extends Omit<HTMLMotionProps<"div">, "initial" | "animate" | "variants"> {
  delay?: number;
}

/** Fades + rises content into place. Use for panels, sections, one-off blocks. */
export function FadeIn({ delay = 0, children, ...props }: FadeInProps) {
  const reduced = useReducedMotion();
  return (
    <motion.div
      variants={fadeUp}
      initial={reduced ? false : "hidden"}
      animate="show"
      transition={{ duration: DURATION.entrance, ease: EASE_REVEAL, delay }}
      {...props}
    >
      {children}
    </motion.div>
  );
}
