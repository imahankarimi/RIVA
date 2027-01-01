import {
  useLayoutEffect,
  useRef,
  useState,
  type ComponentProps,
  type SetStateAction,
} from "react";
import { findings, metrics, sources, type Demo } from "./demo";

const prefix = "riva.advisor.ui.";
const fallback = new Map<string, string>();
function read(key: string) {
  try {
    return sessionStorage.getItem(prefix + key) ?? fallback.get(key);
  } catch {
    return fallback.get(key);
  }
}
function write(key: string, value: string) {
  fallback.set(key, value);
  try {
    sessionStorage.setItem(prefix + key, value);
  } catch {}
}
export function clearWorkspace() {
  fallback.clear();
  try {
    Object.keys(sessionStorage)
      .filter((k) => k.startsWith(prefix))
      .forEach((k) => sessionStorage.removeItem(k));
  } catch {}
}

// Tab-scoped drafts stay separate from saved demo data.
export function useWorkspace<T>(key: string, initial: T) {
  const [value, set] = useState(initial);
  useLayoutEffect(() => {
    const raw = read(key);
    if (raw)
      try {
        set(JSON.parse(raw));
      } catch {}
  }, [key]);
  function change(next: SetStateAction<T>) {
    const result =
      typeof next === "function" ? (next as (old: T) => T)(value) : next;
    write(key, JSON.stringify(result));
    set(result);
  }
  return [value, change] as const;
}

export function DraftForm({
  draft,
  onDraftRestored,
  ...props
}: ComponentProps<"form"> & { draft: string; onDraftRestored?: (data: FormData) => void }) {
  const ref = useRef<HTMLFormElement>(null);
  const restore = useRef(onDraftRestored);
  restore.current = onDraftRestored;
  useLayoutEffect(() => {
    const raw = read(draft);
    if (!raw) return;
    try {
      const values = JSON.parse(raw);
      for (const field of Array.from(ref.current!.elements)) {
        if (
          !(
            field instanceof HTMLInputElement ||
            field instanceof HTMLTextAreaElement ||
            field instanceof HTMLSelectElement
          ) ||
          !field.name
        )
          continue;
        if (field instanceof HTMLInputElement && field.type === "checkbox")
          field.checked = !!values[field.name];
        else if (typeof values[field.name] === "string")
          field.value = values[field.name];
      }
    } catch {}
    if (ref.current) restore.current?.(new FormData(ref.current));
  }, [draft]);
  return (
    <form
      {...props}
      ref={ref}
      onChange={(e) => {
        write(draft, JSON.stringify(Object.fromEntries(new FormData(e.currentTarget))));
        props.onChange?.(e);
      }}
      onSubmit={(e) => {
        props.onSubmit?.(e);
        write(draft, "");
      }}
    />
  );
}

export function parseSection(pages: string[], data: Demo) {
  const [section, detail, raw] = location.hash.slice(1).split("/");
  const page = Math.max(
    0,
    pages.findIndex((x) => encodeURIComponent(x) === section),
  );
  const limits: Record<string, number> = {
    Insight: findings.length,
    Metric: metrics.length,
    Goal: data.goals.length,
    "New goal": 0,
    "Action plan": data.plans.length,
    "Create action plan": findings.length,
    Source: sources.length,
    Memory: data.memory.length,
  };
  const panel = Object.keys(limits).find(
    (k) => encodeURIComponent(k) === detail,
  );
  const index = Number(raw);
  if (
    panel &&
    Number.isInteger(index) &&
    index < limits[panel]! &&
    index >= (panel === "Memory" || panel === "New goal" ? -1 : 0)
  )
    return { page, panel, index };
  return { page, panel: "", index: 0 };
}
export function sectionUrl(name: string, panel = "", index = 0) {
  return (
    "#" +
    encodeURIComponent(name) +
    (panel ? "/" + encodeURIComponent(panel) + "/" + index : "")
  );
}
