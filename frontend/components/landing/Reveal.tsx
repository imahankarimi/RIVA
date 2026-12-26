"use client";

import { DURATION, EASE_REVEAL } from "@/lib/motion/tokens";

import { motion, useReducedMotion } from "framer-motion";
import type { ReactNode } from "react";

import { cn } from "@/lib/utils";

/**
 * Scroll reveal for the public landing page.
 *
 * Kept deliberately small: a 16–20px rise and a fade, once, at the shared
 * `--ease-riva` curve. When the visitor asks for reduced motion the wrapper
 * becomes a plain div, so nothing is hidden or delayed.
 */
export function Reveal({
  children,
  className,
  delay = 0,
  y = 18,
}: {
  children: ReactNode;
  className?: string;
  delay?: number;
  y?: number;
}) {
  const reduceMotion = useReducedMotion();

  if (reduceMotion) {
    return <div className={className}>{children}</div>;
  }

  return (
    <motion.div
      className={cn(className)}
      initial={{ opacity: 0, y }}
      whileInView={{ opacity: 1, y: 0 }}
      viewport={{ once: true, margin: "-72px" }}
      transition={{ duration: DURATION.reveal, ease: EASE_REVEAL, delay }}
    >
      {children}
    </motion.div>
  );
}
