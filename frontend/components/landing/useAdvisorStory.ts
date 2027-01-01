import { useEffect, useRef, useState } from "react";
import { DURATION } from "@/lib/motion/tokens";
import gsap from "gsap";
import { useStoryMotion } from "./useStoryMotion";

// Each beat targets a rendered control, then holds the result for reading.
const sequences = [
  [
    ["evidence", 2.6],
    ["close", 0.7],
    ["hub", 1.9],
    ["close", 1.4],
  ],
  [
    ["profit", 1.6],
    ["cash", 1.6],
    ["margin", 2],
    ["revenue", 1.5],
  ],
  [
    ["finding", 2.8],
    ["opp", 2.8],
    ["risks", 2.2],
    ["all", 1],
  ],
  [
    ["best", 1.6],
    ["worst", 1.8],
    ["expected", 1],
    ["adjust", 2],
    ["adjust", 0.8],
  ],
  [
    ["ask", 1.9],
    ["send", 3.9],
    ["memory", 2],
    ["close", 0.8],
    ["clear", 0.6],
  ],
  [
    ["growthGoal", 2],
    ["marginGoal", 2],
    ["goalDetail", 2.2],
    ["close", 0.9],
  ],
  [
    ["recommendation", 1],
    ["task1", 2.2],
    ["task1", 1],
    ["plan", 1.3],
  ],
] as const;

const last = sequences.length - 1;

export function useAdvisorStory(locale: string) {
  const track = useRef<HTMLElement>(null);
  const panel = useRef<HTMLDivElement>(null);
  const cursor = useRef<HTMLDivElement>(null);
  const [scene, setScene] = useState(0);
  const [visible, setVisible] = useState(false);
  const [paused, setPaused] = useState(false);
  const [screen, setScreen] = useState(0);
  const [replay, setReplay] = useState(0);
  const motion = useStoryMotion();
  const playing = motion && !paused && visible;

  useEffect(() => {
    const section = track.current!;
    const stage = section.firstElementChild as HTMLElement;
    const update = () => {
      const distance = section.offsetHeight - stage.offsetHeight;
      if (distance <= 0) return;
      const progress = -section.getBoundingClientRect().top / distance;
      section.style.setProperty("--position", String(Math.min(1, Math.max(0, progress))));
      setScene(Math.max(0, Math.min(last, Math.round(progress * last))));
    };
    const observer = new IntersectionObserver(([entry]) => {
      setVisible(!!entry?.isIntersecting && !document.hidden);
      if (entry?.isIntersecting) {
        update();
        window.addEventListener("scroll", update, { passive: true });
      } else window.removeEventListener("scroll", update);
    });
    const refresh = () => {
      observer.disconnect();
      observer.observe(panel.current!);
      update();
    };
    refresh();
    window.addEventListener("resize", refresh);
    document.addEventListener("visibilitychange", refresh);
    return () => {
      observer.disconnect();
      window.removeEventListener("scroll", update);
      window.removeEventListener("resize", refresh);
      document.removeEventListener("visibilitychange", refresh);
    };
  }, []);

  const jump = (index: number) => {
    const section = track.current!;
    const distance = section.offsetHeight - section.firstElementChild!.clientHeight;
    if (distance > 0)
      window.scrollBy(0, section.getBoundingClientRect().top + (distance * index) / last);
    setScene(index);
  };

  useEffect(() => {
    if (!playing) {
      setScreen(scene);
      return;
    }
    const root = panel.current!;
    const pointer = cursor.current!;
    const pulse = pointer.firstElementChild!;
    const timeline = gsap.timeline();
    const loop = gsap.timeline({ repeat: -1, paused: true });
    const target = (name: string) => root.querySelector<HTMLButtonElement>(`[data-beat="${name}"]`);
    const aim = (name: string) => {
      const button = target(name);
      if (!button) return;
      const box = (button.querySelector("i") ?? button).getBoundingClientRect();
      const bounds = root.getBoundingClientRect();
      gsap.to(pointer, {
        x: box.left - bounds.left + box.width * 0.62,
        y: box.top - bounds.top + box.height * 0.62,
        opacity: 1,
        duration: DURATION.reveal,
        ease: "power2.inOut",
        overwrite: true,
      });
    };
    const beat = (sequence: gsap.core.Timeline, name: string, hold: number) => {
      sequence
        .call(() => aim(name))
        .to(pointer, { scale: 0.78, duration: DURATION.fast }, "+=.76")
        .call(() => target(name)?.click())
        .fromTo(
          pulse,
          { scale: 0.3, opacity: 1 },
          { scale: 2, opacity: 0, duration: DURATION.slow, immediateRender: false },
        )
        .to(pointer, { scale: 1, duration: DURATION.base }, "<")
        .to({}, { duration: hold });
    };
    // Only the entry click changes workspaces. Replays stay in this chapter.
    if (Number(root.dataset.screen) !== scene) beat(timeline, "tab" + scene, 0.15);
    else setReplay((value) => value + 1);
    for (const [name, hold] of sequences[scene]!) beat(loop, name, hold);
    timeline.call(() => {
      loop.play();
    });
    return () => {
      loop.kill();
      timeline.kill();
      gsap.killTweensOf(pointer);
      gsap.set(pointer, { scale: 1 });
      gsap.set(pulse, { opacity: 0 });
    };
  }, [scene, playing, locale]);

  return {
    track,
    panel,
    cursor,
    scene,
    screen,
    setScreen,
    jump,
    motion,
    paused,
    setPaused,
    playing,
    replay,
  };
}
