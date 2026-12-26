"use client";

import { motion, type MotionStyle, type HTMLMotionProps } from "framer-motion";

import { STAGGER_SECONDS } from "@/lib/motion/tokens";

type Tag = "div" | "ul" | "li" | "section";

interface StaggerContainerProps extends HTMLMotionProps<"div"> {
  staggerMs?: number;
  as?: Tag;
}

/** Parent for a group of StaggerItems — stat cards, transaction rows, report cards. */
export function StaggerContainer({
  staggerMs = STAGGER_SECONDS,
  as = "div",
  children,
  ...props
}: StaggerContainerProps) {
  const MotionTag = motion[as] as typeof motion.div;

  return (
    <MotionTag
      {...props}
      style={{ "--step": `${Math.max(0, Math.min(staggerMs, STAGGER_SECONDS * 1.5))}s`, ...props.style } as MotionStyle}
    >
      {children}
    </MotionTag>
  );
}

interface StaggerItemProps extends HTMLMotionProps<"div"> {
  as?: Tag;
}

export function StaggerItem({
  as = "div",
  className,
  children,
  ...props
}: StaggerItemProps) {
  const MotionTag = motion[as] as typeof motion.div;

  return (
    <MotionTag
      className={`riva-row ${className ?? ""}`}
      {...props}
    >
      {children}
    </MotionTag>
  );
}