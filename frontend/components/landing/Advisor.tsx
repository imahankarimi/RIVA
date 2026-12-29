"use client";

import { useState } from "react";
import { ArrowLeft, ArrowRight, RotateCcw } from "lucide-react";
import { useI18n } from "@/lib/i18n";
import { AdvisorCompass } from "./AdvisorCompass";
import s from "./Advisor.module.css";

const english = [
  ["Understand", "Can you deliver by Friday?", "A new order brings Friday’s total to 120 units. RIVA compares your bookings with available shifts and recent output.", "Check capacity", "Units due"],
  ["Discover", "Friday is 20 units short.", "Before you ask, RIVA spots a mismatch. At your usual pace of 10 units per hour, the team’s 10 free hours cover only 100.", "Explore outcomes", "Likely output"],
  ["Anticipate", "Even a fast week falls short.", "With 10 hours available, a slower pace could mean 90 units, the usual pace 100, and a best case of 110. All three miss Friday’s target.", "See the advice", "Expected units"],
  ["Advise", "Reserve two hours today.", "Ask the team to confirm an extra shift. At the usual pace, that covers 20 more units. If overtime costs too much, agree on a split delivery now.", "See what changed", "Planned units"],
  ["Improve", "All 120 shipped on time.", "The extra shift delivered 20 units. RIVA uses that result to suggest keeping two hours free for next week’s rush orders.", "Replay the order", "Units shipped"],
] as const;

const persian = [
  ["شناخت", "تا جمعه به تحویل می‌رسید؟", "با سفارش جدید، تعداد تحویل جمعه به ۱۲۰ عدد رسیده است. ریوا سفارش‌ها را با شیفت‌های آزاد و عملکرد اخیر مقایسه می‌کند.", "بررسی ظرفیت", "تعداد سفارش"],
  ["کشف", "برای جمعه ۲۰ عدد کم دارید.", "پیش از اینکه بپرسید، ریوا هشدار می‌دهد. با سرعت معمول ۱۰ عدد در ساعت، تیم در ۱۰ ساعت آزاد فقط ۱۰۰ عدد آماده می‌کند.", "بررسی احتمالات", "تولید احتمالی"],
  ["پیش‌بینی", "حتی بهترین حالت کافی نیست.", "در ۱۰ ساعت با سرعت کم ۹۰، با سرعت معمول ۱۰۰ و در بهترین حالت ۱۱۰ عدد تولید می‌شود. هیچ‌کدام به هدف جمعه نمی‌رسد.", "پیشنهاد ریوا", "تولید مورد انتظار"],
  ["راهنمایی", "امروز دو ساعت رزرو کنید.", "یک شیفت اضافه را با تیم هماهنگ کنید تا با سرعت معمول ۲۰ عدد دیگر آماده شود. اگر هزینه زیاد است، تحویل دو مرحله‌ای را پیشنهاد دهید.", "مشاهده نتیجه", "برنامه تولید"],
  ["بهبود", "هر ۱۲۰ عدد به‌موقع ارسال شد.", "در شیفت اضافه ۲۰ عدد تولید شد. با توجه به نتیجه، ریوا پیشنهاد می‌کند هفته آینده دو ساعت برای سفارش‌های فوری آزاد بگذارید.", "نمایش دوباره", "تعداد ارسال"],
] as const;

export function Advisor() {
  const fa = useI18n().locale === "fa";
  const [step, setStep] = useState(0);
  const [phase, title, detail, action, measure] = (fa ? persian : english)[step]!;
  return (
    <section id="advisor" aria-labelledby="advisor-title" className={s.section}>
      <div className={s.layout}>
        <div className={s.brand}>
          <small>RIVA Advisor · {fa ? "در دست طراحی" : "Product preview"}</small>
          <h2 id="advisor-title">{fa ? "پیشرو بمانید." : "Stay Ahead."}{" "}
            <em>{fa ? "ریوا راهنمایی می‌کند." : "RIVA Advises."}</em>
          </h2>
          <p>{fa ? "ریوا تغییرات کسب‌وکار را پیوسته دنبال می‌کند و پیش از پرسش شما، خطرها و گام بعدی را نشان می‌دهد." :
            "As your business changes, RIVA watches for risks and opportunities and suggests your next move before you ask."}</p>
        </div>
        <div className={s.instrument}>
          <AdvisorCompass step={step} measure={measure} fa={fa}/>
          <small>{fa ? "قابلیت برنامه‌ریزی‌شده · مثال فرضی" : "Planned capability · Illustrative example"}</small>
        </div>
        <div className={s.story}>
          <div aria-live="polite" aria-atomic="true">
            <small><bdi>0{step+1} / 05</bdi> &nbsp; {phase}</small>
            <h3>{title}</h3>
            <p>{detail}</p>
          </div>
          <div className={s.actions}>
            <button disabled={!step} aria-label={fa ? "مرحله قبل" : "Previous step"} onClick={()=>setStep(step-1)}><ArrowLeft/></button>
            <button onClick={()=>setStep((step+1)%english.length)}>{action}{step===4 ? <RotateCcw/> : <ArrowRight/>}</button>
          </div>
        </div>
      </div>
    </section>
  );
}
