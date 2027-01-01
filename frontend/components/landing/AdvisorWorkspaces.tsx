import { useEffect, useState } from "react";
import {
  Activity,
  ArrowRight,
  ArrowUp,
  Check,
  ChevronDown,
  FileText,
  RotateCcw,
  Target,
  TrendingUp,
  TriangleAlert,
} from "lucide-react";
import { history } from "@/components/advisor/demo";
import { RivaAiIcon } from "@/components/ui/RivaAiIcon";
import { AdvisorCompass, Trend } from "./AdvisorCompass";
import type { StoryProps } from "./Advisor";
import s from "./Advisor.module.css";

const metrics = ["revenue", "profit", "margin", "cash"];
const series = [0, 2, 5, 4].map((index) => history.map((month) => month.values[index]!));
const growth = [0, 1].map((k) =>
  history.slice(6).map((row, i) => 100 * (row.values[k]! / history[i + 5]!.values[k]! - 1)),
);

export function Overview({ copy, number, open }: StoryProps) {
  return (
    <div className={s.overview}>
      <AdvisorCompass shape="wave" />
      <div className={s.lead}>
        <small>
          <Activity size={18} />
          {copy("priority")} · {copy("risks")}
        </small>
        <h5>{copy("headline")}</h5>
        <p>{copy("summary")}</p>
        <blockquote>
          <b>{copy("next")}</b>
          {copy("review")}
        </blockquote>
        <button className={s.primary} data-beat="evidence" onClick={() => open("evidence")}>
          {copy("evidence")} <ArrowRight size={17} />
        </button>
      </div>
      <div className={s.comparison}>
        <b>{copy("margin")}</b>
        <div>
          <strong>{number(21)}%</strong> <span className={s.loss}>{copy("points")}</span>
        </div>
        {["revenue", "expenses"].map((key, i) => (
          <div key={key} className={s.rate}>
            {copy(key)}
            <span>
              <i style={{ width: i ? "93%" : "63%" }} />
            </span>
            <bdi>+{number(i ? 18.6 : 12.6)}%</bdi>
          </div>
        ))}
        <Trend values={growth[0]!} second={growth[1]} label={copy("growth") + " · " + copy("summary")} />
        <div dir="ltr" className={s.axis}>
          {copy("half")
            .split(",")
            .map((m) => (
              <span key={m}>{m}</span>
            ))}
        </div>
      </div>
    </div>
  );
}

export function Health({ copy, number, money }: StoryProps) {
  const [index, select] = useState(0);
  const value = (k: number) => (k === 2 ? number(21) + "%" : money(series[k]![11]!));
  return (
    <>
      <div className={s.health}>
        <span>{copy("health")}</span>
        <AdvisorCompass shape="health" />
        <strong key={index}>{value(index)}</strong>
      </div>
      <div className={s.metrics}>
        {metrics.map((metric, k) => (
          <button key={metric} data-beat={metric} aria-pressed={index === k} onClick={() => select(k)}>
            {copy(metric)}
            <bdi>{value(k)}</bdi>
            <Trend compact values={series[k]!} label={copy(metric) + " · " + copy("year")} />
          </button>
        ))}
      </div>
      <div className={s.history} key={index}>
        <div className={s.between}>
          <b>{copy(metrics[index]!)}</b>
          {copy("year")}
        </div>
        <Trend
          values={series[index]!}
          label={series[index]!.map((v) => (index === 2 ? number(v) + "%" : money(v))).join(", ")}
        />
      </div>
    </>
  );
}

function Evidence({ copy, number, reviewPlan }: StoryProps) {
  return (
    <div className={s.evidence}>
      <div>
        <b>{copy("why")}</b>
        <p>{copy("detail")}</p>
      </div>
      <div className={s.segments}>
        <i style={{ width: "69%" }} />
      </div>
      <div className={s.between}>
        <span>
          {copy("contract")} {number(69)}%
        </span>
        {copy("other")} {number(31)}%
      </div>
      <button className={s.recommendation} onClick={reviewPlan}>
        <span><b>{copy("next")}</b>{copy("review")}</span>
        <ArrowRight size={18} />
      </button>
    </div>
  );
}

export function Findings(props: StoryProps) {
  const { copy, animate, money, number } = props;
  const [filter, select] = useState(animate ? "all" : "risks");
  const [expanded, expand] = useState(animate ? "" : "risks");
  return (
    <>
      <div className={s.tabs}>
        {["all", "risks", "opp"].map((key) => (
          <button
            key={key}
            data-beat={key}
            aria-pressed={filter === key}
            onClick={() => {
              select(key);
              expand(key === "all" ? "" : key);
            }}
          >
            {copy(key)}
          </button>
        ))}
      </div>
      <div className={s.feed}>
        {["risks", "opp"]
          .filter((key) => filter === "all" || filter === key)
          .map((key) => {
            const risk = key === "risks";
            const Icon = risk ? TriangleAlert : TrendingUp;
            return (
              <div key={key} className={s.finding} data-risk={risk}>
                <button
                  data-beat={risk ? "finding" : "opportunity"}
                  aria-expanded={expanded === key}
                  onClick={() => {select(key);expand(expanded === key ? "" : key)}}
                >
                  <Icon />
                  <span>
                    <small>{copy(key)}</small>
                    {copy(risk ? "finding" : "retainers")}
                  </span>
                  <bdi>{risk ? number(21) + "%" : money(8000)}</bdi>
                  <ChevronDown size={18} />
                </button>
                {expanded === key && (
                  <div className={s.expanded}>
                    <div>
                      <b>{copy(risk ? "delta" : "recurring")}</b>
                      <Trend
                        values={risk ? series[2]! : history.map((row) => row.retainers)}
                        label={copy("year")}
                      />
                    </div>
                    {risk ? (
                      <Evidence {...props} />
                    ) : (
                      <blockquote>
                        <b>{copy("next")}</b>
                        {copy("pilot")}
                      </blockquote>
                    )}
                  </div>
                )}
              </div>
            );
          })}
      </div>
    </>
  );
}

export function Ask({ copy, money, animate }: StoryProps) {
  const [phase, setPhase] = useState(animate ? 0 : 2);
  const [typed, setTyped] = useState(0);
  const question = copy("question");
  useEffect(() => {
    if (phase !== 1 || !animate) return;
    let length = 0;
    const timer = setInterval(() => {
      length += 1;
      setTyped(length);
      if (length >= question.length) clearInterval(timer);
    },44);
    return () => clearInterval(timer);
  }, [phase, animate, question]);
  return (
    <>
      <div className={s.chat}>
        <div className={s.suggestions}>
          <button
            data-beat="clear"
            onClick={() => {
              setTyped(0);
              setPhase(0);
            }}
          >
            <RotateCcw size={16} />
            {copy("newChat")}
          </button>
          <span>{copy("ledger")}</span>
          <span>{copy("goal")}</span>
        </div>
        <div className={s.thread}>
          {phase === 2 ? (
            <>
              <p>{question}</p>
              <div className={s.response}>
                <small>
                  <RivaAiIcon size={20} />
                  {copy("context")} · {copy("ledger")}
                </small>
                <strong>{money(5136)}</strong> {copy("answer")}
                <div>
                  {copy("spent")} <bdi>{money(101436)}</bdi> − {copy("cap")} <bdi>{money(96300)}</bdi>
                </div>
                <blockquote>
                  <b>{copy("next")}</b>
                  {copy("advice")}
                </blockquote>
              </div>
            </>
          ) : (
            <div className={s.prompt}>
              <RivaAiIcon size={46} />
              <h5>{copy("march")}</h5>
              <p>{copy("delta")}</p>
            </div>
          )}
        </div>
      </div>
      <div className={s.composer}>
        <button
          data-beat="ask"
          aria-label={question}
          onClick={() => {
            setTyped(0);
            setPhase(1);
          }}
        >
          {phase === 1 ? (animate ? question.slice(0, typed) : question) : copy("ask")}
        </button>
        <button
          data-beat="send"
          disabled={phase !== 1}
          aria-label={copy("send")}
          onClick={() => setPhase(2)}
        >
          <ArrowUp size={18} />
        </button>
      </div>
    </>
  );
}

function Ring({ amount, number }: { amount: number; number: StoryProps["number"] }) {
  return (
    <div className={s.ring}>
      <svg viewBox="0 0 120 120" aria-hidden>
        <circle cx="60" cy="60" r="57" strokeDasharray="1 3" strokeWidth="4" />
        <circle cx="60" cy="60" r="48" />
        <circle
          cx="60"
          cy="60"
          r="48"
          pathLength="100"
          strokeDasharray="100"
          strokeDashoffset={100 - amount}
        />
      </svg>
      <bdi>{number(amount)}%</bdi>
    </div>
  );
}

export function Goals({ copy, money, number, open }: StoryProps) {
  const [selected, select] = useState(0);
  const titles = ["recover", "recurring"];
  return (
    <>
      <div className={s.goal}>
        <Ring amount={selected ? 76 : 84} number={number} />
        <div key={selected}>
          <small>
            {copy(selected ? "atRisk" : "progress")} · {copy(selected ? "growthDate" : "goalDate")}
          </small>
          <h5>{copy(titles[selected]!)}</h5>
          <button data-beat="goalDetail" onClick={() => open(selected ? "recurring" : "goalDetail")}>
            <Target size={16} />
            {copy("evidence")}
            <ArrowRight size={16} />
          </button>
        </div>
      </div>
      {titles.map((key, i) => (
        <button
          key={key}
          data-beat={i ? "growthGoal" : "marginGoal"}
          aria-pressed={selected === i}
          className={s.goalRow}
          onClick={() => select(i)}
        >
          <span>{copy(key)}</span>
          <div>
            <div className={s.between}>
              <bdi>{i ? money(68400) : number(21) + "%"}</bdi>
              <span>
                {copy("target")} {i ? money(90000) : number(25) + "%"}
              </span>
            </div>
            <div className={s.segments}>
              <i style={{ width: i ? "76%" : "84%" }} />
            </div>
          </div>
        </button>
      ))}
    </>
  );
}

export function Plan({ copy, animate, number }: StoryProps) {
  const [expanded, toggle] = useState(!animate);
  const [done, update] = useState([true, false, false]);
  const count = done.filter(Boolean).length;
  return (
    <>
      <div className={s.execution}>
        <Ring amount={Math.round((count / 3) * 100)} number={number} />
        <div className={s.stages}>
          <AdvisorCompass shape="plan" />
          {["investigate", "execute", "measure"].map((key, i) => (
            <div key={key}>
              <b data-done={done[i]}>{done[i] ? <Check size={20} /> : number(i + 1)}</b>
              {copy(key)}
            </div>
          ))}
        </div>
      </div>
      <button
        data-beat={expanded?"plan":"recommendation"}
        className={s.planTitle}
        aria-expanded={expanded}
        onClick={() => toggle(!expanded)}
      >
        <Target />
        <span>
          {copy(expanded?"recover":"plan")}
          <small>{copy("march")}</small>
        </span>
        <bdi>
          {number(count)} / {number(3)}
        </bdi>
        <ChevronDown size={18} />
      </button>
      {expanded ? (
        <div className={s.tasks}>
          {done.map((value, i) => (
            <button
              key={i}
              data-beat={"task" + i}
              aria-pressed={value}
              onClick={() => update(done.map((v, j) => (i === j ? !v : v)))}
            >
              <i>{value && <Check size={15} />}</i>
              {copy("task" + i)}
              <small>{copy("due" + i)}</small>
            </button>
          ))}
        </div>
      ) : (
        <blockquote>
          <b>{copy("next")}</b>
          {copy(count === 3 ? "done" : "task" + done.indexOf(false))}
        </blockquote>
      )}
    </>
  );
}

export function Detail(props: StoryProps & { name: string }) {
  const { name, copy } = props;
  const memory = name === "memory",
    profile = name === "profile";
  return (
    <>
      <h4>{copy(name === "goalDetail" ? "recover" : name)}</h4>
      {memory || profile ? (
        <>
          <AdvisorCompass shape={memory ? "memory" : "profile"} />
          {(memory ? ["reserve", "renew", "launch"] : ["team", "model", "strategy"]).map((key, i) => (
            <div className={s.note} key={key}>
              <FileText size={18} />
              <div>
                {copy(key)}
                <small>{copy(memory ? ["owner", "pipeline", "unverified"][i]! : "studio")}</small>
              </div>
            </div>
          ))}
        </>
      ) : name === "hub" ? (
        <>
          {["finding", "retainers", "renew"].map((key, i) => (
            <div key={key} className={s.note}>
              <Activity size={18} />
              <div>
                <small>{copy(["risks", "opp", "memory"][i]!)}</small>
                {copy(key)}
              </div>
            </div>
          ))}
        </>
      ) : name === "recurring" ? (
        <blockquote>{copy("pilot")}</blockquote>
      ) : (
        <>
          <small>
            <Activity size={16} />
            {copy("evidenceSource")} · {copy("dec")}
          </small>
          <h5>{copy("delta")}</h5>
          <Trend values={series[2]!} label={copy("margin") + " · " + copy("year")} />
          <Evidence {...props} />
        </>
      )}
    </>
  );
}
