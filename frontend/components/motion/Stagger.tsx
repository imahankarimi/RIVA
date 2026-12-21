"use client";

import { motion, type MotionStyle, type HTMLMotionProps } from "framer-motion";

type Tag = "div" | "ul" | "li" | "section";

interface StaggerContainerProps extends HTMLMotionProps<"div"> {
  staggerMs?: number;
  as?: Tag;
}

/** Parent for a group of StaggerItems — stat cards, transaction rows, report cards. */
export function StaggerContainer({
  staggerMs = 0.025,
  as = "div",
  children,
  ...props
}: StaggerContainerProps) {
  const MotionTag = motion[as] as typeof motion.div;

  return (
    <MotionTag
      style={{ "--step": `${Math.min(staggerMs, 0.03)}s` } as MotionStyle}
      {...props}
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