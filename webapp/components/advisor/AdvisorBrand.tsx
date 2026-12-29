import Image from "next/image";
import { AnimatePresence, motion, useReducedMotion } from "framer-motion";
import { DURATION } from "@/lib/motion/tokens";

// Both paths come directly from Module. Size them separately at display time.
function BrandPart({ asset, width }: { asset: string; width: number }) {
  return (
    <span className="relative shrink-0" style={{ width, height: 36 }}>
      {["", "-dark"].map((theme) => (
        <Image
          key={theme}
          src={`/brand/${asset}${theme}.svg`}
          alt=""
          fill
          priority
          sizes={`${width}px`}
          className={
            theme
              ? "hidden object-contain dark:block"
              : "object-contain dark:hidden"
          }
        />
      ))}
    </span>
  );
}

export function AdvisorBrand({ compact }: { compact: boolean }) {
  const reduced = useReducedMotion();
  const rest = { opacity: 0 };
  return (
    <AnimatePresence mode="wait" initial={false}>
      <motion.span
        key={compact ? "mark" : "module"}
        initial={rest}
        animate={{ opacity: 1 }}
        exit={rest}
        transition={{ duration: reduced ? 0 : DURATION.fast }}
        className="flex shrink-0 items-center gap-[9px]"
      >
        <BrandPart asset="riva-mark" width={36} />
        {!compact && <BrandPart asset="advisor-module/Wordmark" width={90} />}
      </motion.span>
    </AnimatePresence>
  );
}
