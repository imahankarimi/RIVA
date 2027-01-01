"use client";

import { useEffect, useState } from "react";
import {
  Activity,
  Bell,
  Brain,
  Building2,
  ChartNoAxesCombined,
  Layers,
  LayoutGrid,
  ListChecks,
  Pause,
  Play,
  Target,
  X,
} from "lucide-react";
import { AnimatePresence, motion } from "framer-motion";
import { DURATION, EASE_OUT } from "@/lib/motion/tokens";
import { useI18n } from "@/lib/i18n";
import { RivaAiIcon } from "@/components/ui/RivaAiIcon";
import { useAdvisorStory } from "./useAdvisorStory";
import { Overview, Health, Findings, Ask, Goals, Plan, Detail } from "./AdvisorWorkspaces";
import { AdvisorForecast } from "./AdvisorForecast";
import s from "./Advisor.module.css";

const pages = [Overview, Health, Findings, AdvisorForecast, Ask, Goals, Plan];
const icons = [LayoutGrid, Activity, Layers, ChartNoAxesCombined, RivaAiIcon, Target, ListChecks];

export type StoryProps = {
  copy: (key: string) => string;
  money: (value: number) => string;
  number: (value: number) => string;
  animate: boolean;
  open: (name: string) => void;
  reviewPlan: () => void;
};

export function Advisor() {
  const { t, locale } = useI18n();
  const {
    track,
    panel,
    cursor,
    scene,
    screen,
    setScreen,
    jump,
    motion: enabled,
    paused,
    setPaused,
    playing,
    replay,
  } = useAdvisorStory(locale);
  const [drawer, open] = useState("");
  useEffect(() => open(""), [scene, replay]);
  useEffect(() => {
    if (!drawer || !panel.current) return;
    const root = panel.current;
    const previous = document.activeElement;
    const layers = [s.chrome, s.rail, s.workspace].map(style => root.querySelector<HTMLElement>("." + style)!);
    layers.forEach(layer => { layer.inert = true; });
    if (paused || !enabled) root.querySelector<HTMLElement>('[data-beat="close"]')?.focus({preventScroll:true});
    return () => {
      layers.forEach(layer => { layer.inert = false; });
      if (previous instanceof HTMLElement && root.contains(previous)) previous.focus({preventScroll:true});
    };
  }, [drawer, panel, paused, enabled]);
  const copy = (key: string) => t("advisorStory." + key);
  const number = (value: number) => value.toLocaleString(locale === "fa" ? "fa-IR" : "en-US");
  const money = (value: number) => "$" + number(value);
  const props = { copy, money, number, animate: enabled && !paused, open, reviewPlan: () => change(6,true) };
  const Workspace = pages[screen]!;
  const change = (index: number, manual: boolean) => {
    open("");
    if (manual) jump(index);
    setScreen(index);
  };
  const transition = { duration: enabled ? DURATION.moderate : 0, ease: EASE_OUT };
  return (
    <section
      id="advisor"
      ref={track}
      data-motion={enabled || undefined}
      className={s.track}
      aria-label={copy("brand")}
    >
      <div className={s.stage}>
        <div className={s.layout}>
          <div className={s.story}>
            <div aria-live="polite" key={scene}>
              <h3>{copy("title" + scene)}</h3>
              <p>{copy("body" + scene)}</p>
            </div>
            <div className={s.transport}>
              <div className={s.progress} aria-hidden>
                <i />
              </div>
              {enabled && (
                <button
                  aria-label={copy(paused ? "play" : "pause")}
                  onClick={() => {
                    open("");
                    setPaused(!paused);
                  }}
                >
                  {paused ? <Play size={16} /> : <Pause size={16} />}
                </button>
              )}
            </div>
          </div>
          <div
            className={s.panel}
            ref={panel}
            data-screen={screen}
            data-scene={scene}
            onPointerDown={(e) => {
              if ((e.target as Element).closest("button")) setPaused(true);
            }}
            onFocus={() => setPaused(true)}
            onKeyDown={(e) => {
              if (e.key === "Escape") open("");
            }}
          >
            <div className={s.chrome}>
              <span className={s.wordmark} aria-label={copy("brand")} role="img" />
              <button data-beat="profile" onClick={() => open("profile")}>
                <Building2 size={17} />
                {copy("studio")}
              </button>
              <span>{copy("sample")}</span>
              <button
                data-beat="memory"
                title={copy("memory")}
                aria-label={copy("memory")}
                onClick={() => open("memory")}
              >
                <Brain size={18} />
              </button>
              <button
                data-beat="hub"
                title={copy("hub")}
                aria-label={copy("hub")}
                onClick={() => open("hub")}
              >
                <Bell size={18} />
              </button>
            </div>
            <div className={s.rail} role="group" aria-label={copy("steps")}>
              {icons.map((Icon, index) => (
                <button
                  key={index}
                  data-beat={"tab" + index}
                  title={copy("name" + index)}
                  aria-label={copy("name" + index)}
                  aria-current={screen === index ? "step" : undefined}
                  onClick={(event) => change(index, event.nativeEvent.isTrusted)}
                >
                  {screen === index && (
                    <motion.span layoutId="story-tab" className={s.active} transition={transition} />
                  )}
                  <Icon size={19} />
                  <span>{copy("name" + index)}</span>
                </button>
              ))}
            </div>
            <div className={s.workspace}>
              <AnimatePresence initial={false}>
                <motion.div
                  key={screen + "-" + locale + "-" + replay}
                  className={s.content}
                  initial={{ opacity: 0, y: 18, scale: 0.985 }}
                  animate={{ opacity: 1, y: 0, scale: 1 }}
                  exit={{ opacity: 0, y: -14, scale: 0.98, pointerEvents: "none" }}
                  transition={transition}
                >
                  <div className={s.heading}>
                    <h4>
                      {copy(screen === 0 ? "overview" : screen === 2 ? "findings" : "name" + screen)}
                    </h4>
                    <span>{copy(screen === 6 ? "date" : "dec")}</span>
                  </div>
                  <Workspace {...props} />
                </motion.div>
              </AnimatePresence>
            </div>
            <AnimatePresence>
              {drawer && (
                <motion.div
                  className={s.drawer}
                  role="region" aria-label={copy(drawer==="goalDetail"?"recover":drawer)}
                  initial={{ x: locale === "fa" ? "-100%" : "100%" }}
                  animate={{ x: 0 }}
                  exit={{ opacity: 0, y: 20 }}
                  transition={transition}
                >
                  <button data-beat="close" aria-label={copy("close")} onClick={() => open("")}>
                    <X size={20} />
                  </button>
                  <Detail {...props} name={drawer} />
                </motion.div>
              )}
            </AnimatePresence>
            <div aria-hidden className={s.cursor} ref={cursor} hidden={!playing}>
              <i />
              <svg viewBox="0 0 32 38">
                <path d="M2 2L29 21L17 22L23 33L17 36L11 24L2 32Z" />
              </svg>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
