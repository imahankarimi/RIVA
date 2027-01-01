import { useRef, useState } from "react";
import {

  Plus,
  MessageSquare,
  Receipt,
  History,
  TrendingDown,
  Wallet,
  TrendingUp,
  RotateCcw,
  X,
  BookOpen,
} from "lucide-react";
import {
  findings,
  goalFor,
  metrics,
  metricFor,
  type Demo,
  type Update,
} from "./demo";
import { RivaAiIcon } from "../ui/RivaAiIcon";
import { ConversationComposer } from "../chat/ConversationComposer";
import { Plot } from "./Charts";
import "./ask-business.css";
import "../../../design-system/conversation.css";

const prompts = [
  ["Profitability", "Why did our margin fall?", TrendingDown],
  ["Cash flow", "What if Atlas pays late?", Wallet],
  ["Growth", "How can we grow monthly sales?", TrendingUp],
  ["Costs", "Where can we cut software costs?", Receipt],
] as const;
function topic(q: string, context: number) {
  const patterns = [
    /margin|profit/i,
    /cash|forecast|pays? late|payment|shortfall/i,
    /sales|grow|revenue|ongoing support/i,
    /client|renew|atlas/i,
    /software|license|seat/i,
    /deliver|milestone|delay/i,
    /retainer/i,
    /expense|cost|spend/i,
  ];
  const specific = [1, 4, 5, 6, 7, 0, 3, 2].find((i) => patterns[i]!.test(q));
  return (
    specific ??
    (/\b(why|next|action|should|evidence|more|explain)\b/i.test(q)
      ? context
      : -1)
  );
}
export function AskBusiness({
  data,
  update,
  open,
  context,
  setContext,
  question,
  setQuestion,
}: {
  data: Demo;
  update: Update;
  open: (title: string, id: number) => void;
  context: number;
  setContext: (id: number) => void;
  question: string;
  setQuestion: (q: string) => void;
}) {
  const [confirm, reset] = useState(false);
  const input = useRef<HTMLTextAreaElement>(null);
  const threadRef = useRef<HTMLDivElement>(null);
  const [showHistory, show] = useState(false);
  const history = data.conversations ?? [];
  function changeChat(index = -1) {
    const chat = history[index] ?? [];
    const rest = history.filter((_, i) => i !== index);
    if (data.chat.length) rest.unshift(data.chat);
    update({ chat, conversations: rest });
    setContext(chat.at(-1)?.id ?? -1);
    setQuestion("");
    reset(false);
    show(false);
    requestAnimationFrame(() => {
      const thread = input.current
        ?.closest(".ask-main")
        ?.querySelector(".ask-scroll");
      if (thread) thread.scrollTop = thread.scrollHeight;
    });
  }
  const send = (text: string) => {
    const q = text.trim();
    if (!q) return;
    const id = topic(q, context);
    update({ chat: [...data.chat, { q, id }] });
    setContext(id);
    setQuestion("");
    reset(false);
    input.current?.focus({ preventScroll: true });
    requestAnimationFrame(() =>
      threadRef.current
        ?.querySelector(":scope > :last-child")
        ?.scrollIntoView({ block: "nearest" }),
    );
  };
  return (
    <div className="ask-desk riva-advisor-dialogue" aria-label="Ask RIVA sample workspace">
      <div className="ask-bar">
        <span className="conversation-mark"><RivaAiIcon size={24} /></span>
        <div><small>RIVA Advisor · Strategic intelligence</small><h1>Ask RIVA</h1></div>
        <span className="ask-scope">{data.profile.Business} · December 2026 <b className="ask-demo-label">Sample workspace</b></span>
        <button
          className="history-toggle"
          aria-label="Conversation history"
          aria-expanded={showHistory}
          onClick={() => show(!showHistory)}
        >
          <History size={18} />
        </button>
        {(data.chat.length > 0 || question) && (
          <button aria-label="Clear conversation" onClick={() => reset(true)}>
            <RotateCcw size={15} />
            Clear
          </button>
        )}
      </div>
      <div className="ask-layout">
        <div
          role="navigation"
          className="ask-history"
          data-open={showHistory}
          aria-label="Saved conversations"
        >
          <button
            onClick={() => {
              if (!data.chat.length && context < 0) {
                show(false);
                input.current?.focus();
              } else changeChat();
            }}
          >
            <Plus size={16} />
            New conversation
          </button>
          <small>
            {history.length || data.chat.length
              ? "Saved in this browser"
              : "No saved conversations yet"}
          </small>
          {data.chat.length > 0 && (
            <button aria-current="true" onClick={() => show(false)}>
              <MessageSquare size={15} />
              <span>{data.chat[0]?.q}</span>
            </button>
          )}
          {history.map((chat, i) => (
            <button key={i} onClick={() => changeChat(i)}>
              <MessageSquare size={15} />
              <span>{chat[0]?.q}</span>
            </button>
          ))}
        </div>
        <div className="ask-main">
          {confirm && (
            <div className="ask-reset">
              Clear this conversation and draft?
              <button onClick={() => reset(false)}>Cancel</button>
              <button
                onClick={() => {
                  update({ chat: [] });
                  setQuestion("");
                  setContext(-1);
                  reset(false);
                  input.current?.focus();
                }}
              >
                Clear chat
              </button>
            </div>
          )}
          <div className="ask-scroll">
            {!data.chat.length && (
              <div className="ask-intro">
                <div className="conversation-signature">
                  <span className="conversation-mark"><RivaAiIcon size={24} /></span>
                  <small className="ask-kicker">{findings[context]?.[0] ?? "RIVA Advisor"}</small>
                </div>
                <h2>{findings[context]?.[1] ?? "Stay Ahead. RIVA Advises."}</h2>
                <p>{findings[context]?.[2] ?? "Explore sample strategic findings, inspect their evidence and turn a recommendation into a demo plan."}</p>
                {findings[context] && (
                  <div className="ask-brief-actions">
                    {["Why does this matter?", "What should I do next?"].map(q => (
                      <button key={q} onClick={() => send(q)}>{q}</button>
                    ))}
                  </div>
                )}
              </div>
            )}
            <div ref={threadRef} className="ask-thread" role="log" aria-label="Sample conversation">
              {data.chat.map(({ q, id }, i) => {
                const next = /next|should|action/i.test(q);
                const f = findings[id],
                  plan = data.plans.findIndex((x) => x.id === id);
                return (
                  <div key={i}>
                    <div className="ask-question" dir="auto">{q}</div>
                    {!f ? (
                      <article className="ask-response conversation-answer">
                        <h3>No matching December finding</h3>
                        <p>
                          This demo answers questions about the eight sample
                          findings. Try a question below.
                        </p>
                      </article>
                    ) : (
                      <article className="ask-response conversation-answer">
                        <div className="flex items-center gap-2">
                          <RivaAiIcon size={20} />
                          <small>Advisor evidence · {f[0]} · Sample</small>
                        </div>
                        <h3>{next ? f[3] : f[1]}</h3>
                        <p>{next || /why|evidence/i.test(q) ? f[4] : f[2]}</p>
                        <div className="ask-next">
                          <b>
                            {next ? "Why it matters" : "Suggested next step"}
                          </b>
                          <p>{next ? f[2] : f[3]}</p>
                          <small>Goal · {data.goals[goalFor[id]!]?.name}</small>
                        </div>
                        <details>
                          <summary>
                            {metrics[metricFor[id]!]} trend · 2026
                          </summary>
                          <Plot k={metricFor[id]!} />
                          {!next && !/why|evidence/i.test(q) && <p>{f[4]}</p>}
                        </details>
                        <div className="row">
                          <button onClick={() => open("Insight", id)}>
                            <BookOpen size={15} />
                            View evidence
                          </button>
                          <button
                            onClick={() => open("Create action plan", id)}
                          >
                            {plan >= 0
                              ? "Create another plan"
                              : "Create action plan"}
                          </button>
                          {plan >= 0 && (
                            <button onClick={() => open("Action plan", plan)}>
                              Open linked plan
                            </button>
                          )}
                        </div>
                      </article>
                    )}
                  </div>
                );
              })}
            </div>
            {context < 0 && (
              <div className="ask-choices">
                {prompts.map(([label, q, Icon]) => (
                  <button key={label} onClick={() => send(q)}>
                    <Icon size={20} />
                    <span>
                      <small>{label}</small>
                      {q}
                    </span>
                  </button>
                ))}
              </div>
            )}
          </div>
          {context >= 0 && (
            <div className="ask-context">
              <button onClick={() => setContext(-1)} aria-label="Clear topic">
                About · {findings[context]?.[1]} <X size={15} />
              </button>
              {data.chat.length > 0 && <div className="row">
                {["Why does this matter?", "What should I do next?"].map(
                  (q) => (
                    <button key={q} onClick={() => send(q)}>
                      {q}
                    </button>
                  ),
                )}
              </div>}
            </div>
          )}
          <ConversationComposer inputRef={input} value={question} onChange={setQuestion}
            placeholder="Ask about sample December findings…" onSend={send} />
        </div>
      </div>
    </div>
  );
}
