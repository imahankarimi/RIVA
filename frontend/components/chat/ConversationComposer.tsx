"use client";

import { useEffect, useLayoutEffect, useRef, useState, type RefObject } from "react";
import { ArrowUp, Paperclip } from "lucide-react";
import { useI18n } from "@/lib/i18n";

interface ComposerProps {
  value: string;
  onChange: (value: string) => void;
  onSend: (text: string) => void;
  disabled?: boolean;
  placeholder: string;
  inputRef: RefObject<HTMLTextAreaElement>;
  hintId?: string;
}

export function ConversationComposer({ value, onChange, onSend, disabled, placeholder, inputRef, hintId }: ComposerProps) {
  const { t } = useI18n();
  const picker = useRef<HTMLInputElement>(null);
  const reader = useRef<FileReader | null>(null);
  const [reading, setReading] = useState(false);
  const [error, setError] = useState(false);
  useEffect(() => () => reader.current?.abort(), []);
  useLayoutEffect(() => {
    const input = inputRef.current;
    if (!input) return;
    input.style.height = "auto";
    input.style.height = `${Math.min(144, input.scrollHeight)}px`;
  }, [inputRef, value]);

  function attach(file?: File) {
    if (!file) return;
    setError(false);
    if (!/\.(txt|md|csv)$/i.test(file.name) || file.size > 64 * 1024) {
      setError(true);
      return;
    }
    const task = new FileReader();
    reader.current = task;
    setReading(true);
    task.onerror = () => { setReading(false); setError(true); };
    task.onload = () => {
      setReading(false);
      const text = String(task.result);
      if (!text.trim() || text.includes("\u0000") || text.includes("\uFFFD")) {
        setError(true);
        return;
      }
      const draft = inputRef.current?.value ?? "";
      onChange([draft, file.name + "\n" + text].filter(Boolean).join("\n\n"));
      inputRef.current?.focus();
    };
    task.readAsText(file);
  }
  function submit() {
    if (disabled || reading || !value.trim()) return;
    setError(false);
    onSend(value.trim());
    inputRef.current?.focus({ preventScroll: true });
  }
  return (
    <form className="conversation-composer conversation-entry" onSubmit={event => { event.preventDefault(); submit(); }}>
      <input type="file" hidden ref={picker} accept=".txt,.md,.csv" onChange={event => {
        const file = event.target.files?.[0];
        event.target.value = "";
        attach(file);
      }} />
      <button className="composer-attach" type="button" disabled={disabled || reading} title={t("assistant.attachText")} aria-label={t("assistant.attachText")} onClick={() => picker.current?.click()}>
        <Paperclip size={20} aria-hidden="true" />
      </button>
      <textarea ref={inputRef} value={value} onChange={event => onChange(event.target.value)} rows={1} dir="auto"
        readOnly={disabled} placeholder={placeholder} aria-label={placeholder} aria-describedby={hintId}
        className="min-w-0 flex-1 resize-none bg-transparent px-2 py-2 text-base leading-relaxed text-ink placeholder:text-ink-faint"
        onKeyDown={event => {
          if (event.key === "Enter" && !event.shiftKey && !event.ctrlKey && !event.altKey && !event.metaKey && !event.nativeEvent.isComposing) {
            event.preventDefault();
            submit();
          }
        }} />
      <button type="submit" className="composer-send" aria-label={t("assistant.send")} disabled={disabled || reading || !value.trim()}>
        <ArrowUp size={20} aria-hidden="true" />
      </button>
      {error && <p role="alert" className="composer-error">{t("assistant.attachmentError")}</p>}
    </form>
  );
}
