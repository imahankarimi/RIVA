"use client";

import { useCallback, useRef } from "react";
import { motion, useReducedMotion } from "framer-motion";
import { X } from "lucide-react";
import { useI18n } from "@/lib/i18n";
import { nativeDialogMotion } from "@/lib/motion/tokens";

export function Modal({
  open, onClose, title, children, maxWidthClassName = "max-w-lg",
}: {
  open: boolean;
  onClose: () => void;
  title: string;
  children: React.ReactNode;
  maxWidthClassName?: string;
}) {
  const { t } = useI18n();
  const reduced = useReducedMotion();
  const dialog = useRef<HTMLDialogElement | null>(null);

  // Close while the element is still attached so the browser can restore
  // focus. Passive effect cleanup runs after React has removed the dialog.
  const attach = useCallback((node: HTMLDialogElement | null) => {
    dialog.current?.close();
    dialog.current = node;
    node?.showModal();
  }, []);

  if (!open) return null;
  return (
    <dialog
      ref={attach}
      aria-label={title}
      onCancel={event => { event.preventDefault(); onClose(); }}
      onClick={event => { if (event.target === event.currentTarget) onClose(); }}
      className={`m-auto w-[calc(100%-2rem)] ${maxWidthClassName} overflow-visible bg-transparent p-0 text-ink backdrop:bg-midnight-navy/60`}
    >
      <motion.div
        {...nativeDialogMotion(reduced)}
        className="flex max-h-[85dvh] flex-col overflow-hidden rounded-2xl border border-line bg-surface shadow-raised"
      >
        <div className="flex min-h-14 shrink-0 items-center justify-between gap-3 border-b border-line px-5">
          <h2 className="font-display text-base font-semibold">{title}</h2>
          <button type="button" onClick={onClose} aria-label={t("common.close")}
            className="grid h-11 w-11 shrink-0 place-items-center rounded-xl text-ink-soft hover:bg-surfaceMuted">
            <X size={18} />
          </button>
        </div>
        <div className="min-h-0 overflow-y-auto overscroll-contain p-5">{children}</div>
      </motion.div>
    </dialog>
  );
}
