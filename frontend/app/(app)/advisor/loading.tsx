"use client";

import { AdvisorMark } from "@/components/layout/AdvisorMark";
import { RivaLoadingPending } from "@/components/ui/RivaLoading";
import { useI18n } from "@/lib/i18n";
import styles from "./loading.module.css";

export default function AdvisorLoading() {
  const { t } = useI18n();
  return (
    <div className="grid min-h-dvh place-items-center bg-paper">
      <RivaLoadingPending />
      <div role="status" className="flex items-center gap-4 text-ink">
        <AdvisorMark size={44} className={styles.mark} />
        <div>
          <div className="font-display text-lg font-semibold">RIVA Advisor</div>
          <div className="text-sm text-ink-soft">{t("common.loading")}</div>
        </div>
      </div>
    </div>
  );
}
