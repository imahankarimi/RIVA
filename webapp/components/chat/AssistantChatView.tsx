"use client";

import { PendingSignal } from "../../../design-system/FinancialLoading";
import { DURATION, EASE_REVEAL } from "@/lib/motion/tokens";

import { useEffect, useRef } from "react";
import { motion } from "framer-motion";
import { RivaAiIcon } from "@/components/ui/RivaAiIcon";
import { ChatMessage } from "@/components/chat/ChatMessage";
import { ChatInput } from "@/components/chat/ChatInput";
import { ChatSuggestions } from "@/components/chat/ChatSuggestions";
import { ThinkingIndicator } from "@/components/chat/ThinkingIndicator";
import { useChat } from "@/lib/hooks/useChat";
import { useI18n } from "@/lib/i18n";
import type { ChatMessage as ChatMessageType } from "@/lib/types";

const emptyStateStagger = {
  hidden: {},
  show: { transition: { staggerChildren: 0.08, delayChildren: 0.05 } },
};
const emptyStateItem = {
  hidden: { opacity: 0, y: 12 },
  show: { opacity: 1, y: 0, transition: { duration: DURATION.entrance, ease: EASE_REVEAL } },
};

export function AssistantChatView({
  businessId,
  initialMessages,
  conversationId,
  onConversationId,
  selectionKey,
}: {
  businessId: string;
  initialMessages: ChatMessageType[];
  conversationId: string | null;
  onConversationId: (id: string) => void;
  selectionKey?: string;
}) {
  const { t } = useI18n();
  const { historyStatus, retryHistory, messages, aiState, sendMessage, confirmTransaction, cancelTransaction, selectChoice } = useChat(
    businessId,
    initialMessages,
    conversationId,
    onConversationId,
    selectionKey
  );
  const scrollRef = useRef<HTMLDivElement>(null);
  const bottomRef = useRef<HTMLDivElement>(null);

  // Auto-scroll to bottom when messages change
  useEffect(() => {
    bottomRef.current?.scrollIntoView({ behavior: matchMedia("(prefers-reduced-motion: reduce)").matches ? "instant" : "smooth" });
  }, [messages, aiState]);

  return (
    <div className="flex h-full min-h-0 flex-col">
      <header className="flex shrink-0 items-center gap-2.5 border-b border-line px-4 py-3 sm:px-6">
        <RivaAiIcon size={24} />
        <h1 className="font-display text-[17px] font-semibold text-ink">{t("assistant.title")}</h1>
      </header>
      {/* Messages container - ChatGPT style center column */}
      <div ref={scrollRef} className="flex-1 overflow-y-auto overscroll-contain bg-paper">
        {historyStatus !== "ready" ? (
          <div className="grid min-h-full place-items-center p-6">
            {historyStatus === "loading" ? <PendingSignal label={t("common.loading")} /> : (
              <button type="button" className="p-3 text-sm text-ink" onClick={retryHistory}>{t("assistant.historyError")} · {t("common.retry")}</button>
            )}
          </div>
        ) : messages.length === 0 ? (
          // Empty state
          <motion.div
            initial={false}
            animate="show"
            variants={emptyStateStagger}
            className="flex min-h-full flex-col items-center justify-center px-4 py-12 sm:px-6 sm:py-16"
          >
            <div className="mx-auto flex w-full max-w-2xl flex-col items-center gap-6 text-center sm:gap-8">
              {/* Brand mark */}
              <motion.div
                variants={emptyStateItem}
                className="relative flex h-12 w-12 items-center justify-center rounded-2xl bg-midnight-navy text-bright-cyan shadow-subtle sm:h-16 sm:w-16"
              >
                <RivaAiIcon size={24} className="relative sm:hidden" />
                <RivaAiIcon size={32} className="relative hidden sm:block" />
              </motion.div>

              {/* Title and description */}
              <motion.div variants={emptyStateItem} className="flex flex-col items-center gap-2.5 sm:gap-3">
                <h2 className="font-display text-[22px] font-bold leading-tight text-ink sm:text-[26px] md:text-[30px]">
                  {t("preview.assistantTitle")}
                </h2>
                <p className="max-w-md text-[14px] leading-relaxed text-ink-soft sm:text-[15px]">
                  {t("webapp.home.aiBody")}
                </p>
              </motion.div>

              {/* Suggestions */}
              <motion.div variants={emptyStateItem} className="w-full">
                <ChatSuggestions onPick={sendMessage} />
              </motion.div>
            </div>
          </motion.div>
        ) : (
          // Conversation - ChatGPT style
          <div className="mx-auto w-full max-w-3xl px-3 py-6 sm:px-4 sm:py-8">
            <div className="flex flex-col gap-3 sm:gap-4">
              {messages.map((message, index) => (
                <ChatMessage
                  key={message.id}
                  latest={index === messages.length - 1}
                  message={message}
                  isSubmitting={aiState === "submitting"}
                  onConfirm={() => confirmTransaction(message.id)}
                  onCancel={() => cancelTransaction(message.id)}
                  onChoice={(choice) => selectChoice(message.id, choice, message.action)}
                />
              ))}
              {aiState === "thinking" && (
                <div className="px-3 py-2 sm:px-4">
                  <ThinkingIndicator />
                </div>
              )}
              <div ref={bottomRef} />
            </div>
          </div>
        )}
      </div>

      {/* Input - Sticky at bottom ChatGPT style */}
      <div className="shrink-0 border-t border-line bg-paper">
        <div className="mx-auto max-w-3xl px-3 py-2 sm:px-4 sm:py-3">
          <ChatInput onSend={sendMessage} disabled={historyStatus !== "ready" || aiState !== "idle"} />
        </div>
      </div>
    </div>
  );
}
