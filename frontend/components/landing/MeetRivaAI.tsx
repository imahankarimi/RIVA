import { useEffect, useRef, useState } from "react";
import gsap from "gsap";
import { Pause, Play } from "lucide-react";
import { RivaAiIcon } from "@/components/ui/RivaAiIcon";
import { useI18n } from "@/lib/i18n";
import s from "./MeetRivaAI.module.css";

const revenue = [100000, 104800] as const;
const expenses = [80000, 87200] as const;
const profit = [revenue[0] - expenses[0], revenue[1] - expenses[1]] as const;
const dollars = new Intl.NumberFormat("en-US", {
  style: "currency", currency: "USD", maximumFractionDigits: 0,
});

export function MeetRivaAI() {
  const { dir } = useI18n();
  const fa = dir === "rtl";
  const l = (en: string, ir: string) => fa ? ir : en;
  const root = useRef<HTMLElement>(null);
  const loop = useRef<gsap.core.Timeline | null>(null);
  const [paused, setPaused] = useState(false);

  useEffect(() => {
    const media = gsap.matchMedia();
    media.add("(prefers-reduced-motion: no-preference)", () => {
      const timeline = gsap.timeline({ repeat: -1, defaults: { ease: "power2.out" } });
      loop.current = timeline;
      timeline
        .from("[data-question]", { opacity: 0, y: 9, duration: .55 })
        .from("[data-response]", { opacity: 0, y: 6, duration: .4 }, .75)
        .fromTo("[data-analysis]", { opacity: 0 }, { opacity: 1, duration: .25 }, .95)
        .to("[data-analysis]", { opacity: 0, duration: .25 }, 2)
        .from("[data-metric]", { opacity: 0, y: 5, stagger: .45, duration: .5 }, 2.2)
        .from("[data-bar]", { scaleX: 0, stagger: .45, duration: .7 }, 2.75)
        .from("[data-answer]", { opacity: 0, y: 6, stagger: .65, duration: .6 }, 4.5)
        .to("[data-response]", { opacity: 0, duration: .65 }, 14)
        .to("[data-question]", { opacity: 0, duration: .55 }, 14.2);
      setPaused(false);
      return () => { loop.current = null; };
    }, root);
    return () => media.revert();
  }, []);

  const metrics = [
    [l("Revenue", "درآمد"), revenue],
    [l("Operating expenses", "هزینه‌های عملیاتی"), expenses],
    [l("Profit", "سود"), profit],
  ] as const;

  return <section ref={root} id="connected" className={s.section} aria-labelledby="ask-title">
    <div className={s.layout}>
      <div className={s.copy}>
        <div className={s.label}><RivaAiIcon size={28}/> RIVA AI</div>
        <h2 id="ask-title">{l("Just Ask.", "فقط بپرسید.")}{" "}
          <span>{l("RIVA Understands.", "ریوا می‌فهمد.")}</span>
        </h2>
        <p>{l("Ask questions about your business in plain language. RIVA AI turns complex financial data into clear answers and meaningful insights.",
          "درباره کسب‌وکارتان به زبان ساده بپرسید. هوش مصنوعی ریوا داده‌های پیچیده مالی را به پاسخ‌های روشن و بینش‌های معنادار تبدیل می‌کند.")}</p>
      </div>
      <div className={s.demo}>
        <div className={s.controls}>
          {l("Demo · Sample data", "نمایش با داده‌های نمونه")}
          <button type="button" aria-label={paused ? l("Resume demo", "ادامه نمایش") : l("Pause demo", "توقف نمایش")}
            onClick={() => {
              loop.current?.paused(!paused);
              setPaused(!paused);
            }}>
            {paused ? <Play size={15}/> : <Pause size={15}/>}
          </button>
        </div>
        <p data-question="" className={s.question}>{l("Why did my profit drop this month?", "چرا سودم این ماه کم شد؟")}</p>
        <div data-response="">
          <div className={s.identity}><RivaAiIcon size={24}/> RIVA AI
            <small data-analysis="" aria-hidden>{l("Comparing months…", "مقایسه دو ماه…")}</small>
          </div>
          <div data-metric="" className={s.caption}>{l("Last month → This month", "ماه قبل ← این ماه")}</div>
          <dl className={s.evidence}>
            {metrics.map(([label, [before, now]]) => {
              const delta = now - before;
              const percent = Math.round(delta / before * 1000) / 10;
              return <div data-metric="" key={label}>
                <dt>{label}</dt>
                <dd dir="ltr">
                  <span className="sr-only">{l("Previous month", "ماه قبل")}</span>
                  {dollars.format(before)} → <span className="sr-only">{l("This month", "این ماه")}</span>{dollars.format(now)}
                </dd>
                <dd dir="ltr">{percent > 0 ? "+" : "−"}{Math.abs(percent)}%</dd>
                <dd aria-hidden className={s.track}><i data-bar="" style={{width: Math.abs(percent) / 12 * 100 + "%"}}/></dd>
              </div>;
            })}
          </dl>
          <p className={s.answer}>
            <strong data-answer="">{l("Profit fell 12%, from $20,000 to $17,600.", "سود با افت ۱۲٪ از ۲۰٬۰۰۰ به ۱۷٬۶۰۰ دلار رسید.")}</strong>{" "}
            <span data-answer="">{l("Operating expenses rose by $7,200 while revenue grew by just $4,800. That gap reduced profit by $2,400.", "هزینه‌های عملیاتی ۷٬۲۰۰ دلار بیشتر شد، اما درآمد فقط ۴٬۸۰۰ دلار رشد کرد. این اختلاف سود را ۲٬۴۰۰ دلار کاهش داد.")}</span>
          </p>
        </div>
      </div>
    </div>
  </section>;
}
