import { useState } from "react";
import { useI18n } from "@/lib/i18n";
import { forecast, shift, type Snapshot, type Workspace, type Scenario } from "./workspace";

export function Scenarios({ data, save, money }: {
  data: Snapshot;
  save: (next: Workspace) => Promise<boolean>;
  money: (value: number) => string;
}) {
  const { t, locale } = useI18n();
  const fa = locale === "fa";
  const [sales, setSales] = useState(0);
  const [cost, setCost] = useState(0);
  const [name, setName] = useState("");
  const { workspace } = data;
  const outlook = forecast(data);
  if (!outlook) return <p>{fa ? "سه ماه کامل و متوالی دارای سند لازم است." : "Three consecutive closed months with postings are required."}</p>;
  const amount = (base: number, change: number) => base * (1 + change / 100);
  const net = (s: number, c: number) => amount(outlook.revenue,s) - amount(outlook.expenses,c);
  const apply = (scenario: Scenario) => {
    setSales(scenario.sales);
    setCost(scenario.cost);
    setName(scenario.name);
  };
  return <>
    <section className="adv-panel" data-level="forecast">
      <h3>{fa ? "سناریوی سود ماه آینده" : "Next month’s profit scenario"} · {shift(data.as_of.slice(0,7),1)}</h3>
      <div className="adv-grid">
        <div><p>{fa ? "میانگین سه ماه" : "Three-month average"}</p><strong>{money(net(0,0))}</strong></div>
        <div><p>{fa ? "برآورد" : "Scenario estimate"}</p><strong>{money(net(sales,cost))}</strong></div>
      </div>
      <small>{outlook.start} – {outlook.end} · {fa ? "درصدها نسبت به میانگین سه ماه کامل محاسبه می‌شوند." : "Changes are relative to the three closed months above. Saved assumptions recalculate as the window rolls."}</small>
      <label>{t("overview.revenue")} · {sales}% · {money(amount(outlook.revenue,sales))}
        <input type="range" min={-100} max={100} value={sales} onChange={event => setSales(Number(event.target.value))} />
      </label>
      <label>{t("overview.expenses")} · {cost}% · {money(amount(outlook.expenses,cost))}
        <input type="range" min={-100} max={100} value={cost} onChange={event => setCost(Number(event.target.value))} />
      </label>
      <form className="adv-form flex flex-wrap items-end gap-3" onSubmit={async event => {
        event.preventDefault();
        if (!name.trim()) return;
        const scenario = { name:name.trim(), sales, cost };
        const scenarios = workspace.scenarios.filter(item => item.name !== scenario.name);
        if (await save({ ...workspace, scenarios:[...scenarios, scenario] })) setName("");
      }}>
        <label>{fa ? "نام سناریو" : "Scenario name"}<input required maxLength={60} value={name} onChange={event => setName(event.target.value)} /></label>
        <button className="adv-primary" disabled={!name.trim() || (workspace.scenarios.length >= 12 && !workspace.scenarios.some(x => x.name === name.trim()))}>
          {workspace.scenarios.some(x => x.name === name.trim()) ? (fa ? "به‌روزرسانی" : "Update scenario") : t("common.save")}
        </button>
      </form>
    </section>
    {workspace.scenarios.map(s => <article key={s.name} className="adv-panel">
      <h3>{s.name} · {money(net(s.sales,s.cost))}</h3>
      <p>{t("overview.revenue")} {s.sales}% · {t("overview.expenses")} {s.cost}%</p>
      <div className="flex gap-2"><button onClick={() => apply(s)}>{t("common.edit")}</button>
        <button onClick={() => {
          if (confirm(fa ? "حذف شود؟" : "Remove this scenario?")) void save({...workspace, scenarios:workspace.scenarios.filter(item => item.name !== s.name)});
        }}>{t("transactions.delete")}</button>
      </div>
    </article>)}
  </>;
}
