"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { createContext, useContext, useState, useRef, useEffect } from "react";
import { Home, Wallet, LayoutGrid, BarChart3, X, Compass, Check, ListOrdered, ChevronRight } from "lucide-react";
import { RivaAiIcon } from "@/components/ui/RivaAiIcon";
import { useI18n } from "@/lib/i18n";
import { TabBar } from "glisse";
import { triggerHaptic } from "@/lib/mobile-ux";
import "./more.css";
import "./tab-glass.css";
import {
  primaryNavItems,
  insightNavItems,
  planningNavItems,
  supportNavItems,
} from "./nav-items";

// Keep the link component identity stable across route and sheet changes.
// Glisse attaches its pointer controller to these nodes once per item order.
const MoreOpen = createContext(false);
function TabLink({href, ...props}: React.ComponentProps<typeof Link>) {
  const open = useContext(MoreOpen);
  if (href === "/more") {
    return <button type="button" className={props.className} aria-haspopup="dialog"
      aria-expanded={open} aria-current={props["aria-current"] ? "location" : undefined}
      data-selected={props["aria-current"] ? "" : undefined}>{props.children}</button>;
  }
  return <Link href={href} {...props} />;
}

const TAB_ITEMS = [
  {
    value: "overview",
    label: "webapp.nav.overview",
    icon: Home,
    href: "/home",
  },
  {
    value: "transactions",
    label: "webapp.nav.transactions",
    icon: Wallet,
    href: "/cash",
  },
  {
    value: "assistant",
    label: "webapp.nav.assistant",
    icon: RivaAiIcon,
    href: "/assistant",
  },
  {
    value: "insights",
    label: "webapp.nav.insights",
    icon: BarChart3,
    href: "/reports",
  },
  {
    value: "more",
    label: "webapp.nav.more",
    icon: LayoutGrid,
    href: "/more",
  },
] as const;

export function MobileTabBar() {
  const path = usePathname();
  const pathname = path === "/overview" || path === "/" ? "/home" : path;
  const { t, dir } = useI18n();
  const [open, setOpen] = useState(false);
  const sheet = useRef<HTMLDialogElement>(null);
  const current = (href: string) => pathname === href || pathname.startsWith(href + "/");
  const items = dir === "rtl" ? [...TAB_ITEMS].reverse() : TAB_ITEMS;
  const selected = open ? "more" : TAB_ITEMS.find(item => item.href && current(item.href))?.value ?? "more";
  const groups = [
    {label:t("sidebar.workspace"), items:[...primaryNavItems,
      {href:"/transactions",icon:ListOrdered,labelKey:"transactions.title"}]},
    {label:t("sidebar.insights"), items:insightNavItems},
    {label:t("sidebar.planning"), items:planningNavItems},
    {label:t("sidebar.support"), items:supportNavItems},
  ];

  useEffect(() => { setOpen(false); }, [path]);
  useEffect(() => {
    const dialog = sheet.current!;
    if (!open) { dialog.close(); return; }
    const desktop = matchMedia("(min-width: 768px)");
    if (desktop.matches) { setOpen(false); return; }
    dialog.showModal();
    const dismiss = () => setOpen(false);
    desktop.addEventListener("change", dismiss);
    return () => desktop.removeEventListener("change", dismiss);
  }, [open]);

  return <>
    <div aria-hidden data-glisse-backdrop="" className="riva-tabbar-scrim pointer-events-none fixed inset-x-0 bottom-0 z-40 md:hidden" />
    <nav aria-label={t("common.mainNav")} dir="ltr"
      className="riva-tabbar-shell pointer-events-none fixed inset-x-0 bottom-0 z-50 flex justify-center md:hidden">
      <div className="pointer-events-auto" onKeyDownCapture={e => {
        if (!["ArrowLeft","ArrowRight","Home","End"].includes(e.key)) return;
        const tabs = Array.from(e.currentTarget.querySelectorAll<HTMLElement>(".lg-tab"));
        const i = tabs.indexOf(document.activeElement as HTMLElement);
        if (i < 0) return;
        e.preventDefault();
        e.stopPropagation();
        const next = e.key === "Home" ? 0 : e.key === "End" ? tabs.length - 1 :
          (i + (e.key === "ArrowRight" ? 1 : -1) + tabs.length) % tabs.length;
        tabs[next]?.focus();
      }}>
        <MoreOpen.Provider value={open}>
          <TabBar
            className="riva-tabbar"
            aria-label={t("common.mainNav")}
            items={items.map(({value, label, icon: Icon, href}) => ({
              value, label: t(label), icon: <Icon />, href,
            }))}
            link={TabLink}
            value={selected}
            onValueChange={value => {
              // Glisse activates the destination link on tap or drag release.
              // Only the sheet needs an action outside Next's link handling.
              triggerHaptic(value === "more" ? "medium" : "light");
              if (value === "more") setOpen(true);
            }}
          />
        </MoreOpen.Provider>
      </div>
    </nav>
    <dialog ref={sheet} className="riva-more" aria-labelledby="more-heading" dir={dir}
      onCancel={e => {e.preventDefault(); setOpen(false);}}
      onClick={e => {if (e.target === e.currentTarget) setOpen(false);}}>
      <div>
        <header><h2 id="more-heading">{t("webapp.more.title")}</h2>
          <button type="button" aria-label={t("common.close")} onClick={() => setOpen(false)}><X size={19}/></button>
        </header>
        <nav aria-label={t("webapp.more.title")} onClick={e => {
          if ((e.target as Element).closest("a") && !e.metaKey && !e.ctrlKey) setOpen(false);
        }}>
          <Link className="more-advisor" href="/advisor" aria-current={current("/advisor") ? "page" : undefined}>
            <Compass size={26}/><span>RIVA Advisor<small>{t("advisor.tagline")}</small></span><ChevronRight size={18}/>
          </Link>
          {groups.map(group => <section key={group.label}>
            <h3>{group.label}</h3>
            <div>{group.items.map(({href,icon:Icon,labelKey}) =>
              <Link key={href} href={href} aria-current={current(href) ? "page" : undefined}>
                <Icon size={19}/><span>{href === "/cash" ? t("webapp.nav.transactions") : t(labelKey)}</span>
                {current(href) ? <Check size={17}/> : <ChevronRight size={15}/>}
              </Link>)}</div>
          </section>)}
        </nav>
      </div>
    </dialog>
  </>;
}
