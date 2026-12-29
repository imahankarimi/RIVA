"use client";

import { useI18n } from "@/lib/i18n";
import { ErrorState } from "@/components/ui/StateViews";

export default function WorkspaceError({ reset }: { reset: () => void }) {
  const { t } = useI18n();
  return <section role="alert" className="mx-auto max-w-lg p-6">
    <ErrorState title={t("common.pageError")} onRetry={reset} retryLabel={t("common.retry")} />
  </section>;
}
