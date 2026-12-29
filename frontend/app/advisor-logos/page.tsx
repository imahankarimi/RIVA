"use client";
import Image from "next/image";
import Link from "next/link";
import { useEffect, useState } from "react";
import {
  ArrowLeft,
  Bookmark,
  LayoutGrid,
  Layers,
  Activity,
  PanelLeft,
} from "lucide-react";
import s from "./gallery.module.css";

const concepts = [
  [
    "Signature",
    "An italic Advisor adds a personal voice to RIVA’s geometric lettering. A teal diamond signs the compact mark.",
  ],
  [
    "Orbit",
    "A fine orbital line wraps the original symbol, suggesting a wider view of the business.",
  ],
  [
    "Fold",
    "A folded ribbon frames an open diamond. Stacked lettering gives the identity a smaller footprint.",
  ],
  [
    "Offset",
    "Two opposing planes share a diagonal cut with the blue Advisor tab, suggesting forward movement.",
  ],
  [
    "Aperture",
    "Curved halves frame a sharp diamond, bringing the idea of focus into the mark.",
  ],
  [
    "Imprint",
    "A clipped frame echoes the corners of the RIVA symbol and binds both names into one seal.",
  ],
] as const;
const storage = "riva.logo-shortlist";
function Sample({
  name,
  dark,
  context,
}: {
  name: string;
  dark: boolean;
  context: boolean;
}) {
  return (
    <div className={dark ? s.night : s.day}>
      {["expanded", "compact"].map((size, i) => {
        const path =
          "/brand/advisor-concepts/" +
          name.toLowerCase() +
          "/" +
          size +
          (dark ? "-dark" : "") +
          ".svg";
        return (
          <div className={s.rail} key={size}>
            <a
              href={path}
              target="_blank"
              rel="noreferrer"
              title={"Open " + size + " SVG"}
            >
              <Image
                src={path}
                alt={name + " · " + size + " · " + (dark ? "dark" : "light")}
                width={i ? 36 : 194}
                height={36}
                unoptimized
              />
            </a>
            {context && (
              <div className={s.items} aria-hidden>
                {[LayoutGrid, Layers, Activity].map((Icon, j) => (
                  <div key={j}>
                    <Icon size={16} />
                    {!i && ["Overview", "Intelligence", "Business health"][j]}
                  </div>
                ))}
              </div>
            )}
          </div>
        );
      })}
    </div>
  );
}
export default function Gallery() {
  const [picks, set] = useState<string[]>([]),
    [short, filter] = useState(false),
    [context, preview] = useState(false);
  useEffect(() => {
    try {
      const saved = JSON.parse(localStorage.getItem(storage) ?? "[]");
      if (Array.isArray(saved))
        set(
          concepts.map(([name]) => name).filter((name) => saved.includes(name)),
        );
    } catch {}
  }, []);
  function toggle(name: string) {
    const next = picks.includes(name)
      ? picks.filter((x) => x !== name)
      : [...picks, name];
    set(next);
    if (!next.length) filter(false);
    try {
      localStorage.setItem(storage, JSON.stringify(next));
    } catch {}
  }
  return (
    <main className={s.gallery} dir="ltr">
      <header>
        <Image
          src="/brand/riva-logo.svg"
          width={94}
          height={24}
          alt="RIVA"
          priority
        />
        <span>Brand studio</span>
        <Link href="/advisor-demo">
          <ArrowLeft size={15} />
          Back to Advisor
        </Link>
      </header>
      <section>
        <div className={s.top}>
          <div>
            <h1>Advisor identities</h1>
            <p>
              Compare the six designs at sidebar size. Bookmark your favorites
              or open any logo as an SVG.
            </p>
          </div>
          <div className={s.tools}>
            <button aria-pressed={context} onClick={() => preview(!context)}>
              <PanelLeft size={16} />
              Sidebar preview
            </button>
            <button
              disabled={!picks.length}
              aria-pressed={short}
              onClick={() => filter(!short)}
            >
              <Bookmark size={16} />
              Shortlist ({picks.length})
            </button>
          </div>
        </div>
        <div className={s.grid}>
          {concepts.map(([name, body], i) => {
            const picked = picks.includes(name);
            return (
              (!short || picked) && (
                <article key={name}>
                  <div className={s.heading}>
                    <span>0{i + 1}</span>
                    <h2>{name}</h2>
                    <button
                      aria-pressed={picked}
                      aria-label={"Bookmark " + name}
                      onClick={() => toggle(name)}
                    >
                      <Bookmark
                        size={18}
                        fill={picked ? "currentColor" : "none"}
                      />
                    </button>
                  </div>
                  <Sample name={name} dark={false} context={context} />
                  <Sample name={name} dark context={context} />
                  <p>{body}</p>
                </article>
              )
            );
          })}
        </div>
        <footer>
          Shortlisting keeps your choices in this browser. The current Advisor
          logo stays in place.
        </footer>
      </section>
    </main>
  );
}
