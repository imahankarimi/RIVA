"use client";

import { PendingSignal } from "../../design-system/FinancialLoading";
import { useI18n } from "@/lib/i18n";
import { RivaLoadingPending } from "@/components/ui/RivaLoading";

export default function Loading() {
  const { t } = useI18n();
  return (
    <div className="grid min-h-dvh place-items-center bg-paper">
      <RivaLoadingPending />
      <PendingSignal label={t("common.loading")} />
    </div>
  );
}
