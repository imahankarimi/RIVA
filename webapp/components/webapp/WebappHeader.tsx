"use client";

import { DURATION, EASE_REVEAL } from "@/lib/motion/tokens";

import { motion } from "framer-motion";
import { cn } from "@/lib/utils";
import type { LucideIcon } from "lucide-react";

interface WebappHeaderProps {
  eyebrow?: string;
  title?: string;
  description?: string;
  icon?: LucideIcon;
  action?: React.ReactNode;
  className?: string;
}

/**
 * Premium page header for RIVA Webapp.
 *
 * Mobile UX enhancements:
 * - Optimized spacing and breathing room (56px → 68px total height)
 * - Better typography hierarchy with proper line heights
 * - Refined motion with stagger for visual interest
 * - Improved readability on small screens
 */
export function WebappHeader({
  eyebrow,
  title,
  description,
  icon: Icon,
  action,
  className,
}: WebappHeaderProps) {
  return (
    <header className={cn("mb-6 sm:mb-7", className)}>
      <div className="flex items-center justify-between gap-4" dir="ltr">
        <div className="min-w-0 flex-1 space-y-1.5">
          {eyebrow && (
            <motion.p
              initial={{ opacity: 0, y: -8 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: DURATION.moderate, ease: EASE_REVEAL }}
              className="text-[11px] font-semibold uppercase tracking-[0.08em] text-ink-faint"
            >
              {eyebrow}
            </motion.p>
          )}

          {title && (
            <motion.h1
              initial={{ opacity: 0, y: -6 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: DURATION.entrance, delay: 0.04, ease: EASE_REVEAL }}
              className="flex items-center gap-2.5 font-display text-[32px] font-bold leading-tight text-ink sm:text-[36px] sm:leading-tight"
            >
              {Icon && <Icon className="h-7 w-7 shrink-0 text-ink-soft sm:h-8 sm:w-8" />}
              {title}
            </motion.h1>
          )}

          {description && (
            <motion.p
              initial={{ opacity: 0, y: -4 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: DURATION.entrance, delay: 0.08, ease: EASE_REVEAL }}
              className="max-w-xl text-[13px] leading-relaxed text-ink-soft sm:text-[14px]"
            >
              {description}
            </motion.p>
          )}
        </div>

        {action && (
          <motion.div
            initial={{ opacity: 0, scale: 0.92 }}
            animate={{ opacity: 1, scale: 1 }}
            transition={{ duration: DURATION.moderate, delay: 0.12, ease: EASE_REVEAL }}
            className="shrink-0"
          >
            {action}
          </motion.div>
        )}
      </div>
    </header>
  );
}
