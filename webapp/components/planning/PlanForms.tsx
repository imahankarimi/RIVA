"use client";
import { useState, type FormEvent, type ReactNode } from "react";
import { Button } from "@/components/ui/Button";
import { Input } from "@/components/ui/Input";
import type {
  Budget,
  BudgetSnapshot,
  Debt,
  Goal,
  Kind,
  PlanRecord,
  Snapshot,
} from "./types";
import type { Labels } from "./Primitives";

export type Payload = Record<string, string | number | null | string[]>;
const goalCategories = [
  "emergency",
  "savings",
  "purchase",
  "investment",
  "debt",
  "custom",
];
const debtCategories = [
  "credit_card",
  "personal",
  "business",
  "mortgage",
  "other",
];
const frequencies = ["weekly", "monthly", "quarterly", "yearly", "custom"];

function Field({ label, children }: { label: string; children: ReactNode }) {
  return (
    <label className="plan-field">
      <span>{label}</span>
      {children}
    </label>
  );
}
function SelectField({
  label,
  name,
  options,
  value,
}: {
  label: string;
  name: string;
  options: { value: string; label: string }[];
  value?: string;
}) {
  return (
    <Field label={label}>
      <select name={name} defaultValue={value} required>
        {options.map((o) => (
          <option key={o.value} value={o.value}>
            {o.label}
          </option>
        ))}
      </select>
    </Field>
  );
}
function TextField({
  label,
  name,
  value,
  required = false,
  maxLength = 120,
}: {
  label: string;
  name: string;
  value?: string;
  required?: boolean;
  maxLength?: number;
}) {
  return (
    <Field label={label}>
      <Input
        name={name}
        defaultValue={value}
        required={required}
        maxLength={maxLength}
      />
    </Field>
  );
}
function DateField({
  label,
  name,
  value,
  required = false,
  min,
  max,
}: {
  label: string;
  name: string;
  value?: string | null;
  required?: boolean;
  min?: string;
  max?: string;
}) {
  return (
    <Field label={label}>
      <Input
        type="date"
        name={name}
        defaultValue={value ?? ""}
        required={required}
        min={min}
        max={max}
      />
    </Field>
  );
}
function MoneyField({
  label,
  name,
  value,
  step,
  positive = false,
  max,
}: {
  label: string;
  name: string;
  value?: string;
  step: string;
  positive?: boolean;
  max?: string;
}) {
  return (
    <Field label={label}>
      <Input
        type="number"
        inputMode="decimal"
        name={name}
        defaultValue={value}
        required
        min={positive ? step : "0"}
        step={step}
        max={max}
        dir="ltr"
      />
    </Field>
  );
}

export function RecordForm({
  kind,
  data,
  item,
  l,
  busy,
  submitDisabled = false,
  onSubmit,
  onCancel,
}: {
  kind: Kind;
  data: Snapshot;
  item?: PlanRecord;
  l: Labels;
  busy: boolean;
  submitDisabled?: boolean;
  onSubmit: (payload: Payload) => void;
  onCancel: () => void;
}) {
  const step =
    data.currency === "IRR" || data.currency === "TOMAN" ? "1" : "0.01";
  const choice = (values: string[]) =>
    values.map((value) => ({ value, label: l.label(value) }));
  const submit = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (busy || submitDisabled) return;
    const form = Object.fromEntries(
      new FormData(event.currentTarget).entries(),
    ) as Record<string, string>;
    const payload: Payload = {
      ...form,
      ...(item ? { revision: item.revision } : {}),
    };
    if (kind === "goals") {
      payload.target_date = form.target_date || null;
      payload.milestones = (form.milestones ?? "")
        .split(/[,،]/)
        .map((s) => s.trim())
        .filter(Boolean);
    }
    if (kind === "debts") payload.due_date = form.due_date || null;
    onSubmit(payload);
  };
  const budget = item as Budget | undefined,
    goal = item as Goal | undefined,
    debt = item as Debt | undefined;
  return (
    <form className="plan-form" onSubmit={submit}>
      <fieldset disabled={busy}>
        <TextField
          label={l.label("name")}
          name="name"
          value={item?.name}
          required
        />
        {kind === "budgets" && (
          <>
            <SelectField
              name="account_id"
              label={l.label("account")}
              value={budget?.account_id ?? ""}
              options={[
                { value: "", label: l.label("chooseAccount") },
                ...(data as BudgetSnapshot).accounts.map((account) => ({
                  value: account.id,
                  label: account.name,
                })),
              ]}
            />
            <MoneyField
              label={`${l.label("limit")} (${data.currency})`}
              name="limit_amount"
              value={budget?.limit_amount}
              step={step}
              positive
            />
            <div className="plan-form-pair">
              <DateField
                label={l.label("startDate")}
                name="start_date"
                value={
                  budget?.start_date ?? (data as BudgetSnapshot).start_date
                }
                required
              />
              <DateField
                label={l.label("endDate")}
                name="end_date"
                value={budget?.end_date ?? (data as BudgetSnapshot).end_date}
                required
              />
            </div>
          </>
        )}
        {kind === "goals" && (
          <>
            <Field label={l.label("description")}>
              <textarea
                name="description"
                defaultValue={goal?.description}
                maxLength={2000}
              />
            </Field>
            <SelectField
              name="category"
              label={l.label("category")}
              value={goal?.category ?? "savings"}
              options={choice(goalCategories)}
            />
            <div className="plan-form-pair">
              <MoneyField
                label={`${l.label("target")} (${data.currency})`}
                name="target_amount"
                value={goal?.target_amount}
                step={step}
                positive
              />
              <MoneyField
                label={l.label("opening")}
                name="starting_amount"
                value={goal?.starting_amount ?? "0"}
                step={step}
              />
            </div>
            <div className="plan-form-pair">
              <DateField
                name="start_date"
                label={l.label("startDate")}
                value={goal?.start_date ?? data.as_of}
                required
                max={data.as_of}
              />
              <DateField
                name="target_date"
                label={l.label("targetDate")}
                value={goal?.target_date}
              />
            </div>
            <TextField
              name="milestones"
              label={l.label("milestoneHelp")}
              value={goal?.milestones.join(", ")}
              maxLength={260}
            />
            <SelectField
              name="status"
              label={l.label("status")}
              value={goal?.status ?? "active"}
              options={choice(["active", "paused"])}
            />
          </>
        )}
        {kind === "debts" && (
          <>
            <TextField
              name="creditor"
              label={l.label("creditor")}
              value={debt?.creditor}
            />
            <SelectField
              name="category"
              label={l.label("category")}
              value={debt?.category ?? "business"}
              options={choice(debtCategories)}
            />
            <div className="plan-form-pair">
              <MoneyField
                name="principal"
                label={`${l.label("originalPrincipal")} (${data.currency})`}
                value={debt?.principal}
                step={step}
                positive
              />
              <MoneyField
                name="starting_balance"
                label={l.label("openingBalance")}
                value={debt?.starting_balance}
                step={step}
              />
            </div>
            <DateField
              name="start_date"
              label={l.label("startDate")}
              value={debt?.start_date ?? data.as_of}
              required
              max={data.as_of}
            />
            <div className="plan-form-pair">
              <MoneyField
                name="interest_rate"
                label={l.label("interestRate")}
                value={debt?.interest_rate ?? "0"}
                step="0.001"
                max="1000"
              />
              <MoneyField
                name="minimum_payment"
                label={l.label("minimumPayment")}
                value={debt?.minimum_payment ?? "0"}
                step={step}
              />
            </div>
            <div className="plan-form-pair">
              <SelectField
                name="frequency"
                label={l.label("frequency")}
                value={debt?.frequency ?? "monthly"}
                options={choice(frequencies)}
              />
              <DateField
                name="due_date"
                label={l.label("nextDue")}
                value={debt?.due_date}
              />
            </div>
          </>
        )}
      </fieldset>
      <div className="plan-actions">
        <Button type="submit" disabled={busy || submitDisabled}>
          {l.label("save")}
        </Button>
        <Button
          type="button"
          variant="outline"
          disabled={busy}
          onClick={onCancel}
        >
          {l.label("cancel")}
        </Button>
      </div>
    </form>
  );
}

export function ActivityForm({
  mode,
  item,
  data,
  l,
  busy,
  submitDisabled = false,
  onSubmit,
  onCancel,
}: {
  mode: "contribute" | "withdraw" | "payment";
  item: PlanRecord;
  data: Snapshot;
  l: Labels;
  busy: boolean;
  submitDisabled?: boolean;
  onSubmit: (payload: Payload) => void;
  onCancel: () => void;
}) {
  const [id] = useState(() => crypto.randomUUID());
  const step =
    data.currency === "IRR" || data.currency === "TOMAN" ? "1" : "0.01";
  return (
    <form
      className="plan-form"
      onSubmit={(event) => {
        event.preventDefault();
        if (busy || submitDisabled) return;
        const form = Object.fromEntries(
          new FormData(event.currentTarget).entries(),
        ) as Record<string, string>;
        if (mode === "withdraw") form.amount = `-${form.amount}`;
        onSubmit({ ...form, id });
      }}
    >
      <p className="plan-caption">
        {l.label(mode === "payment" ? "manualDebt" : "manualGoal")}
      </p>
      <fieldset disabled={busy}>
        {mode === "payment" ? (
          <div className="plan-form-pair">
            <MoneyField
              name="principal_amount"
              label={l.label("principalAmount")}
              step={step}
              max={(item as Debt).balance}
              value="0"
            />
            <MoneyField
              name="interest_amount"
              label={l.label("interestAmount")}
              step={step}
              value="0"
            />
          </div>
        ) : (
          <MoneyField
            name="amount"
            label={`${l.label("amount")} (${data.currency})`}
            step={step}
            max={mode === "withdraw" ? (item as Goal).balance : undefined}
            positive
          />
        )}
        <DateField
          name="date"
          label={l.label("date")}
          value={data.as_of}
          required
          min={item.start_date}
          max={data.as_of}
        />
        <TextField name="note" label={l.label("note")} maxLength={500} />
      </fieldset>
      <div className="plan-actions">
        <Button type="submit" disabled={busy || submitDisabled}>
          {l.label("save")}
        </Button>
        <Button
          variant="outline"
          type="button"
          disabled={busy}
          onClick={onCancel}
        >
          {l.label("cancel")}
        </Button>
      </div>
    </form>
  );
}
