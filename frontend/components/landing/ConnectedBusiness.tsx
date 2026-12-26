import dynamic from "next/dynamic";
import { useEffect, useRef, useState } from "react";
import { useI18n } from "@/lib/i18n";
import { demoTransactions } from "@/lib/mock/demoData";
import s from "./Connected.module.css";

const Screen = dynamic(() => import("./ConnectedScreens"), {ssr:false});

const english = [
  ["Your business is connected.", "Your financial intelligence should be too."],
  ["Every Movement Matters.", "Every transaction is part of a bigger picture."],
  ["Everything Has a Place.", "Every account. Every movement. Connected."],
  ["See the Bigger Picture.", "See the bigger picture."],
  ["Clarity in Every Detail.", "Clarity in every detail."],
  ["One Business.", "One Connected Financial Picture."],
];
const persian = [
  ["کسب‌وکار شما به‌هم‌پیوسته است.", "هوش مالی شما هم باید همین‌طور باشد."],
  ["هر حرکت مهم است.", "هر تراکنش بخشی از تصویری بزرگ‌تر است."],
  ["هر چیز جای خود را دارد.", "هر حساب و هر حرکت، به هم پیوسته‌اند."],
  ["تصویر کلی را ببینید.", "تصویر کلی را ببینید."],
  ["شفافیت در تک‌تک جزئیات.", "همهٔ جزئیات را شفاف ببینید."],
  ["یک کسب‌وکار.", "یک تصویر مالی یکپارچه."],
];

const peak = Math.max(...demoTransactions.map(tx => Math.abs(tx.amount)));

export function ConnectedBusiness() {
  const { locale, t } = useI18n();
  const fa = locale === "fa";
  const name = fa ? "کسب‌وکار یکپارچه" : "The Connected Business";
  const copy = fa ? persian : english;
  const labels = ["transactions.title","accounts.title","nav.overview","nav.reports"].map(key => t(key));
  const track = useRef<HTMLElement>(null);
  const [ready, setReady] = useState(false);
  useEffect(() => {
    const observer = new IntersectionObserver(([entry]) => {
      if (entry?.isIntersecting) {
        setReady(true);
        observer.disconnect();
      }
    }, {rootMargin:"200% 0px"});
    observer.observe(track.current!);
    return () => observer.disconnect();
  }, []);
  return <section id="connected" className={s.track} aria-label={name} ref={track}>
    <div className={s.stage}>
      <div className={s.world} data-world="" aria-hidden>
        <div className={s.floor}/>
        {demoTransactions.map((tx,i) =>
          <div className={s.fin} data-fin="" key={tx.id} style={{
            height: Math.abs(tx.amount)/peak*100+"%",
            left: (i+.5)*100/demoTransactions.length+"%",
            color: tx.amount>0 ? "rgb(var(--c-fin-positive-fill))" : "rgb(var(--c-fin-expense-fill))"
          }}><i/><b/></div>
        )}
      </div>
      <div className={s.bar}><h2><bdi>04</bdi> {name}</h2><small>{fa?"داده‌های نمونه":"Demo data"}</small></div>
      {copy.map(([title,sub],i) => {
        const chapter = i>0 && i<5;
        return <div className={s.beat} key={i}>
          <div data-copy="" className={chapter?s.copy:s.center}>
            {chapter && <small><bdi>0{i} / 04</bdi> {labels[i-1]}</small>}
            <h3>{title!.split(" ").map((word,j) => <span key={j}><em>{word}</em> </span>)}</h3>
            {!chapter && <p>{sub}</p>}
          </div>
          {chapter && <>
            <div className={s.panel} data-screen="" aria-hidden="true" ref={node => { if (node) node.inert = true; }}>
              <div data-content="">
                <div className={s.heading}>{i===4?t("analytics.title"):labels[i-1]}
                  {i===4 && <small>{t("reports.last6Months")}</small>}
                </div>
                {ready && <Screen index={i-1}/>}
              </div>
            </div>
            <p data-caption="" className={s.caption}>{sub}</p>
          </>}
        </div>;
      })}
      <div className={s.progress} data-progress="" aria-hidden/>
    </div>
  </section>;
}
