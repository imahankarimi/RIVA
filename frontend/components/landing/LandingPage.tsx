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
import { type ReactNode } from "react";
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

/* --------------------------------------------------------------------------
   Shared bits
   -------------------------------------------------------------------------- */

function SectionLabel({
  children,
  tone = "default",
}: {
  children: ReactNode;
  tone?: "default" | "light";
}) {
  return (
    <p
      className={cn(
        "flex items-center gap-2.5 text-[10.5px] font-semibold uppercase tracking-[0.2em]",
        tone === "light" ? "text-warm-white/50" : "text-ink-faint"
      )}
    >
      <span className="h-px w-6 bg-current opacity-50" aria-hidden />
      {children}
    </p>
  );
}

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
      style={{animationDelay: (150 + (start + index) * 42) + "ms"}}>{part}</span>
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
          <p className="text-ink-soft">{dir === "rtl" ? "یک پلتفرم مالی هوشمند که داده‌های کسب‌وکارتان را یکجا جمع می‌کند، پیچیدگی را به شفافیت تبدیل می‌کند و بینش‌هایی را آشکار می‌کند که کسب‌وکارتان را پیش می‌برند." : "An intelligent financial platform that brings your business data together, turns complexity into clarity, and reveals the insights that move your business forward."}</p>
          <div className={styles.actions}>
            <PrimaryCta href="/login">{dir === "rtl" ? "شروع کنید" : "Get Started"}</PrimaryCta>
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
              {dir === "rtl" ? "کاوش در ریوا" : "Explore RIVA"} <span aria-hidden>↓</span>
            </a>
          </div>
        </div>
        <div data-anchor="" className={styles.anchor} aria-hidden><HeroArt /></div>
      </div>
    </section>
  );
}

/* --------------------------------------------------------------------------
   Performance and verification
   -------------------------------------------------------------------------- */

function Performance() {
  const { t } = useI18n();
  return (
    <section id="visibility">
      <div className={styles.year}>
        <div id="decision">
          <SectionLabel>{t("story.profitLabel")}</SectionLabel>
          <h2>{t("story.reportTitle")}</h2>
          <p>{t("story.reportBody")}</p>
        </div>
        <p className={styles.bridge}>{t("story.bridge")}</p>
        <HeroVisual />
      </div>
    </section>
  );
}

/* --------------------------------------------------------------------------
   Page
   -------------------------------------------------------------------------- */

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
          <Reach />
          <MeetRivaAI />
          <AdvisorIntro />
          <Advisor />
          <Architecture />
          <PaymentLanding />
        </div>
        <Performance />
        <CapabilitySequence />
        <Closing />
      </main>
      <LandingFooter />
    </div>
  );
}
