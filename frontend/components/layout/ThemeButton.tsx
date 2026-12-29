"use client";
import { AnimatePresence, motion } from "framer-motion";
import { Sun, Moon } from "lucide-react";
import { useI18n } from "@/lib/i18n";
import { DURATION, EASE_OUT } from "@/lib/motion/tokens";
import { useTheme } from "@/lib/theme/ThemeProvider";

export function ThemeButton() {
  const { t } = useI18n();
  const { resolved, toggle } = useTheme();
  return (
    <button
      onClick={toggle}
      className="riva-theme-button flex h-9 w-9 shrink-0 items-center justify-center rounded-md text-ink-soft transition-colors duration-150 hover:bg-surfaceMuted"
      aria-label={
        resolved === "dark"
          ? t("common.switchToLight")
          : t("common.switchToDark")
      }
    >
      <AnimatePresence mode="wait" initial={false}>
        <motion.span
          key={resolved}
          initial={{ opacity: 0, rotate: -90, scale: 0.6 }}
          animate={{ opacity: 1, rotate: 0, scale: 1 }}
          exit={{ opacity: 0, rotate: 90, scale: 0.6 }}
          transition={{ duration: DURATION.fast, ease: EASE_OUT }}
          className="flex"
        >
          {resolved === "dark" ? <Sun size={16} /> : <Moon size={16} />}
        </motion.span>
      </AnimatePresence>
    </button>
  );
}
