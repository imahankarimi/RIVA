"use client";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { useEffect, useLayoutEffect, useState, type MouseEvent } from "react";
import {
  advisorNavItems,
  navItems,
  primaryNavItems,
} from "../layout/nav-items";
import { DURATION, EASE_REVEAL } from "@/lib/motion/tokens";
import "./transition.css";

export const advisorPath = advisorNavItems[0].href;
const home = primaryNavItems[0].href;

// Only registered main-app pages can be return targets, even on copied URLs.
function destination(value: string | null) {
  if (!value?.startsWith("/") || value.startsWith("//")) return home;
  try {
    const url = new URL(value, location.origin);
    if (
      url.origin === location.origin &&
      navItems.some((x) => x.href === url.pathname)
    )
      return url.pathname + url.search + url.hash;
  } catch {}
  return home;
}

export function useAdvisorEntry(active: boolean) {
  const path = usePathname();
  const [origin, set] = useState(path);
  useEffect(() => {
    if (active) set(destination(path + location.search + location.hash));
  }, [active, path]);
  return advisorPath + "?returnTo=" + encodeURIComponent(origin);
}

// The App Router commits asynchronously. Release the snapshot on commit,
// with a bounded fallback if navigation is interrupted or slow.
let pending: (() => void) | undefined;
export function useCrossing() {
  const router = useRouter();
  return (
    event: MouseEvent<HTMLAnchorElement>,
    direction: "enter" | "leave",
  ) => {
    if (
      event.defaultPrevented ||
      event.button !== 0 ||
      event.metaKey ||
      event.ctrlKey ||
      event.shiftKey ||
      event.altKey ||
      !document.startViewTransition ||
      matchMedia("(prefers-reduced-motion: reduce)").matches
    )
      return;
    const target =
      direction === "enter"
        ? advisorPath +
          "?returnTo=" +
          encodeURIComponent(
            destination(location.pathname + location.search + location.hash),
          )
        : event.currentTarget.getAttribute("href");
    if (!target) return;
    event.preventDefault();
    pending?.();
    const root = document.documentElement;
    root.dataset.rivaCrossing = direction;
    root.style.setProperty("--cross-time", DURATION.entrance + "s");
    root.style.setProperty(
      "--cross-ease",
      "cubic-bezier(" + EASE_REVEAL.join(",") + ")",
    );
    let transition: ViewTransition;
    try {
      transition = document.startViewTransition(
        () =>
          new Promise<void>((resolve) => {
            const timer = setTimeout(() => {
              transition.skipTransition();
              finish();
            }, 450);
            const finish = () => {
              clearTimeout(timer);
              if (pending === finish) pending = undefined;
              resolve();
            };
            pending = finish;
            router.push(target);
          }),
      );
    } catch {
      delete root.dataset.rivaCrossing;
      router.push(target);
      return;
    }
    // Slow route commits can deliberately skip the visual transition.
    void transition.ready.catch(() => undefined);
    transition.finished.finally(() => {
      if (!pending && root.dataset.rivaCrossing === direction)
        delete root.dataset.rivaCrossing;
    });
  };
}

export function useCrossingCommit() {
  const path = usePathname();
  useLayoutEffect(() => {
    pending?.();
  }, [path]);
}

export function BackToRiva() {
  const [href, set] = useState<string>(home);
  const cross = useCrossing();
  useLayoutEffect(
    () =>
      set(destination(new URLSearchParams(location.search).get("returnTo"))),
    [],
  );
  return (
    <Link
      className="riva-return"
      aria-label="Back to RIVA"
      title="Back to RIVA"
      href={href}
      onClick={(e) => cross(e, "leave")}
    >
      <svg width="22" height="22" viewBox="0 0 24 24" fill="none"
        stroke="currentColor" strokeWidth="1.8" strokeLinecap="round"
        strokeLinejoin="round" aria-hidden="true">
        <path opacity=".65" d="M14 9h1a5 5 0 0 1 0 10H8" />
        <path className="return-arrow" d="M14 9H3m5-5-5 5 5 5" />
      </svg>
      <span>Return to RIVA</span>
    </Link>
  );
}
