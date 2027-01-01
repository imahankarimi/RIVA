"use client";

import { memo, useState } from "react";
import { DURATION, EASE_REVEAL, motionDuration } from "@/lib/motion/tokens";
import { motion, useReducedMotion } from "framer-motion";
import { RivaAiIcon } from "@/components/ui/RivaAiIcon";
import { AlertCircle, CheckCircle2, Download, FileText } from "lucide-react";
import { downloadReportExport } from "@/lib/api/chat";
import { useI18n } from "@/lib/i18n";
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

export const ChatMessage = memo(function ChatMessage({ latest, message, onConfirm, onCancel, onChoice, isSubmitting }: ChatMessageProps) {
  const { t } = useI18n();
  const reduced = useReducedMotion();
  const isUser = message.role === "user";
  const [downloading, setDownloading] = useState<string | null>(null);
  const [downloadError, setDownloadError] = useState(false);
  return (
    <motion.article data-latest={latest || undefined} initial={latest && !reduced ? { opacity: 0, y: 6 } : false} animate={{ opacity: 1, y: 0 }} transition={{ duration: motionDuration(DURATION.entrance, reduced), ease: EASE_REVEAL }} className={isUser ? "flex justify-end" : "min-w-0"}>
      {isUser ? <div className="w-fit max-w-[85%] space-y-2"><p className="text-end text-riva-label text-ink-faint">{t("assistant.you")}</p><p dir="auto" className="whitespace-pre-wrap break-words rounded-lg border border-line bg-surfaceMuted px-4 py-3 text-riva-body text-ink">{message.text}</p></div> : (
        <div className="space-y-3">
          <div className="conversation-byline flex items-center gap-2 text-riva-label font-semibold text-ink"><RivaAiIcon size={20} />RIVA AI</div>
          <div className="conversation-reply space-y-3" dir="auto">
            {message.kind === "text" && message.text && <MarkdownRenderer content={message.text} />}
            {message.kind === "transaction" && message.action && <><p className="text-riva-label text-ink-soft">{t("assistant.previewLabel")}</p><TransactionCard action={message.action} status={message.status ?? "pending"} onConfirm={onConfirm} onCancel={onCancel} isSubmitting={isSubmitting} /></>}
            {message.kind === "choices" && <div className="space-y-3">{message.text && <MarkdownRenderer content={message.text}/>} {message.choices && <QuickChoices choices={message.choices} onSelect={onChoice ?? (() => {})} selected={message.selectedChoice} disabled={isSubmitting}/>}</div>}
            {message.kind === "success" && <div role="status" className="flex items-start gap-2 rounded-md border border-success/30 bg-success-surface px-4 py-3 text-riva-body text-success"><CheckCircle2 size={18} className="mt-1 shrink-0"/><span>{message.text}</span></div>}
            {message.kind === "error" && <div role="alert" className="flex items-start gap-2 rounded-md border border-danger/30 bg-danger-surface px-4 py-3 text-riva-body text-danger"><AlertCircle size={18} className="mt-1 shrink-0"/><span>{message.text}</span></div>}
            {!!message.exports?.length && <div className="space-y-2">{message.exports.map((exp) => {
              const key = `${exp.filename}-${exp.format}`;
              return <button type="button" key={key} disabled={!exp.download_path || downloading !== null} onClick={async () => {
                if (!exp.download_path || downloading) return;
                setDownloading(key); setDownloadError(false);
                try { await downloadReportExport(exp.download_path, exp.filename); } catch { setDownloadError(true); } finally { setDownloading(null); }
              }} className="flex w-full items-center gap-3 rounded-md border border-line bg-surface p-3 text-start hover:bg-surfaceMuted disabled:opacity-60"><FileText size={20} className="shrink-0 text-ink-soft"/><div className="min-w-0 flex-1"><p className="break-all font-medium text-ink" dir="auto">{exp.filename}</p><p className="text-xs uppercase text-ink-faint">{downloading === key ? t("common.loading") : exp.format}</p></div><Download size={18} className="shrink-0 text-ink-soft"/></button>;
            })}{downloadError && <p role="alert" className="text-riva-label text-danger">{t("assistant.reportDownloadError")}</p>}</div>}
          </div>
        </div>
      )}
    </motion.article>
  );
});
