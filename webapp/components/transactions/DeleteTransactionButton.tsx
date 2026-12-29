"use client";

import { useState } from "react";
import { Trash2 } from "lucide-react";
import { Modal } from "@/components/ui/Modal";
import { useI18n } from "@/lib/i18n";
import { deleteTransaction } from "@/lib/api/transactions";
import { TRANSACTIONS_CHANGED_EVENT } from "@/components/transactions/AddIncomeContext";

interface DeleteTransactionButtonProps {
  transactionId: string;
  description: string;
}

export function DeleteTransactionButton({ transactionId, description }: DeleteTransactionButtonProps) {
  const { t } = useI18n();
  const [confirmOpen, setConfirmOpen] = useState(false);
  const [deleting, setDeleting] = useState(false);
  const [error, setError] = useState("");

  const handleDelete = async () => {
    setDeleting(true);
    setError("");

    try {
      await deleteTransaction(transactionId);

      // Notify all views to refetch
      window.dispatchEvent(new CustomEvent(TRANSACTIONS_CHANGED_EVENT));

      // Close dialog
      setConfirmOpen(false);
    } catch {
      setDeleting(false);
      setError(t("common.retry"));
    }
  };

  return (
    <>
      <button
        onClick={(e) => {
          e.stopPropagation();
          setConfirmOpen(true);
        }}
        className="flex h-8 w-8 items-center justify-center rounded-md text-ink-faint transition-colors duration-150 hover:bg-rose-100 hover:text-rose-700 dark:hover:bg-rose-900/20"
        aria-label={t("transactions.delete")}
      >
        <Trash2 size={14} />
      </button>

      <Modal open={confirmOpen} onClose={() => !deleting && setConfirmOpen(false)}
        title={t("transactions.deleteConfirmTitle")} maxWidthClassName="max-w-sm">
        <p className="text-sm leading-relaxed text-ink-soft">{t("transactions.deleteConfirmMessage")}</p>
        <p className="mt-3 break-words rounded-xl bg-surfaceMuted p-3 text-sm">{description}</p>
        {error && <p role="alert" className="mt-3 text-sm text-rose-700">{error}</p>}
        <div className="mt-5 flex justify-end gap-3">
          <button type="button" onClick={() => setConfirmOpen(false)} disabled={deleting}
            className="h-11 rounded-xl px-4 text-sm text-ink-soft hover:bg-surfaceMuted">{t("common.cancel")}</button>
          <button type="button" onClick={handleDelete} disabled={deleting}
            className="h-11 rounded-xl bg-danger-fill px-4 text-sm font-medium text-danger-foreground disabled:opacity-50">
            {deleting ? t("transactions.deleting") : t("transactions.delete")}
          </button>
        </div>
      </Modal>
    </>
  );
}
