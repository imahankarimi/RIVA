"use client";

import { FinancialLoading, RefreshLine } from "../../../../design-system/FinancialLoading";
import { DURATION, EASE_REVEAL } from "@/lib/motion/tokens";

import { motion } from "framer-motion";
import { Topbar } from "@/components/layout/Topbar";
import { AccountsGrid } from "@/components/accounts/AccountsGrid";
import { EmptyState, ErrorState } from "@/components/ui/StateViews";
import { useI18n } from "@/lib/i18n";
import { useBusiness } from "@/app/providers";
import { useAccounts } from "@/lib/hooks/useAccounts";

export default function AccountsPage() {
  const { t } = useI18n();
  const { business } = useBusiness();
  const { accounts, refreshing, status, error, usingDemoData, refetch } = useAccounts(business?.id ?? null);

  return (
    <div className="flex min-h-screen flex-col">
      <Topbar title={t("accounts.title")} subtitle={t("accounts.subtitle")} />

      <div className="mx-auto w-full max-w-content flex-1 px-4 py-6 sm:px-6 xl:max-w-[1400px]">
        <motion.div
          initial={{ opacity: 0, y: 6 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: DURATION.entrance, ease: EASE_REVEAL }}
          className="space-y-4"
        >
          {refreshing && <RefreshLine label={t("common.loading")} />}
          {usingDemoData && status !== "loading" && (
            <p className="rounded-md bg-amber-100 px-3 py-2 text-[12px] font-medium text-amber-700">
              {t("common.demoDataNotice")}
            </p>
          )}

          {status === "loading" && <FinancialLoading view="accounts" t={t} />}

          {status === "error" && (
            <ErrorState
              title={t("accounts.loadErrorTitle")}
              body={error ?? t("accounts.loadErrorBody")}
              onRetry={refetch}
              retryLabel={t("common.retry")}
            />
          )}

          {status !== "loading" && status !== "error" && accounts.length === 0 && (
            <EmptyState title={t("accounts.emptyTitle")} body={t("accounts.emptyBody")} />
          )}

          {status !== "loading" && status !== "error" && accounts.length > 0 && (
            <div className="riva-data-ready"><AccountsGrid internal accounts={accounts} currency={business.currency} /></div>
          )}
        </motion.div>
      </div>
    </div>
  );
}