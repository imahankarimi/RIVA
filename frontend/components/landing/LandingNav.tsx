"use client";

import { DURATION, EASE_OUT } from "@/lib/motion/tokens";
import { useI18n } from "@/lib/i18n";
import { AnimatePresence, motion, useReducedMotion } from "framer-motion";
import { ArrowUpRight, Check, ChevronDown, Menu, X } from "lucide-react";
import Link from "next/link";
import { useEffect, useRef, useState } from "react";

import { BrandMark } from "@/components/landing/BrandMark";
import { transitionLanguage } from "./transitionLanguage";
import styles from "./LandingNav.module.css";
import { rivaWebappUrl } from "@/lib/riva-links";
import { useTheme } from "@/lib/theme/ThemeProvider";

const NAV_LINKS = [
  { label: "landing.navProduct", href: "#riva-ai" },
  { label: "landing.navIntelligence", href: "#connected" },
  { label: "landing.navAdvisor", href: "#advisor" },
  { label: "landingStory.ecosystem", href: "#architecture" },
  { label: "landing.navTrust", href: "#technology" },
] as const;

function LanguagePicker({ onOpen }: { onOpen: () => void }) {
  const { t, locale, setLocale } = useI18n();
  const [expanded, setExpanded] = useState(false);
  const picker = useRef<HTMLDivElement>(null);
  const trigger = useRef<HTMLButtonElement>(null);
  const reduced = useReducedMotion();

  useEffect(() => {
    if (!expanded) return;
    const dismiss = (event: PointerEvent) => {
      if (!picker.current?.contains(event.target as Node)) setExpanded(false);
    };
    document.addEventListener("pointerdown", dismiss);
    return () => document.removeEventListener("pointerdown", dismiss);
  }, [expanded]);

  return (
    <div
      ref={picker}
      className="relative"
      onBlur={(event) => {
        if (event.relatedTarget && !event.currentTarget.contains(event.relatedTarget)) setExpanded(false);
      }}
      onKeyDown={(event) => {
        if (event.key === "ArrowDown" || event.key === "ArrowUp") {
          event.preventDefault();
          if (!expanded) {onOpen(); setExpanded(true);}
          const next = event.key === "ArrowDown" ? 1 : -1;
          requestAnimationFrame(() => {
            const items = Array.from(picker.current?.querySelectorAll<HTMLButtonElement>("[aria-pressed]") ?? []);
            const index = items.findIndex(item => item === document.activeElement);
            items[index < 0 ? (next > 0 ? 0 : items.length-1) : (index+next+items.length)%items.length]?.focus();
          });
        }
        if (event.key === "Escape" && expanded) {
          event.stopPropagation();
          setExpanded(false);
          trigger.current?.focus();
        }
      }}
    >
      <button
        ref={trigger}
        type="button"
        aria-label={`${t("common.changeLanguage")} · ${locale.toUpperCase()}`}
        aria-expanded={expanded}
        aria-controls={expanded ? "landing-languages" : undefined}
        className={styles.language}
        onClick={() => {
          if (!expanded) onOpen();
          setExpanded(!expanded);
        }}
      >
        <span className={styles.code} aria-hidden>{locale.toUpperCase()}</span>
        <ChevronDown size={14} aria-hidden />
      </button>
      <AnimatePresence>
        {expanded && (
          <motion.div
            id="landing-languages"
            role="group"
            aria-label={t("common.changeLanguage")}
            className={styles.options}
            initial={reduced ? false : { opacity: 0, y: -5, scale:.98 }}
            animate={{ opacity: 1, y: 0, scale:1 }}
            exit={{ opacity: 0, y: -3, scale:.98 }}
            transition={{ duration: reduced ? 0 : DURATION.fast, ease: EASE_OUT }}
          >
            {(["en", "fa"] as const).map((code) => (
              <button
                key={code}
                type="button"
                aria-pressed={locale === code}
                onClick={() => {
                  setExpanded(false);
                  trigger.current?.focus();
                  const page = picker.current?.closest<HTMLElement>("[data-landing]");
                  if (locale !== code && page) {
                    void transitionLanguage(page, code, () => setLocale(code));
                  }
                }}
              >
                <span lang="en" dir="ltr">{code === "en" ? "English" : "Persian"}</span>
                {locale === code && <Check size={15} aria-hidden />}
              </button>
            ))}
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}

export function LandingNav({ onBackToTop }: { onBackToTop: () => void }) {
  const { t, locale } = useI18n();
  const header = useRef<HTMLElement>(null);
  const [active, setActive] = useState("");
  const [open, setOpen] = useState(false);
  const menuButtonRef = useRef<HTMLButtonElement>(null);
  const firstLinkRef = useRef<HTMLAnchorElement>(null);
  const reduceMotion = useReducedMotion();
  const { resolved } = useTheme();
  const webappHref = rivaWebappUrl(resolved);

  function navigate(event: React.MouseEvent<HTMLAnchorElement>) {
    setOpen(false);
    // Lenis handles fine pointers. Use native smooth scrolling on touch devices.
    if (event.metaKey || event.ctrlKey || event.shiftKey || event.altKey ||
        !window.matchMedia("(prefers-reduced-motion: no-preference) and (not (pointer: fine))").matches) return;
    const hash = event.currentTarget.hash;
    const target = document.getElementById(hash.slice(1));
    if (!target) return;
    event.preventDefault();
    if (location.hash !== hash) history.pushState(null, "", hash);
    requestAnimationFrame(() => target.scrollIntoView({ behavior: "smooth" }));
  }

  useEffect(() => {
    const bar = header.current;
    const hero = document.getElementById("top");
    if (!bar || !hero) return;
    // Track chapter starts in page order. Sticky scenes stay active until the next chapter.
    const chapters = [
      { start: document.querySelector("#riva-ai"), href: "#riva-ai" },
      { start: document.querySelector("#connected"), href: "#connected" },
      { start: document.querySelector("#advisor")?.previousElementSibling, href: "#advisor" },
      { start: document.querySelector("#advisor"), href: "#advisor" },
      { start: document.querySelector("#architecture"), href: "#architecture" },
      { start: document.querySelector("#technology"), href: "#technology" },
    ];
    const desktop = window.matchMedia("(min-width: 1024px)");
    const closeMenu = () => setOpen(false);
    let lastProgress = -1;
    const update = () => {
      const bounds = hero.getBoundingClientRect();
      const progress = Math.min(1, Math.max(0, -bounds.top / Math.max(1, bounds.height)));
      const marker = window.innerHeight * .35;
      let current = "";
      for (const { start, href } of chapters) {
        if (start && start.getBoundingClientRect().top <= marker) current = href;
      }
      setActive(current);
      if (progress !== lastProgress) {
        bar.style.setProperty("--hero-progress", String(progress));
        lastProgress = progress;
      }
    };
    update();
    desktop.addEventListener("change", closeMenu);
    window.addEventListener("scroll", update, { passive: true });
    window.addEventListener("resize", update);
    return () => {
      desktop.removeEventListener("change", closeMenu);
      window.removeEventListener("scroll", update);
      window.removeEventListener("resize", update);
    };
  }, [locale]);

  useEffect(() => {
    if (!open) return;

    const previousOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    firstLinkRef.current?.focus();

    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Escape") {
        setOpen(false);
        menuButtonRef.current?.focus();
      }
    };
    const outside = (event:Event) => {
      if (!header.current?.contains(event.target as Node)) setOpen(false);
    };
    document.addEventListener("pointerdown", outside);
    document.addEventListener("focusin", outside);
    document.addEventListener("keydown", onKeyDown);

    return () => {
      document.body.style.overflow = previousOverflow;
      document.removeEventListener("pointerdown", outside);
      document.removeEventListener("focusin", outside);
      document.removeEventListener("keydown", onKeyDown);
    };
  }, [open]);

  return (
    <header ref={header} data-lenis-prevent={open ? "" : undefined} className={styles.header}>
      <div className={styles.bar}>
        <button
          type="button"
          aria-label={`RIVA — ${t("landing.BackToTop")}`}
          className="relative z-10 flex shrink-0 cursor-pointer items-center rounded-sm transition-opacity duration-200 hover:opacity-80"
          onClick={() => {
            if (open) {
              setOpen(false);
              requestAnimationFrame(onBackToTop);
            } else {
              onBackToTop();
            }
          }}
        >
          <BrandMark priority width={104} />
        </button>

        <nav aria-label={t("landing.Primary")} className={styles.links}>
          <ul className="flex items-center gap-1">
            {NAV_LINKS.map((link) => (
              <li key={link.href}>
                <a
                  href={link.href}
                  onClick={navigate}
                  className="rounded-md px-3.5 py-2 text-[13px] font-medium text-ink-soft transition-colors duration-200 hover:text-ink"
                  aria-current={active === link.href ? "location" : undefined}
                >
                  {t(link.label)}
                  {active === link.href && (
                    <motion.span
                      className={styles.indicator}
                      layoutId="landing-active"
                      transition={{ duration: reduceMotion ? 0 : .26, ease: [0.16, 1, 0.3, 1] }}
                    />
                  )}
                </a>
              </li>
            ))}
          </ul>
        </nav>

        <div className="flex items-center gap-2 sm:gap-3">
          <a
            data-riva-web-entry="" href={webappHref}
            className="group hidden h-9 items-center gap-2 whitespace-nowrap rounded-full border border-line bg-surface/50 px-4 text-[12.5px] font-semibold text-ink transition-colors duration-base ease-riva hover:border-signal-300 hover:bg-surfaceMuted/70 lg:inline-flex"
          >
            {t("landing.GetRivaWebapp")}
            <ArrowUpRight
              size={12}
              strokeWidth={2.2}
              className="text-ink-faint transition-[transform,color] duration-base ease-riva group-hover:-translate-y-0.5 group-hover:translate-x-0.5 group-hover:text-ink"
              aria-hidden
            />
          </a>
          <LanguagePicker onOpen={() => setOpen(false)} />
          <Link
            href="/login"
            className="group hidden h-9 whitespace-nowrap items-center gap-1.5 rounded-lg bg-signal-500 px-4 text-[13px] font-semibold text-onSignal shadow-subtle transition-all duration-200 ease-riva motion-safe:hover:-translate-y-px hover:bg-signal-600 hover:shadow-card active:translate-y-0 active:shadow-none sm:inline-flex"
          >
            {t("landing.GetStarted")}
            <ArrowUpRight
              size={14}
              strokeWidth={2.2}
              className="transition-transform duration-200 group-hover:translate-x-0.5 group-hover:-translate-y-0.5"
            />
          </Link>
          <button
            ref={menuButtonRef}
            type="button"
            onClick={() => setOpen((value) => !value)}
            aria-expanded={open}
            aria-controls="landing-mobile-nav"
            aria-label={t(open ? "landing.CloseMenu" : "landing.OpenMenu")}
            className="inline-flex size-10 items-center justify-center rounded-lg border border-line bg-surface/70 text-ink transition-colors hover:bg-surfaceMuted lg:hidden"
          >
            {open ? <X size={18} /> : <Menu size={18} />}
          </button>
        </div>
      </div>

      <AnimatePresence>
        {open && (
          <motion.div
            id="landing-mobile-nav"
            initial={reduceMotion ? false : { opacity: 0, y: -8 }}
            animate={{ opacity: 1, y: 0 }}
            exit={reduceMotion ? undefined : { opacity: 0, y: -8 }}
            transition={{ duration: reduceMotion ? 0 : DURATION.base, ease: EASE_OUT }}
            className={styles.panel}
          >
            <nav aria-label={t("landing.Mobile")} className="mx-auto max-w-[1440px] px-5 py-6 sm:px-8">
              <ul className="flex flex-col">
                {NAV_LINKS.map((link, index) => (
                  <li key={link.href}>
                    <a
                      ref={index === 0 ? firstLinkRef : undefined}
                      href={link.href}
                      aria-current={active === link.href ? "location" : undefined}
                      onClick={navigate}
                      className="flex items-center justify-between border-b border-line-soft py-4 text-[17px] font-medium text-ink transition-colors hover:text-signal-400"
                    >
                      {t(link.label)}
                      <ArrowUpRight size={16} className="text-ink-faint" />
                    </a>
                  </li>
                ))}
              </ul>
              <div className="mt-6 flex flex-col gap-3">
                <a
                  data-riva-web-entry="" href={webappHref}
                  onClick={() => setOpen(false)}
                  className="group inline-flex h-12 items-center justify-center gap-2 rounded-lg border border-line bg-surface px-5 text-[14px] font-semibold text-ink transition-colors duration-base ease-riva hover:border-signal-300 hover:bg-surfaceMuted"
                >
                  {t("landing.GetRivaWebapp")}
                  <ArrowUpRight
                    size={15}
                    strokeWidth={2.2}
                    className="text-ink-faint transition-[transform,color] duration-base ease-riva group-hover:-translate-y-0.5 group-hover:translate-x-0.5 group-hover:text-ink"
                    aria-hidden
                  />
                </a>
                <Link
                  href="/login"
                  onClick={() => setOpen(false)}
                  className="inline-flex h-12 items-center justify-center rounded-lg bg-signal-500 px-5 text-[14px] font-semibold text-onSignal"
                >
                  {t("landing.GetStarted")}
                </Link>
              </div>
            </nav>
          </motion.div>
        )}
      </AnimatePresence>
    </header>
  );
}
