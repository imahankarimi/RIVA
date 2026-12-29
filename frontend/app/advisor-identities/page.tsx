"use client";
import Image from "next/image";
import Link from "next/link";
import { useEffect, useState, useRef } from "react";
import {
  X,
  Maximize2,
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
    "Meridian",
    "A split sunrise and two horizon lines suggest the moment a new opportunity comes into view.",
  ],
  [
    "Quill",
    "A copper stroke under an italic Advisor gives the lockup the personal feel of a signed recommendation.",
  ],
  [
    "Portal",
    "Two blue planes frame a passage. The open space draws the eye from RIVA toward Advisor.",
  ],
  [
    "Folio",
    "A stacked title and two copper page edges take their cues from a bound financial report.",
  ],
  [
    "Pennant",
    "A folded blue tab sets Advisor apart like a marker on the page that needs a decision.",
  ],
  [
    "Iris",
    "Two curved blades frame a single focal point. The raised mark acts as a seal of focus and clarity.",
  ],
] as const;
const storage = "riva.advisor.collection.shortlist";
function Study({ name, close }: { name: string; close: () => void }) {
  const ref = useRef<HTMLDialogElement>(null);
  useEffect(() => {
    const dialog = ref.current!;
    dialog.showModal();
    return () => dialog.close();
  }, []);
  return (
    <dialog
      ref={ref}
      className={s.study}
      aria-label={name + " enlarged"}
      onCancel={close}
      onClick={(e) => {
        if (e.target === ref.current) close();
      }}
    >
      <div>
        <div className={s.heading}>
          <h2>{name}</h2>
          <button aria-label="Close preview" onClick={close}>
            <X size={20} />
          </button>
        </div>
        {["", "-dark"].map((suffix) => (
          <div key={suffix} className={suffix ? s.night : s.day}>
            <Image
              unoptimized
              width={582}
              height={108}
              alt={name}
              src={
                "/brand/advisor-collection/" +
                name +
                "/expanded" +
                suffix +
                ".svg"
              }
            />
          </div>
        ))}
        <div className={s.downloads}>
          {["expanded", "compact"].map((size) =>
            ["", "-dark"].map((suffix) => (
              <a
                download
                key={size + suffix}
                href={
                  "/brand/advisor-collection/" +
                  name +
                  "/" +
                  size +
                  suffix +
                  ".svg"
                }
              >
                {size} · {suffix ? "dark" : "light"} SVG ↓
              </a>
            )),
          )}
        </div>
      </div>
    </dialog>
  );
}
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
          "/brand/advisor-collection/" +
          name +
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
  const [detail, inspect] = useState("");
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
            <h1>RIVA Advisor</h1>
            <p>
              Six identities at sidebar size. Each pairs the original RIVA logo
              with a companion mark.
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
                      aria-label={"Enlarge " + name}
                      title="Enlarge and download"
                      onClick={() => inspect(name)}
                    >
                      <Maximize2 size={16} />
                    </button>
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
        {detail && <Study name={detail} close={() => inspect("")} />}
        <footer>
          The right column shows the companion mark alone. Your shortlist stays
          in this browser and does not change Advisor branding.
        </footer>
      </section>
    </main>
  );
}
