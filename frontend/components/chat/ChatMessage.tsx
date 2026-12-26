"use client";

import { DURATION, EASE_REVEAL } from "@/lib/motion/tokens";
import { motion } from "framer-motion";
import { RivaAiIcon } from "@/components/ui/RivaAiIcon";
import { AlertCircle, CheckCircle2, Download, User } from "lucide-react";
import { downloadReportExport } from "@/lib/api/chat";
import { cn } from "@/lib/utils";
import { MarkdownRenderer } from "./MarkdownRenderer";
import { TransactionCard } from "./TransactionCard";
import { QuickChoices } from "./QuickChoices";
import type { ChatMessage as ChatMessageType } from "@/lib/types";

interface ChatMessageProps {
  latest?: boolean;
  message: ChatMessageType;
  onConfirm?: () => void;
  onCancel?: () => void;
  onChoice?: (choice: string) => void;
  isSubmitting?: boolean;
}

export function ChatMessage({ latest, message, onConfirm, onCancel, onChoice, isSubmitting }: ChatMessageProps) {
  const isUser = message.role === "user";

  return (
    <motion.div
      initial={latest ? { opacity: 0, y: 6 } : false}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: DURATION.entrance, ease: EASE_REVEAL }}
      className="group relative flex gap-4 px-4 py-6 sm:px-6"
    >
      {/* Avatar */}
      <div className="flex shrink-0">
        <div
          className={cn(
            "flex h-8 w-8 items-center justify-center rounded-full",
            isUser
              ? "bg-primary text-primary-foreground shadow-subtle"
              : "bg-midnight-navy text-bright-cyan shadow-sm"
          )}
        >
          {isUser ? (
            <User size={16} strokeWidth={2} />
          ) : (
            <RivaAiIcon size={20} />
          )}
        </div>
      </div>

      {/* Content */}
      <div className="flex min-w-0 flex-col items-start gap-3">
        {/* Role label */}
        <div className="text-[13px] font-semibold text-ink">
          {isUser ? "You" : "RIVA AI"}
        </div>

        {/* Message content */}
        <div className="min-w-0">
          {message.kind === "text" && message.text && (
            <div className="text-[14px] leading-relaxed text-ink">
              {isUser ? (
                <div className="w-fit max-w-[480px] rounded-xl border border-line bg-surface px-4 py-3.5 shadow-card ring-1 ring-line/10">
                  <p className="whitespace-pre-wrap break-words">{message.text}</p>
                </div>
              ) : (
                <div className="w-fit max-w-[680px] rounded-xl border border-line bg-surface px-4 py-3.5 shadow-card ring-1 ring-line/10">
                  <MarkdownRenderer content={message.text} />
                </div>
              )}
            </div>
          )}

          {message.kind === "transaction" && message.action && (
            <TransactionCard
              action={message.action}
              status={message.status ?? "pending"}
              onConfirm={onConfirm}
              onCancel={onCancel}
              isSubmitting={isSubmitting}
            />
          )}

          {message.kind === "choices" && (
            <div className="flex flex-col gap-3">
              {message.text && (
                <div className="text-[14px] leading-relaxed text-ink">
                  <MarkdownRenderer content={message.text} />
                </div>
              )}
              {message.choices && (
                <QuickChoices
                  choices={message.choices}
                  onSelect={onChoice ?? (() => {})}
                  selected={message.selectedChoice}
                  disabled={isSubmitting}
                />
              )}
            </div>
          )}

          {message.kind === "success" && (
            <div className="flex items-start gap-2.5 rounded-lg border border-success/30 bg-success-surface px-4 py-3 text-[14px] leading-relaxed text-success">
              <CheckCircle2 size={18} className="mt-0.5 shrink-0" strokeWidth={2} />
              <span>{message.text}</span>
            </div>
          )}

          {message.kind === "error" && (
            <div className="flex items-start gap-2.5 rounded-lg border border-danger/30 bg-danger-surface px-4 py-3 text-[14px] leading-relaxed text-danger">
              <AlertCircle size={18} className="mt-0.5 shrink-0" strokeWidth={2} />
              <span>{message.text}</span>
            </div>
          )}

          {/* Export downloads */}
          {!isUser && message.exports && message.exports.length > 0 && (
            <div className="mt-3 flex flex-wrap gap-2">
              {message.exports.map((exp) => (
                <button
                  key={`${exp.filename}-${exp.format}`}
                  onClick={() =>
                    exp.download_path &&
                    downloadReportExport(exp.download_path, exp.filename).catch(() => {
                      // ignore download failures
                    })
                  }
                  className="group/btn flex items-center gap-2 rounded-lg border border-line bg-surface px-3 py-2 text-[13px] font-medium text-ink-soft transition-all hover:border-signal-300 hover:bg-signal-50 hover:text-signal-700 dark:hover:bg-signal-950/30"
                >
                  <Download size={14} strokeWidth={2} />
                  <span>{exp.filename}</span>
                </button>
              ))}
            </div>
          )}
        </div>
      </div>
    </motion.div>
  );
}
