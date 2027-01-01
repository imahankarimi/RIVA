import { useState } from "react";
import Link from "next/link";
import { ArrowUpRight, Check, Droplets, Wifi, Zap, FileSpreadsheet, ScanLine, Scale } from "lucide-react";
import { useI18n } from "@/lib/i18n";
import { LightField } from "./LightField";
import { LedgerBalance } from "./LedgerBalance";
import { usd } from "./northstar";
import s from "./Continuum.module.css";

const topics=[ScanLine,Scale,FileSpreadsheet];
const payments = [
  { day:"04", amount:240, name:"electricity",Icon:Zap },
  { day:"12", amount:160, name:"internet",Icon:Wifi },
  { day:"23", amount:80, name:"water",Icon:Droplets },
];
const total = payments.reduce((sum,p)=>sum+p.amount,0);

export function Closing(){
  const {t,locale}=useI18n();
  const [index,select]=useState(0);
  const [open,expand]=useState(1);
  const entry=payments[index]!;
  const money=(value:number)=>locale==="fa"?"$"+value.toLocaleString("fa-IR"):usd(value);
  const amount=money(entry.amount);
  const before=5000-payments.slice(0,index).reduce((sum,p)=>sum+p.amount,0);
  return <>
    <section id="technology" className={s.trust}>

      <div className={s.head}>
        <div><small>{t("story.trust")}</small>
          <h2>{t("journey.trace")} <em>{t("journey.record")}</em></h2>
        </div>
        <p>{t("journey.control")}</p>
      </div>
      <div className={s.audit}>
        <small>{t("paymentStory.example")} · {t("journey.april")} 2026 · {t("journey.utilities")} <bdi>{money(total)}</bdi></small>
        <div className={s.choices}>
          {payments.map(({Icon,day,name,amount},i)=>
            <button key={name} aria-pressed={index===i} aria-controls="statement" onClick={()=>select(i)}>
              <Icon size={21} aria-hidden/>
              <span><bdi>{locale==="fa"?Number(day).toLocaleString("fa-IR",{minimumIntegerDigits:2}):day}</bdi> {t("journey."+name)}</span>
              <bdi dir="ltr">−{money(amount)}</bdi>
            </button>)}
        </div>
        <div data-scale="" className={s.theatre}>
          <div key={index+"-"+open} id="statement" aria-live="polite" aria-atomic="true">
            {open===1 ? <LedgerBalance amount={amount}/> :
              <div className={s.sheet} data-copy={open===2}>
                <header>{open===0?<ScanLine/>:<FileSpreadsheet/>}
                  {t("journey."+entry.name)} <bdi dir="ltr">−{amount}</bdi>
                </header>
                <div>{t("paymentStory.debit")} · {t("journey.utilities")} <bdi dir="ltr">{amount}</bdi></div>
                <div>{t("paymentStory.credit")} · {t("paymentStory.operating")} <bdi dir="ltr">{amount}</bdi></div>
                <footer>{open===0?t("story.review"):"CSV / XLSX"}</footer>
              </div>}
            <div className={s.settled}>
              <span><Check size={18}/>{t("journey.balanced")}</span>
              {t("paymentStory.operating")} <bdi dir="ltr">{money(before)} → {money(before-entry.amount)}</bdi>
            </div>
          </div>
        </div>
        <div className={s.chapters}>
          {["review","verify","export"].map((key,i)=>{
            const Icon=topics[i]!;
            return <button key={key} aria-controls="explain statement" aria-pressed={open===i} onClick={()=>expand(i)}>
              <Icon aria-hidden size={19}/>{t("story."+key)}
            </button>;
          })}
        </div>
        <p id="explain" key={open}>{t("story."+["review","verify","export"][open]+"Body")}</p>
      </div>
    </section>
    <section className={s.finale}>
      <LightField mode="horizon"/>
      <div data-signoff="">
        <small>{t("journey.end")}</small>
        <h2>{t("journey.see")} <em>{t("journey.numbers")}</em></h2>
        <p>{t("landingStory.closeCopy")}</p>
        <Link href="/login">{t("story.open")}<ArrowUpRight size={20}/></Link>
      </div>
    </section>
  </>;
}
