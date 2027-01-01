"use client";

import { PendingSignal } from "../../../design-system/FinancialLoading";
import { useEffect, useMemo, useRef, useState } from "react";
import { Banknote, ChevronDown } from "lucide-react";
import "./entry.css";
import { useToast } from "../ui/Toast";
import { X } from "lucide-react";
import { Input } from "@/components/ui/Input";

import {
  TransactionTypeTabs,
  type TransactionKind,
} from "@/components/transactions/TransactionTypeTabs";
import { AnimatedAmountInput } from "@/components/transactions/AnimatedAmountInput";
import { NumericKeypad } from "@/components/transactions/NumericKeypad";
import { StatefulButton } from "@/components/transactions/StatefulButton";
import { useI18n } from "@/lib/i18n";
import { useBusiness } from "@/app/providers";
import { useAccounts } from "@/lib/hooks/useAccounts";
import { confirmChatAction } from "@/lib/api/chat";
import { CURRENCY_META, formatCurrency } from "@/lib/currency";
import { EntryReview } from "../../../design-system/EntryReview";
import { resolveEntryAccounts } from "../../../design-system/entry-review-model";

import type { ChatAction } from "@/lib/types";

const QUICK_AMOUNTS = [1_000_000, 5_000_000, 10_000_000] as const;

export function AddIncomeModal({
  open,
  onClose,
  onSaved,
}: {
  open: boolean;
  onClose: () => void;
  onSaved?: () => void;
}) {
  const { t, locale, dir } = useI18n();
  const { toast } = useToast();
  const [padOverride, setPad] = useState<boolean>();
  const pad =
    padOverride ??
    (open &&
      typeof window !== "undefined" &&
      window.matchMedia("(max-width:680px), (pointer:coarse)").matches);
  const dialog = useRef<HTMLDialogElement>(null);
  const fa = locale === "fa";
  useEffect(() => {
    const el = dialog.current;
    if (open) el?.showModal();
    else {
      el?.close();
      setPad(undefined);
    }
  }, [open]);
  const { business } = useBusiness();
  const { accounts, status, refetch, usingDemoData } = useAccounts(
    open ? business?.id ?? null : null,
  );

  const [kind, setKind] = useState<TransactionKind>("income");
  const [rawAmount, setRawAmount] = useState("");
  const [receivedFrom, setReceivedFrom] = useState("");
  const [depositAccountId, setDepositAccountId] = useState("");
  const [revenueAccountId, setRevenueAccountId] = useState("");
  const [expenseAccountId, setExpenseAccountId] = useState("");
  const [paidFromAccountId, setPaidFromAccountId] = useState("");
  const [note, setNote] = useState("");
  const [reference, setReference] = useState("");
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");
  const [success, setSuccess] = useState(false);
  // Set on a submit click that fails validation — drives the per-field inline
  // errors so a missing required field is never a silent no-op.
  const [attempted, setAttempted] = useState(false);

  // Toggled to make the amount hero shake when an invalid submission is
  // attempted. Purely a visual cue — validation itself is unchanged.
  const [feedbackNonce, setFeedbackNonce] = useState(0);
  const saveTimer = useRef<ReturnType<typeof setTimeout> | null>(null);

  useEffect(
    () => () => {
      if (saveTimer.current) clearTimeout(saveTimer.current);
    },
    [],
  );

  const depositAccounts = useMemo(
    () => accounts.filter((a) => a.type === "asset"),
    [accounts],
  );
  const revenueAccounts = useMemo(
    () => accounts.filter((a) => a.type === "revenue"),
    [accounts],
  );
  const expenseAccounts = useMemo(
    () => accounts.filter((a) => a.type === "expense"),
    [accounts],
  );

  const amount = Number(rawAmount.replace(/[,٬]/g, "") || "0");
  const currency = business?.currency ?? "USD";
  const meta = CURRENCY_META[currency];

  // Match formatCurrency semantics: Toman/Rial place a name after the digits,
  // USD/EUR/GBP place a symbol before them — in both English and Persian.
  const currencySymbol = meta.symbol ?? undefined;
  const currencyName = locale === "fa" ? meta.nameFa : meta.name;

  const accent: "rose" | "moss" = kind === "spent" ? "rose" : "moss";

  const quickAmounts =
    currency === "IRR" || currency === "TOMAN" ? QUICK_AMOUNTS : [50, 100, 500];
  const reset = () => {
    setRawAmount("");
    setReceivedFrom("");
    setDepositAccountId("");
    setRevenueAccountId("");
    setExpenseAccountId("");
    setPaidFromAccountId("");
    setNote("");
    setReference("");
    setError("");
    setSuccess(false);
    setFeedbackNonce(0);
    setAttempted(false);
  };

  const handleClose = () => {
    if (saving) return;
    if (saveTimer.current) clearTimeout(saveTimer.current);
    reset();
    onClose();
  };

  const appendQuickAmount = (n: number) => {
    setRawAmount(String(n));
    setError("");
  };

  const title =
    kind === "spent" ? t("addIncome.spentTitle") : t("addIncome.title");

  // Same validation semantics as before, plus the mode-specific account pair.
  const available =
    status === "ready" &&
    !usingDemoData &&
    depositAccounts.length > 0 &&
    (kind === "income" ? revenueAccounts : expenseAccounts).length > 0;
  const pair = resolveEntryAccounts(accounts, kind, { deposit: depositAccountId, revenue: revenueAccountId, expense: expenseAccountId, paidFrom: paidFromAccountId });
  const canSave =
    available &&
    Number.isFinite(amount) &&
    amount > 0 &&
    !saving &&
    !success &&
    !!pair.debit && !!pair.credit;

  // Inline, per-field required errors — only surfaced once the user has tried
  // to submit, and cleared as soon as the field holds a valid value.
  const amountInvalid = !Number.isFinite(amount) || amount <= 0;

  const handleSave = async () => {
    if (!business || !canSave) return;
    setSaving(true);
    setError("");

    try {
      const description =
        [receivedFrom.trim(), note.trim()].filter(Boolean).join(" — ") || title;
      const action: ChatAction =
        kind === "income"
          ? {
              intent: "record_revenue",
              amount,
              currency: business.currency,
              description: reference.trim()
                ? `${description} (${reference.trim()})`
                : description,
              debit_account_id: depositAccountId,
              credit_account_id: revenueAccountId,
            }
          : {
              intent: "expense",
              amount,
              currency: business.currency,
              description: reference.trim()
                ? `${description} (${reference.trim()})`
                : description,
              debit_account_id: expenseAccountId,
              credit_account_id: paidFromAccountId,
            };

      // This goes through the same accounting confirmation endpoint the AI
      // assistant uses — a manual "Add Income/Spent" is still just a normal,
      // validated double-entry transaction, never a frontend-only balance bump.
      const result = await confirmChatAction(business.id, action);

      // Check the result
      if (!result || !result.success) {
        setSaving(false);
        setError(result?.message || t("common.retry"));
        return;
      }

      // Transaction confirmed — update UI state
      setSaving(false);
      setSuccess(true);
      toast(successLabel, { variant: "success" });

      // Notify other views to refetch
      onSaved?.();

      // Auto-close after success animation
      saveTimer.current = setTimeout(() => {
        handleClose();
      }, 900);
    } catch (err) {
      // Network/API errors

      setSaving(false);
      setError(t("common.retry"));
    }
  };

  // Manual failure path (a required field is empty) — reveal inline errors and
  // nudge the amount hero when the amount itself is the missing field.
  const submitBlocked = () => {
    setAttempted(true);
    if (amountInvalid) setFeedbackNonce((n) => n + 1);
  };

  const saveLabel =
    kind === "spent" ? t("addIncome.saveSpent") : t("addIncome.saveIncome");
  const successLabel =
    kind === "spent" ? t("addIncome.successSpent") : t("addIncome.success");

  const income = kind === "income";
  const fields = [
    {
      label: income
        ? fa
          ? "واریز به"
          : "Money received in"
        : t("addIncome.paidFrom"),
      options: depositAccounts,
      value: income ? depositAccountId : paidFromAccountId,
      change: income ? setDepositAccountId : setPaidFromAccountId,
      error: income
        ? t("addIncome.selectDepositAccountRequired")
        : t("addIncome.selectPaidFromAccountRequired"),
    },
    {
      label: income
        ? t("addIncome.revenueAccount")
        : t("addIncome.expenseAccount"),
      options: income ? revenueAccounts : expenseAccounts,
      value: income ? revenueAccountId : expenseAccountId,
      change: income ? setRevenueAccountId : setExpenseAccountId,
      error: income
        ? t("addIncome.selectRevenueAccountRequired")
        : t("addIncome.selectExpenseAccountRequired"),
    },
  ];
  return (
    <dialog
      ref={dialog}
      className="entry-dialog max-h-[92vh] w-full max-w-sm rounded-t-2xl border border-line bg-surface shadow-raised sm:rounded-2xl"
      aria-label={title}
      dir={dir}
      onCancel={(e) => {
        e.preventDefault();
        handleClose();
      }}
      onClick={(e) => {
        if (e.target === dialog.current) handleClose();
      }}
    >
      {open && (
        <form
          onSubmit={(e) => {
            e.preventDefault();
            if (canSave) void handleSave();
            else {
              submitBlocked();
              requestAnimationFrame(() =>
                dialog.current
                  ?.querySelector<HTMLElement>("[aria-invalid=true]")
                  ?.focus(),
              );
            }
          }}
        >
          <div className="entry-title">
            <Banknote size={22} />
            <div>
              <h2>{fa ? "ثبت تراکنش" : "Record a transaction"}</h2>
              <p>
                {business?.name} · {currency}
              </p>
            </div>
            <button
              type="button"
              aria-label={t("common.close")}
              onClick={handleClose}
              disabled={saving}
            >
              <X size={19} />
            </button>
          </div>
          <div className="entry-scroll">
            <fieldset disabled={saving || success} className="entry-content">
              <div className="entry-money">
                <TransactionTypeTabs
                  value={kind}
                  onChange={(v) => {
                    setKind(v);
                    setAttempted(false);
                    setError("");
                  }}
                  spentLabel={fa ? t("addIncome.spent") : "Expense"}
                  incomeLabel={t("addIncome.income")}
                  ariaLabel={t("addIncome.transactionType")}
                />
                <div className="entry-caption">
                  {t("common.amount")} · {currency}
                  <button type="button" onClick={() => setRawAmount("")}>
                    {fa ? "پاک کردن" : "Clear"}
                  </button>
                </div>
                <AnimatedAmountInput
                  customPad={pad}
                  value={rawAmount}
                  onValueChange={setRawAmount}
                  currencyLabel={currencyName}
                  symbol={currencySymbol}
                  amountLabel={t("common.amount")}
                  dir={dir}
                  locale={locale}
                  feedbackNonce={feedbackNonce}
                  accent={accent}
                  error={
                    attempted && amountInvalid
                      ? t("addIncome.amountRequired")
                      : undefined
                  }
                />
                <div
                  className="entry-presets"
                  role="group"
                  aria-label={fa ? "مبلغ پیشنهادی" : "Set amount"}
                >
                  {quickAmounts.map((n) => (
                    <button
                      type="button"
                      key={n}
                      aria-pressed={amount === n}
                      onClick={() => appendQuickAmount(n)}
                    >
                      {currencySymbol}
                      {n.toLocaleString(fa ? "fa-IR" : "en-US")}
                    </button>
                  ))}
                </div>
                <details className="entry-pad" open={pad}>
                  <summary
                    onClick={(e) => {
                      e.preventDefault();
                      setPad(!pad);
                    }}
                  >
                    {fa ? "صفحه کلید عددی" : "Number pad"}
                    <ChevronDown size={16} />
                  </summary>
                  <NumericKeypad
                    onKey={(key) =>
                      setRawAmount((value) => {
                        const v = value.replace(/[,٬]/g, "");
                        if (key === "back") return v.slice(0, -1);
                        if (v.length >= 15) return v;
                        if (key === ".")
                          return v.includes(".") ? v : (v || "0") + ".";
                        return v === "0" ? key : v + key;
                      })
                    }
                  />
                </details>
              </div>
              <div className="entry-fields">
                <h3>
                  {income
                    ? fa
                      ? "درآمد کجا ثبت می‌شود؟"
                      : "Where should this income go?"
                    : fa
                      ? "هزینه از کجا پرداخت شد؟"
                      : "How was this expense paid?"}
                </h3>
                {status === "loading" ? (
                  <PendingSignal label={t("common.loading")} />
                ) : !available ? (
                  <div role="alert">
                    {status === "error" || usingDemoData
                      ? fa
                        ? "حساب‌های واقعی در دسترس نیستند."
                        : "Your accounts couldn’t be loaded."
                      : fa
                        ? "برای ثبت این تراکنش حساب دارایی و حساب درآمد یا هزینه لازم است."
                        : "This business needs an asset account and a " +
                          (income ? "revenue" : "expense") +
                          " account to record this transaction."}{" "}
                    <button type="button" onClick={refetch}>
                      {t("common.retry")}
                    </button>
                  </div>
                ) : (
                  fields.map((f) => (
                    <label key={f.label}>
                      {f.label}
                      <select
                        value={f.value}
                        aria-invalid={attempted && !f.options.some(x=>x.id===f.value)}
                        onChange={(e) => {
                          f.change(e.target.value);
                          setError("");
                        }}
                      >
                        <option value="">{t("addIncome.selectAccount")}</option>
                        {f.options.map((x) => (
                          <option key={x.id} value={x.id}>
                            {x.name}
                          </option>
                        ))}
                      </select>
                      {attempted && !f.options.some(x=>x.id===f.value) && (
                        <small role="alert">{f.error}</small>
                      )}
                    </label>
                  ))
                )}
                {available && <EntryReview debit={pair.debit?.name} credit={pair.credit?.name} amount={amountInvalid ? undefined : formatCurrency(amount, currency, locale)} fa={fa}/>}
                <h3>{fa ? "جزئیات اختیاری" : "Optional details"}</h3>
                <label>
                  {income ? t("addIncome.receivedFrom") : t("addIncome.paidTo")}
                  <Input
                    value={receivedFrom}
                    onChange={(e) => setReceivedFrom(e.target.value)}
                    placeholder={
                      income
                        ? t("addIncome.receivedFromPlaceholder")
                        : t("addIncome.paidToPlaceholder")
                    }
                  />
                </label>
                <details>
                  <summary>
                    {fa ? "شناسه و یادداشت" : "Reference and note"}
                    <ChevronDown size={16} />
                  </summary>
                  <label>
                    {t("addIncome.reference")}
                    <Input
                      value={reference}
                      onChange={(e) => setReference(e.target.value)}
                      placeholder={t("addIncome.referencePlaceholder")}
                    />
                  </label>
                  <label>
                    {t("addIncome.note")}
                    <Input
                      value={note}
                      onChange={(e) => setNote(e.target.value)}
                      placeholder={t("addIncome.notePlaceholder")}
                    />
                  </label>
                </details>
              </div>
            </fieldset>
          </div>
          <div className="entry-foot">
            {error && !success && <p role="alert">{error}</p>}
            <StatefulButton
              type="submit"
              state={saving ? "loading" : success ? "success" : "idle"}
              idleLabel={income ? saveLabel : fa ? saveLabel : "Record expense"}
              loadingLabel={t("addIncome.saving")}
              successLabel={successLabel}
              disabled={saving || success || !available}
              tone={accent}
            />
          </div>
        </form>
      )}
    </dialog>
  );
}
