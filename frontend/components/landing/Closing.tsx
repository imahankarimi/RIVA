import { useEffect, useRef, useState } from "react";
import Link from "next/link";
import { ArrowRight, Check, FileSpreadsheet, Zap } from "lucide-react";
import gsap from "gsap";
import { ScrollTrigger } from "gsap/ScrollTrigger";
import { useI18n } from "@/lib/i18n";
import s from "./Closing.module.css";

const payments = [
  { day: "04", amount: 240 },
  { day: "12", amount: 160 },
  { day: "23", amount: 80 },
];
const total = payments.reduce((sum, p) => sum + p.amount, 0);
const usd = (n: number) => "$" + n.toLocaleString("en-US");

function useClosingMotion(dir: string) {
  const root = useRef<HTMLDivElement>(null);
  useEffect(() => {
    gsap.registerPlugin(ScrollTrigger);
    const media = gsap.matchMedia();
    media.add("(prefers-reduced-motion: no-preference)", () => {
      const area = root.current!;
      area.querySelectorAll("[data-scene]").forEach(trigger => {
        const timeline = gsap.timeline({
          defaults: { ease: "none" },
          scrollTrigger: { trigger, start: "top 94%", end: "clamp(top 40%)", scrub: true }
        });
        trigger.querySelectorAll<HTMLElement>("[data-step]").forEach((el, i) => {
          const draw = el.dataset.step === "draw";
          timeline.from(el, draw ? { scaleX: 0 } : {
            yPercent: el.tagName === "SPAN" ? 75 : 24, opacity: 0
          }, i * .125);
        });
      });
      const rail = area.querySelector<HTMLElement>("[data-rail]")!;
      gsap.from(rail, {
        clipPath: "inset(0 0 100% 0)", ease: "none",
        scrollTrigger: { trigger: rail, start: "top 64%", end: "bottom 64%", scrub: true }
      });
      area.querySelectorAll<HTMLElement>("[data-node]").forEach((node, i) => {
        if (!i) gsap.from(node.parentElement!, {
          "--lead": 0, ease: "none",
          scrollTrigger: { trigger: node, start: "center 84%", end: "center 64%", scrub: true }
        });
        const activation = gsap.timeline({
          scrollTrigger: { trigger: node, start: "center 67%", end: "center 55%", scrub: true }
        });
        activation.from(node.firstElementChild!, { scale: 0, ease: "back.out(2)" })
          .fromTo(node.lastElementChild!, { scale: .8, opacity: 0 },
            { scale: 2.4, keyframes: { opacity: [0, .9, 0] }, ease: "none" }, 0);
      });
      const footer = area.closest("main")?.nextElementSibling;
      if (footer) gsap.from(footer.querySelectorAll("li, p, h2"), {
        y: 14, opacity: .35, stagger: .025,
        scrollTrigger: { trigger: footer, start: "top 98%", end: "clamp(top 74%)", scrub: true }
      });
    });
    return () => media.revert();
  }, [dir]);
  return root;
}

export function Closing() {
  const { dir, t } = useI18n();
  const root = useClosingMotion(dir);
  const l = (en: string, fa: string) => dir === "rtl" ? fa : en;
  const [index, select] = useState(0);
  const names = [l("Electricity","برق"), l("Internet","اینترنت"), l("Water","آب")];
  const utilities = l("Utilities","هزینه خدمات");
  const bank = l("Operating account","حساب عملیاتی");
  const debit = l("Debit","بدهکار");
  const credit = l("Credit","بستانکار");
  const date = (i: number) => l("Apr ","آوریل ") + payments[i]!.day;
  const amount = usd(payments[index]!.amount);
  const before = 5000 - payments.slice(0,index).reduce((sum,p) => sum + p.amount, 0);
  const heading = (...lines: string[]) => <h2 className="font-display">
    {lines.map(line => <span key={line}><span data-step="">{line}</span>{" "}</span>)}
  </h2>;

  return <div ref={root} className={s.close}>
    <section id="technology" className={s.split}>
      <div className={s.stay}>
        <div data-scene="">
          <small data-step="">{t("story.trust")}</small>
          {heading(l("Every decision","هر تصمیم"), l("has a record.","سابقه‌ای دارد."))}
          <p data-step="">{l("Understand the numbers behind every answer. Review the details. Stay in control.","اعداد پشت هر پاسخ را درک کنید. جزئیات را بررسی کنید و کنترل را در دست داشته باشید.")}</p>
        </div>
      </div>
      <div className={s.folios}>
        <article data-scene="">
          <small>01 / 03</small>
          <h3 data-step="">{t("story.review")}</h3>
          <p data-step="">{l("Review every proposed transaction before confirming it. You stay in control of what enters your books.","هر تراکنش پیشنهادی را پیش از تأیید بررسی کنید. انتخاب آنچه ثبت می‌شود با شماست.")}</p>
          <div className={s.proposal} data-step="">
            <div className={s.row}><Zap size={21}/>{names[0]} <bdi>−$240</bdi></div>
            <div className={s.row} data-step="">{date(0)} · {bank}</div>
            <div className={s.row} data-step=""><i/>{l("Awaiting confirmation","در انتظار تأیید")}</div>
          </div>
        </article>
        <article data-scene="">
          <small>02 / 03</small>
          <h3 data-step="">{l("Trace every number","هر عدد را دنبال کنید")}</h3>
          <p data-step="">{l("Follow transactions back to your account history. Every journal entry balances, with equal debits and credits.","تراکنش‌ها را در گردش حساب دنبال کنید. بدهکار و بستانکار هر سند برابرند.")}</p>
          <div className={s.balance}>
            {[debit, credit].map((label,i) => <div key={label}>
              <small>{label}</small><bdi data-step="">$240</bdi>
              <div data-step="draw"/>{i ? bank : utilities}
            </div>)}
            <strong data-step="">=</strong>
          </div>
        </article>
        <article data-scene="">
          <small>03 / 03</small>
          <h3 data-step="">{l("Keep your records","سوابق خود را نگه دارید")}</h3>
          <p data-step="">{l("Export your transaction history to CSV or Excel, ready for your own analysis or your accountant.","سوابق تراکنش‌ها را برای تحلیل خود یا حسابدارتان به CSV یا Excel صادر کنید.")}</p>
          <div className={s.sheet}>
            <div className={s.row} data-step=""><FileSpreadsheet size={18}/>{utilities}<bdi>CSV / XLSX</bdi></div>
            {payments.map((p,i) => <div className={s.row} key={p.day} data-step=""><time>{date(i)}</time>{names[i]}<bdi>−{usd(p.amount)}</bdi></div>)}
          </div>
        </article>
      </div>
    </section>
    <div className={s.night}>
      <section className={s.split}>
        <div data-scene="">
          <small data-step="">{l("Example · April 2026","نمونه · آوریل ۲۰۲۶")}</small>
          {heading(l("Every number","هر عدد"),l("can be traced.","قابل پیگیری است."))}
          <p data-step="">{l("How much did we spend on utilities?","برای خدمات چقدر هزینه کردیم؟")}</p>
          <div className={s.total} data-step=""><bdi>{usd(total)}</bdi></div>
          <div className={s.bar} data-step="draw">
            {payments.map((p,i) => <div key={p.day} style={{flex:p.amount}} data-active={index===i}/>)}
          </div>
          <p>{l("Select a payment to follow it through the books.","برای پیگیری، پرداختی را انتخاب کنید.")}</p>
          {payments.map((p,i) => <button key={p.day} className={s.row} aria-pressed={i===index} onClick={()=>select(i)}>
            <i/>{names[i]}<bdi>{usd(p.amount)}</bdi>
          </button>)}
        </div>
        <div className={s.trail} aria-live="polite">
          <span className={s.rail} aria-hidden><span data-rail=""><i key={index}/></span></span>
          <div data-scene="">
            <span className={s.node} data-node="" aria-hidden><i/><i/></span>
            <small>{l("Supporting transaction","تراکنش مرتبط")}</small>
            <div className={s.row} data-step="">{names[index]} · {date(index)}<bdi>−{amount}</bdi></div>
          </div>
          <div data-scene="">
            <span className={s.node} data-node="" aria-hidden><i/><i/></span>
            <small>{l("Account history","گردش حساب")}</small>
            <div className={s.row} data-step="">{bank}<bdi>−{amount}</bdi></div>
            <bdi data-step="" dir="ltr">{usd(before)} → {usd(before-payments[index]!.amount)}</bdi>
          </div>
          <div data-scene="">
            <span className={s.node} data-node="" aria-hidden><i/><i/></span>
            <small>{l("Journal entry","سند حسابداری")}</small>
            <div className={s.row} data-step="">{debit} · {utilities}<bdi>{amount}</bdi></div>
            <div className={s.row} data-step="">{credit} · {bank}<bdi>{amount}</bdi></div>
            <div className={s.check} data-step=""><Check size={18}/>{l("Balanced","تراز")}</div>
          </div>
        </div>
      </section>
      <section className={s.action}>
        <svg data-signoff="" viewBox="0 0 1200 190" preserveAspectRatio="none" aria-hidden>
          {payments.map((p,i) => Array.from({length:p.amount/10},(_,j) =>
            <path key={p.day+j} d={`M${696+i*68+j*2} 0 C${696+i*68+j*2} 110 ${20+i*32+j*2} 45 ${20+j*1.25} 190`}/>))}
        </svg>
        <div data-scene="">
          {heading(l("Your business","کسب‌وکار شما"),l("deserves a","شایسته تصویری"),l("clearer picture.","شفاف‌تر است."))}
        </div>
        <div data-scene="">
          <h3 data-step="">{l("Start with one transaction. See the bigger picture.","با یک تراکنش شروع کنید. تصویر کلی را ببینید.")}</h3>
          <p data-step="">{l("Bring your financial activity into RIVA and start understanding what is happening across your business.","فعالیت مالی خود را به ریوا بیاورید و از وضعیت کل کسب‌وکارتان آگاه شوید.")}</p>
          <Link href="/login">{t("story.open")}<ArrowRight size={19}/></Link>
        </div>
      </section>
    </div>
  </div>;
}
