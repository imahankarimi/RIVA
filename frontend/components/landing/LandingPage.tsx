"use client";
import { enterRiva } from "../../../design-system/RivaLoading";
import { Architecture } from "./Architecture";
import { Advisor } from "./Advisor";
import { AdvisorIntro } from "./AdvisorIntro";
import { Reach } from "./Reach";
import { MeetRivaAI } from "./MeetRivaAI";
import { IntelligenceStory } from "./IntelligenceStory";

import { useI18n } from "@/lib/i18n";

import { ArrowRight } from "lucide-react";
import Link from "next/link";
import { type ReactNode, useState } from "react";
import { CapabilitySequence } from "./CapabilitySequence";
import { PaymentLanding } from "./PaymentLanding";
import { useJourney } from "./useJourney";

import styles from "./Journey.module.css";
import { Closing } from "./Closing";
import { HeroArt } from "./HeroArt";
import { HeroVisual } from "@/components/landing/HeroVisual";
import { LandingFooter } from "@/components/landing/LandingFooter";
import { LandingNav } from "@/components/landing/LandingNav";

import { cn } from "@/lib/utils";
import tail from "./Continuum.module.css";

/* --------------------------------------------------------------------------
   Shared bits
   -------------------------------------------------------------------------- */

function PrimaryCta({
  href,
  children,
  tone = "default",
  className,
}: {
  href: string;
  children: ReactNode;
  tone?: "default" | "light";
  className?: string;
}) {
  return (
    <Link
      href={href}
      className={cn(
        "group inline-flex h-12 items-center justify-center gap-2 rounded-lg px-5 text-[14px] font-semibold shadow-subtle transition-all duration-200 ease-riva hover:-translate-y-0.5 active:translate-y-0",
        tone === "light"
          ? "bg-warm-white text-deep-ink hover:bg-warm-white/90"
          : "bg-signal-500 text-onSignal hover:bg-signal-600",
        className
      )}
    >
      {children}
      <ArrowRight
        size={15}
        strokeWidth={2.2}
        className="flip-rtl transition-transform duration-200 group-hover:translate-x-0.5"
        aria-hidden
      />
    </Link>
  );
}

// Keep joining scripts intact. The visual spans are hidden from assistive
// technology so the complete heading is read as a single phrase.
function titleRun(text: string, start: number, rtl: boolean) {
  const parts = rtl ? [text] : Array.from(text);
  return parts.map((part, index) => part === " " ? " " : (
    <span key={index} className={styles.letter}
      style={{animationDelay: (80 + (start + index) * 22) + "ms"}}>{part}</span>
  ));
}

function Hero() {
  const { t, dir } = useI18n();
  const first = t("landing.BeyondAccounting");
  const into = t("landing.Into");
  const last = t("landing.Intelligence");
  const rtl = dir === "rtl";
  return (
    <section id="top" className={styles.hero}>
      <div className={styles.intro}>
        <div className={styles.statement}>
          <h1 className="font-display" aria-label={first+" "+into+" "+last}>
            <span aria-hidden="true">{titleRun(first,0,rtl)}</span>
            <br />
            <span aria-hidden="true">{titleRun(into,rtl ? 1 : first.length,rtl)}{" "}
              <span className={styles.emphasis}>{titleRun(last,rtl ? 2 : first.length+into.length+1,rtl)}</span>
            </span>
          </h1>
          <p className="text-ink-soft">{t("landingStory.hero")}</p>
          <div className={styles.actions}>
            <PrimaryCta href="/login">{t("landing.GetStarted")}</PrimaryCta>
            <a
              href="#riva-ai"
              onClick={(event) => {
                // Lenis handles anchor clicks on fine pointers.
                if (event.metaKey || event.ctrlKey || event.shiftKey || event.altKey ||
                    !window.matchMedia("(pointer: coarse) and (prefers-reduced-motion: no-preference)").matches) return;
                const hash = event.currentTarget.hash;
                const target = document.querySelector(hash);
                if (!target) return;
                event.preventDefault();
                if (location.hash !== hash) history.pushState(null, "", hash);
                target.scrollIntoView({ behavior: "smooth" });
              }}
            >
              {t("landingStory.explore")} <span aria-hidden>↓</span>
            </a>
          </div>
        </div>
        <div data-anchor="" className={styles.anchor} aria-hidden><HeroArt /></div>
      </div>
    </section>
  );
}

// The question follows the month selected in the preceding report.
function CashStory() {
  const [month, select] = useState(2);
  const [costs, compareCosts] = useState(false);
  return <>
    <Reach index={month} choose={index => { select(index); compareCosts(false); }} />
    <MeetRivaAI month={month} costs={costs} onChange={compareCosts} />
  </>;
}

export function LandingPage() {
  const { dir, t } = useI18n();
  const { page, backToTop } = useJourney(dir);
  return (
    <div ref={page} onClickCapture={enterRiva} onAuxClickCapture={enterRiva} data-landing="" dir={dir} className={styles.page}>
      {dir === "ltr" && (
        <link rel="preload" href="/fonts/landing/Geist-Variable.woff2" as="font" type="font/woff2" crossOrigin="anonymous" />
      )}
      <a
        href="#main"
        className="sr-only focus:not-sr-only focus:fixed focus:left-4 focus:top-4 focus:z-[60] focus:rounded-lg focus:bg-signal-500 focus:px-4 focus:py-2.5 focus:text-[13px] focus:font-semibold focus:text-onSignal"
      >
        {t("landing.SkipToContent")}
      </a>
      <LandingNav onBackToTop={backToTop} />
      <canvas aria-hidden data-instrument="" className={styles.instrument} />
      <main id="main">
        <div data-opening="">
          <Hero />
          <IntelligenceStory />
          <CashStory />
          <AdvisorIntro />
          <Advisor />
        </div>
        <div className={tail.story}>
          <Architecture />
          <PaymentLanding />
          <HeroVisual />
          <CapabilitySequence />
          <Closing />
        </div>
      </main>
      <LandingFooter />
    </div>
  );
}
