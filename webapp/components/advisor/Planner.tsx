import { useState, type FormEvent } from "react";
import { useI18n } from "@/lib/i18n";
import type { Item, Month, Workspace } from "./workspace";

export function Planner({ workspace, kind, save, current, money, evidence }: {
  workspace: Workspace;
  kind: Item["kind"];
  save: (state: Workspace) => Promise<boolean>;
  current?: Month;
  money: (n: number) => string;
  evidence?: string;
}) {
  const { locale, t } = useI18n();
  const fa = locale === "fa";
  const [editing, edit] = useState<Item>();
  const items = workspace.items.filter(item => item.kind === kind);
  const goals = workspace.items.filter(item => item.kind === "goal");
  const [version, reset] = useState(0);
  const memory = kind === "memory";
  const label = memory ? (fa ? "یادداشت خصوصی" : "Private note") : kind === "goal" ? (fa ? "هدف" : "Goal") : (fa ? "اقدام" : "Action");
  const metrics = { revenue: t("overview.revenue"), expenses: t("overview.expenses"), profit: fa ? "سود" : "Profit" };
  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const data = new FormData(event.currentTarget);
    const title = String(data.get("title")).trim();
    if (!title) return;
    const item: Item = {
      id: editing?.id ?? crypto.randomUUID(), title, kind,
      due: String(data.get("due") || "") || null,
      goal: String(data.get("goal") || "") || null,
      status: editing?.status ?? "open",
      target: String(data.get("target") || "") || null,
      metric: data.get("target") ? data.get("metric") as Item["metric"] : null,
      evidence: editing?.evidence ?? evidence,
    };
    const next = editing ? workspace.items.map(x => x.id === item.id ? item : x) : [...workspace.items, item];
    if (await save({ ...workspace, items: next })) {
      edit(undefined);
      reset(v => v + 1);
    }
  }
  return <>
    <form className="adv-panel adv-form" key={editing?.id ?? version} onSubmit={submit}>
      <label>{label}<input required maxLength={300} name="title" defaultValue={editing?.title} /></label>
      {kind === "goal" && <div className="adv-grid">
        <label>{fa ? "شاخص" : "Metric"}<select name="metric" defaultValue={editing?.metric ?? "revenue"}>
          {Object.entries(metrics).map(([value, name]) => <option key={value} value={value}>{name}</option>)}
        </select></label>
        <label>{fa ? "هدف ماهانه" : "Monthly target"}<input name="target" type="number" step=".01" min=".01" defaultValue={editing?.target ?? ""} /></label>
      </div>}
      {kind === "action" && <label>{fa ? "هدف مرتبط" : "Linked goal"}<select name="goal" defaultValue={editing?.goal ?? ""}>
        <option value="">—</option>{goals.map(goal => <option key={goal.id} value={goal.id}>{goal.title}</option>)}
      </select></label>}
      {!memory && <label>{fa ? "موعد" : "Due date"}<input type="date" name="due" defaultValue={editing?.due ?? ""} /></label>}
      {evidence && !editing && <small>{evidence}</small>}
      <div className="flex flex-wrap gap-2"><button className="adv-primary">{t("common.save")}</button>
      {editing && <button type="button" onClick={() => edit(undefined)}>{t("common.cancel")}</button>}</div>
    </form>
    {items.map(item => {
      const tasks = workspace.items.filter(x => x.goal === item.id);
      return <article className="adv-panel" key={item.id}>
        <h3>{item.title}</h3>
        <small>{[item.due, goals.find(g => g.id === item.goal)?.title, item.evidence].filter(Boolean).join(" · ")}</small>
        {item.metric && item.target && <p>{metrics[item.metric]} · {current?.period ?? "—"} · {current ? money(Number(current[item.metric])) : "—"} / {money(Number(item.target))}</p>}
        {tasks.length > 0 && <p>{tasks.filter(x => x.status === "done").length} / {tasks.length} {fa ? "انجام شده" : "actions completed"}</p>}
        <div className="flex flex-wrap items-center gap-2">
          {!memory && <select aria-label={t("common.status")} value={item.status} onChange={event => {
            const status = event.target.value as Item["status"];
            void save({ ...workspace, items: workspace.items.map(x => x.id === item.id ? { ...x, status } : x) });
          }}>
            <option value="open">{fa ? "باز" : "Open"}</option>
            <option value="active">{fa ? "در حال انجام" : "In progress"}</option>
            <option value="done">{fa ? "انجام شد" : "Done"}</option>
          </select>}
          <button onClick={() => edit(item)}>{t("common.edit")}</button>
          <button disabled={tasks.length > 0} onClick={() => {
            if (confirm(fa ? "حذف شود؟" : "Remove this item?")) void save({ ...workspace, items: workspace.items.filter(x => x.id !== item.id) });
          }}>{t("transactions.delete")}</button>
        </div>
      </article>;
    })}
  </>;
}
