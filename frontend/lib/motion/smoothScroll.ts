/**
 * RIVA — Lenis + GSAP ScrollTrigger bridge
 * =========================================================================
 * Wires Lenis smooth scrolling into GSAP's ScrollTrigger so both engines
 * drive the same scroll position instead of fighting each other.
 *
 * Nothing in the app imports this yet. It is prepared infrastructure for
 * motion work; the current landing page is untouched.
 *
 * USAGE (client component only)
 * -----------------------------
 *   "use client";
 *   import { useEffect } from "react";
 *   import { installSmoothScroll } from "@/lib/motion/smoothScroll";
 *
 *   useEffect(() => installSmoothScroll(), []);
 *
 * The returned cleanup destroys the Lenis instance and its ScrollTrigger
 * listener. Safe to call in React 18 Strict Mode (mount → unmount → mount).
 *
 * NOTES
 * -----
 * - Respects `prefers-reduced-motion`: returns a no-op cleanup and leaves
 *   native scrolling in place.
 * - GSAP's ScrollTrigger is registered once, lazily, on first install.
 * - Lenis must be ticked from the GSAP ticker (not its own rAF loop) so
 *   ScrollTrigger.update() runs in the same frame as the scroll position.
 */

import Lenis from "lenis";
import { gsap } from "gsap";
import { ScrollTrigger } from "gsap/ScrollTrigger";

let registered = false;

function ensureScrollTriggerRegistered(): void {
  if (registered) return;
  gsap.registerPlugin(ScrollTrigger);
  registered = true;
}

export interface SmoothScrollOptions {
  /** Lenis lerp (0–1). Lower = heavier glide. Default 0.1. */
  lerp?: number;
  /** Optional wheel multiplier. Default 1. */
  wheelMultiplier?: number;
  /** Optional touch multiplier. Default 1. */
  touchMultiplier?: number;
}

export function installSmoothScroll(options: SmoothScrollOptions = {}): () => void {
  if (typeof window === "undefined") return () => {};
  if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return () => {};

  ensureScrollTriggerRegistered();

  const lenis = new Lenis({
    lerp: options.lerp ?? 0.1,
    wheelMultiplier: options.wheelMultiplier ?? 1,
    touchMultiplier: options.touchMultiplier ?? 1,
    autoRaf: false,
  });

  // Keep ScrollTrigger in lockstep with Lenis's scroll position.
  const onScroll = () => ScrollTrigger.update();
  lenis.on("scroll", onScroll);

  // Drive Lenis from GSAP's ticker so there is one rAF loop, not two.
  const raf = (time: number) => lenis.raf(time * 1000);
  gsap.ticker.add(raf);
  gsap.ticker.lagSmoothing(0);

  return () => {
    lenis.off("scroll", onScroll);
    gsap.ticker.remove(raf);
    lenis.destroy();
  };
}
