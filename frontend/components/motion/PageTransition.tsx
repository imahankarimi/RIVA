"use client";

import { usePathname } from "next/navigation";
import { useLayoutEffect, useRef, type ComponentProps } from "react";
import { DURATION, EASE_OUT } from "@/lib/motion/tokens";

// Keep one live scroll viewport. Link feedback never waits for the router
// and restores itself even if navigation is cancelled or slow.
export function PageTransition(props: ComponentProps<"main">) {
  const path = usePathname();
  const viewport = useRef<HTMLElement>(null);

  useLayoutEffect(() => {
    const main = viewport.current!;
    const reduced = matchMedia("(prefers-reduced-motion: reduce)");
    let animation: Animation | undefined;
    function fade(opacity: number[], duration: number) {
      animation?.cancel();
      if (!document.documentElement.dataset.rivaCrossing && !reduced.matches && main.animate) {
        animation = main.animate({ opacity }, {
          duration: duration * 1000,
          easing: `cubic-bezier(${EASE_OUT.join(",")})`,
        });
      }
    }
    function leave(event: MouseEvent) {
      if (event.button || event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return;
      const link = event.target instanceof Element && event.target.closest<HTMLAnchorElement>("a[href]");
      if (!link || link.target || link.hasAttribute("download") || link.origin !== location.origin ||
          link.pathname === path || link.pathname === "/advisor" || !link.closest(".riva-internal")) return;
      fade([1, 0.88, 1], DURATION.base);
    }
    fade([0.84, 1], DURATION.moderate);
    document.addEventListener("click", leave, true);
    return () => {
      animation?.cancel();
      document.removeEventListener("click", leave, true);
    };
  }, [path]);

  return <main ref={viewport} {...props} />;
}
