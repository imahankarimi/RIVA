import { useEffect, useRef, useState, type FormEvent, type CSSProperties } from "react";
import { CalendarDays, CheckCircle2, ChevronDown, Flag, Layers, LockKeyhole, Target } from "lucide-react";
import { useI18n } from "@/lib/i18n";
import type { Item, Month, Workspace } from "./workspace";
import { compareTarget, linkedActionProgress } from "./planner-view";
import "./planner-experience.css";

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
  const l=(en:string, persian:string)=>fa?persian:en;
  const [editing, edit] = useState<Item>();
  const [expanded, expand] = useState<string>();
  const [pendingDelete, requestDelete] = useState<string>();
  const [saving, busy] = useState(false);
  const [feedback, notify] = useState("");
  const formRef=useRef<HTMLFormElement>(null);
  const items = workspace.items.filter(item => item.kind === kind);
  const goals = workspace.items.filter(item => item.kind === "goal");
  const [version, reset] = useState(0);
  const memory = kind === "memory";
  const goalMode = kind === "goal";
  const label = memory ? l("Private note","یادداشت خصوصی") : goalMode ? l("Goal","هدف") : l("Action","اقدام");
  const description=memory?l("Keep context that is useful to your business.","اطلاعات مفید درباره کسب‌وکارتان را نگه دارید."):goalMode?l("Define a measurable monthly target and review actual posted activity.","یک هدف ماهانه قابل اندازه‌گیری تعریف و فعالیت ثبت‌شده را بررسی کنید."):l("Connect a concrete action to a goal, evidence and due date.","یک اقدام مشخص را به هدف، یافته و موعد متصل کنید.");
  const Icon=memory?LockKeyhole:goalMode?Target:Flag;
  const metrics = { revenue: t("overview.revenue"), expenses: t("overview.expenses"), profit: l("Profit","سود") };
  const statusText = {open:l("Open","باز"),active:l("In progress","در حال انجام"),done:l("Done","انجام شد")};
  const editingId = editing?.id;
  useEffect(()=>{
    if(editingId)formRef.current?.querySelector<HTMLInputElement>('input[name="title"]')?.focus({preventScroll:true});
  },[editingId]);
  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if(saving)return;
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
    busy(true);notify("");
    try {
      if (await save({ ...workspace, items: next })) {
        edit(undefined);reset(v => v + 1);notify(l("Saved in your workspace.","در فضای کاری شما ذخیره شد."));
      } else notify(l("Not saved. Your changes are still here.","ذخیره نشد. تغییرات شما هنوز در فرم باقی مانده‌اند."));
    } catch { notify(l("Not saved. Try again.","ذخیره نشد. دوباره تلاش کنید.")); }
    finally {busy(false);}
  }
  async function remove(item:Item) {
    if(saving||workspace.items.some(x=>x.goal===item.id))return;
    busy(true);notify("");
    try {
      if(await save({...workspace,items:workspace.items.filter(x=>x.id!==item.id)})) {
        requestDelete(undefined);if(editing?.id===item.id)edit(undefined);notify(l("Removed from your workspace.","از فضای کاری شما حذف شد."));
      } else notify(l("Not removed. Try again.","حذف نشد. دوباره تلاش کنید."));
    } catch { notify(l("Not removed. Try again.","حذف نشد. دوباره تلاش کنید.")); }
    finally {busy(false);}
  }
  return <div className="advisor-planner" data-kind={kind} aria-busy={saving}>
    <form className="adv-panel adv-form planner-composer" key={editing?.id ?? version} ref={formRef} onSubmit={submit}>
      <div className="planner-composer-heading"><span className="planner-icon"><Icon size={22}/></span><div><h3>{editing?l("Edit","ویرایش")+" · "+label:l("Create","ایجاد")+" · "+label}</h3><p>{description}</p></div></div>
      <label>{label}<input required maxLength={300} name="title" defaultValue={editing?.title}/></label>
      {goalMode && <div className="planner-field-grid">
        <label>{l("Metric","شاخص")}<select name="metric" defaultValue={editing?.metric ?? "revenue"}>
          {Object.entries(metrics).map(([value, name]) => <option key={value} value={value}>{name}</option>)}
        </select></label>
        <label>{l("Monthly target","هدف ماهانه")}<input name="target" type="number" step=".01" min=".01" defaultValue={editing?.target ?? ""} /></label>
      </div>}
      {kind === "action" && <label>{l("Linked goal","هدف مرتبط")}<select name="goal" defaultValue={editing?.goal ?? ""}>
        <option value="">—</option>{goals.map(goal => <option key={goal.id} value={goal.id}>{goal.title}</option>)}
      </select></label>}
      {!memory && <label>{l("Due date","موعد")}<input type="date" name="due" defaultValue={editing?.due ?? ""}/></label>}
      {(editing?.evidence??evidence) && !memory && <div className="planner-evidence"><Layers size={17}/><div><strong>{l("Linked finding","یافته مرتبط")}</strong><small><bdi>{editing?.evidence??evidence}</bdi></small></div></div>}
      <div className="planner-save-row"><span><LockKeyhole size={15}/>{l("Private workspace · no ledger write","فضای کاری خصوصی · بدون ثبت سند")}</span><div><button type="submit" disabled={saving} className="adv-primary">{saving?t("common.loading"):editing?t("common.save"):memory?l("Save note","ذخیره یادداشت"):goalMode?l("Create goal","ایجاد هدف"):l("Create action","ایجاد اقدام")}</button>
      {editing && <button type="button" disabled={saving} onClick={() => edit(undefined)}>{t("common.cancel")}</button>}</div></div>
      {feedback && <p role="status">{feedback}</p>}
    </form>
    <div className="planner-inventory-head"><h3>{memory?l("Saved notes","یادداشت‌های ذخیره‌شده"):goalMode?l("Goal progress","پیشرفت اهداف"):l("Action register","فهرست اقدامات")}</h3><span>{items.length}</span></div>
    {!items.length && <div className="adv-panel planner-empty"><Icon size={22}/><p>{l("Nothing saved yet. Add your first item above.","هنوز موردی ذخیره نشده است. نخستین مورد را در فرم بالا اضافه کنید.")}</p></div>}
    {items.map(item => {
      const tasks = workspace.items.filter(x => x.goal === item.id);
      const linkedGoal=goals.find(g=>g.id===item.goal);
      const progress=linkedActionProgress(tasks);
      const comparison=item.metric?compareTarget(current?.[item.metric],item.target):null;
      const targetNumber=Number(item.target);
      const targetLabel=Number.isFinite(targetNumber)&&targetNumber>0?money(targetNumber):"—";
      const isExpanded=expanded===item.id;
      return <article className="adv-panel planner-record" data-status={item.status} key={item.id}>
        <div className="planner-record-heading"><div><h3>{item.title}</h3>{!memory && <span className="planner-status">{statusText[item.status]}</span>}</div>{!memory && item.due && <span className="planner-due"><CalendarDays size={15}/><bdi>{item.due}</bdi></span>}</div>
        {linkedGoal&&<span className="planner-linked"><Target size={16}/>{linkedGoal.title}</span>}
        {goalMode&&item.metric&&item.target&&<div className="planner-target"><span>{metrics[item.metric]} · {current?.period??l("No posted period","دوره ثبت‌شده وجود ندارد")}</span>
          <div className="planner-target-values"><div><small>{l("Current","مقدار فعلی")}</small><strong><bdi>{comparison?money(comparison.actual):"—"}</bdi></strong></div><div><small>{l("Target","هدف")}</small><strong><bdi>{comparison?money(comparison.wanted):targetLabel}</bdi></strong></div></div>
          {comparison&&<div className="planner-compare" role="img" aria-label={`${l("Current","مقدار فعلی")} ${money(comparison.actual)} · ${l("Target","هدف")} ${money(comparison.wanted)}`}>
            {[comparison.actualRatio,comparison.targetRatio].map((ratio,i)=><div className="planner-compare-track" key={i} data-target={i===1}><i style={{"--bar-width":Math.abs(ratio)*0.5*100+"%","--bar-start":ratio>=0?"50%":(50-Math.abs(ratio)*50)+"%"} as CSSProperties}/></div>)}
          </div>}
          {comparison?<small>{l("Difference from target","اختلاف با هدف")} · <bdi>{money(comparison.difference)}</bdi></small>:<small>{l("Actual values are unavailable for this period.","مقدار واقعی برای این دوره در دسترس نیست.")}</small>}
        </div>}
        {tasks.length>0&&<div className="planner-linked-progress"><div><span>{l("Linked actions completed","اقدامات مرتبط انجام‌شده")}</span><strong>{progress.complete} / {progress.total}</strong></div><div className="planner-progress-track" aria-hidden><i style={{"--progress-scale":progress.ratio} as CSSProperties}/></div></div>}
        {(tasks.length>0||item.evidence)&&!memory&&<button type="button" className="planner-detail-control" aria-expanded={isExpanded} aria-controls={`planner-detail-${item.id}`} onClick={()=>expand(isExpanded?undefined:item.id)}>{isExpanded?l("Hide details","پنهان کردن جزئیات"):l("Explore details","مشاهده جزئیات")} <ChevronDown size={16}/></button>}
        {(tasks.length>0||item.evidence)&&!memory&&<div id={`planner-detail-${item.id}`} hidden={!isExpanded} className="planner-detail">{isExpanded&&<>{item.evidence&&<span>{l("Evidence reference","مرجع یافته")}: <bdi>{item.evidence}</bdi></span>}{tasks.map(task=><div key={task.id}><CheckCircle2 size={16} aria-hidden/><span>{task.title}</span><small>{statusText[task.status]}</small></div>)}</>}</div>}
        <div className="planner-record-actions">
          {!memory && <select aria-label={t("common.status")} value={item.status} disabled={saving} onChange={event => {
            const status = event.target.value as Item["status"];
            void save({ ...workspace, items: workspace.items.map(x => x.id === item.id ? { ...x, status } : x) });
          }}>
            <option value="open">{statusText.open}</option><option value="active">{statusText.active}</option><option value="done">{statusText.done}</option>
          </select>}
          <button type="button" disabled={saving} onClick={() => {edit(item);requestDelete(undefined);notify("");}}>{t("common.edit")}</button>
          <button type="button" disabled={saving||tasks.length>0} onClick={()=>requestDelete(item.id)}>{l("Remove item","حذف مورد")}</button>
        </div>
        {pendingDelete===item.id&&<div className="planner-delete" role="group" aria-label={l("Confirm removal","تأیید حذف")}><p>{l("Remove this saved item from your private workspace?","این مورد از فضای کاری خصوصی شما حذف شود؟")}</p><div><button type="button" disabled={saving} onClick={()=>void remove(item)}>{l("Remove item","حذف مورد")}</button><button type="button" onClick={()=>requestDelete(undefined)}>{t("common.cancel")}</button></div></div>}
      </article>;
    })}
  </div>;
}
