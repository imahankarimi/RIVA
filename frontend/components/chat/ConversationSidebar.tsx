"use client";

import { PendingSignal } from "../../../design-system/FinancialLoading";
import { DesktopLayer } from "@/components/ui/DesktopLayer";
import { Button } from "@/components/ui/Button";
import { Modal } from "@/components/ui/Modal";
import { useEffect, useState } from "react";
import { DURATION, motionDuration } from "@/lib/motion/tokens";
import { AnimatePresence, motion, useReducedMotion } from "framer-motion";
import { MessageSquare, Plus, Trash2, X } from "lucide-react";
import { useI18n } from "@/lib/i18n";
import { cn } from "@/lib/utils";

interface HistoryEntry {
  id: string;
  title: string;
  updatedAt: string;
}

interface Groups {
  today: HistoryEntry[];
  yesterday: HistoryEntry[];
  previous7Days: HistoryEntry[];
  older: HistoryEntry[];
}

export function ConversationSidebar({
  grouped,
  historyStatus,
  retry,
  activeId,
  onSelect,
  onNew,
  onRemove,
  isOpen,
  onToggle,
}: {
  grouped: Groups;
  historyStatus: "loading" | "ready" | "error";
  retry: () => void;
  activeId: string | null;
  onSelect: (id: string) => void;
  onNew: () => void;
  onRemove: (id: string) => Promise<boolean>;
  isOpen: boolean;
  onToggle: () => void;
}) {
  const { t } = useI18n();
  const reduced = useReducedMotion();
  const [compact, setCompact] = useState(false);
  const [pending, setPending] = useState<HistoryEntry>();
  const [deleting, setDeleting] = useState(false);
  const [failed, setFailed] = useState(false);
  useEffect(() => {
    const mobile = matchMedia("(max-width:1023px)");
    const sync = () => setCompact(mobile.matches);
    sync();
    mobile.addEventListener("change", sync);
    return () => mobile.removeEventListener("change", sync);
  }, []);
  const cancel = () => {
    if (!deleting) setPending(undefined);
  };
  const confirmation = pending && (
    <>
      <p className="text-sm">{t("assistant.deleteHistoryConfirm")}</p>
      <div className="dm-record">
        <bdi>{pending.title}</bdi>
      </div>
      {failed && (
        <p role="alert" className="text-fin-expense">
          {t("common.retry")}
        </p>
      )}
      <div className="dm-actions">
        <Button
          autoFocus
          data-initial-focus
          variant="outline"
          onClick={cancel}
          disabled={deleting}
        >
          {t("common.cancel")}
        </Button>
        <Button
          variant="danger"
          disabled={deleting}
          onClick={async () => {
            setDeleting(true);
            const removed = await onRemove(pending.id);
            setDeleting(false);
            if (removed) setPending(undefined);
            else setFailed(true);
          }}
        >
          {deleting ? t("common.loading") : t("assistant.historyDelete")}
        </Button>
      </div>
    </>
  );

  const sections: Array<[keyof Groups, string]> = [
    ["today", t("assistant.historyToday")],
    ["yesterday", t("assistant.historyYesterday")],
    ["previous7Days", t("assistant.historyPrevious7Days")],
    ["older", t("assistant.historyOlder")],
  ];

  const isEmpty = sections.every(([key]) => grouped[key].length === 0);

  const content = (
    <div className="m-2 flex h-[calc(100dvh-1rem)] w-auto flex-col overflow-hidden rounded-xl bg-sidebar text-sidebar-foreground shadow-subtle ring-1 ring-line/70">
      {/* New Chat Button */}
      <div className="flex shrink-0 items-center justify-between gap-2 border-b border-line p-3">
        <h2 className="text-riva-label font-semibold text-ink">
          {t("assistant.history")}
        </h2>
        <button
          type="button"
          aria-label={t("common.close")}
          className="grid size-11 shrink-0 place-items-center rounded-md lg:hidden"
          onClick={onToggle}
        >
          <X size={18} />
        </button>
      </div>
      <div className="shrink-0 px-3 py-2">
        <motion.button
          whileHover={reduced ? undefined : { scale: 1.02 }}
          whileTap={reduced ? undefined : { scale: 0.98 }}
          onClick={() => {
            onNew();
            if (window.innerWidth < 1024) onToggle();
          }}
          className="flex w-full items-center justify-center gap-2 rounded-lg border border-line bg-paper px-4 py-2.5 text-[13px] font-medium text-ink shadow-subtle transition-all hover:bg-surface hover:shadow-card"
        >
          <Plus size={16} strokeWidth={2.5} />
          {t("assistant.newChat")}
        </motion.button>
      </div>

      {/* Conversation List */}
      <div className="flex-1 overflow-y-auto px-2 py-3">
        {isEmpty && historyStatus === "loading" ? (
          <PendingSignal label={t("common.loading")} />
        ) : isEmpty && historyStatus === "error" ? (
          <button
            type="button"
            className="p-3 text-sm text-ink"
            onClick={retry}
          >
            {t("assistant.historyError")} · {t("common.retry")}
          </button>
        ) : isEmpty ? (
          <div className="flex flex-col items-center justify-center gap-2 py-12 text-center">
            <span className="flex h-10 w-10 items-center justify-center rounded-xl bg-surfaceMuted text-ink-faint">
              <MessageSquare size={18} strokeWidth={1.8} />
            </span>
            <p className="max-w-[200px] text-[12px] leading-relaxed text-ink-faint">
              {t("assistant.historyEmpty")}
            </p>
          </div>
        ) : (
          sections.map(([key, label]) =>
            grouped[key].length === 0 ? null : (
              <div key={key} className="mb-4">
                <p className="mb-1.5 px-2 text-[11px] font-semibold uppercase tracking-wide text-ink-faint">
                  {label}
                </p>
                <ul className="flex flex-col gap-0.5">
                  <AnimatePresence initial={false}>
                    {grouped[key].map((conv) => (
                      <motion.li
                        key={conv.id}
                        layout={!reduced}
                        initial={reduced ? false : { opacity: 0, y: -4 }}
                        animate={{ opacity: 1, y: 0 }}
                        exit={{ opacity: 0, scale: 0.95 }}
                        transition={{
                          duration: motionDuration(DURATION.fast, reduced),
                        }}
                        className="group relative"
                      >
                        <button
                          onClick={() => {
                            onSelect(conv.id);
                            if (window.innerWidth < 1024) onToggle();
                          }}
                          aria-current={
                            conv.id === activeId ? "true" : undefined
                          }
                          className={cn(
                            "flex w-full items-center gap-2.5 rounded-lg px-3 py-2.5 pe-10 text-start text-[13px] transition-colors",
                            conv.id === activeId
                              ? "bg-signal-50 font-medium text-signal-700"
                              : "text-ink-soft hover:bg-surfaceMuted hover:text-ink",
                          )}
                        >
                          <MessageSquare
                            size={14}
                            className={cn(
                              "shrink-0",
                              conv.id === activeId
                                ? "text-signal-600"
                                : "text-ink-faint",
                            )}
                          />
                          <span className="line-clamp-1 flex-1">
                            {conv.title}
                          </span>
                        </button>
                        <button
                          onClick={(e) => {
                            e.stopPropagation();
                            setFailed(false);
                            setPending(conv);
                          }}
                          aria-label={t("assistant.historyDelete")}
                          className="absolute end-0 top-1/2 flex h-11 w-11 -translate-y-1/2 items-center justify-center rounded-md text-ink-faint opacity-100 transition-opacity lg:opacity-0 hover:bg-rose-100 hover:text-rose-700 focus-visible:opacity-100 group-hover:opacity-100"
                        >
                          <Trash2 size={13} />
                        </button>
                      </motion.li>
                    ))}
                  </AnimatePresence>
                </ul>
              </div>
            ),
          )
        )}
      </div>
    </div>
  );
  if (compact)
    return (
      <DesktopLayer
        drawer
        open={isOpen || !!pending}
        title={t(pending ? "assistant.historyDelete" : "assistant.history")}
        className="dm-navigation"
        onClose={pending ? cancel : onToggle}
      >
        <div id="assistant-history">
          {pending ? (
            <div className="dm-content">
              <h2 className="mb-4 font-semibold">
                {t("assistant.historyDelete")}
              </h2>
              {confirmation}
            </div>
          ) : (
            content
          )}
        </div>
      </DesktopLayer>
    );
  return (
    <>
      <aside
        id="assistant-history"
        aria-label={t("assistant.history")}
        className="hidden w-[280px] shrink-0 flex-col overflow-hidden bg-paper lg:flex"
      >
        {content}
      </aside>
      <Modal
        title={t("assistant.historyDelete")}
        open={!!pending}
        onClose={cancel}
        icon={Trash2}
        destructive
        maxWidthClassName="max-w-sm"
      >
        {confirmation}
      </Modal>
    </>
  );
}
