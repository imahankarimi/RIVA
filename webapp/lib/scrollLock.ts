/**
 * Shared scroll lock for overlays (modal, dialog, sheet, bottom sheet).
 *
 * RIVA Web scrolls inside `#webapp-main-scroll`, not on <body>, so locking only
 * the body left the page behind an open overlay free to scroll on touch devices.
 * This module locks the real scroller (plus the body as a desktop fallback) and
 * restores the exact previous inline styles when the last overlay closes.
 *
 * A reference count keeps nested overlays safe: closing the inner one never
 * unlocks the page while another one is still open.
 */

import { useEffect } from "react";

const SCROLL_CONTAINER_ID = "webapp-main-scroll";

let lockCount = 0;

type SavedScrollState = {
  main: HTMLElement | null;
  mainOverflowY: string;
  mainPaddingInlineEnd: string;
  bodyOverflow: string;
  bodyOverscrollBehavior: string;
};

let saved: SavedScrollState | null = null;

function getScrollContainer(): HTMLElement | null {
  return document.getElementById(SCROLL_CONTAINER_ID);
}

function applyLock() {
  const main = getScrollContainer();
  saved = {
    main,
    mainOverflowY: main?.style.overflowY ?? "",
    mainPaddingInlineEnd: main?.style.paddingInlineEnd ?? "",
    bodyOverflow: document.body.style.overflow,
    bodyOverscrollBehavior: document.body.style.overscrollBehaviorY,
  };

  if (main) {
    // Compensate for the scrollbar the scroller loses while locked so the
    // layout underneath does not shift horizontally when an overlay opens.
    const gutter = main.offsetWidth - main.clientWidth;
    main.style.overflowY = "hidden";
    if (gutter > 0) {
      const current = parseFloat(main.style.paddingInlineEnd || "0") || 0;
      main.style.paddingInlineEnd = `${current + gutter}px`;
    }
  }

  document.body.style.overflow = "hidden";
  document.body.style.overscrollBehaviorY = "none";
}

function releaseLock() {
  if (!saved) return;
  const state = saved;
  saved = null;
  if (state.main) {
    state.main.style.overflowY = state.mainOverflowY;
    state.main.style.paddingInlineEnd = state.mainPaddingInlineEnd;
  }
  document.body.style.overflow = state.bodyOverflow;
  document.body.style.overscrollBehaviorY = state.bodyOverscrollBehavior;
}

/** Acquire a lock. The returned release function is safe to call more than once. */
export function lockScroll(): () => void {
  if (typeof document === "undefined") return () => {};
  lockCount += 1;
  if (lockCount === 1) applyLock();
  let released = false;
  return () => {
    if (released) return;
    released = true;
    lockCount = Math.max(0, lockCount - 1);
    if (lockCount === 0) releaseLock();
  };
}

/** True while any overlay holds the page scroll lock. */
export function isScrollLocked(): boolean {
  return lockCount > 0;
}

/** React helper: locks while `active` is true and always releases on unmount. */
export function useScrollLock(active: boolean) {
  useEffect(() => {
    if (!active) return;
    return lockScroll();
  }, [active]);
}