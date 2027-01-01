"use client";
import { useState } from "react";
import { CalendarDays, Check, Trash2, Banknote, Wallet, CircleCheck, Info } from "lucide-react";
import { dayFraction, debtPriority } from "../../../design-system/planning-data";
import "./debts.css";
import { DebtHarbor } from "./DebtHarbor";
import { Button } from "@/components/ui/Button";
import {
  Actions,
  AddAction,
  EmptyPlan,
  Metric,
  clamp,
  type Labels,
} from "./Primitives";
import type { Debt, DebtEvent, DebtSnapshot } from "./types";

export function DebtsView({
  data,
  labels: l,
  onCreate,
  onEdit,
  onDelete,
  onPayment,
  onDeleteEvent,
}: {
  data: DebtSnapshot;
  labels: Labels;
  onCreate: () => void;
  onEdit: (item: Debt) => void;
  onDelete: (item: Debt) => void;
  onPayment: (item: Debt) => void;
  onDeleteEvent: (item: Debt, event: DebtEvent) => void;
}) {
  const [selected, setSelected] = useState<string>();
  const [filter, setFilter] = useState("all");
  const [strategy, setStrategy] = useState("none");
  const items = debtPriority(data.items.filter(
    (d) =>
      filter === "all" || (filter === "complete" ? d.complete : !d.complete),
  ), strategy);
  const debt = items.find((d) => d.id === selected) ?? items[0];
  const outstanding = data.items.filter((item) => !item.complete);
  const upcoming = outstanding
    .filter((d) => d.due_date)
    .sort((a, b) => a.due_date!.localeCompare(b.due_date!));
  const create = data.can_write && (
    <AddAction label={l.label("newDebt")} onClick={onCreate} />
  );
  const empty = data.items.length === 0;
  const { summary } = data;
  return (
    <>
      <section className="debt-hero">
        {empty ? (
          <div className="debt-welcome">
            <DebtHarbor />
            <div className="debt-copy">
              <h2>{l.label(data.can_write ? "emptyDebts" : "noDebts")}</h2>
              {data.can_write && <p>{l.label("emptyDebtsBody")}</p>}
              {create}
            </div>
          </div>
        ) : (
          <div className="debt-balance">
            <div>
              <h2>{l.label("outstanding")}</h2>
              <strong className="plan-hero-number">{l.money(summary.outstanding)}</strong>
            </div>
            {create}
            <div className="debt-progress">
              <div className="plan-record-top">
                <span>{l.label("repaid")}</span>
                <strong>{l.percent(summary.progress)}</strong>
              </div>
              <div className="debt-meter" aria-hidden>
                <span style={{ width: `${clamp(Number(summary.progress))}%` }} />
              </div>
            </div>
          </div>
        )}
        <div className="debt-totals">
          {empty && (
            <div className="debt-total">
              <Wallet size={18} aria-hidden />
              <Metric label={l.label("outstanding")} value={l.money(summary.outstanding)} />
            </div>
          )}
          <div className="debt-total">
            <Banknote size={18} aria-hidden />
            <Metric label={l.label("originalPrincipal")} value={l.money(summary.principal)} />
          </div>
          <div className="debt-total">
            <CircleCheck size={18} aria-hidden />
            <Metric label={l.label("repaid")} value={l.money(summary.repaid)} />
          </div>
        </div>
        {empty && (
          <p className="debt-note"><Info size={16} aria-hidden />{l.label("debtTracking")}</p>
        )}
      </section>
      {!empty && (
        <>
          {outstanding.length > 0 && (
            <section className="debt-breakdown">
              <h2>{l.label("composition")}</h2>
              <div className="debt-shares" role="group" aria-label={l.label("composition")}>
                {outstanding.map((item) => (
                  <button
                    key={item.id}
                    aria-pressed={debt?.id === item.id}
                    onClick={() => {
                      setSelected(item.id);
                      setFilter("all");
                    }}
                  >
                    <bdi>{item.name}</bdi>
                    <strong>{l.percent(item.share)}</strong>
                    <i aria-hidden style={{ width: `${clamp(Number(item.share))}%` }} />
                  </button>
                ))}
              </div>
            </section>
          )}
          <div className="debt-columns">
            <section className="plan-panel">
              <div className="plan-section-head">
                <h2>{l.label("debtLandscape")}</h2>
                <select
                  aria-label={l.label("status")}
                  value={filter}
                  onChange={(e) => setFilter(e.target.value)}
                >
                  {["all", "active", "complete"].map((key) => (
                    <option value={key} key={key}>
                      {l.label(key)}
                    </option>
                  ))}
                </select>
              </div>
              <div className="debt-strategy">
                <label>
                  {l.label("strategy")}
                  <select
                    value={strategy}
                    onChange={(event) => setStrategy(event.target.value)}
                  >
                    {["none", "avalanche", "snowball"].map((key) => (
                      <option key={key} value={key}>
                        {l.label(key)}
                      </option>
                    ))}
                  </select>
                </label>
                {strategy !== "none" && (
                  <p className="plan-caption">
                    {l.label(
                      strategy === "avalanche"
                        ? "avalancheHelp"
                        : "snowballHelp",
                    )}
                  </p>
                )}
              </div>
              {!items.length && (
                <EmptyPlan title={l.label("noMatchingPlans")} body={l.label("filterHint")}
                  action={<Button variant="outline" onClick={() => setFilter("all")}>{l.label("all")}</Button>} />
              )}
              <div className="plan-list">
                {items.map((item) => (
                  <button
                    key={item.id}
                    className={`plan-record debt-record ${debt?.id === item.id ? "chosen" : ""}`}
                    aria-pressed={debt?.id === item.id}
                    onClick={() => setSelected(item.id)}
                  >
                    <div className="plan-record-top">
                      <span>
                        <b>{item.name}</b>
                        <small>{item.creditor || l.label(item.category)}</small>
                      </span>
                      <strong>{l.money(item.balance)}</strong>
                    </div>
                    <div className="debt-mini-bar" aria-hidden>
                      <i
                        style={{
                          width: `${100 - clamp(Number(item.progress))}%`,
                        }}
                      />
                    </div>
                    <div className="plan-record-top plan-subtle">
                      <span>
                        {l.percent(item.progress)} {l.label("repaid")} ·{" "}
                        {l.percent(item.share)} {l.label("share")}
                      </span>
                      <span>
                        {item.complete
                          ? l.label("paidOff")
                          : `${item.interest_rate}% APR`}
                      </span>
                    </div>
                  </button>
                ))}
              </div>
            </section>
            <section className="plan-panel debt-obligations">
              <div className="plan-section-head">
                <h2>{l.label("obligations")}</h2>
                <CalendarDays size={20} />
              </div>
              {upcoming.length ? (
                <div className="debt-timeline">
                  {upcoming.map((item) => (
                    <button
                      key={item.id}
                      aria-pressed={debt?.id === item.id}
                      onClick={() => {
                        setSelected(item.id);
                        setFilter("all");
                      }}
                    >
                      <i
                        className={item.due_date! < data.as_of ? "overdue" : ""}
                      />
                      <span>
                        <b>{item.name}</b>
                        <small
                          className={
                            item.due_date! < data.as_of ? "plan-negative" : ""
                          }
                        >
                          {l.date(item.due_date!)}{" "}
                          {item.due_date! < data.as_of &&
                            ` · ${l.label("overdue")}`}
                        </small>
                      </span>
                      <strong>{l.money(item.minimum_payment)}</strong>
                    </button>
                  ))}
                </div>
              ) : (
                <p className="plan-caption">{l.label("noDue")}</p>
              )}
            </section>
          </div>
          {debt && (
            <section className="plan-panel debt-detail" key={debt.id}>
              <div className="plan-section-head">
                <div>
                  <h2>{debt.name}</h2>
                  <p>
                    {debt.creditor} · {l.label(debt.category)}
                  </p>
                </div>
                <span className="plan-tag">
                  {debt.complete ? (
                    <>
                      <Check size={14} />
                      {l.label("paidOff")}
                    </>
                  ) : (
                    `${debt.interest_rate}% APR`
                  )}
                </span>
              </div>
              <div className="debt-columns">
                <div>
                  <Metric
                    label={l.label("outstanding")}
                    value={l.money(debt.balance)}
                  />
                  <DebtJourney key={debt.id} debt={debt} asOf={data.as_of} l={l} />
                </div>
                <div className="plan-metrics debt-terms">
                  <Metric
                    label={l.label("originalPrincipal")}
                    value={l.money(debt.principal)}
                  />
                  <Metric
                    label={l.label("openingBalance")}
                    value={l.money(debt.starting_balance)}
                  />
                  <Metric
                    label={l.label("minimumPayment")}
                    value={l.money(debt.minimum_payment)}
                  />
                  <Metric
                    label={l.label("interestPaid")}
                    value={l.money(debt.interest_paid)}
                  />
                  <Metric
                    label={l.label("frequency")}
                    value={l.label(debt.frequency)}
                  />
                  <Metric
                    label={l.label("nextDue")}
                    value={
                      debt.due_date && !debt.complete
                        ? l.date(debt.due_date)
                        : "—"
                    }
                  />
                </div>
              </div>
              <p className="plan-caption">{l.label("manualDebt")}</p>
              {data.can_write && (
                <div className="plan-actions">
                  <Button
                    onClick={() => onPayment(debt)}
                    disabled={debt.complete}
                  >
                    {l.label("payment")}
                  </Button>
                  <Actions
                    labels={l}
                    onEdit={() => onEdit(debt)}
                    onDelete={() => onDelete(debt)}
                  />
                </div>
              )}
              <div className="plan-section-head plan-history-heading">
                <h3>{l.label("activity")}</h3>
                <span className="plan-tag">{l.label("manual")}</span>
              </div>
              {debt.events.length ? (
                <div className="plan-history">
                  {[...debt.events].reverse().map((e) => (
                    <div key={e.id} className="plan-history-row">
                      <span>
                        <b>
                          {l.date(e.date)} {e.note && ` · ${e.note}`}
                        </b>
                        <small>
                          {l.label("principalAmount")}{" "}
                          {l.money(e.principal_amount)} ·{" "}
                          {l.label("interestAmount")}{" "}
                          {l.money(e.interest_amount)}
                        </small>
                      </span>
                      <strong>{l.money(e.total)}</strong>
                      {data.can_write && (
                        <button
                          className="plan-icon-button"
                          aria-label={l.label("deleteEvent")}
                          onClick={() => onDeleteEvent(debt, e)}
                        >
                          <Trash2 size={16} />
                        </button>
                      )}
                    </div>
                  ))}
                </div>
              ) : (
                <p className="plan-caption">{l.label("noActivity")}</p>
              )}
            </section>
          )}
        </>
      )}
    </>
  );
}
function DebtJourney({
  debt,
  asOf,
  l,
}: {
  debt: Debt;
  asOf: string;
  l: Labels;
}) {
  const [selected, setSelected] = useState("current");
  const event = debt.events.find((entry) => entry.id === selected);
  const selectedKey = selected === "opening" ? "opening" : event ? event.id : "current";
  const selectedBalance = selectedKey === "opening" ? debt.starting_balance : event?.balance_after ?? debt.balance;
  const selectedDate = selectedKey === "opening" ? debt.start_date : event?.date ?? asOf;
  const y = (value: string) =>
    12 + (1 - Number(value) / Number(debt.principal)) * 100;
  const x = (date: string) => 10 + dayFraction(date, debt.start_date, asOf) * 300;
  let path = `M10 ${y(debt.starting_balance)}`;
  for (const event of debt.events)
    path += ` H${x(event.date)} V${y(event.balance_after)}`;
  path += ` H${x(asOf)}`;
  return (
    <div className="debt-journey">
      <div className="plan-section-head">
        <h3>{l.label("reduction")}</h3>
        <span>{l.label("manual")}</span>
      </div>
      <svg
        className="debt-plot"
        viewBox="0 0 320 125"
        role="img"
        aria-label={`${l.label("openingBalance")} ${l.money(debt.starting_balance)}, ${l.label("outstanding")} ${l.money(debt.balance)}`}
      >
        <line x1="10" y1="112" x2="310" y2="112" className="plan-chart-grid" />
        <path
          className="debt-step-area"
          d={`${path} L${x(asOf)} 112 L10 112 Z`}
        />
        <path d={path} className="debt-step-line" />
        <line x1={x(selectedDate)} x2={x(selectedDate)} y1="12" y2="112" className="plan-chart-cursor" />
        <circle cx={x(selectedDate)} cy={y(selectedBalance)} r="5" className="plan-line-point" />
      </svg>
      <div className="plan-record-top plan-subtle" dir="ltr">
        <span dir="auto">{l.date(debt.start_date)}</span>
        <span dir="auto">{l.label("today")}</span>
      </div>
      {debt.events.length > 0 && (
        <div className="debt-payment-review">
          <label className="plan-timeline-control">
            <span>{l.label("selectPayment")}</span>
            <select value={selectedKey} onChange={(e) => setSelected(e.target.value)}>
              <option value="current">{l.label("today")} · {l.date(asOf)}</option>
              {[...debt.events].reverse().map((entry) => <option key={entry.id} value={entry.id}>{l.date(entry.date)} · {l.money(entry.total)}{entry.note ? ` · ${entry.note}` : ""}</option>)}
              <option value="opening">{l.label("openingBalance")} · {l.date(debt.start_date)}</option>
            </select>
          </label>
          <Metric label={l.label("recordedBalance")} value={l.money(selectedBalance)} />
          {event && <Metric label={l.label("principalAmount")} value={l.money(event.principal_amount)} />}
          {event && <Metric label={l.label("interestAmount")} value={l.money(event.interest_amount)} />}
        </div>
      )}
    </div>
  );
}
