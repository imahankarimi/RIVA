import { flushSync } from "react-dom";
import type { Locale } from "@/lib/i18n";

// Animate independent blocks, never the scroll tracks or their sticky containers.
const blocks = [
  ":scope > header > div:first-child > *",
  ":scope > footer > div > div > div",
  ":scope > footer > div > div > p",
  "main :is(h1,h2,h3,p,small,a,button,label,figure,dl,table,article,[data-step],[data-sheet],[data-key],[data-chart])",
].join(",");

function visibleBlocks(page: HTMLElement) {
  const groups = new Set<Element>();
  // Skip offscreen chapters before measuring their individual text blocks.
  const offscreen = new Set<Element>();
  for (const section of page.querySelectorAll("main section")) {
    const rect = section.getBoundingClientRect();
    if (rect.height && (rect.bottom <= 0 || rect.top >= innerHeight)) offscreen.add(section);
  }
  for (const node of page.querySelectorAll<HTMLElement>(blocks)) {
    let parent = node.parentElement;
    while (parent && parent !== page && !groups.has(parent) && !offscreen.has(parent)) parent = parent.parentElement;
    if (parent !== page) continue;
    const rect = node.getBoundingClientRect();
    if (rect.height && rect.bottom > 0 && rect.top < innerHeight &&
        rect.right > 0 && rect.left < innerWidth) groups.add(node);
  }
  return groups;
}

function animateBlocks(page: HTMLElement, sign: number, entering: boolean) {
  return Array.from(visibleBlocks(page), (node, index) => {
    // Individual translate and filter leave GSAP's transform and opacity intact.
    const distance = entering ? -14 : 9;
    const hidden = { translate: `${distance * sign}px ${entering ? 5 : -2}px`, filter: "opacity(0)" };
    const visible = { translate: "0px 0px", filter: "opacity(1)" };
    const clearance = entering && node.closest("#top") && innerWidth > 900 ? 90 : 0;
    return node.animate(entering ? [hidden, visible] : [visible, hidden], {
      duration: entering ? 340 : 145,
      delay: clearance + Math.min(index, 6) * (entering ? 22 : 8),
      easing: entering ? "cubic-bezier(.16,1,.3,1)" : "cubic-bezier(.4,0,1,1)",
      fill: entering ? "backwards" : "forwards",
    });
  });
}

export async function transitionLanguage(page: HTMLElement, locale: Locale, commit: () => void) {
  if (page.hasAttribute("data-switching")) return;
  page.setAttribute("data-switching", "");
  const reduced = matchMedia("(prefers-reduced-motion: reduce)").matches;
  const sign = locale === "fa" ? 1 : -1;
  const outgoing = reduced ? [] : animateBlocks(page, sign, false);
  try {
    await Promise.allSettled(outgoing.map(animation => animation.finished));
    if (!page.isConnected) return;
    const canvas = page.querySelector<HTMLCanvasElement>("[data-instrument]");
    const before = canvas?.getBoundingClientRect();
    const y = window.scrollY;
    const atEnd = document.documentElement.scrollHeight - innerHeight - y <= 1;
    flushSync(commit);
    // A translated footer can change the maximum reachable scroll offset.
    const limit = document.documentElement.scrollHeight - innerHeight;
    const top = atEnd ? limit : Math.min(y, limit);
    if (Math.abs(window.scrollY - top) > 1) window.scrollTo({ top, behavior: "instant" });
    outgoing.forEach(animation => animation.cancel());
    if (reduced) return;

    const incoming = animateBlocks(page, sign, true);
    if (canvas && before) {
      const after = canvas.getBoundingClientRect();
      // Bridge the mirrored anchors while the renderer continues drawing.
      incoming.push(canvas.animate([
        { translate: `${before.left - after.left}px ${before.top - after.top}px` },
        { translate: "0px 0px" },
      ], { duration: 390, easing: "cubic-bezier(.22,.75,.22,1)" }));
    }
    await Promise.allSettled(incoming.map(animation => animation.finished));
  } finally {
    page.removeAttribute("data-switching");
  }
}
