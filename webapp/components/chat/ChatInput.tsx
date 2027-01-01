"use client";

import { useRef, useState } from "react";
import { ConversationComposer } from "./ConversationComposer";
import { triggerHaptic } from "@/lib/mobile-ux";
import { useI18n } from "@/lib/i18n";

export function ChatInput({ onSend, disabled }: { onSend: (text: string) => void; disabled?: boolean }) {
  const { t } = useI18n();
  const [value, setValue] = useState("");
  const textareaRef = useRef<HTMLTextAreaElement>(null);
  return (
    <div className="space-y-2">
      <ConversationComposer value={value} onChange={setValue} inputRef={textareaRef} disabled={disabled}
        placeholder={t("assistant.inputPlaceholder")} hintId="riva-composer-hint" onSend={text => {
          triggerHaptic("medium");
          onSend(text);
          setValue("");
        }} />
      <p id="riva-composer-hint" className="hidden px-1 text-xs text-ink-faint sm:block">{t("assistant.inputHint")}</p>
    </div>
  );
}
