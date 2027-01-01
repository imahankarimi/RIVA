"use client";
import { useI18n } from "@/lib/i18n";
import { motion, useReducedMotion } from "framer-motion";
import { SidebarFrame } from "../layout/SidebarFrame";
import { useSidebar } from "../layout/SidebarContext";
import { DURATION, EASE_OUT } from "@/lib/motion/tokens";
import { AskBusiness } from "./AskBusiness";
import { Review, WorkspaceDetails, reviewStates } from "./Review";
import { AdvisorBrand } from "./AdvisorBrand";
import { BackToRiva } from "./Navigation";
import {
  useWorkspace,
  DraftForm,
  clearWorkspace,
  parseSection,
  sectionUrl,
} from "./workspace";
import { useLayoutEffect, useEffect, useRef, useState } from "react";
import {
  LayoutGrid,
  ChevronDown,
  Layers,
  Activity,
  ChartNoAxesCombined,
  Target,
  ListChecks,
  Building2,
  Brain,
  Database,
  ShieldCheck,
  Settings,
  Bell,
  Menu,
  X,
  ChevronRight,
  Info,
  ArrowRight,
  CalendarDays,
  TrendingUp,
  TriangleAlert,
  Lightbulb,
  ChartSpline,
  ArrowUpRight,
  ArrowDownRight,
  Plus,
  Moon,
  Sun,
  RotateCcw,
} from "lucide-react";
import { RivaAiIcon } from "@/components/ui/RivaAiIcon";
import { useTheme } from "@/lib/theme/ThemeProvider";
import {
  initial,
  Demo,
  Update,
  history,
  metrics,
  fmt,
  money,
  findings,
  goalFor,
  metricFor,
  sourceFor,
  sources,
  plan,
  progress,
  Goal,
} from "./demo";
import { Wave, Spark, Plot, Forecast } from "./Charts";
import { Drawer, Reading, Notice, useSectionMotion } from "./Motion";
import "./advisor.css";
import {
  Contours,
  Controls,
  Dimensions,
  MemoryLibrary,
  SourceLibrary,
} from "./Collections";
import "./decision.css";
import { PlanBoard, BusinessProfile } from "./Workspaces";
import { GoalBoard, Roadmap } from "./GoalBoard";
import { PlanCreation, GoalProgressExperience, ExecutionExperience, MetricEvidenceExperience } from "./InteractionExperiences";
import { MarginComparison } from "./MarginComparison";
import "./motion.css";
import { HeaderControls, severity } from "./HeaderControls";

const pages = [
  "Overview",
  "Intelligence",
  "Business health",
  "Forecasts",
  "Ask RIVA",
  "Goals & strategy",
  "Action plans",
  "Business profile",
  "Business memory",
  "Data sources",
  "Trust & governance",
  "Advisor hub",
  "Preferences",
];
const icons = [
  LayoutGrid,
  Layers,
  Activity,
  ChartNoAxesCombined,
  RivaAiIcon,
  Target,
  ListChecks,
  Building2,
  Brain,
  Database,
  ShieldCheck,
  Bell,
  Settings,
];
const key = "riva-advisor-sample-1";
function Bar({ value }: { value: number }) {
  return (
    <div
      className="track"
      role="meter"
      aria-label="Progress"
      aria-valuenow={Math.round(value)}
      aria-valuemin={0}
      aria-valuemax={100}
    >
      <div style={{ transform: "scaleX(" + value / 100 + ")" }} />
    </div>
  );
}
export default function Advisor() {
  const {t, dir} = useI18n();
  const [d, save] = useState(initial),
    [page, setPage] = useState(0),
    [panel, show] = useState(""),
    [index, select] = useState(0),
    [end, period] = useWorkspace("month", 11),
    [tabsByPage, setTabs] = useWorkspace<Record<number, string>>("tabs", {}),
    [mobile, menu] = useState(false),
    [question, type] = useWorkspace("question", ""),
    [context, focus] = useWorkspace("context", -1),
    [toast, tell] = useState(""),
    [ready, start] = useState(false);
  const { collapsed, setHovered: setMainHovered } = useSidebar();
  useLayoutEffect(() => setMainHovered(false), [setMainHovered]);
  const [hovered, setHovered] = useState(false);
  const reduced = useReducedMotion();
  const [keyboardFocus, setKeyboardFocus] = useState(false);
  const compact = collapsed && !mobile && !hovered && !keyboardFocus;
  useEffect(() => {
    const desktop = matchMedia(
      "(min-width: 951px) and (hover: hover) and (pointer: fine)",
    );
    const reset = () => {
      menu(false);
      setHovered(false);
      setKeyboardFocus(false);
    };
    desktop.addEventListener("change", reset);
    window.addEventListener("blur", reset);
    return () => {
      desktop.removeEventListener("change", reset);
      window.removeEventListener("blur", reset);
    };
  }, []);
  const labelMotion = {
    initial: false,
    animate: { opacity: compact ? 0 : 1 },
    transition: { duration: reduced ? 0 : DURATION.base, ease: EASE_OUT },
  };
  const { resolved, toggle } = useTheme(),
    viewport = useRef<HTMLDivElement>(null);
  useLayoutEffect(() => {
    const view = viewport.current;
    if (!view) return;
    const narrow = matchMedia("(max-width:680px)");
    const sync = () => {
      view.inert = mobile && narrow.matches;
    };
    sync();
    if (mobile)
      document
        .querySelector<HTMLButtonElement>("#advisor-navigation .nav-top button")
        ?.focus({ preventScroll: true });
    narrow.addEventListener("change", sync);
    return () => {
      narrow.removeEventListener("change", sync);
      view.inert = false;
      if (mobile)
        view
          .querySelector<HTMLButtonElement>(".hamburger")
          ?.focus({ preventScroll: true });
    };
  }, [mobile]);
  const tab = tabsByPage[page] ?? "";
  useSectionMotion(viewport, page, tab);
  const choose = (value: string) => setTabs({ ...tabsByPage, [page]: value });
  const latest = useRef(d);
  latest.current = d;
  useLayoutEffect(() => {
    if (!document.documentElement.dataset.rivaCrossing)
      viewport.current?.parentElement?.setAttribute("data-advisor-entry", "");
    try {
      const raw = localStorage.getItem(key);
      if (raw) {
        latest.current = JSON.parse(raw);
        save(latest.current);
      }
    } catch {}
    start(true);
    const sync = () => {
      const route = parseSection(pages, latest.current);
      setPage(route.page);
      show(route.panel);
      select(route.index);
      menu(false);
    };
    const keys = (e: KeyboardEvent) => {
      if (e.key === "Escape") menu(false);
    };
    sync();
    window.addEventListener("hashchange", sync);
    window.addEventListener("popstate", sync);
    window.addEventListener("keydown", keys);
    return () => {
      window.removeEventListener("hashchange", sync);
      window.removeEventListener("popstate", sync);
      window.removeEventListener("keydown", keys);
    };
  }, []);
  useEffect(() => {
    if (ready)
      try {
        localStorage.setItem(key, JSON.stringify(d));
      } catch {
        tell("Changes available for this session only");
      }
  }, [d, ready]);
  useEffect(() => {
    if (toast) {
      const t = setTimeout(() => tell(""), 2600);
      return () => clearTimeout(t);
    }
  }, [toast]);
  const update: Update = (changes, event) => {
    save((old) => ({
      ...old,
      ...changes,
      ...(event?.startsWith("Approved ") &&
      old.settings["Remember decisions"] &&
      !old.memory.includes(event)
        ? { memory: [...old.memory, event] }
        : {}),
      ...(event ? { log: [event, ...old.log] } : {}),
    }));
    if (event) tell(event);
  };
  function go(i: number) {
    show("");
    menu(false);
    setPage(i);
    const hash = sectionUrl(pages[i]!);
    if (location.hash !== hash) window.history.pushState(null, "", hash);
    viewport.current?.scrollTo(0, 0);
  }
  function open(title: string, i = 0, replace = false) {
    select(i);
    show(title);
    menu(false);
    if (!["Workspace", "Reset demo"].includes(title)) {
      const hash = sectionUrl(pages[page]!, title, i);
      if (location.hash !== hash) {
        if (replace)
          window.history.replaceState(
            { advisorDetail: !!window.history.state?.advisorDetail },
            "",
            hash,
          );
        else window.history.pushState({ advisorDetail: true }, "", hash);
      }
    }
  }
  const close = () => {
    if (location.hash.includes("/") && window.history.state?.advisorDetail) {
      window.history.back();
      return;
    }
    show("");
    if (location.hash.includes("/"))
      window.history.replaceState(null, "", sectionUrl(pages[page]!));
  };
  const ask = (id = -1) => {
    if (id >= 0) focus(id);
    go(4);
  };
  const current = history[end]!,
    f = findings[index],
    g = d.goals[index],
    p = d.plans[index];
  const tabs = (items: string[]) => (
    <div className="row">
      {items.map((x) => (
        <button
          key={x}
          aria-pressed={(tab || items[0]) === x}
          className={(tab || items[0]) === x ? "selected" : "control"}
          onClick={() => choose(x)}
        >
          {x}
        </button>
      ))}
    </div>
  );
  const dates = (
    <label className="date">
      <CalendarDays size={16} />
      <select
        aria-label="Reporting month"
        value={end}
        onChange={(e) => period(+e.target.value)}
      >
        {history
          .map(
            (h, i) =>
              i > 0 && (
                <option key={i} value={i}>
                  {h.name} 2026
                </option>
              ),
          )
          .reverse()}
      </select>
    </label>
  );
  const nav = (from: number, to: number) =>
    pages.slice(from, to).map((x, j) => {
      const i = from + j,
        I = icons[i]!;
      return (
        <button
          className="glass-lens group"
          aria-label={x}
          title={x}
          key={x}
          aria-current={page === i ? "page" : undefined}
          onClick={() => (i === 4 ? ask() : go(i))}
        >
          <I
            size={16}
            strokeWidth={2}
            className="transition-colors duration-180"
          />
          <motion.span {...labelMotion}>{x}</motion.span>
          {i === 1 && (
            <small>{d.states.filter((s) => s === "Open").length}</small>
          )}
        </button>
      );
    });
  const kpis = (
    <div className="grid4">
      {[0, 2, 5, 4].map((k, i) => {
        const v = current.values[k]!,
          prev = history[end - 1]!.values[k]!,
          delta = k === 5 ? v - prev : (100 * (v - prev)) / prev,
          Icon = delta >= 0 ? ArrowUpRight : ArrowDownRight;
        return (
          <button
            className="card kpi"
            key={k}
            onClick={() => open("Metric", k)}
          >
            <span>{metrics[k]}</span>
            {page === 0 && (
              <span className="prior-reading" dir="ltr">
                {history[end - 1]!.name} · {fmt(prev, k)}
              </span>
            )}
            <strong dir="ltr">
              <Reading>{fmt(v, k)}</Reading>
            </strong>
            <div className="between">
              <b key={end} className={delta >= 0 ? "good" : "bad"}>
                <Icon size={15} />
                {Math.abs(delta).toFixed(1)}
                {k === 5 ? " pp" : "%"}
              </b>
              <div
                style={{
                  width: "48%",
                  color: ["rgb(var(--c-fin-revenue-fill))", "#19c6a4", "#fa9761", "#46b7ed"][i],
                }}
              >
                <Spark k={k} end={end} />
              </div>
            </div>
          </button>
        );
      })}
    </div>
  );
  const insight = (i: number) => {
    const item = findings[i]!,
      I = [
        TriangleAlert,
        ChartSpline,
        TrendingUp,
        TriangleAlert,
        Lightbulb,
        Activity,
        TrendingUp,
        TriangleAlert,
      ][i]!;
    if (page === 0)
      return (
        <motion.button
          key={i}
          className={`brief signal ${item[0]}`}
          data-goal={goalFor[i]}
          onClick={() => open("Insight", i)}
          initial={false}
          animate={reduced ? undefined : { opacity: 0.64, x: -12 }}
          whileInView={{ opacity: 1, x: 0 }}
          viewport={{ once: false, amount: 0.25 }}
          transition={{ duration: reduced ? 0 : 0.36, ease: EASE_OUT }}
        >
          <span className="seal">
            <I size={21} />
          </span>
          <span>
            <small>
              <b>{item[0]}</b> · {d.states[i]}
            </small>
            <strong>{item[1]}</strong>
            <span className="action">{item[3]}</span>
            {d.goals[goalFor[i]!] && (
              <span className="related-goal">
                <Target size={13} aria-hidden />
                {d.goals[goalFor[i]!]!.name}
              </span>
            )}
          </span>
          <ChevronRight size={16} />
        </motion.button>
      );
    return (
      <motion.button
        key={i}
        className="list"
        transition={{ duration: reduced ? 0 : DURATION.base, ease: EASE_OUT }}
        onClick={() => open("Insight", i)}
      >
        <i className={item[0]}>
          <I size={19} />
        </i>
        <div>
          <small key={d.states[i]}>
            {item[0]} · {d.states[i]}
          </small>
          <h3>{item[1]}</h3>
        </div>
        <ChevronRight size={17} />
      </motion.button>
    );
  };
  const goal = (item: Goal, i: number) => {
    const display = (n: number) =>
      item.unit === "$"
        ? "$" + n.toLocaleString("en-US")
        : n.toLocaleString("en-US") + item.unit;
    const gap = (item.target - item.value) * (item.lower ? -1 : 1);
    if (page === 0) {
      const over = item.lower && gap > 0;
      const ratio =
        over && item.target > 0 ? gap / item.target : progress(item) / 100;
      const label =
        over && !item.target
          ? "Over"
          : (over ? "+" : "") + Number((ratio * 100).toFixed(1)) + "%";
      const due = new Date(item.due + "T00:00:00");
      return (
        <button
          data-goal={i}
          className={`brief objective ${gap <= 0 ? "met" : over ? "over" : ""}`}
          key={i}
          onClick={() => open("Goal", i)}
        >
          <span className="instrument">
            <svg viewBox="0 0 72 72" aria-hidden="true">
              <circle
                cx="36"
                cy="36"
                r="34"
                fill="none"
                stroke="currentColor"
                opacity=".55"
                strokeDasharray="1 3.45"
                strokeWidth="2"
              />
              <circle
                cx="36"
                cy="36"
                r="28"
                fill="none"
                stroke="var(--line)"
                strokeWidth="4"
              />
              <motion.circle
                cx="36"
                cy="36"
                r="28"
                fill="none"
                stroke="currentColor"
                strokeWidth="4"
                strokeLinecap="round"
                transform="rotate(-90 36 36)"
                initial={false}
                animate={{ pathLength: reduced ? Math.min(1, ratio) : 0 }}
                whileInView={{ pathLength: Math.min(1, ratio) }}
                viewport={{ once: false, amount: 0.25 }}
                transition={{ duration: reduced ? 0 : 0.72, ease: EASE_OUT }}
              />
            </svg>
            <b>{over && ratio > 9.99 ? ">999%" : label}</b>
          </span>
          <span>
            <strong>{item.name}</strong>
            <span className="action">
              {display(item.value)} now · {item.lower ? "Limit" : "Target"}{" "}
              {display(item.target)}
            </span>
            <small>
              {gap <= 0
                ? "Target reached"
                : (item.lower ? "Reduce by " : "Increase by ") +
                  (item.unit === "%"
                    ? Number(gap.toFixed(2)) + " percentage points"
                    : display(gap))}
            </small>
          </span>
          <span className="deadline">
            <ChevronRight size={15} />
            <time dateTime={item.due}>
              {isNaN(due.getTime())
                ? item.due
                : due.toLocaleDateString("en-GB", {
                    day: "numeric",
                    month: "short",
                    year: "numeric",
                  })}
            </time>
          </span>
        </button>
      );
    }
    return (
      <button className="goal" key={i} onClick={() => open("Goal", i)}>
        <div className="between">
          <h3>{item.name}</h3>
          <b>
            <Reading>{progress(item) + "%"}</Reading>
          </b>
        </div>
        <Bar value={progress(item)} />
      </button>
    );
  };
  const more = (i: number) => (
    <button className="link" onClick={() => go(i)}>
      View all <ArrowRight size={15} />
    </button>
  );
  const priority = d.states.findIndex(
    (s) => s === "Open" || s === "Monitoring",
  );
  const notices = [0, 1, 2, 3, 4, 5].filter(
    (i) =>
      (i !== 3 || d.settings["Risk alerts"]) &&
      (i !== 2 || d.settings["Weekly digest"]),
  );
  const unread = notices.some((i) => !d.read.includes(i));
  const highlight = findings[priority]!;
  const linkedGoal = goalFor[priority];
  const findingIds = findings.map((_, i) => i);
  const prefs = (
    <Controls
      settings={d.settings}
      change={(k) =>
        update(
          { settings: { ...d.settings, [k]: !d.settings[k] } },
          "Updated " + k,
        )
      }
    />
  );
  const studio = [2, 8, 9, 10, 12].includes(page);
  function editGoal(item: Goal, i: number) {
    update(
      {
        goals:
          i < 0
            ? [...d.goals, item]
            : d.goals.map((x, j) => (j === i ? item : x)),
      },
      "Saved " + item.name,
    );
    close();
  }
  function changePlan(changes: Partial<Demo["plans"][number]>, event?: string) {
    update(
      {
        plans: d.plans.map((x, i) => (i === index ? { ...x, ...changes } : x)),
      },
      event,
    );
  }
  const create = (i: number) => (
    <button className="primary" onClick={() => open("Create action plan", i)}>
      Create action plan
    </button>
  );
  const activity = (
    <section className="studio-log">
      <h2>Activity history</h2>
      {d.log.map((x, i) => (
        <p key={i}>{x}</p>
      ))}
    </section>
  );
  return (
    <div
      className={
        "advisor " + (compact ? "compact " : "") + (mobile ? "mobile" : "")
      }
      dir="ltr"
    >
      <SidebarFrame
        id="advisor-navigation"
        compact={compact}
        onPointerEnter={(e) => {
          if (e.pointerType === "mouse" && !mobile) setHovered(true);
        }}
        onPointerLeave={() => setHovered(false)}
        onFocus={(event) =>
          setKeyboardFocus(event.target.matches(":focus-visible"))
        }
        onBlur={(event) => {
          if (!event.currentTarget.contains(event.relatedTarget))
            setKeyboardFocus(false);
        }}
        aria-label="RIVA Advisor"
      >
        {mobile && (
          <div className="nav-top">
            <button aria-label="Close navigation" onClick={() => menu(false)}>
              <X size={20} />
            </button>
          </div>
        )}
        <button
          className="brand"
          aria-label="RIVA Advisor"
          onClick={() => go(0)}
        >
          <AdvisorBrand compact={compact} />
        </button>
        <button
          className="workspace"
          aria-haspopup="dialog"
          aria-label={"Workspace details for " + d.profile.Business + " · Demo"}
          title={
            compact ? "Workspace details · " + d.profile.Business : undefined
          }
          onClick={() => open("Workspace")}
        >
          <i>
            <Building2 size={17} />
          </i>
          <motion.span {...labelMotion}>
            {d.profile.Business}
            <small>Demo workspace</small>
          </motion.span>
          {!compact && <Info size={15} />}
        </button>
        <nav>
          <motion.h4 {...labelMotion}>Advisor</motion.h4>
          {nav(0, 7)}
          <motion.h4 {...labelMotion}>Business</motion.h4>
          {nav(7, 11)}
        </nav>
        <nav className="bottom">
          {nav(12, 13)}
          <BackToRiva />
        </nav>
      </SidebarFrame>
      <div className="viewport" ref={viewport}>
        <header>
          <button
            className="hamburger"
            aria-label="Navigation"
            aria-controls="advisor-navigation"
            aria-expanded={mobile}
            onClick={() => menu(!mobile)}
          >
            <Menu />
          </button>
          <b key={page}>{pages[page]}</b>
          <div className="spacer" />
          <HeaderControls
            pages={pages}
            icons={icons}
            data={d}
            ready={ready}
            notices={notices}
            go={go}
            open={open}
            update={update}
            disabled={!!panel || mobile}
          />
        </header>
        <article
          key={page}
          className="advisor-page"
          data-overview={page === 0 || undefined}
          data-studio={studio ? page : undefined}
        >
          <div className="between title">
            {studio && <Contours page={page} />}
            <div>
              <h1>
                {page === 0
                  ? "Business overview"
                  : page === 1
                    ? "Business findings"
                    : pages[page]}
              </h1>
              {page === 0 ? (
                <button className="health" onClick={() => go(2)}>
                  <i />
                  Review business health
                  <small className="mobile-demo">· Demo data</small>
                  <ChevronRight size={14} />
                </button>
              ) : (
                <p>{d.profile.Business} · Demo data · December 2026</p>
              )}
            </div>
            <div className="row">
              {[0, 2].includes(page) && dates}
              {page !== 4 && (
                <button
                  className="primary ask"
                  onClick={() => ask(page === 3 ? 1 : -1)}
                >
                  <RivaAiIcon size={18} /> Ask RIVA
                </button>
              )}
            </div>
          </div>
          {page === 0 && (
            <>
              {priority < 0 ? (
                <section>All findings reviewed. {more(1)}</section>
              ) : (
                <div key={priority} className="hero decision" data-goal={goalFor[priority]}>
                  <Wave />
                  <div className="copy">
                    <div className="row">
                      <Activity size={18} />
                      PRIORITY · DEC 2026 · DEMO{" "}
                      <small>
                        {highlight[0]} · {d.states[priority]}
                      </small>
                    </div>
                    <h2>{highlight[1]}</h2>
                    <p>
                      {priority === 0
                        ? <>December expenses grew <b className="cost-change">18.6%</b> while revenue rose <b className="sales-change">12.6%</b>. Net margin fell from 25% to 21%.</>
                        : highlight[2]}
                    </p>
                    <div className="next-step">
                      <strong>Recommended next step</strong>
                      {highlight[3]}
                      {linkedGoal !== undefined && d.goals[linkedGoal] && (
                        <button className="priority-goal" onClick={() => open("Goal", linkedGoal)}>
                          <Target size={15} aria-hidden />
                          <span>{d.goals[linkedGoal]!.name}</span>
                          <ChevronRight size={14} aria-hidden />
                        </button>
                      )}
                    </div>
                    <div className="row">
                      <button
                        className="primary"
                        onClick={() => open("Insight", priority)}
                      >
                        Review evidence <ArrowRight size={16} />
                      </button>
                      <button onClick={() => ask(priority)}>
                        <RivaAiIcon size={18} /> Ask about this
                      </button>
                    </div>
                  </div>
                  {priority === 0 && <MarginComparison />}
                </div>
              )}
              {end !== 11 && (
                <p>
                  Metrics below reflect {current.name} 2026. Intelligence and
                  goals show the latest December review.
                </p>
              )}
              {kpis}
              <div className="columns overview-links">
                <section>
                  <div className="between">
                    <h2>Other findings</h2>
                    {more(1)}
                  </div>
                  {!findingIds.some(
                    (i) =>
                      i !== priority &&
                      !["Dismissed", "Resolved"].includes(d.states[i]!),
                  ) && <p>No other active findings.</p>}
                  {findingIds
                    .filter(
                      (i) =>
                        i !== priority &&
                        !["Dismissed", "Resolved"].includes(d.states[i]!),
                    )
                    .slice(0, 4)
                    .map(insight)}
                </section>
                <section>
                  <div className="between">
                    <h2>Goal progress</h2>
                    {more(5)}
                  </div>
                  {d.goals.length ? (
                    d.goals.slice(0, 4).map(goal)
                  ) : (
                    <button className="link" onClick={() => go(5)}>
                      Set your first goal
                    </button>
                  )}
                </section>
              </div>
            </>
          )}
          {page === 1 && <Review data={d} open={open} ask={ask} />}
          {page === 2 && (
            <>
              {kpis}
              <Dimensions
                names={[
                  "Financial health",
                  "Cash flow",
                  "Growth",
                  "Operations",
                  "Goal performance",
                ]}
                values={[
                  fmt(current.values[5]!, 5) + " margin",
                  money(current.values[3]!) + " net",
                  money(current.retainers) + " recurring",
                  "December review",
                  d.goals.filter((x) => progress(x) === 100).length +
                    " achieved",
                ]}
              >
                {(i) => (
                  <>
                    <p>
                      {
                        [
                          money(current.values[0]!) +
                            " sales less " +
                            money(current.values[1]!) +
                            " in expenses. Compare against a 25% margin.",
                          money(current.inflow) +
                            " received and " +
                            money(current.outflow) +
                            " paid. Receipts differ from invoiced revenue.",
                          money(current.values[0]! - current.retainers) +
                            " in project work. Recurring work provides a predictable base.",
                          findings[5][4],
                          "Compare current results to each goal target.",
                        ][i]
                      }
                    </p>
                    {i < 3 ? (
                      <Plot k={[5, 3, 0][i]!} end={end} />
                    ) : i === 3 ? (
                      insight(5)
                    ) : (
                      d.goals.map(goal)
                    )}
                    <button
                      className="link"
                      onClick={() => ask([0, 1, 2, 5, 0][i])}
                    >
                      Ask RIVA
                    </button>
                  </>
                )}
              </Dimensions>
            </>
          )}
          {page === 3 && <Forecast d={d} update={update} />}
          {page === 4 && (
            <AskBusiness
              data={d}
              update={update}
              open={open}
              context={context}
              setContext={focus}
              question={question}
              setQuestion={type}
            />
          )}
          {page === 5 && (
            <>
              <div className="between">
                {tabs(["Goals", "Roadmap", "Proposals"])}
                <button
                  className="primary"
                  onClick={() => open("New goal", -1)}
                >
                  + New goal
                </button>
              </div>
              {tab === "Proposals" ? (
                <section>
                  <h2>Build a three-month reserve</h2>
                  <p>
                    Set aside $6,000 per month to protect runway. This may limit
                    hiring flexibility. Review cash commitments first.
                  </p>
                  {d.goals.some(
                    (x) => x.name === "Build a three-month reserve",
                  ) ? (
                    "Approved"
                  ) : (
                    <button
                      className="primary"
                      onClick={() =>
                        editGoal(
                          {
                            name: "Build a three-month reserve",
                            value: history[11]!.values[4]!,
                            target: 304308,
                            due: "2027-12-31",
                            unit: "$",
                            lower: false,
                            parent: -1,
                          },
                          -1,
                        )
                      }
                    >
                      Approve goal
                    </button>
                  )}
                </section>
              ) : tab === "Roadmap" ? (
                <Roadmap data={d} open={open} />
              ) : (
                <GoalBoard goals={d.goals} edit={(i) => open("Goal", i)} />
              )}
              <section>
                <h2>Strategy check</h2>
                <p>
                  Cutting contractor hours may conflict with on-time delivery.
                  Review unused software before cutting capacity.
                </p>
                {insight(4)}
              </section>
            </>
          )}
          {page === 6 && (
            <PlanBoard
              data={d}
              tab={tab}
              choose={choose}
              edit={(i) => open("Action plan", i)}
            >
              {create(0)}
            </PlanBoard>
          )}
          {page === 7 && (
            <BusinessProfile profile={d.profile} update={update} />
          )}
          {page === 8 && (
            <section className="studio-memory">
              <div className="between">
                <h2>Remembered context</h2>
                <button className="primary" onClick={() => open("Memory", -1)}>
                  <Plus size={16} /> Add memory
                </button>
              </div>
              <MemoryLibrary items={d.memory} open={(i) => open("Memory", i)} />
              <button className="link" onClick={() => go(12)}>
                <Settings size={15} /> Manage memory preferences
              </button>
            </section>
          )}
          {page === 9 && (
            <SourceLibrary
              disabled={d.disabled}
              open={(i) => open("Source", i)}
            />
          )}
          {page === 10 && (
            <div className="studio-split">
              <section>
                <h2>Permissions and approvals</h2>
                {prefs}
                <div className="row">
                  <button className="control" onClick={() => go(9)}>
                    Source permissions
                  </button>
                  <button className="control" onClick={() => go(8)}>
                    Review memory
                  </button>
                </div>
              </section>
              {activity}
            </div>
          )}
          {page === 11 && (
            <>
              <div className="between">
                {tabs([
                  "All",
                  "Unread",
                  "Critical",
                  "Important",
                  "Informational",
                ])}
                <button
                  className="link"
                  onClick={() =>
                    update({ read: [0, 1, 2, 3, 4, 5] }, "Marked all as read")
                  }
                >
                  Mark all read
                </button>
              </div>
              <section key={tab}>
                {notices.map((i) => {
                  const level = severity[i],
                    read = d.read.includes(i);
                  if (
                    (i === 3 && !d.settings["Risk alerts"]) ||
                    (tab &&
                      tab !== "All" &&
                      tab !== level &&
                      !(tab === "Unread" && !read))
                  )
                    return null;
                  return (
                    <button
                      key={i}
                      className="list"
                      onClick={() => {
                        if (!read) update({ read: [...d.read, i] });
                        i === 5 ? go(6) : open("Insight", i);
                      }}
                    >
                      <Bell size={17} />
                      <div>
                        <small key={String(read)}>
                          {read ? "Read" : "Unread"} · {level}
                        </small>
                        <h3>
                          {i === 5
                            ? "Review January action plans"
                            : findings[i]?.[1]}
                        </h3>
                      </div>
                      <ChevronRight />
                    </button>
                  );
                })}
                {tab === "Unread" && !unread && "All caught up"}
                <button className="link" onClick={() => go(12)}>
                  Notification preferences
                </button>
              </section>
            </>
          )}
          {page === 12 && (
            <section>
              <div className="studio-owner">
                <span aria-hidden="true">MC</span>
                <h2>Maya Chen</h2>
                <small>Studio owner</small>
                <p>
                  Preferences are saved in this browser for the sample
                  workspace.
                </p>
              </div>
              <div>
                <h2>Advisor settings</h2>
                {prefs}
                <div className="row">
                  <button className="control" onClick={toggle}>
                    {resolved === "dark" ? (
                      <Sun size={16} />
                    ) : (
                      <Moon size={16} />
                    )}{" "}
                    Switch to {resolved === "dark" ? "light" : "dark"} mode
                  </button>
                  <button
                    className="control"
                    onClick={() => open("Reset demo")}
                  >
                    <RotateCcw size={15} /> Reset demo
                  </button>
                </div>
              </div>
            </section>
          )}
        </article>
      </div>
      <Drawer title={panel} detail={index} notice={toast} close={close}>
        {panel === "Workspace" && <WorkspaceDetails data={d} go={go} />}
        {panel === "Reset demo" && (
          <>
            <p>Discard local Advisor changes and restore Northstar Studio?</p>
            <button
              className="primary"
              onClick={() => {
                clearWorkspace();
                setTabs({});
                type("");
                save(initial);
                period(11);
                focus(-1);
                go(0);
              }}
            >
              Restore sample data
            </button>
          </>
        )}
        {panel === "Metric" && (
          <MetricEvidenceExperience index={index} end={end} onExplore={()=>go(2)}>
            <Plot k={index} end={end} />
          </MetricEvidenceExperience>
        )}
        {panel === "Insight" && f && (
          <>
            <div className="insight-intro">
              <small>
                <Activity size={16} />
                {f[0]} · December 2026 · {index === 0 ? "High" : "Moderate"}{" "}
                confidence
              </small>
              <h2>{f[1]}</h2>
              <p>{f[2]}</p>
            </div>
            <div className="insight-analysis">
              <div>
                <h3>{metrics[metricFor[index]!]} · 2026</h3>
                <Plot k={metricFor[index]!} />
              </div>
              <div className="evidence">
                <h3>Evidence and limitations</h3>
                <p>{f[4]}</p>
                <button
                  className="link"
                  onClick={() => open("Source", sourceFor[index])}
                >
                  {sources[sourceFor[index]!]} · Dec 31{" "}
                  <ChevronRight size={15} />
                </button>
              </div>
            </div>
            <div className="next-action">
              <h3>Recommendation</h3>
              <p>{f[3]}</p>
            </div>
            <div className="row">
              {create(index)}
              <button className="control" onClick={() => ask(index)}>
                <RivaAiIcon size={17} /> Ask RIVA
              </button>
              <button className="control" onClick={() => go(3)}>
                Explore impact
              </button>
            </div>
            <label>
              Insight status
              <select
                value={d.states[index]}
                onChange={(e) =>
                  update(
                    {
                      states: d.states.map((x, i) =>
                        i === index ? e.target.value : x,
                      ),
                    },
                    e.target.value + " · " + f[1],
                  )
                }
              >
                {reviewStates.map((x) => (
                  <option key={x}>{x}</option>
                ))}
              </select>
            </label>
            <details>
              <summary>Feedback and activity</summary>
              <div className="row">
                {["Useful", "Needs review"].map((x) => (
                  <button
                    key={x}
                    className="control"
                    onClick={() => update({}, x + " · " + f[1])}
                  >
                    {x}
                  </button>
                ))}
              </div>
              {d.log
                .filter((x) => x.includes(f[1]))
                .map((x, i) => (
                  <p key={i}>{x}</p>
                ))}
            </details>
            <h3>Related finding</h3>
            {insight(index === 0 ? 7 : 0)}
          </>
        )}
        {(panel === "Goal" || panel === "New goal") && (
          <div dir={dir}>
          {g ? <GoalProgressExperience goal={g} linkedPlans={d.plans.filter(item=>goalFor[item.id]===index)} /> : <div className="interaction-intro"><span className="interaction-kicker"><Target size={16}/> {t("overlay.newGoal")}</span><h2>{t("overlay.objective")}</h2></div>}
          <details className="ag-editor" open={!g}>
            <summary>{t(g ? "overlay.editGoal" : "overlay.goalDetails")}<ChevronDown size={18}/></summary>
          <DraftForm
            className="advisor-goal-editor"
            draft={panel + index}
            onSubmit={(e) => {
              e.preventDefault();
              const data = new FormData(e.currentTarget),
                v = (k: string) => String(data.get(k));
              editGoal(
                {
                  name: v("name"),
                  target: +v("target"),
                  value: +v("value"),
                  due: v("due"),
                  unit: v("unit"),
                  lower: data.has("lower"),
                  parent: +v("parent"),
                },
                index,
              );
            }}
          >

            <div className="goal-field-grid">
            <label>
              {t("overlay.name")}
              <input required name="name" defaultValue={g?.name} />
            </label>
            <label>
              {t("overlay.current")}
              <input
                required
                type="number"
                step="any"
                min="0"
                name="value"
                defaultValue={g?.value}
              />
            </label>
            <label>
              {t("overlay.target")}
              <input
                required
                type="number"
                step="any"
                min=".01"
                name="target"
                defaultValue={g?.target}
              />
            </label>
            <label>
              {t("overlay.unit")}
              <select name="unit" defaultValue={g?.unit}>
                <option>$</option>
                <option>%</option>
                <option value="units">{t("overlay.units")}</option>
              </select>
            </label>
            <label>
              {t("overlay.deadline")}
              <input required type="date" name="due" defaultValue={g?.due} />
            </label>
            <label>
              {t("overlay.parent")}
              <select name="parent" defaultValue={g?.parent ?? -1}>
                <option value="-1">{t("overlay.independent")}</option>
                {d.goals.map(
                  (x, i) =>
                    i !== index &&
                    x.parent === -1 && (
                      <option key={i} value={i}>
                        {x.name}
                      </option>
                    ),
                )}
              </select>
            </label>
            <label>
              <input name="lower" type="checkbox" defaultChecked={g?.lower} />
              {t("overlay.lower")}
            </label>
            </div>
            <button className="primary" type="submit">{t("overlay.saveGoal")}</button>
          </DraftForm>
          </details>
            {g &&
              d.plans.map(
                (x, i) =>
                  goalFor[x.id] === index && (
                    <button
                      type="button"
                      className="list"
                      key={i}
                      onClick={() => open("Action plan", i)}
                    >
                      {x.name}
                      <ChevronRight />
                    </button>
                  ),
              )}
          </div>
        )}
        {panel === "Create action plan" && (
          <PlanCreation
            draft={panel + index}
            initialIndex={index}
            initialName={f?.[3]}
            requiresApproval={Boolean(d.settings["Require plan approval"])}
            goals={d.goals}
            onSubmit={(e) => {
              e.preventDefault();
              const data = new FormData(e.currentTarget),
                id = Number(data.get("id"));
              if (!Number.isInteger(id) || !findings[id]) return;
              const next = plan(String(data.get("name")), id);
              if (d.settings["Require plan approval"])
                next.status = "Pending approval";
              update(
                {
                  plans: [...d.plans, next],
                  states: d.states.map((x, i) => (i === id ? "In action" : x)),
                },
                "Created " + next.name,
              );
              open("Action plan", d.plans.length, true);
            }}
          />
        )}
        {panel === "Action plan" && p && (
          <>
            <ExecutionExperience entry={p} goalName={d.goals[goalFor[p.id]!]?.name}/>
            {p.status !== "Active" && (
              <div className="row">
                <button
                  className="primary"
                  onClick={() =>
                    changePlan({ status: "Active" }, "Approved " + p.name)
                  }
                >
                  Approve plan
                </button>
                <button
                  className="control"
                  onClick={() =>
                    changePlan(
                      { status: "Revision requested" },
                      "Requested revision for " + p.name,
                    )
                  }
                >
                  Request changes
                </button>
              </div>
            )}
            {p.tasks.map((t, i) => {
              const edit = (patch: Partial<typeof t>, event?: string) =>
                changePlan(
                  {
                    tasks: p.tasks.map((x, j) =>
                      i === j ? { ...x, ...patch } : x,
                    ),
                  },
                  event,
                );
              return (
                <section
                  key={i}
                  className="phase"
                  data-done={t.done}
                  data-waiting={i > 0 && !p.tasks[i - 1]?.done}
                >
                  <small>
                    Phase {i + 1} · {["Investigate", "Execute", "Measure"][i]}
                  </small>
                  <label className="task-completion">
                    <input
                      type="checkbox"
                      disabled={
                        p.status !== "Active" ||
                        !!p.tasks[i + 1]?.done ||
                        (i > 0 && !p.tasks[i - 1]?.done)
                      }
                      checked={t.done}
                      onChange={() =>
                        edit(
                          { done: !t.done },
                          (t.done ? "Reopened " : "Completed ") + t.title,
                        )
                      }
                    />
                    {t.done
                      ? "Complete"
                      : i > 0 && !p.tasks[i - 1]?.done
                        ? "Waiting for previous task"
                        : "Mark complete"}
                  </label>
                  <input
                    aria-label="Task"
                    value={t.title}
                    onChange={(e) => edit({ title: e.target.value })}
                  />
                  <div className="row">
                    <select
                      aria-label="Owner"
                      value={t.owner}
                      onChange={(e) =>
                        edit({ owner: e.target.value }, "Reassigned " + t.title)
                      }
                    >
                      {["Maya", "Alex", "Sam"].map((x) => (
                        <option key={x}>{x}</option>
                      ))}
                    </select>
                    <input
                      aria-label="Due date"
                      type="date"
                      value={t.due}
                      onChange={(e) => edit({ due: e.target.value })}
                    />
                  </div>
                </section>
              );
            })}
            {p.tasks.every((t) => t.done) && (
              <p>
                Plan complete. Review the goal before resolving the finding.
              </p>
            )}
            <button className="link" onClick={() => open("Insight", p.id)}>
              Review linked insight
            </button>
          </>
        )}
        {panel === "Memory" && (
          <DraftForm
            draft={panel + index}
            onSubmit={(e) => {
              e.preventDefault();
              const x = String(new FormData(e.currentTarget).get("note"));
              update(
                {
                  memory:
                    index < 0
                      ? [...d.memory, x]
                      : d.memory.map((v, i) => (i === index ? x : v)),
                },
                "Memory saved",
              );
              close();
            }}
          >
            <div className="interaction-intro"><span className="interaction-kicker"><Brain size={16}/> Business memory · Demo workspace</span><h2>{index<0?"Capture useful context.":"Review saved context."}</h2><p>This note stays in the local sample workspace. It does not update the accounting ledger.</p></div>
            <label>
              Business context
              <input required name="note" defaultValue={d.memory[index]} />
            </label>
            <div className="row">
              <button className="primary">Save memory</button>
              {index >= 0 && (
                <button
                  type="button"
                  className="control"
                  onClick={() => {
                    update(
                      { memory: d.memory.filter((_, i) => i !== index) },
                      "Memory removed",
                    );
                    close();
                  }}
                >
                  Remove
                </button>
              )}
            </div>
          </DraftForm>
        )}
        {panel === "Source" && (
          <>
            <div className="interaction-intro"><span className="interaction-kicker"><Database size={16}/> Source inspection · Demo workspace</span><h2>{sources[index]}</h2><p>Read only · Sample snapshot · Dec 31, 2026</p></div>
            <p>
              {
                [
                  "12 monthly statements. Revenue less expenses reconciles to net profit.",
                  "Cash activity excludes unpaid invoices.",
                  "Two unsigned pilots. Including these in committed revenue would overstate sales by $8,000 per month.",
                  "50 December milestones. Review delays with the delivery lead.",
                  "Activity covers 60 days. Seasonal usage may be missing.",
                ][index]
              }
            </p>
            <button
              className="control"
              onClick={() =>
                update(
                  {
                    disabled: d.disabled.includes(index)
                      ? d.disabled.filter((i) => i !== index)
                      : [...d.disabled, index],
                  },
                  "Changed access to " + sources[index],
                )
              }
            >
              {d.disabled.includes(index) ? "Allow" : "Disable"} sample access
            </button>
            {findings.map((_, i) => sourceFor[i] === index && insight(i))}
          </>
        )}
      </Drawer>
      <Notice message={panel ? "" : toast} />
    </div>
  );
}
