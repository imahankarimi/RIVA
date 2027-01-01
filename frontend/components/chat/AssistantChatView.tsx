"use client";

import { PendingSignal } from "../../../design-system/FinancialLoading";
import { DURATION, EASE_REVEAL, motionDuration } from "@/lib/motion/tokens";
import { useEffect, useRef, useState } from "react";
import { motion, useReducedMotion } from "framer-motion";
import { ArrowDown, Landmark, Menu } from "lucide-react";
import { RivaAiIcon } from "@/components/ui/RivaAiIcon";
import { ChatMessage } from "@/components/chat/ChatMessage";
import { ChatInput } from "@/components/chat/ChatInput";
import { ChatSuggestions } from "@/components/chat/ChatSuggestions";
import { ThinkingIndicator } from "@/components/chat/ThinkingIndicator";
import { useChat } from "@/lib/hooks/useChat";
import { useI18n } from "@/lib/i18n";
import type { ChatMessage as ChatMessageType } from "@/lib/types";
import "../../../design-system/conversation.css";

export function AssistantChatView({ businessId, businessName, initialMessages, conversationId, onConversationId, scopeStatus, retryScope, selectionKey, onToggleHistory, historyOpen }: {
  businessId: string;
  businessName: string;
  initialMessages: ChatMessageType[];
  conversationId: string | null;
  onConversationId: (id: string) => void;
  scopeStatus: "ready" | "loading" | "error";
  retryScope: () => void;
  selectionKey?: string;
  onToggleHistory?: () => void;
  historyOpen?: boolean;
}) {
  const { t } = useI18n();
  const reduced = useReducedMotion();
  const { historyStatus, retryHistory, messages, aiState, sendMessage, confirmTransaction, cancelTransaction, selectChoice } = useChat(
    businessId, initialMessages, conversationId, onConversationId, selectionKey,
  );
  const scrollRef = useRef<HTMLDivElement>(null);
  const followLatest = useRef(true);
  const [away, setAway] = useState(false);
  function jump(animate = false) {
    followLatest.current = true;
    setAway(false);
    const el = scrollRef.current;
    if (el) el.scrollTo({ top: el.scrollHeight, behavior: animate && !reduced ? "smooth" : "instant" });
  }
  useEffect(() => { followLatest.current = true; setAway(false); }, [selectionKey]);
  useEffect(() => {
    const el = scrollRef.current;
    if (el && followLatest.current) el.scrollTo({ top: el.scrollHeight, behavior: "instant" });
  }, [messages, aiState]);
  const status = scopeStatus !== "ready" ? scopeStatus : historyStatus;
  const busy = aiState !== "idle";
  const send = (value: string) => { if (!busy && status === "ready") { jump(); void sendMessage(value); } };

  return (
    <section className="riva-conversation flex h-full min-h-0 min-w-0 flex-col" aria-label={t("assistant.title")}>
      <header className="flex shrink-0 flex-wrap items-center justify-between gap-3 border-b border-line px-4 py-3 sm:px-6">
        <div className="flex min-w-0 items-center gap-3">
          {onToggleHistory && <button type="button" aria-label={t("assistant.history")} aria-controls="assistant-history" aria-expanded={historyOpen} onClick={onToggleHistory} className="grid size-11 shrink-0 place-items-center rounded-md border border-line lg:hidden"><Menu size={20}/></button>}
          <span className="conversation-mark"><RivaAiIcon size={22} /></span>
          <div className="min-w-0"><p className="text-xs font-medium text-ink-faint">{t("assistant.workspaceLabel")}</p><h1 className="font-display text-riva-page-title text-ink">{t("assistant.title")}</h1></div>
        </div>
        <div className="flex max-w-full items-center gap-2 rounded-md border border-line px-3 py-2 text-start"><Landmark size={15} className="shrink-0 text-ink-soft"/><div className="min-w-0"><p className="text-xs text-ink-faint">{t("assistant.workspaceScope")}</p><p className="truncate text-riva-ui font-semibold text-ink" dir="auto">{businessName}</p></div></div>
      </header>
      <div className="relative min-h-0 flex-1">
        <div ref={scrollRef} className="h-full overflow-y-auto overscroll-contain" onScroll={() => {
          const el = scrollRef.current;
          if (!el) return;
          const atEnd = el.scrollHeight - el.scrollTop - el.clientHeight < 120;
          followLatest.current = atEnd; setAway(!atEnd);
        }}>
          {status !== "ready" ? (
            <div className="grid min-h-full place-items-center p-6">
              {status === "loading" ? <PendingSignal label={t("common.loading")} /> : <div className="space-y-3 text-center" role="alert"><p>{t("assistant.historyError")}</p><button type="button" className="rounded-md border border-line bg-surface px-4 py-3 font-medium" onClick={scopeStatus === "error" ? retryScope : retryHistory}>{t("common.retry")}</button></div>}
            </div>
          ) : !messages.length ? (
            <motion.div initial={reduced ? false : { opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: motionDuration(DURATION.entrance, reduced), ease: EASE_REVEAL }} className="conversation-launch">
              <div>
                <span className="conversation-mark"><RivaAiIcon size={24} /></span>
                <h2 className="mt-4 font-display text-3xl font-semibold leading-tight text-ink sm:text-4xl">{t("assistant.brandLine")}</h2>
                <p className="mt-3 max-w-xl text-riva-body leading-relaxed text-ink-soft">{t("assistant.workspaceIntro")}</p>
              </div>
              <section>
                <h3 className="mb-3 text-riva-label font-semibold text-ink-soft">{t("assistant.suggestionsHeading")}</h3>
                <ChatSuggestions onPick={send} />
              </section>
            </motion.div>
          ) : (
            <div className="flex w-full flex-col gap-4 px-4 py-6 sm:px-6 sm:py-8" role="log" aria-label={t("assistant.title")} aria-relevant="additions">
              {messages.map((message, index) => <ChatMessage key={message.id} latest={index === messages.length - 1} message={message} isSubmitting={busy} onConfirm={() => confirmTransaction(message.id)} onCancel={() => cancelTransaction(message.id)} onChoice={(choice) => selectChoice(message.id, choice, message.action)} />)}
              {busy && <ThinkingIndicator label={aiState === "submitting" ? t("assistant.processing") : undefined} />}
            </div>
          )}
        </div>
        {away && messages.length > 0 && <button type="button" onClick={() => jump(true)} className="conversation-jump rounded-full border border-line bg-surface px-4 py-3 text-riva-ui font-medium shadow-raised"><ArrowDown size={16}/>{t("assistant.jumpLatest")}</button>}
      </div>
      <footer className="shrink-0 border-t border-line bg-paper px-4 py-3 sm:px-6"><div className="w-full"><ChatInput key={selectionKey} onSend={send} disabled={status !== "ready" || busy}/><p className="mt-2 text-center text-xs text-ink-faint">{t("assistant.reviewNote")}</p></div></footer>
    </section>
  );
}
