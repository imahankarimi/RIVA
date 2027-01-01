"use client";
import { PendingSignal } from "../../../design-system/FinancialLoading";
import { useEffect, useRef, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  Building2,
  Check,
  ChevronDown,
  ChevronRight,
  Bell,
  Search,
  Command,
  LifeBuoy,
  LogOut,
  Settings,
  X,
} from "lucide-react";
import { useAuth, useBusiness } from "@/app/providers";
import "../advisor/header.css";
import { useToast } from "../ui/Toast";
import { MainPanel } from "./MainPanel";
import { useI18n } from "@/lib/i18n";
import { ThemeButton } from "./ThemeButton";
import "./account-controls.css";

type Menu = "search" | "alerts" | "account" | "business";
export function AccountControls({
  sidebar = false,
  compact = false,
}: {
  sidebar?: boolean;
  compact?: boolean;
}) {
  const { user, logout, switchBusiness } = useAuth();
  const { business, businesses } = useBusiness();
  const { locale, t } = useI18n();
  const router = useRouter();
  const fa = locale === "fa";
  const [menu, setMenu] = useState<Menu | null>(null);
  const [busy, setBusy] = useState(false),
    [error, setError] = useState(false);
  const root = useRef<HTMLDivElement>(null);
  const trigger = useRef<HTMLButtonElement | null>(null);
  const name =
    [user?.firstName, user?.lastName].filter(Boolean).join(" ") ||
    user?.email ||
    "";
  const initials = name.includes("@")
    ? name[0]?.toUpperCase()
    : name
        .split(" ")
        .slice(0, 2)
        .map((x) => x[0])
        .join("")
        .toUpperCase();
  const titles = {
    search: fa ? "جست‌وجو" : "Search RIVA",
    alerts: fa ? "اعلان‌ها" : "Notifications",
    business: fa ? "انتخاب کسب‌وکار" : "Choose business",
    account: t("common.accountMenu"),
  };
  const { notices } = useToast();
  const count = notices.filter((n) => !n.read).length;
  useEffect(() => {
    if (sidebar) return;
    function shortcut(e: KeyboardEvent) {
      if (
        (e.metaKey || e.ctrlKey) &&
        e.key.toLowerCase() === "k" &&
        !document.querySelector("dialog[open]")
      ) {
        e.preventDefault();
        trigger.current =
          root.current?.querySelector("button.tool-search") ?? null;
        setMenu("search");
      }
    }
    document.addEventListener("keydown", shortcut);
    return () => document.removeEventListener("keydown", shortcut);
  }, [sidebar]);
  function close() {
    setMenu(null);
    trigger.current?.focus({ preventScroll: true });
  }
  useEffect(() => {
    if (!menu) return;
    const outside = (e: Event) => {
      if (
        !root.current?.contains(e.target as Node) ||
        (e.target as Element).closest?.(".riva-theme-button")
      )
        setMenu(null);
    };
    document.addEventListener("pointerdown", outside);
    document.addEventListener("focusin", outside);
    return () => {
      document.removeEventListener("pointerdown", outside);
      document.removeEventListener("focusin", outside);
    };
  }, [menu]);
  function toggle(kind: Menu) {
    return {
      "aria-label": titles[kind],
      "aria-expanded": menu === kind,
      "aria-haspopup": "dialog" as const,
      onClick: (e: React.MouseEvent<HTMLButtonElement>) => {
        trigger.current = e.currentTarget;
        setError(false);
        setMenu(menu === kind ? null : kind);
      },
    };
  }
  async function change(id: string) {
    if (id === business.id) {
      close();
      return;
    }
    setBusy(true);
    setError(false);
    try {
      await switchBusiness(id);
      close();
    } catch {
      setError(true);
    } finally {
      setBusy(false);
    }
  }
  return (
    <div
      ref={root}
      className={sidebar ? "rail-identity" : "topbar-tools advisor-tools"}
      data-compact={sidebar && compact}
      onKeyDown={(e) => {
        if (menu && menu !== "search" && ["ArrowUp", "ArrowDown", "Home", "End"].includes(e.key)) {
          const items = Array.from(e.currentTarget.querySelectorAll<HTMLElement>(".identity-panel :is(a,button:enabled)"));
          if (!items.length) return;
          e.preventDefault();
          const i = items.indexOf(document.activeElement as HTMLElement);
          const next = e.key === "Home" ? 0 : e.key === "End" ? items.length-1 :
            (i + (e.key === "ArrowDown" ? 1 : -1) + items.length) % items.length;
          items[next]?.focus();
        }
        if (menu && e.key === "Escape") {
          e.preventDefault();
          close();
        }
      }}
    >
      {sidebar ? (
        <button
          className="identity-row"
          {...toggle("business")}
          title={titles.business+" · "+business.name}
        >
          <i>
            <Building2 size={17} />
          </i>
          {!compact && (
            <>
              <span>
                <small>
                  {fa ? "کسب‌وکار فعلی" : "Current business"} ·{" "}
                  {business.currency}
                </small>
                {business.name}
              </span>
              <ChevronDown size={15} />
            </>
          )}
        </button>
      ) : (
        <>
          <button
            className="tool-search"
            {...toggle("search")}
            aria-keyshortcuts="Meta+k Control+k"
          >
            <Search />
            <span>{titles.search}</span>
            <kbd>
              <Command size={12} />K
            </kbd>
          </button>
          <ThemeButton />
          <button className="tool-bell" {...toggle("alerts")}>
            <Bell />
            {count > 0 && <i>{count}</i>}
          </button>
        </>
      )}
      <button
        className={sidebar ? "identity-row" : "topbar-avatar tool-face"}
        {...toggle("account")}
        title={titles.account+" · "+name}
      >
        {sidebar ? (
          <>
            <i>{initials}</i>
            {!compact && (
              <>
                <span>
                  {name}
                  <small dir="ltr">{user?.email}</small>
                </span>
                <ChevronRight size={15} />
              </>
            )}
          </>
        ) : (
          initials
        )}
      </button>
      {menu === "search" || menu === "alerts" ? (
        <MainPanel
          key={menu}
          search={menu === "search"}
          title={titles[menu]}
          close={close}
        />
      ) : (
        menu && (
          <div
            key={menu}
            className="identity-panel" data-menu={menu}
            role="dialog"
            aria-label={titles[menu]}
          >
            <div className="identity-title">
              {menu === "account"
                ? fa
                  ? "حساب من"
                  : "My account"
                : titles[menu]}
              <button autoFocus onClick={close} aria-label={t("common.close")}>
                <X size={16} />
              </button>
            </div>
            {menu === "business" ? (
              <>
                {businesses.map((b) => (
                  <button
                    key={b.id}
                    aria-pressed={business.id === b.id}
                    disabled={busy}
                    onClick={() => change(b.id)}
                  >
                    <Building2 size={17} />
                    <span>
                      {b.name}
                      <small>{b.currency}</small>
                    </span>
                    {business.id === b.id && <Check size={17} />}
                  </button>
                ))}
                {busy && <PendingSignal label={t("common.loading")} />}
                {error && (
                  <p role="alert">
                    {fa
                      ? "تغییر کسب‌وکار انجام نشد. دوباره تلاش کنید."
                      : "Couldn’t switch businesses. Try again."}
                  </p>
                )}
                <Link href="/settings#business" onClick={() => setMenu(null)}>
                  <Settings size={17} />
                  {fa ? "مدیریت کسب‌وکارها" : "Manage businesses"}
                </Link>
              </>
            ) : (
              <>
                <div className="identity-title">
                  <i>{initials}</i>
                  <span>
                    {name}
                    <small dir="ltr">{user?.email}</small>
                  </span>
                </div>
                <button
                  onClick={() => {
                    setError(false);
                    setMenu("business");
                  }}
                >
                  <Building2 size={17} />
                  <span>
                    <small>
                      {fa ? "کسب‌وکار فعلی" : "Current business"} ·{" "}
                      {business.currency}
                    </small>
                    {business.name}
                  </span>
                  <ChevronRight size={16} />
                </button>
                <Link href="/settings" onClick={() => setMenu(null)}>
                  <Settings size={17} />
                  {t("nav.settings")}
                </Link>
                <Link href="/help" onClick={() => setMenu(null)}>
                  <LifeBuoy size={17} />
                  {t("nav.help")}
                </Link>
                <button
                  className="identity-exit"
                  onClick={async () => {
                    setMenu(null);
                    await logout();
                    router.replace("/login");
                  }}
                >
                  <LogOut size={17} />
                  {t("settings.logout")}
                </button>
              </>
            )}
          </div>
        )
      )}
    </div>
  );
}
