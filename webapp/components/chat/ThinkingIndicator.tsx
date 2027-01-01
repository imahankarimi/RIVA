"use client";
import { PendingSignal } from "../../../design-system/FinancialLoading";
import { useI18n } from "@/lib/i18n";

/** An actual pending request; no invented progress percentage or streaming. */
export function ThinkingIndicator({ label }: { label?: string }) {
  const { t } = useI18n();
  return <div className="conversation-answer py-3"><PendingSignal label={label ?? t("assistant.thinking")} /></div>;
}
