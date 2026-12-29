"use client";

import Image from "next/image";
import { useEffect, useRef } from "react";
import { createAuthSculpture } from "../../../design-system/auth-instrument";

export function AuthInstrument({ signup, paused }: { signup: boolean; paused: boolean }) {
  const ref = useRef<HTMLCanvasElement>(null);
  const pose = useRef({ signup, paused });
  const refresh = useRef<() => void>();
  useEffect(() => {
    pose.current = { signup, paused };
    refresh.current?.();
  }, [signup, paused]);

  useEffect(() => {
    const canvas = ref.current;
    if (!canvas) return;
    const model = createAuthSculpture(canvas);
    if (!model) return;
    const reduced = matchMedia("(prefers-reduced-motion: reduce)");
    let visible = true, lost = false;
    let frame = 0, last = 0, elapsed = 0;
    let open = Number(pose.current.signup);
    let x = 0, y = 0, targetX = 0, targetY = 0;
    const draw = (now: number) => {
      frame = 0;
      if (lost || !visible || document.hidden) return;
      const still = reduced.matches || pose.current.paused;
      if (still || !last || now-last >= 30) {
        const dt = last ? Math.min((now-last)/1000,.065) : 0;
        last = now;
        if (!still) elapsed += dt;
        const ease = still ? 1 : 1-Math.exp(-dt*4);
        open += (Number(pose.current.signup)-open)*ease;
        x += (targetX-x)*ease;
        y += (targetY-y)*ease;
        model.draw(elapsed,open,x,y,still ? 1 : 1-Math.exp(-elapsed*2.8));
        canvas.dataset.ready = "true";
      }
      if (!still) frame = requestAnimationFrame(draw);
    };
    const sync = () => {
      cancelAnimationFrame(frame);
      last = 0;
      draw(performance.now());
    };
    const resize = () => {
      const rect = canvas.getBoundingClientRect();
      const ratio = Math.min(devicePixelRatio,1.65,1100/Math.max(rect.width,rect.height,1));
      canvas.width = Math.max(1,Math.round(rect.width*ratio));
      canvas.height = Math.max(1,Math.round(rect.height*ratio));
      sync();
    };
    const move = (event: PointerEvent) => {
      if (event.pointerType === "touch") return;
      const rect = canvas.getBoundingClientRect();
      targetX = 2*(event.clientX-rect.left)/rect.width-1;
      targetY = 2*(event.clientY-rect.top)/rect.height-1;
    };
    const leave = () => { targetX = targetY = 0; };
    const contextLost = () => { lost = true; delete canvas.dataset.ready; cancelAnimationFrame(frame); };
    const observer = typeof IntersectionObserver === "undefined" ? null : new IntersectionObserver(([entry]) => {
      visible = Boolean(entry?.isIntersecting);
      sync();
    });
    const sizing = typeof ResizeObserver === "undefined" ? null : new ResizeObserver(resize);
    observer?.observe(canvas);
    sizing?.observe(canvas);
    refresh.current = sync;
    reduced.addEventListener("change",sync);
    document.addEventListener("visibilitychange",sync);
    canvas.addEventListener("webglcontextlost",contextLost);
    canvas.addEventListener("pointermove",move);
    canvas.addEventListener("pointerleave",leave);
    resize();
    return () => {
      refresh.current = undefined;
      cancelAnimationFrame(frame);
      observer?.disconnect();
      sizing?.disconnect();
      reduced.removeEventListener("change",sync);
      document.removeEventListener("visibilitychange",sync);
      canvas.removeEventListener("webglcontextlost",contextLost);
      canvas.removeEventListener("pointermove",move);
      canvas.removeEventListener("pointerleave",leave);
      model.dispose();
    };
  }, []);
  return <div className="riva-auth-instrument" data-paused={paused} aria-hidden="true">
    <canvas ref={ref} />
    <Image src="/brand/auth-sculpture.webp" alt="" width={650} height={650} unoptimized />
  </div>;
}
