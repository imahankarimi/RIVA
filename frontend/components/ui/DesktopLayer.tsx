"use client";

import { useLayoutEffect, useRef, type ReactNode } from "react";
import {
  AnimatePresence,
  motion,
  useIsPresent,
  useReducedMotion,
} from "framer-motion";
import {
  DURATION,
  EASE_OUT,
  SPRING_SOFT,
  centeredDialogMotion,
} from "@/lib/motion/tokens";
import { useI18n } from "@/lib/i18n";
import "./desktop-layer.css";

type Props = {
  open: boolean;
  onClose?: () => void;
  title: string;
  children: ReactNode;
  className: string;
  drawer?: boolean;
};

function Surface({ onClose, title, children, className, drawer }: Props) {
  const ref = useRef<HTMLDialogElement>(null);
  const reduced = useReducedMotion();
  const present = useIsPresent();
  const { dir } = useI18n();
  const travel = dir === "rtl" ? "100%" : "-100%";
  useLayoutEffect(() => {
    const node = ref.current!;
    const trigger = document.activeElement;
    node.showModal();
    node
      .querySelector<HTMLElement>("[data-initial-focus]")
      ?.focus({ preventScroll: true });
    // Anchor expansion to the opener without moving focus or reflowing the page.
    if (
      !drawer &&
      trigger instanceof HTMLElement &&
      trigger !== document.body
    ) {
      const box = trigger.getBoundingClientRect();
      node.style.transformOrigin =
        box.x +
        box.width / 2 -
        node.offsetLeft +
        "px " +
        (box.y + box.height / 2 - node.offsetTop) +
        "px";
    }
    return () => node.close();
  }, [drawer]);

  const movement =
    drawer && !reduced
      ? {
          initial: { x: travel },
          animate: { x: 0 },
          transition: SPRING_SOFT,
          exit: {
            x: travel,
            transition: { duration: DURATION.base, ease: EASE_OUT },
          },
        }
      : centeredDialogMotion(reduced);
  return (
    <motion.dialog
      ref={ref}
      {...movement}
      dir={dir}
      aria-label={title}
      data-leaving={!present}
      onAnimationComplete={() => {
        if (!present) ref.current?.close();
      }}
      className={"desktop-layer " + className}
      onCancel={(event) => {
        event.preventDefault();
        if (present) onClose?.();
      }}
      onClick={(event) => {
        if (event.target !== event.currentTarget || !present) return;
        const box = event.currentTarget.getBoundingClientRect();
        if (
          event.clientX < box.left ||
          event.clientX > box.right ||
          event.clientY < box.top ||
          event.clientY > box.bottom
        )
          onClose?.();
      }}
    >
      {/* A control's own exit (e.g. rolling digits) must never retain the top layer. */}
      <AnimatePresence initial={false}>
        <>{children}</>
      </AnimatePresence>
    </motion.dialog>
  );
}

export function DesktopLayer(props: Props) {
  return (
    <AnimatePresence>{props.open && <Surface {...props} />}</AnimatePresence>
  );
}
