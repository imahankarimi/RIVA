"use client";

import { motion, useReducedMotion } from "framer-motion";
import { SPRING_SOFT } from "@/lib/motion/tokens";

type Props = React.HTMLAttributes<HTMLDivElement> & {
  compact: boolean;
  railClassName?: string;
};

export function SidebarFrame({ compact, railClassName = "", id, "aria-label": label, ...panel }: Props) {
  const reduced = useReducedMotion();
  return (
    <motion.aside
      id={id}
      aria-label={label}
      initial={false}
      animate={{ width: compact ? 76 : 248 }}
      transition={reduced ? { duration: 0 } : SPRING_SOFT}
      className={`relative h-full shrink-0 flex-col overflow-hidden ${railClassName}`}
    >
      <div
        {...panel}
        className="m-2 flex min-h-0 flex-1 flex-col overflow-hidden rounded-xl bg-sidebar text-sidebar-foreground shadow-subtle ring-1 ring-line/70"
      />
    </motion.aside>
  );
}
