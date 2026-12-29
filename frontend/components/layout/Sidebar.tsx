"use client";

import { SidebarFrame } from "./SidebarFrame";
import Image from "next/image";
import Link from "next/link";
import { motion, AnimatePresence } from "framer-motion";
import { AccountControls } from "./AccountControls";
import { SidebarNavLinks } from "./SidebarNavLinks";
import { QuickActions } from "./QuickActions";
import { useSidebar } from "./SidebarContext";
import { cn } from "@/lib/utils";

export function Sidebar() {
  const { setHovered, displayedCollapsed } = useSidebar();
  return (
    <SidebarFrame
      compact={displayedCollapsed}
      railClassName="hidden lg:flex"
      onMouseEnter={() => setHovered(true)}
      onMouseLeave={() => setHovered(false)}
    >
      {/* RIVA brand */}
      <div
        className={cn(
          "flex h-16 shrink-0 items-center px-5",
          displayedCollapsed && "justify-center px-0",
        )}
      >
        <Link
          href="/overview"
          aria-label="RIVA"
          className="flex shrink-0 items-center"
        >
          <AnimatePresence mode="wait" initial={false}>
            {displayedCollapsed ? (
              <motion.div
                key="riva-mark"
                initial={{ opacity: 0, scale: 0.92 }}
                animate={{ opacity: 1, scale: 1 }}
                exit={{ opacity: 0, scale: 0.92 }}
                transition={{ duration: 0.15 }}
                className="relative h-9 w-9"
              >
                {/* Light mode */}
                <Image
                  src="/brand/riva-mark.svg"
                  alt="RIVA"
                  fill
                  priority
                  sizes="36px"
                  className="object-contain dark:hidden"
                />

                {/* Dark mode */}
                <Image
                  src="/brand/riva-mark-dark.svg"
                  alt="RIVA"
                  fill
                  priority
                  sizes="36px"
                  className="hidden object-contain dark:block"
                />
              </motion.div>
            ) : (
              <motion.div
                key="riva-logo"
                initial={{ opacity: 0, x: -4 }}
                animate={{ opacity: 1, x: 0 }}
                exit={{ opacity: 0, x: -4 }}
                transition={{ duration: 0.15 }}
                className="relative h-9 w-[108px]"
              >
                {/* Light mode */}
                <Image
                  src="/brand/riva-logo.svg"
                  alt="RIVA"
                  fill
                  priority
                  sizes="108px"
                  className="object-contain object-left dark:hidden"
                />

                {/* Dark mode */}
                <Image
                  src="/brand/riva-logo-dark.svg"
                  alt="RIVA"
                  fill
                  priority
                  sizes="108px"
                  className="hidden object-contain object-left dark:block"
                />
              </motion.div>
            )}
          </AnimatePresence>
        </Link>
      </div>

      <SidebarNavLinks collapsed={displayedCollapsed} />

      <div className="mt-auto shrink-0 border-t border-line-soft pt-2">
        <QuickActions collapsed={displayedCollapsed} />
      </div>

      <AccountControls sidebar compact={displayedCollapsed} />
    </SidebarFrame>
  );
}
