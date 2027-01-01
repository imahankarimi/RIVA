import { useEffect, useRef, useState } from "react";
import { ArrowUp, Landmark, MessageSquare, Pause, Play, RotateCcw } from "lucide-react";
import gsap from "gsap";
import { ScrollTrigger } from "gsap/ScrollTrigger";
import { DURATION, STAGGER_SECONDS } from "@/lib/motion/tokens";
import { ChatMessage } from "@/components/chat/ChatMessage";
import { RivaAiIcon } from "@/components/ui/RivaAiIcon";
import { useI18n } from "@/lib/i18n";
import { useStoryMotion } from "./useStoryMotion";
import { months } from "./picture";
import "../../../design-system/conversation.css";
import s from "./MeetRivaAI.module.css";

// Independent sample for the cost question, in whole USD.
const revenue = [100000, 104800] as const;
const expenses = [80000, 87200] as const;
const previous = revenue[0] - expenses[0];
const current = revenue[1] - expenses[1];

type Props = { month: number; costs: boolean; onChange: (costs: boolean) => void };

export function MeetRivaAI({ month, costs, onChange }: Props) {
  const { dir, t } = useI18n();
  const motion = useStoryMotion();
  const root = useRef<HTMLElement>(null);
  const loop = useRef<gsap.core.Timeline | null>(null);
  const [playback, setPlayback] = useState<"play" | "pause" | "replay">("pause");
  const m = months[month]!;
  const fa = dir === "rtl";
  const monthName = fa ? m.fa : m.name;
  const usd = (n: number) => (n < 0 ? "−" : "") + "$" + Math.abs(n).toLocaleString(fa ? "fa-IR" : "en-US");
  const gap = usd(Math.abs(m.gap));
  const questions = [t("landingStory.cashQuestion", { month: monthName }), t("landingStory.costQuestion")];
  const question = questions[Number(costs)]!;
  const next = questions[Number(!costs)]!;
  const answer = costs ? t("landingStory.profitFell") :
    t(m.cash < 0 ? "landingStory.cashFell" : m.gap > 0 ? "landingStory.cashBelow" : "landingStory.cashAbove",
      { gap, fall: usd(-m.cash) });
  const reason = costs ? t("landingStory.profitReason", {
    expense: usd(expenses[1] - expenses[0]), gain: usd(revenue[1] - revenue[0]), loss: usd(previous - current),
  }) : t(m.gap > 0 ? "landingStory.cashLower" : "landingStory.cashHigher", { gap });
  const rows = costs ? [
    [t("assistantDemo.metric"), t("landingStory.previous"), t("landingStory.current")],
    [t("landing.Revenue"), ...revenue.map(usd)],
    [t("landing.Expenses"), ...expenses.map(usd)],
    [t("story.profit"), usd(previous), usd(current)],
  ] : [
    [t("assistantDemo.metric"), t("assistantDemo.amount")],
    [t("landingStory.sales"), usd(m.sales)],
    [t("landingStory.collected"), usd(m.collected)],
    [t("landing.Expenses"), usd(m.expenses)],
    [t("story.profit"), usd(m.profit)],
    [t("landingStory.cash"), usd(m.cash)],
  ];
  const table = [rows[0]!, rows[0]!.map(() => "---"), ...rows.slice(1)]
    .map(row => row.join(" | ")).join("\n");
  const reply = `**${answer}**\n${table}\n${reason}`;

  useEffect(() => {
    if (!motion) return;
    gsap.registerPlugin(ScrollTrigger);
    const section = root.current!;
    const media = gsap.matchMedia();
    media.add({ wide: "(min-width: 901px)", narrow: "(max-width: 900px)" }, context => {
      const wide = context.conditions!.wide;
      gsap.timeline({
        scrollTrigger: { trigger: section, start: "top 92%", end: "top 12%", scrub: true },
      })
        .from(section.querySelector("h2"), { y: 36, scale: .92, ease: "power2.out" })
        .from(section.querySelector("[data-workspace]"), {
          y: wide ? 90 : 28, scale: wide ? .85 : .97, rotateX: wide ? 12 : 0,
          transformOrigin: "50% 0%", ease: "power2.out",
        }, "<25%");
    });
    return () => media.revert();
  }, [motion]);

  useEffect(() => {
    if (!motion) return;
    const section = root.current!;
    const workspace = section.querySelector<HTMLElement>("[data-workspace]")!;
    const draft = section.querySelector<HTMLElement>("[data-draft]")!;
    const letters = Array.from(question);
    const thread = workspace.querySelector<HTMLElement>("#sample-reply")!;
    setPlayback("pause");
    const context = gsap.context(() => {
      const timeline = gsap.timeline({ paused: true, onComplete: () => setPlayback("replay") });
      loop.current = timeline;
      const cursor = { count: 0 };
      const details = ".conversation-prose:first-child, tr, .conversation-prose:last-child";
      timeline.set("[data-launch], [data-draft]", { autoAlpha: 1 })
        .set("[data-next]", { opacity: 0 })
        .set("[data-composer]", { y: () => -thread.offsetHeight * .48 })
        .set("[data-user]", { opacity: 0, y: 24 })
        .set(".conversation-byline", { opacity: 0, y: 8 })
        .set(".conversation-table", { autoAlpha: 0 })
        .set(details, { opacity: 0, y: 10 })
        .to(cursor, {
          count: letters.length, duration: DURATION.reveal + DURATION.slow, ease: "none", snap: "count",
          onUpdate: () => { draft.textContent = letters.slice(0, cursor.count).join(""); },
        })
        .to("[data-send]", { scale: .82, repeat: 1, yoyo: true, duration: DURATION.fast })
        .to("[data-launch], [data-draft]", { autoAlpha: 0, duration: DURATION.fast }, "<")
        .to("[data-composer]", { y: 0, ease: "power3.inOut", duration: DURATION.slow }, "<")
        .to("[data-skip]", { autoAlpha: 1, duration: DURATION.base }, "<50%")
        .to("[data-user]", { opacity: 1, y: 0, duration: DURATION.moderate }, "<")
        .to(".conversation-byline", { opacity: 1, y: 0, duration: DURATION.base })
        .to(".conversation-table", { autoAlpha: 1, duration: DURATION.base }, "<")
        .to(details, {
          opacity: 1, y: 0, stagger: STAGGER_SECONDS * 2, duration: DURATION.entrance, ease: "power2.out",
        }, "<")
        .to("[data-skip]", { autoAlpha: 0, duration: DURATION.fast })
        .to("[data-next]", { opacity: 1, duration: DURATION.fast });
      timeline.progress(0);
    }, workspace);
    const observer = new IntersectionObserver(([entry]) => {
      const visible = !!entry?.isIntersecting;
      if (!visible) loop.current?.pause();
      else if (!workspace.hasAttribute("data-paused") &&
        (entry.intersectionRatio >= .45 || entry.intersectionRect.height >= window.innerHeight * .6)) {
        loop.current?.play();
      }
    }, { threshold: [0, .2, .3, .45] });
    observer.observe(workspace);
    return () => {
      observer.disconnect();
      context.revert();
      loop.current = null;
      draft.textContent = "";
    };
  }, [motion, question, reply]);

  const presenting = motion && playback !== "replay";

  function control() {
    if (playback === "replay") loop.current?.restart();
    else loop.current?.paused(playback === "pause");
    setPlayback(playback === "pause" ? "play" : "pause");
  }

  return <section id="connected" className={s.section} ref={root} aria-labelledby="ask-title">
    <div className={s.intro}>
      <h2 id="ask-title">{t("landingStory.ask")} <em>{t("landingStory.understands")}</em></h2>
      <p>{t("landingStory.askCopy")}</p>
    </div>
    <div className={s.scene}>
      <div className={s.workspace} data-workspace="" data-paused={playback === "play" || undefined}>
        <div className={s.rail}>
          <div className={s.brand}><span className="conversation-mark"><RivaAiIcon size={24}/></span>
            <div><small>{t("assistant.workspaceLabel")}</small><strong>{t("assistant.title")}</strong></div>
          </div>
          <div className={s.history} role="group" aria-label={t("assistantDemo.conversations")}>
            <small>{t("assistantDemo.conversations")}</small>
            {questions.map((text, i) => <button key={i} type="button" aria-controls="sample-reply"
              aria-pressed={i === Number(costs)} onClick={() => onChange(Boolean(i))}>
              <MessageSquare size={17} aria-hidden/>{text}
            </button>)}
          </div>
        </div>
        <div className={s.chat}>
          <div className={s.bar}>
            <Landmark size={17} aria-hidden/>
            <span>{t("paymentStory.example")} · {costs ? t("story.profit") : monthName} · USD</span>
            {motion && <button type="button" aria-label={t("landingStory." + playback)} onClick={control}>
              {playback === "replay" ? <RotateCcw size={17}/> : playback === "play" ? <Play size={17}/> : <Pause size={17}/>}
            </button>}
          </div>
          <div className={s.thread} id="sample-reply" aria-live="polite" aria-atomic="true">
            <div data-user=""><ChatMessage message={{ id:"question", role:"user", kind:"text", text:question }}/></div>
            <ChatMessage message={{ id:"answer", role:"assistant", kind:"text", text:reply }}/>
            <div data-launch="" aria-hidden className={s.launch}>
              <RivaAiIcon size={56}/><strong>{t("assistant.title")}</strong>
            </div>
          </div>
          <button type="button" data-composer="" className={s.composer} aria-controls="sample-reply"
            aria-label={presenting ? t("assistantDemo.show") : `${t("assistant.send")} · ${next}`}
            onClick={() => presenting ? loop.current?.progress(1) : onChange(!costs)}>
            <span data-next="">{next}</span>
            <span data-draft="" aria-hidden/>
            <span data-skip="" aria-hidden>{t("assistantDemo.show")}</span>
            <span data-send=""><ArrowUp size={21} aria-hidden/></span>
          </button>
        </div>
      </div>
    </div>
  </section>;
}
