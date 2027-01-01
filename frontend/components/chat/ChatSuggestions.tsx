"use client";
import { TrendingUp, TrendingDown, Wallet, FileText, ArrowUpRight } from "lucide-react";
import { useI18n } from "@/lib/i18n";

const SUGGESTIONS = [{ key: "balance", icon: Wallet }, { key: "report", icon: FileText }, { key: "expense", icon: TrendingDown }, { key: "income", icon: TrendingUp }] as const;
export function ChatSuggestions({ onPick }: { onPick: (text: string) => void }) {
  const { t } = useI18n();
  return (
    <div className="border-t border-line">
      {SUGGESTIONS.map(({ key, icon: Icon }) => (
        <button key={key} type="button" onClick={() => onPick(t(`assistant.suggestions.${key}`))}
          className="conversation-prompt group flex min-h-11 w-full items-center gap-3 border-b border-line py-3 px-2 text-start hover:bg-surfaceMuted focus-visible:outline-primary">
          <Icon size={18} aria-hidden="true" className="shrink-0 text-primary" />
          <span className="flex-1 text-riva-ui font-medium">{t(`assistant.suggestions.${key}`)}</span>
          <ArrowUpRight size={16} aria-hidden="true" className="text-ink-soft rtl:rotate-[-90deg]" />
        </button>
      ))}
    </div>
  );
}
