"use client";
import Image from "next/image";
import { useEffect, useRef, useState } from "react";
import {
  ArrowDownToLine,
  Bookmark,
  Maximize2,
  X,
  ChevronLeft,
  ChevronRight,
} from "lucide-react";
import s from "./type.module.css";

const lettering = [
  [
    "Axis",
    "A flat crown and a wide V echo the angles of the original lettering. Round counters soften the rhythm.",
  ],
  [
    "Module",
    "An arched A introduces a family of broad, squared curves. The d and r share a continuous shoulder.",
  ],
  [
    "Edition",
    "Fine serifs and contrasting strokes give the letters a more editorial voice. A short r closes the line.",
  ],
  [
    "Foundry",
    "Condensed forms and a high lowercase height give the word more weight in a narrow space.",
  ],
  [
    "Air",
    "Fine strokes and open spacing let the symbol lead. A circular dot balances the angular A.",
  ],
  [
    "Vector",
    "A forward lean carries through the lowercase. The open crossbar and cut dot add a second diagonal.",
  ],
] as const;
const marks = [
  [
    "Bridge",
    "A crossbar spans the open diamond, bringing the A of Advisor into the RIVA silhouette.",
  ],
  [
    "Facet",
    "The right stroke folds into two blue planes. The dark overlap shows where the ribbon turns.",
  ],
  [
    "Focus",
    "A teal diamond repeats the outer angles at the center, framing a smaller opening.",
  ],
  [
    "Echo",
    "Parallel cuts trace the two arms of the original mark. The inner stroke points forward.",
  ],
  [
    "Contour",
    "Rounded shoulders carry the curves of the Module A into both the frame and the inner arch.",
  ],
  [
    "Bearing",
    "A diagonal cut opens the upper corner and turns the center into a directional pointer.",
  ],
] as const;
const source = (name: string, dark: boolean) =>
  (marks.some(([n]) => n === name)
    ? "/brand/advisor-module/"
    : "/brand/advisor-type/") +
  name +
  (dark ? "-dark" : "") +
  ".svg";
function Pair({ name, large = false }: { name: string; large?: boolean }) {
  return (
    <>
      {[false, true].map((dark) => (
        <div key={String(dark)} className={dark ? s.night : s.day}>
          {!large && marks.some(([n]) => n === name) && (
            <Image
              className={s.mark}
              src={source(name, dark).replace(name, name + "-mark")}
              width={36}
              height={36}
              alt={name + " compact"}
              unoptimized
              loading="eager"
            />
          )}
          <Image
            alt={name + (dark ? " on navy" : " on white")}
            src={source(name, dark)}
            width={large ? 679 : 194}
            height={large ? 126 : 36}
            unoptimized
            loading="eager"
          />
        </div>
      ))}
    </>
  );
}
function Detail({
  cuts,
  index,
  select,
}: {
  cuts: typeof marks | typeof lettering;
  index: number;
  select: (n: number) => void;
}) {
  const ref = useRef<HTMLDialogElement>(null);
  const [name, text] = cuts[index]!;
  useEffect(() => {
    const dialog = ref.current!;
    dialog.showModal();
    return () => dialog.close();
  }, []);
  const go = (delta: number) =>
    select((index + delta + cuts.length) % cuts.length);
  return (
    <dialog
      className={s.detail}
      ref={ref}
      aria-label="Compare designs"
      onClick={(e) => {
        if (e.target === ref.current) select(-1);
      }}
      onCancel={() => select(-1)}
      onKeyDown={(e) => {
        if (e.key === "ArrowLeft") go(-1);
        if (e.key === "ArrowRight") go(1);
      }}
    >
      <div>
        <div className={s.head}>
          <small>0{index + 1}</small>
          <h2 aria-live="polite">{name}</h2>
          <button aria-label="Previous design" onClick={() => go(-1)}>
            <ChevronLeft />
          </button>
          <button aria-label="Next design" onClick={() => go(1)}>
            <ChevronRight />
          </button>
          <button aria-label="Close preview" onClick={() => select(-1)}>
            <X />
          </button>
        </div>
        <Pair name={name} large />
        <p>{text}</p>
        <div className={s.downloads}>
          {[false, true].map((dark) => (
            <a key={String(dark)} download href={source(name, dark)}>
              <ArrowDownToLine />
              {dark ? "Dark" : "Light"} surface SVG
            </a>
          ))}
        </div>
      </div>
    </dialog>
  );
}
export default function Gallery({ symbols = false }: { symbols?: boolean }) {
  const cuts = symbols ? marks : lettering;
  const key = symbols ? "riva.advisor.symbols" : "riva.advisor.type";
  const [index, select] = useState(-1),
    [picks, save] = useState<string[]>([]),
    [short, filter] = useState(false);
  useEffect(() => {
    try {
      const stored = JSON.parse(localStorage.getItem(key) || "[]");
      if (Array.isArray(stored))
        save(cuts.map(([n]) => n).filter((n) => stored.includes(n)));
    } catch {}
  }, [cuts, key]);
  function toggle(name: string) {
    const next = picks.includes(name)
      ? picks.filter((x) => x !== name)
      : [...picks, name];
    save(next);
    if (!next.length) filter(false);
    try {
      localStorage.setItem(key, JSON.stringify(next));
    } catch {}
  }
  return (
    <main className={s.page} dir="ltr">
      <header>
        <Image src="/brand/riva-mark.svg" width={32} height={24} alt="RIVA" />
        <strong>Brand studio</strong>
        <a
          href={
            symbols ? "/brand/advisor-module.zip" : "/brand/advisor-type.zip"
          }
          download
        >
          <ArrowDownToLine />
          Download all SVGs
        </a>
      </header>
      <section>
        <div className={s.intro}>
          <div>
            <h1>{symbols ? "Advisor symbols" : "Advisor lettering"}</h1>
            <p>
              {symbols
                ? "Six variations on the RIVA symbol, all paired with the same Module lettering."
                : "One original symbol, six custom wordmarks."}
            </p>
          </div>
          <div className={s.tools}>
            <a
              className={s.switcher}
              href={symbols ? "/advisor-type" : "/advisor-symbols"}
            >
              {symbols ? "View lettering" : "View new symbols"} →
            </a>
            <button
              aria-pressed={short}
              disabled={!picks.length}
              onClick={() => filter(!short)}
            >
              <Bookmark />
              Shortlist ({picks.length})
            </button>
          </div>
        </div>
        <div className={s.grid}>
          {cuts.map(([name, body], i) => {
            const picked = picks.includes(name);
            return (
              (!short || picked) && (
                <article key={name}>
                  <div className={s.head}>
                    <small>0{i + 1}</small>
                    <h2>{name}</h2>
                    <button
                      aria-label={"Enlarge " + name}
                      onClick={() => select(i)}
                    >
                      <Maximize2 />
                    </button>
                    <button
                      aria-pressed={picked}
                      aria-label={"Bookmark " + name}
                      onClick={() => toggle(name)}
                    >
                      <Bookmark fill={picked ? "currentColor" : "none"} />
                    </button>
                  </div>
                  <button
                    className={s.sample}
                    aria-label={"Inspect " + name}
                    onClick={() => select(i)}
                  >
                    <Pair name={name} />
                  </button>
                  <p>{body}</p>
                </article>
              )
            );
          })}
        </div>
        <footer>
          Shortlisting saves your favorites in this browser. It leaves the live
          Advisor identity unchanged.
        </footer>
      </section>
      {index >= 0 && <Detail cuts={cuts} index={index} select={select} />}
    </main>
  );
}
