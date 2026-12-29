"use client";

import { TRANSACTIONS_CHANGED_EVENT } from "@/components/transactions/AddIncomeContext";
import { useState } from "react";
import { useI18n } from "@/lib/i18n";
import { ApiError } from "@/lib/api/client";
import { createLedgerAccount } from "@/lib/api/businesses";
import { Modal } from "@/components/ui/Modal";
import type { Account } from "@/lib/types";

export function CreateLedgerAccount({businessId}: {businessId: string}) {
  const { t, locale } = useI18n();
  const fa = locale === "fa";
  const [open, show] = useState(false);
  const [saving, busy] = useState(false);
  const [error, fail] = useState("");
  const title = fa ? "ایجاد حساب دفتر کل" : "Add ledger account";
  return <>
    <button className="shrink-0 rounded-xl bg-signal-500 px-4 py-3 text-sm font-semibold text-onSignal"
      onClick={() => { fail(""); show(true); }}>{title}</button>
    <Modal title={title} open={open} onClose={() => !saving && show(false)}>
      <form className="grid gap-4 text-sm" onSubmit={async event => {
        event.preventDefault();
        if (saving) return;
        const form = new FormData(event.currentTarget);
        busy(true);
        fail("");
        try {
          await createLedgerAccount(businessId, String(form.get("name")), form.get("type") as Account["type"]);
          show(false);
          window.dispatchEvent(new Event(TRANSACTIONS_CHANGED_EVENT));
        } catch (e) {
          if (e instanceof ApiError && e.status === 409) fail(fa ? "نام تکراری است." : "This account name is already in use.");
          else if (e instanceof ApiError && e.status === 403) fail(fa ? "فقط مالک می‌تواند حساب بسازد." : "Only the owner can add accounts.");
          else fail(t("common.retry"));
        } finally { busy(false); }
      }}>
        <p className="text-ink-soft">{fa ? "حساب با مانده صفر ایجاد می‌شود و به بانک متصل نیست." : "This account starts at zero. It has no bank connection."}</p>
        <label>{fa ? "نام حساب" : "Account name"}
          <input required name="name" pattern=".*\S.*" maxLength={120} className="mt-2 block h-11 w-full rounded-xl border border-line bg-surface px-3 text-base" />
        </label>
        <label>{fa ? "نوع حساب" : "Account type"}
          <select name="type" className="mt-2 block h-11 w-full rounded-xl border border-line bg-surface px-3">
            <option value="asset">{t("accounts.assets")}</option>
            <option value="liability">{t("accounts.liabilities")}</option>
            <option value="equity">{t("accounts.equity")}</option>
            <option value="revenue">{t("accounts.revenue")}</option>
            <option value="expense">{t("accounts.expenses")}</option>
          </select>
        </label>
        {error && <p role="alert">{error}</p>}
        <button disabled={saving} className="h-11 rounded-xl bg-signal-500 font-semibold text-onSignal">{saving ? t("common.loading") : t("accounts.addAccount")}</button>
      </form>
    </Modal>
  </>;
}
