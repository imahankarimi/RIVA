import { ArrowDown } from "lucide-react";
import { useI18n } from "@/lib/i18n";
import { months } from "./picture";
import { ReachFlow } from "./ReachFlow";
import s from "./Reach.module.css";

export function Reach({index, choose}: {index:number; choose:(i:number) => void}) {
  const {locale, t} = useI18n();
  const selected = months[index]!;
  const name = locale === "fa" ? selected.fa : selected.name;
  const copy = (key: string) => t("cashComparison." + key);
  const labels = copy("months").split(",");
  const dollars = new Intl.NumberFormat(locale === "fa" ? "fa-IR" : "en-US", {
    style:"currency", currency:"USD", maximumFractionDigits:0,
  });
  const money = (amount:number) => dollars.format(amount).replace("-", "−");
  const margin = new Intl.NumberFormat(locale, {
    style:"percent", minimumFractionDigits:1, maximumFractionDigits:1,
  }).format(selected.margin);
  const profit = t("story.profit");
  const cash = t("landingStory.cash");
  const gap = money(Math.abs(selected.gap));
  const reason = selected.cash < 0 ? "loss" : selected.gap > 0 ? "lower" : "higher";
  const summary = t(selected.gap > 0 ? "landingStory.cashBelow" : "landingStory.cashAbove", {gap});
  const explanation = selected.cash < 0
    ? t("landingStory.cashFell", {fall:money(-selected.cash)})
    : t(selected.gap > 0 ? "landingStory.cashLower" : "landingStory.cashHigher", {gap});

  return <section id="reach" className={s.track} aria-labelledby="picture-title">
    <div className={s.stage}>
      <div className={s.copy}>
        <h2 id="picture-title">{copy("title")} <em>{copy("accent")}</em></h2>
        <p>{copy("intro")}</p>
      </div>
      <div className={s.chart}>
        <div className={s.readings}>
          <div><span>{profit}</span><bdi>{money(selected.profit)}</bdi></div>
          <div><span>{cash}</span><bdi>{money(selected.cash)}</bdi></div>
          <div><span>{copy("gap")}</span><bdi>{gap}</bdi></div>
        </div>
        <div className={s.plot} dir="ltr" role="group" aria-label={copy("choose")}>
          <div className={s.axis} aria-hidden>
            {[12000,9000,6000,3000,0,-3000].map(amount => <span key={amount}>{money(amount)}</span>)}
          </div>
          <ReachFlow index={index}/>
          {months.map((row, i) => <button type="button" key={row.short}
            aria-pressed={index === i} aria-controls="month-comparison"
            aria-label={`${locale === "fa" ? row.fa : row.name}, ${profit} ${money(row.profit)}, ${cash} ${money(row.cash)}`}
            onClick={() => choose(i)}>{labels[i]}</button>)}
        </div>
        <div className={s.caption}><span>{copy("choose")}</span><span>{copy("sample")}</span></div>
      </div>
      <div id="month-comparison" className={s.detail} aria-live="polite" aria-atomic="true">
        <h3>{t("cashComparison.breakdown", {month:name})}</h3>
        <table key={index}>
          <thead><tr><td/><th scope="col">{profit}</th><th scope="col">{cash}</th></tr></thead>
          <tbody>
            <tr><th scope="row">{copy("sales")}</th><td>{money(selected.sales)}</td><td>—</td></tr>
            <tr><th scope="row">{copy("received")}</th><td>—</td><td>{money(selected.collected)}</td></tr>
            <tr><th scope="row">{copy("paid")}</th><td>{money(-selected.expenses)}</td><td>{money(-selected.expenses)}</td></tr>
          </tbody>
          <tfoot><tr><th scope="row">{copy("total")}</th><td>{money(selected.profit)}</td><td>{money(selected.cash)}</td></tr></tfoot>
        </table>
        <p className={s.note}>{t("cashComparison.note", {margin})}</p>
        <div className={s.insight} key={name}>
          <strong>{copy(reason)}</strong>
          <p>{summary} {explanation}</p>
        </div>
        <a href="#connected" onClick={() => choose(index)}>{t("landingStory.askMonth",{month:name})}<ArrowDown aria-hidden size={16}/></a>
      </div>
    </div>
  </section>;
}
