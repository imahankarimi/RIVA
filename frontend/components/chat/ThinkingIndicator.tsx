import { motion, useReducedMotion } from "framer-motion";
import { useI18n } from "@/lib/i18n";

export function ThinkingIndicator({ label }: { label?: string }) {
  const reduced = useReducedMotion();
  const { t } = useI18n();

  return (
    <motion.div
      role="status"
      initial={reduced ? false : { opacity: 0, y: 4 }}
      animate={{ opacity: 1, y: 0 }}
      exit={{ opacity: 0, y: -8 }}
      className="flex items-center gap-3"
    >
      <div className="flex items-center gap-1.5">
        <motion.span
          animate={reduced ? { opacity: 1 } : { scale: [1, 1.2, 1], opacity: [0.4, 1, 0.4] }}
          transition={{ repeat: Infinity, duration: 1.2, delay: 0 }}
          className="h-2 w-2 rounded-full bg-advisor-insight-fill"
        />
        <motion.span
          animate={reduced ? { opacity: 1 } : { scale: [1, 1.2, 1], opacity: [0.4, 1, 0.4] }}
          transition={{ repeat: Infinity, duration: 1.2, delay: 0.2 }}
          className="h-2 w-2 rounded-full bg-advisor-insight-fill"
        />
        <motion.span
          animate={reduced ? { opacity: 1 } : { scale: [1, 1.2, 1], opacity: [0.4, 1, 0.4] }}
          transition={{ repeat: Infinity, duration: 1.2, delay: 0.4 }}
          className="h-2 w-2 rounded-full bg-advisor-insight-fill"
        />
      </div>
      <span className="text-[14px] text-ink-soft">{label ?? t("assistant.thinking")}</span>
    </motion.div>
  );
}
