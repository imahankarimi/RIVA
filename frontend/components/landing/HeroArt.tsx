import { useEffect, useRef } from "react";

export function HeroArt() {
  const ref = useRef<HTMLCanvasElement>(null);
  useEffect(() => {
    const canvas = ref.current!;
    let disposed = false;
    let stop: (() => void) | undefined;
    import("./heroFlow").then(({ mountFlow }) => {
      if (disposed) return;
      stop = mountFlow(canvas);
      if (!stop) canvas.setAttribute("data-fallback", "");
    }).catch(() => {
      if (!disposed) canvas.setAttribute("data-fallback", "");
    });
    return () => {
      disposed = true;
      stop?.();
      canvas.removeAttribute("data-fallback");
    };
  }, []);

  return <>
    <canvas ref={ref} />
    <svg visibility="hidden" viewBox="-300 -250 600 500" fill="none" stroke="rgb(var(--c-primary-soft-fg))">
      <circle r="192" opacity=".3" />
      {Array.from({ length: 10 }, (_, i) =>
        <ellipse key={i} rx={18+i*19} ry="192" opacity=".15" transform="rotate(14)" />
      )}
      <ellipse rx="226" ry="76" transform="rotate(-23)" opacity=".6" />
      <image href="/brand/riva-mark-dark.svg" x="-112" y="-81" width="224" height="162"
        style={{filter:"drop-shadow(0 2px 6px rgb(var(--c-brand-midnight-navy)/.5))"}} />
    </svg>
  </>;
}
