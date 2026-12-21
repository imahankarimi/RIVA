import { useEffect, useRef } from "react";
import Lenis from "lenis";
import gsap from "gsap";
import { ScrollTrigger } from "gsap/ScrollTrigger";

import { instrument } from "./instrument";
import { animatePayment } from "./usePaymentMotion";

export function useJourney(dir: string) {
  const page = useRef<HTMLDivElement>(null);
  const smoothScroll = useRef<Lenis | null>(null);

  function backToTop() {
    // Clear the previous section anchor without navigating or reloading.
    if (location.hash) {
      history.replaceState(history.state, "", location.pathname + location.search);
    }

    const lenis = smoothScroll.current;
    if (!lenis) {
      const reduced = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
      window.scrollTo({ top: 0, behavior: reduced ? "instant" : "smooth" });
      return;
    }

    const distance = Math.abs(lenis.animatedScroll);
    const screens = distance / Math.max(1, window.innerHeight);
    const duration = gsap.utils.clamp(.55, 3.5, .45 + .38 * Math.sqrt(screens));
    lenis.scrollTo(0, {
      duration,
      easing: gsap.parseEase(screens > 4 ? "power2.inOut" : "sine.inOut"),
    });
  }
  const scene = useRef<ReturnType<typeof instrument> | null>(null);
  useEffect(() => {
    const root = page.current!;
    scene.current = instrument(root);
    gsap.registerPlugin(ScrollTrigger);
    const media = gsap.matchMedia();
    media.add("(prefers-reduced-motion: no-preference) and (pointer: fine)", () => {
      const lenis = new Lenis({
        autoRaf:false, lerp:.115, anchors:true,
        prevent: () => document.body.style.overflow === "hidden",
      });
      smoothScroll.current = lenis;
      const tick = (seconds:number) => lenis.raf(seconds*1000);
      lenis.on("scroll", ScrollTrigger.update);
      gsap.ticker.add(tick);
      return () => {
        smoothScroll.current = null;
        gsap.ticker.remove(tick);
        lenis.destroy();
      };
    });
    media.add("(prefers-reduced-motion: no-preference)", () => {
      animatePayment(root);
      const signoff = root.querySelector("[data-signoff]")!;
      gsap.from(signoff,{clipPath:"inset(100% 0 0)",ease:"power1.out",
        scrollTrigger:{trigger:signoff,start:"top bottom",end:"clamp(bottom 91%)",scrub:true}});
    });
    // Disclosures, translated copy and tab panels can move downstream scenes
    // without resizing the viewport. Measure after the new layout settles.
    let frame = 0;
    const layout = new ResizeObserver(() => {
      cancelAnimationFrame(frame);
      frame = requestAnimationFrame(() => ScrollTrigger.refresh());
    });
    layout.observe(root);
    return () => {
      layout.disconnect();
      cancelAnimationFrame(frame);
      media.revert();
      scene.current?.destroy();
      scene.current = null;
    };
  }, []);

  useEffect(() => {
    scene.current?.syncDirection();
  }, [dir]);
  return { page, backToTop };
}
