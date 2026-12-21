"use client";

import { Root } from "@bsmnt/scrollytelling";
import type { ScrollTrigger } from "gsap/ScrollTrigger";
import { useMemo, useRef, type RefObject } from "react";
import { useI18n } from "@/lib/i18n";
import { useStoryMotion } from "./useStoryMotion";
import s from "./CapabilitySequence.module.css";

const topics = ["intelligence", "transactions", "accounts", "assistant", "reports", "operations"];

function Entry({ index, topic, section, motion }: {
  index: number; topic: string; section: RefObject<HTMLElement>; motion: boolean;
}) {
  const { t, locale } = useI18n();
  const number = String(index + 1).padStart(2, "0");
  const display = locale === "fa" ? number.replace(/\d/g, d => "۰۱۲۳۴۵۶۷۸۹"[Number(d)]!) : number;
  const callbacks = useMemo(() => {
    const enter = () => {
      const root = section.current;
      if (!root) return;
      const counter = root.querySelector("output");
      if (counter) counter.textContent = display;
    };
    return {
      onEnter: enter, onEnterBack: enter,
      onToggle: ({ trigger, isActive }: ScrollTrigger) => trigger?.toggleAttribute("data-lit", isActive),
    };
  }, [display, section]);
  return (
    <Root start="top 70%" end="bottom 30%" disabled={!motion} callbacks={callbacks}>
      <li className={s.item}>
        <bdi dir="ltr">{display}</bdi>
        <div>
          <h3>{t("capabilityStory." + topic)}</h3>
          <p>{t("capabilityStory." + topic + "Body")}</p>
        </div>
      </li>
    </Root>
  );
}

export function CapabilitySequence() {
  const section = useRef<HTMLElement>(null);
  const { t, dir, locale } = useI18n();
  const motion = useStoryMotion();
  return (
    <div id="platform" className="landing-on-navy bg-deep-navy text-warm-white">
      <section ref={section} id="capabilities" className={s.scene} dir={dir}
        data-animated={motion} aria-labelledby="capability-heading">
        <div className={s.layout}>
          <header>
            <output aria-hidden="true" dir="ltr" key={locale + motion}>{locale === "fa" ? "۰۶" : "06"}</output>
            <h2 id="capability-heading">{t("capabilityStory.title")}</h2>
            <p>{t("capabilityStory.intro")}</p>
          </header>
          <ol>
            {topics.map((topic, index) =>
              <Entry key={topic} {...{ topic, index, motion, section }} />
            )}
          </ol>
        </div>
      </section>
    </div>
  );
}
