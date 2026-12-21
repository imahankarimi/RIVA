import { useEffect, useRef } from "react";
import gsap from "gsap";
import { ScrollTrigger } from "gsap/ScrollTrigger";
import s from "./AdvisorIntro.module.css";

export function AdvisorIntro() {
  const track = useRef<HTMLElement>(null);
  const title = useRef<HTMLHeadingElement>(null);
  const letter = useRef<HTMLSpanElement>(null);

  useEffect(() => {
    gsap.registerPlugin(ScrollTrigger);
    const media = gsap.matchMedia();
    media.add("(prefers-reduced-motion: no-preference)", () => {
      const section = track.current!;
      const heading = title.current!;
      const target = letter.current!;
      const context = document.createElement("canvas").getContext("2d")!;
      const baseline = target.querySelector("i")!;
      // Measure the visible glyph relative to its baseline, without scroll transforms.
      const measure = () => {
        section.setAttribute("data-measuring", "");
        const style = getComputedStyle(target);
        context.font = style.fontWeight + " " + style.fontSize + " " + style.fontFamily;
        const ink = context.measureText("I");
        const box = target.getBoundingClientRect();
        const line = baseline.getBoundingClientRect();
        const center = heading.getBoundingClientRect();
        const x = box.left + (ink.actualBoundingBoxRight - ink.actualBoundingBoxLeft) / 2;
        const y = line.top - (ink.actualBoundingBoxAscent - ink.actualBoundingBoxDescent) / 2;
        target.style.transformOrigin = (x - box.left) + "px " + (y - box.top) + "px";
        target.style.setProperty("--dx", center.left + center.width / 2 - x + "px");
        target.style.setProperty("--dy", center.top + center.height / 2 - y + "px");
        section.removeAttribute("data-measuring");
      };
      section.dataset.play = "";
      measure();
      document.fonts.addEventListener("loadingdone", measure);
      const observer = new ResizeObserver(measure);
      observer.observe(heading);
      observer.observe(target);

      // Keep every pre-zoom cue at its original scroll offset on both layouts.
      const zoomStart = .315;
      const finalDistance = .85;
      const duration = zoomStart + (1 - zoomStart) * finalDistance;
      section.style.setProperty("--duration", String(duration));
      const ease = gsap.parseEase("power2.inOut");
      const phase = (value: number, start: number, end: number) =>
        gsap.utils.clamp(0, 1, (value - start) / (end - start));
      const render = ({ progress }: ScrollTrigger) => {
        const elapsed = progress * duration;
        const time = elapsed <= zoomStart ? elapsed : zoomStart + (elapsed - zoomStart) / finalDistance;
        section.style.setProperty("--fade", String(ease(phase(time, .035, .18))));
        section.style.setProperty("--move", String(ease(phase(time, .085, .27))));
        section.style.setProperty("--zoom", String(ease(phase(time, zoomStart, .6))));
        section.style.setProperty("--fill", String(phase(time, .545, 1)));
      };
      const trigger = ScrollTrigger.create({
        trigger: section,
        start: "top -50%",
        end: "bottom bottom",
        onUpdate: render,
        onRefresh: render,
      });
      render(trigger);
      return () => {
        document.fonts.removeEventListener("loadingdone", measure);
        observer.disconnect();
        delete section.dataset.play;
      };
    });
    return () => media.revert();
  }, []);

  return (
    <section ref={track} className={s.track} dir="ltr">
      <div className={s.stage}>
        <div className={s.frame}>
          <h2 ref={title} aria-label="MEET YOUR RIVA ADVISOR">
            <span>MEET YOUR</span><br />
            <span>RIVA ADV</span><span className={s.letter} ref={letter}>I<i /></span><span>SOR</span>
          </h2>
        </div>
      </div>
    </section>
  );
}
