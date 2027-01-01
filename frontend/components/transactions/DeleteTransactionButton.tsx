"use client";

import { useState } from "react";
import { Trash2 } from "lucide-react";
import { Modal } from "@/components/ui/Modal";
import { useI18n } from "@/lib/i18n";
import { deleteTransaction } from "@/lib/api/transactions";
import { Button } from "@/components/ui/Button";
import { TRANSACTIONS_CHANGED_EVENT } from "./AddIncomeContext";

interface DeleteTransactionButtonProps {
  transactionId: string;
  description: string;
  amount: string;
  date: string;
}

export function DeleteTransactionButton({
  transactionId,
  description,
  amount,
  date,
}: DeleteTransactionButtonProps) {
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
    } catch (err) {
      setDeleting(false);
      setError(err instanceof Error ? err.message : t("common.retry"));
    }
  };

  return (
    <>
      <button
        onClick={(e) => {
          e.stopPropagation();
          setError("");
          setConfirmOpen(true);
        }}
        className="flex h-11 gap-2 px-3 items-center justify-center rounded-md text-ink-faint transition-colors duration-150 hover:bg-rose-100 hover:text-rose-700 dark:hover:bg-rose-900/20"
        aria-label={t("transactions.delete")}
      >
        <Trash2 size={14} />
        {t("transactions.delete")}
      </button>

      <Modal
        open={confirmOpen}
        onClose={() => !deleting && setConfirmOpen(false)}
        title={t("transactions.deleteConfirmTitle")}
        destructive
        icon={Trash2}
        maxWidthClassName="max-w-sm"
      >
        <p className="text-riva-ui text-ink-soft">
          {t("transactions.deleteConfirmMessage")}
        </p>
        <div className="dm-record">
          <bdi>{description}</bdi>
          <span>{date}</span>
          <bdi className="font-figures text-lg" dir="ltr">
            {amount}
          </bdi>
        </div>
        {error && (
          <p role="alert" className="text-riva-ui text-fin-expense">
            {error}
          </p>
        )}
        <div className="dm-actions">
          <Button
            type="button"
            variant="outline"
            disabled={deleting}
            onClick={() => setConfirmOpen(false)}
          >
            {t("common.cancel")}
          </Button>
          <Button
            type="button"
            variant="danger"
            disabled={deleting}
            onClick={handleDelete}
          >
            {deleting ? t("transactions.deleting") : t("transactions.delete")}
          </Button>
        </div>
      </Modal>
    </>
  );
}
