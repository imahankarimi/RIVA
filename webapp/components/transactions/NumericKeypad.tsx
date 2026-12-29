"use client";
import { Delete } from "lucide-react";
import { useI18n } from "@/lib/i18n";
const keys = ["1", "2", "3", "4", "5", "6", "7", "8", "9", ".", "0", "back"];
export function NumericKeypad({ onKey }: { onKey: (key: string) => void }) {
  const { locale } = useI18n();
  const fa = locale === "fa";
  return (
    <div dir="ltr" className="entry-keys">
      {keys.map((key) => (
        <button
          type="button"
          key={key}
          aria-label={
            key === "back"
              ? fa
                ? "حذف رقم"
                : "Delete digit"
              : key === "."
                ? fa
                  ? "ممیز"
                  : "Decimal point"
                : key
          }
          onClick={() => onKey(key)}
        >
          {key === "back" ? (
            <Delete size={21} />
          ) : key === "." ? (
            fa ? (
              "٫"
            ) : (
              "."
            )
          ) : (
            Number(key).toLocaleString(locale)
          )}
        </button>
      ))}
    </div>
  );
}
