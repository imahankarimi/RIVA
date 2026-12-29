import { PendingSignal } from "../../../design-system/FinancialLoading";
import { useEffect, useRef, useState } from "react";
import { AnimatePresence, motion, useReducedMotion } from "framer-motion";
import {
  Search,
  Bell,
  ChevronRight,
  ArrowUpRight,
  ArrowDownLeft,
  Command,
  X,
  CheckCheck,
  CheckCircle2,
  AlertTriangle,
  Info,
  Target,
  Layers,
  Compass,
  ListChecks,
  Clock3,
  Building2,
  SlidersHorizontal,
  Settings,
  LogOut,
  UserRound,
  ShieldAlert,
} from "lucide-react";
import { useRouter } from "next/navigation";
import { useAuth } from "@/app/providers";
import { ThemeButton } from "../layout/ThemeButton";
import { DURATION, EASE_OUT } from "@/lib/motion/tokens";
import { useWorkspace } from "./workspace";
import { findings, type Demo, type Update } from "./demo";
import "./header.css";

export const severity = [
  "Important",
  "Critical",
  "Informational",
  "Important",
  "Informational",
  "Important",
];
// Times belong to the December 2026 demo, independent of the device clock.
const dates = [
  "Dec 28 · 09:40",
  "Dec 28 · 08:15",
  "Dec 27 · 17:00",
  "Dec 27 · 14:30",
  "Dec 26 · 10:00",
  "Dec 24 · 09:00",
];
type Props = {
  pages: string[];
  icons: React.ElementType[];
  data: Demo;
  ready: boolean;
  notices: number[];
  go: (i: number) => void;
  open: (title: string, i?: number) => void;
  update: Update;
  disabled: boolean;
};
type Panel = "Search" | "Notifications" | "Profile";
export function HeaderControls(props: Props) {
  const { user, logout } = useAuth();
  const router = useRouter();
  const { data, go, open, disabled } = props;
  const [panel, set] = useState<Panel | null>(null);
  const root = useRef<HTMLDivElement>(null);
  const reduced = useReducedMotion();
  const count = props.notices.filter((i) => !data.read.includes(i)).length;
  const name =
    [user?.firstName, user?.lastName].filter(Boolean).join(" ") ||
    user?.email ||
    "Demo profile";
  const initials = user
    ? name
        .split(" ")
        .slice(0, 2)
        .map((x) => x[0])
        .join("")
        .toUpperCase()
    : "MC";
  function dismiss() {
    set(null);
    root.current
      ?.querySelector<HTMLButtonElement>('[aria-expanded="true"]')
      ?.focus({ preventScroll: true });
  }
  useEffect(() => {
    if (disabled) {
      set(null);
      return;
    }
    function outside(e: Event) {
      if (
        !root.current?.contains(e.target as Node) ||
        (e.target as Element).closest?.(".riva-theme-button")
      )
        set(null);
    }
    function keys(e: KeyboardEvent) {
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === "k") {
        e.preventDefault();
        if (panel === "Search") dismiss();
        else set("Search");
      }
      if (e.key === "Escape" && panel) {
        e.preventDefault();
        dismiss();
      }
    }
    const close = () => set(null);
    document.addEventListener("pointerdown", outside);
    document.addEventListener("focusin", outside);
    window.addEventListener("keydown", keys);
    window.addEventListener("popstate", close);
    return () => {
      document.removeEventListener("pointerdown", outside);
      document.removeEventListener("focusin", outside);
      window.removeEventListener("keydown", keys);
      window.removeEventListener("popstate", close);
    };
  }, [panel, disabled]);
  const trigger = (kind: Panel) => ({
    "aria-label": kind,
    "aria-expanded": panel === kind,
    "aria-haspopup": "dialog" as const,
    onClick: () => set(panel === kind ? null : kind),
  });
  const actions = {
    ...props,
    go: (i: number) => {
      dismiss();
      go(i);
    },
    open: (title: string, i?: number) => {
      dismiss();
      open(title, i);
    },
  };
  const search = panel === "Search";
  return (
    <div ref={root} className="advisor-tools">
      <button
        className="tool-search"
        {...trigger("Search")}
        aria-keyshortcuts="Meta+k Control+k"
      >
        <Search />
        <span>Search Advisor</span>
        <kbd>
          <Command size={12} />K
        </kbd>
      </button>
      <ThemeButton />
      <button
        className="tool-bell"
        {...trigger("Notifications")}
        aria-label={
          count ? "Notifications, " + count + " unread" : "Notifications"
        }
      >
        <Bell />
        {count > 0 && (
          <motion.i
            key={count}
            initial={reduced ? false : { scale: 0.6 }}
            animate={{ scale: 1 }}
            transition={{ duration: DURATION.fast }}
          >
            {count}
          </motion.i>
        )}
      </button>
      <button className="tool-face" {...trigger("Profile")}>
        {initials}
      </button>
      <AnimatePresence>
        {panel && (
          <motion.div
            key="shield"
            className="tool-shield"
            aria-hidden
            onClick={dismiss}
            initial={{ opacity: 0 }}
            animate={{ opacity: search ? 1 : 0 }}
            exit={{ opacity: 0 }}
            transition={{ duration: reduced ? 0 : DURATION.fast }}
          />
        )}
      </AnimatePresence>
      <AnimatePresence mode="wait">
        {panel && (
          <motion.div
            role="dialog"
            aria-label={panel}
            key={panel}
            className={"tool-panel tool-" + panel.toLowerCase()}
            initial={{
              opacity: 0,
              y: reduced ? 0 : search ? 12 : -6,
              scale: reduced ? 1 : search ? 0.985 : 0.965,
            }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{
              opacity: 0,
              y: reduced ? 0 : -5,
              transition: { duration: reduced ? 0 : DURATION.fast },
            }}
            transition={{
              duration: reduced ? 0 : DURATION.base,
              ease: EASE_OUT,
            }}
            onKeyDown={(e) => {
              if (e.key !== "Tab") return;
              const focusable = e.currentTarget.querySelectorAll<HTMLElement>(
                "input,button:not(:disabled):not([tabindex='-1']),a",
              );
              const first = focusable[0],
                last = focusable[focusable.length - 1];
              if (e.shiftKey && e.target === first) {
                e.preventDefault();
                last?.focus();
              } else if (!e.shiftKey && e.target === last) {
                e.preventDefault();
                first?.focus();
              }
            }}
          >
            {search ? (
              <Finder {...actions} dismiss={dismiss} />
            ) : panel === "Notifications" ? (
              <Inbox {...actions} dismiss={dismiss} />
            ) : (
              <>
                <div className="identity">
                  <div className="tool-face">{initials}</div>
                  <div>
                    <strong>{name}</strong>
                    <small>{user?.email || "Advisor demo"}</small>
                  </div>
                  <button
                    autoFocus
                    aria-label="Close profile"
                    onClick={dismiss}
                  >
                    <X />
                  </button>
                </div>
                <div className="tool-group">
                  <button onClick={() => actions.open("Workspace")}>
                    <Building2 />
                    <div>
                      <small>Workspace</small>
                      {data.profile.Business}
                    </div>
                    <ChevronRight />
                  </button>
                  <button onClick={() => actions.go(7)}>
                    <UserRound />
                    Business profile
                    <ChevronRight />
                  </button>
                  <button onClick={() => actions.go(12)}>
                    <SlidersHorizontal />
                    Advisor preferences
                    <ChevronRight />
                  </button>
                </div>
                {user && (
                  <div className="tool-group">
                    <button onClick={() => router.push("/settings")}>
                      <Settings />
                      Account settings
                      <ArrowUpRight />
                    </button>
                    <button
                      className="logout"
                      onClick={async () => {
                        dismiss();
                        await logout();
                        router.replace("/login");
                      }}
                    >
                      <LogOut />
                      Sign out
                    </button>
                  </div>
                )}
              </>
            )}
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}

type Content = Props & { dismiss: () => void };
function Finder({ pages, icons, data, go, open, dismiss }: Content) {
  const [term, type] = useState(""),
    [cursor, move] = useState(0);
  const [recent, save] = useWorkspace<string[]>("recent", []);
  const entries = [
    ...pages.map((title, i) => ({
      title,
      kind: "Section",
      icon: icons[i] ?? Compass,
      run: () => go(i),
    })),
    ...findings.map((x, i) => ({
      title: x[1]!,
      kind: "Insight",
      icon: Layers,
      run: () => open("Insight", i),
    })),
    ...data.goals.map((x, i) => ({
      title: x.name,
      kind: "Goal",
      icon: Target,
      run: () => open("Goal", i),
    })),
    ...data.plans.map((x, i) => ({
      title: x.name,
      kind: "Action plan",
      icon: ListChecks,
      run: () => open("Action plan", i),
    })),
  ];
  const q = term.trim().toLowerCase();
  const history = recent.filter((t) => entries.some((x) => x.title === t));
  const results = q
    ? entries.filter((x) => (x.title + " " + x.kind).toLowerCase().includes(q))
    : entries.filter((x) => !history.includes(x.title)).slice(0, 6);
  const items = [
    ...(!q ? history.map((t) => entries.find((x) => x.title === t)!) : []),
    ...results,
  ];
  function choose(i: number) {
    const x = items[i];
    if (!x) return;
    save([x.title, ...recent.filter((t) => t !== x.title)].slice(0, 3));
    x.run();
  }
  useEffect(() => {
    document
      .getElementById("advisor-result-" + cursor)
      ?.scrollIntoView({ block: "nearest" });
  }, [cursor, term]);
  return (
    <>
      <div className="tool-field">
        <Search />
        <input
          autoFocus
          aria-label="Search Advisor"
          role="combobox"
          aria-expanded="true"
          aria-controls="advisor-results"
          aria-activedescendant={
            items.length ? "advisor-result-" + cursor : undefined
          }
          placeholder="Search pages, insights, goals…"
          value={term}
          onChange={(e) => {
            type(e.target.value);
            move(0);
          }}
          onKeyDown={(e) => {
            if (e.nativeEvent.isComposing) return;
            if (e.key === "Enter") {
              // Selecting a result restores focus to the trigger before keyup.
              e.preventDefault();
              choose(cursor);
            }
            if (
              items.length &&
              (e.key === "ArrowDown" || e.key === "ArrowUp")
            ) {
              e.preventDefault();
              move(
                (cursor + (e.key === "ArrowDown" ? 1 : -1) + items.length) %
                  items.length,
              );
            }
          }}
        />
        <button onClick={dismiss} aria-label="Close search">
          <X />
        </button>
      </div>
      <div className="tool-scroll" key={q ? "matches" : "browse"}>
        <div className="tool-caption">
          {q
            ? items.length + " results"
            : history.length
              ? "Recent searches"
              : "Suggested destinations"}
          {!q && history.length > 0 && (
            <button
              onClick={() => {
                save([]);
                move(0);
              }}
            >
              Clear
            </button>
          )}
        </div>
        <div role="listbox" id="advisor-results" aria-label="Advisor results">
          {items.map((x, i) => {
            const Icon = !q && i < history.length ? Clock3 : x.icon;
            return (
              <div key={x.kind + i}>
                {!q && i === history.length && i > 0 && (
                  <div className="tool-caption">Suggested destinations</div>
                )}
                <button
                  role="option"
                  aria-selected={cursor === i}
                  id={"advisor-result-" + i}
                  tabIndex={-1}
                  onMouseDown={(e) => e.preventDefault()}
                  onClick={() => choose(i)}
                >
                  <Icon />
                  {x.title}
                  <small>{x.kind}</small>
                  {cursor === i ? <ArrowDownLeft /> : <ArrowUpRight />}
                </button>
              </div>
            );
          })}
        </div>
        {!items.length && (
          <div className="tool-empty">
            <Search />
            <strong>No matches</strong>Try a section name, goal or insight.
          </div>
        )}
      </div>
      <div className="tool-foot">
        ↑ ↓ &nbsp; Navigate　 ↵ &nbsp; Open　 Esc &nbsp; Close
      </div>
    </>
  );
}
function Inbox({ data, notices, ready, update, go, open, dismiss }: Content) {
  const [only, setOnly] = useState(false);
  const unread = notices.filter((i) => !data.read.includes(i));
  const list = only ? unread : notices;
  return (
    <>
      <div className="tool-title">
        Notifications
        <button autoFocus aria-label="Close notifications" onClick={dismiss}>
          <X />
        </button>
      </div>
      <div className="tool-tabs">
        {["All", "Unread"].map((x, i) => (
          <button
            key={x}
            aria-pressed={only === !!i}
            onClick={() => setOnly(!!i)}
          >
            {x}
            {i === 1 ? " · " + unread.length : ""}
          </button>
        ))}
        <button
          disabled={!unread.length}
          onClick={() =>
            update({ read: Array.from(new Set([...data.read, ...notices])) })
          }
        >
          <CheckCheck />
          Mark all read
        </button>
      </div>
      <div className="tool-scroll" key={String(only)}>
        {!ready ? (
          <div className="tool-empty">
            <PendingSignal label="Loading notifications…" />
          </div>
        ) : !list.length ? (
          <div className="tool-empty" role="status">
            <CheckCircle2 />
            <strong>All caught up</strong>No new alerts to review.
          </div>
        ) : (
          list.map((i) => {
            const fresh = unread.includes(i),
              level = severity[i],
              Icon =
                level === "Critical"
                  ? ShieldAlert
                  : level === "Important"
                    ? AlertTriangle
                    : Info;
            return (
              <button
                key={i}
                className="notice-item"
                data-level={level}
                data-new={fresh}
                onClick={() => {
                  if (fresh) update({ read: [...data.read, i] });
                  i === 5 ? go(6) : open("Insight", i);
                }}
              >
                <Icon />
                <div>
                  <small>
                    <em>{level}</em>
                    {dates[i]}
                  </small>
                  {i === 5 ? "Review January action plans" : findings[i]?.[1]}
                </div>
                {fresh ? <i aria-label="Unread" /> : <ChevronRight />}
              </button>
            );
          })
        )}
      </div>
      <button className="tool-foot" onClick={() => go(11)}>
        Open Advisor hub <ArrowUpRight />
      </button>
    </>
  );
}
