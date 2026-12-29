"use client";

import { FinancialLoading, RefreshLine } from "../../../../design-system/FinancialLoading";
import { DURATION, EASE_REVEAL } from "@/lib/motion/tokens";

import { motion } from "framer-motion";
import { WebappHeader } from "@/components/webapp/WebappHeader";
import { WebappNotice } from "@/components/webapp/WebappNotice";
import { CreateLedgerAccount } from "@/components/accounts/CreateLedgerAccount";
import { AccountsGrid } from "@/components/accounts/AccountsGrid";
import { EmptyState, ErrorState } from "@/components/ui/StateViews";
import { useI18n } from "@/lib/i18n";
import { useBusiness } from "@/app/providers";
import { usePreview } from "@/components/preview/PreviewProvider";
import { GuestAccountsView } from "@/components/preview/views/GuestAccountsView";
import { useAccounts } from "@/lib/hooks/useAccounts";

export default function AccountsPage() {
  const { t } = useI18n();
  const { business } = useBusiness();
  const { isGuest } = usePreview();
  const { accounts, refreshing, status, error, usingDemoData, refetch } = useAccounts(business?.id ?? null);

  if (isGuest) return <GuestAccountsView />;

  return (
    <div className="mx-auto w-full max-w-content px-4 pb-8 pt-4 sm:px-6 sm:pt-5">
      <WebappHeader eyebrow={t("nav.accounts")} title={t("accounts.title")} description={t("accounts.subtitle")} action={<CreateLedgerAccount businessId={business.id} />} />

      {refreshing && <RefreshLine label={t("common.loading")} />}
      <WebappNotice variant={usingDemoData && status !== "loading" ? "demo" : undefined} />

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
        <motion.div
          initial={false}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: DURATION.entrance, ease: EASE_REVEAL }}
        >
          <AccountsGrid internal accounts={accounts} currency={business.currency} />
        </motion.div>
      )}
    </div>
  );
}