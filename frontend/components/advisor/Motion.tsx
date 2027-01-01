import { AnimatePresence, motion, useReducedMotion } from "framer-motion";
import {
  useLayoutEffect,
  useState,
  useRef,
  type ReactNode,
  type RefObject,
} from "react";
import { CheckCircle2, X } from "lucide-react";
import { useI18n } from "@/lib/i18n";
import { DURATION, EASE_OUT } from "@/lib/motion/tokens";

// Reveal once, including sections below the fold. Content stays usable before
// observation and when the browser doesn't support IntersectionObserver.
export function useSectionMotion(
  view: RefObject<HTMLElement>,
  page: number,
  tab: string,
) {
  useLayoutEffect(() => {
    const root = view.current;
    if (
      !root ||
      !window.IntersectionObserver ||
      matchMedia("(prefers-reduced-motion: reduce)").matches
    )
      return;
    const observer = new IntersectionObserver(
      (entries) => {
        for (const entry of entries) {
          if (!entry.isIntersecting) continue;
          entry.target.setAttribute("data-revealed", "");
          observer.unobserve(entry.target);
        }
      },
      { root, rootMargin: "0px 0px 20px" },
    );
    root
      .querySelectorAll("article section:not([data-revealed])")
      .forEach((el) => observer.observe(el));
    return () => observer.disconnect();
  }, [view, page, tab]);
}

// Swap the actual formatted result; never count through fictitious amounts.
export function Reading({ children }: { children: string }) {
  return (
    <span key={children} className="reading">
      {children}
    </span>
  );
}

export function Notice({ message }: { message: string }) {
  const reduced = useReducedMotion();
  return (
    <AnimatePresence>
      {message && (
        <motion.div
          key={message}
          className="notice"
          role="status"
          initial={{ opacity: 0, y: 8 }}
          animate={{ opacity: 1, y: 0 }}
          exit={{ opacity: 0, y: 4 }}
          transition={{ duration: reduced ? 0 : DURATION.fast, ease: EASE_OUT }}
        >
          <CheckCircle2 size={17} />
          {message}
        </motion.div>
      )}
    </AnimatePresence>
  );
}

export function Drawer({
  title,
  detail,
  close,
  children,
  notice,
}: {
  title: string;
  detail: number;
  close: () => void;
  children: ReactNode;
  notice: string;
}) {
  const { t, dir } = useI18n();
  const label = title === "Goal" ? t("overlay.goal") : title === "New goal" ? t("planning.newGoal") : title === "Create action plan" ? t("overlay.builder") : title;
  const ref = useRef<HTMLDialogElement>(null);
  // Native close releases focus and the top layer immediately. Retain the
  // outgoing content only for the browser's discrete display transition.
  const last = useRef<ReactNode>(null);
  const [retained, keep] = useState(false);
  const body = title ? (
    <div key={title + detail} className="drawer-body">
      <div className="between" dir={dir}>
        <h2>{label}</h2>
        <button aria-label={t("common.close")} onClick={close}>
          <X />
        </button>
      </div>
      {children}
      <Notice message={notice} />
    </div>
  ) : null;
  useLayoutEffect(() => {
    if (body) last.current = body;
  });
  useLayoutEffect(() => {
    const el = ref.current!;
    if (!title) {
      if (!el.open) return;
      el.close();
      const effects = el.getAnimations();
      if (!effects.length) {
        last.current = null;
        keep(false);
        return;
      }
      let active = true;
      Promise.allSettled(effects.map((effect) => effect.finished)).then(() => {
        if (active) {
          last.current = null;
          keep(false);
        }
      });
      return () => {
        active = false;
      };
    }
    keep(true);
    if (!el.open) el.showModal();
    el.scrollTop = 0;
    el.querySelector<HTMLElement>(".drawer-body > .between button")?.focus({ preventScroll: true });
  }, [title, detail]);
  return (
    <dialog
      ref={ref}
      aria-label={label}
      onCancel={(e) => {
        e.preventDefault();
        close();
      }}
      onClick={(e) => {
        if (e.target === ref.current) close();
      }}
    >
      {body || (retained ? last.current : null)}
    </dialog>
  );
}
