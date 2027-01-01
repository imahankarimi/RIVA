import { useState } from "react";
import { useRouter } from "next/navigation";
import { Search, X, Bell, ChevronRight } from "lucide-react";
import { useToast } from "../ui/Toast";
import { useI18n } from "@/lib/i18n";
import {
  primaryNavItems,
  insightNavItems,
  planningNavItems,
  supportNavItems,
} from "./nav-items";

const pages = [
  ...primaryNavItems,
  ...insightNavItems,
  ...planningNavItems,
  ...supportNavItems,
];
export function MainPanel({
  search,
  title,
  close,
}: {
  search: boolean;
  title: string;
  close: () => void;
}) {
  const { t, locale } = useI18n(),
    fa = locale === "fa";
  const { notices, readAll, clear } = useToast();
  const [query, setQuery] = useState(""),
    [index, select] = useState(0);
  const router = useRouter();
  const results = pages.filter((p) =>
    (t(p.labelKey) + " " + p.href)
      .toLowerCase()
      .includes(query.trim().toLowerCase()),
  );
  function go(href: string) {
    close();
    router.push(href);
  }
  return (
    <section
      className={"identity-panel main-panel " + (search ? "main-search" : "")}
      role="dialog"
      aria-label={title}
    >
      <div className="identity-title">
        {title}
        <button
          autoFocus={!search}
          onClick={close}
          aria-label={t("common.close")}
        >
          <X size={16} />
        </button>
      </div>
      {search ? (
        <>
          <label className="riva-field">
            <Search size={17} />
            <input
              autoFocus
              type="search"
              role="combobox"
              aria-expanded
              aria-controls="page-options"
              aria-activedescendant={
                results.length ? "page-" + index : undefined
              }
              aria-label={title}
              placeholder={fa ? "جست‌وجوی صفحات" : "Find a page…"}
              value={query}
              onChange={(e) => {
                setQuery(e.target.value);
                select(0);
              }}
              onKeyDown={(e) => {
                if (!results.length || e.nativeEvent.isComposing) return;
                if (e.key === "Enter") go(results[index]!.href);
                if (["ArrowDown", "ArrowUp"].includes(e.key)) {
                  e.preventDefault();
                  const n =
                    (index +
                      (e.key === "ArrowDown" ? 1 : -1) +
                      results.length) %
                    results.length;
                  select(n);
                  document
                    .getElementById("page-" + n)
                    ?.scrollIntoView({ block: "nearest" });
                }
              }}
            />
          </label>
          <div role="listbox" id="page-options" aria-label={title}>
            {results.map(({ href, labelKey, icon: Icon }, i) => (
              <button
                id={"page-" + i}
                key={href}
                role="option"
                tabIndex={-1}
                aria-selected={index === i}
                onClick={() => go(href)}
              >
                <Icon size={17} />
                {t(labelKey)}
                <ChevronRight size={14} className="flip-rtl" />
              </button>
            ))}
          </div>
          {!results.length && (
            <p role="status">
              {fa ? "نتیجه‌ای یافت نشد" : "No matching pages"}
            </p>
          )}
        </>
      ) : (
        <>
          {!notices.length ? (
            <p>
              <Bell size={22} />
              {fa ? "اعلان جدیدی وجود ندارد" : "No notifications yet"}
              <small>
                {fa
                  ? "پیام‌های این نشست اینجا نمایش داده می‌شوند."
                  : "Updates from this business session will appear here."}
              </small>
            </p>
          ) : (
            <>
              <div className="flex">
                <button
                  disabled={notices.every((n) => n.read)}
                  onClick={readAll}
                >
                  {fa ? "خواندن همه" : "Mark all read"}
                </button>
                <button onClick={clear}>{fa ? "پاک کردن" : "Clear all"}</button>
              </div>
              {notices.map((n) => (
                <div key={n.id} className="main-notice" data-unread={!n.read}>
                  <time>
                    {new Date(n.time).toLocaleTimeString(locale, {
                      hour: "2-digit",
                      minute: "2-digit",
                    })}
                  </time>
                  {n.message}
                </div>
              ))}
            </>
          )}
        </>
      )}
    </section>
  );
}
